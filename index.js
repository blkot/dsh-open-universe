import { readFileSync, statSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { homedir } from "node:os";
import { scan } from "./host-scan.js";

export const inject = ["webServer", "connection"];
const hash = (text) => createHash("sha256").update(text).digest("hex");

export function apply(ctx) {
  const dir = new URL(".", import.meta.url);
  const { version } = JSON.parse(
    readFileSync(new URL("package.json", dir), "utf8"),
  );
  const { birthtimeMs, ino } = statSync(dir);
  const oldId = hash(
    JSON.stringify([dir.href, birthtimeMs, ino, process.env.DSH_HOME]),
  );
  const host = process.env.DSH_HOME || homedir();
  let busy = false;
  // At most one in-memory retry, scoped to the authenticated owner.
  let pending, expiry;
  function forget() {
    clearTimeout(expiry);
    pending = undefined;
  }
  ctx.effect(() => forget);
  function register(name, handler) {
    ctx.effect(
      () =>
        ctx.webServer.register({
          kind: "exact",
          auth: "required",
          path: "/dsh-open-universe/" + name,
          handler(req, res, peer) {
            const principal = peer?.principal;
            if (!principal) {
              const rejection =
                typeof ctx.connection.requestRejection === "function"
                  ? ctx.connection.requestRejection(req)
                  : 403;
              if (rejection !== undefined) {
                res.statusCode = rejection;
                return res.end();
              }
            }
            res.setHeader("Cache-Control", "no-store");
            res.setHeader("X-Content-Type-Options", "nosniff");
            const owner = principal?.kind === "owner";
            const controller = owner && ctx.get("sessionController");
            const query = owner && ctx.get("sessionQuery");
            const clock = {
              version,
              installation: hash(
                JSON.stringify([
                  "universe",
                  host,
                  owner ? "owner" : (principal ?? null),
                ]),
              ),
              instance: oldId,
              legacy: hash(oldId + JSON.stringify(principal ?? null)),
              zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              cutoff: new Date(2026, 11, 19, 6).getTime(),
              native:
                typeof controller?.list === "function" &&
                typeof query?.observeSession === "function",
            };
            return handler(req, res, clock, controller, query, peer);
          },
        }),
      "Universe: " + name,
    );
  }
  register("clock", (req, res, clock) => {
    if (req.method !== "GET") {
      res.statusCode = 405;
      return res.end();
    }
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(clock));
  });
  register("scan", async (req, res, clock, controller, query, peer) => {
    if (
      !clock.native ||
      req.method !== "POST" ||
      req.headers["x-universe-scan"] !== "1"
    ) {
      res.statusCode = 403;
      return res.end();
    }
    if (busy) {
      res.statusCode = 409;
      return res.end();
    }
    const abort = new AbortController();
    const signal = peer.signal
      ? AbortSignal.any([abort.signal, peer.signal])
      : abort.signal;
    res.once("close", () => abort.abort());
    res.setHeader("Content-Type", "application/x-ndjson");
    const send = (value) => res.write(JSON.stringify(value) + "\n");
    busy = true;
    try {
      const retry =
        pending &&
        pending.id === req.headers["x-universe-retry"] &&
        pending.zone === clock.zone &&
        pending.owner === clock.installation
          ? pending.rows
          : undefined;
      forget();
      const { resume, ...result } = await scan(
        controller,
        query,
        signal,
        (done, total) => send({ done, total }),
        clock,
        retry,
      );
      if (resume && !signal.aborted) {
        result.retryId = randomUUID();
        pending = {
          id: result.retryId,
          zone: clock.zone,
          owner: clock.installation,
          rows: resume,
        };
        expiry = setTimeout(forget, 300000);
        expiry.unref();
      }
      if (!signal.aborted) send({ result });
    } catch {
      if (!signal.aborted) send({ error: "scan failed" });
    } finally {
      busy = false;
      res.end();
    }
  });
}
