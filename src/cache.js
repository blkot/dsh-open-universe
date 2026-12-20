import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex } from "@noble/hashes/utils";
import { load, report } from "./data.js";

const digest = (value) => bytesToHex(sha256(new TextEncoder().encode(value)));
const cacheKey = (id) => "dsh-open-universe:report:" + id;

export async function hostClock(signal) {
  const response = await fetch("/dsh-open-universe/clock", {
    signal,
    mode: "same-origin",
    cache: "no-store",
  });
  if (!response.ok) throw Error("Host clock unavailable");
  const clock = await response.json();
  if (!clock.installation || !clock.zone || !Number.isSafeInteger(clock.cutoff))
    throw Error("Invalid host clock");
  return clock;
}

function valid(stats) {
  return (
    stats === null ||
    (stats?.year === 2026 &&
      stats.calendar?.length === 365 &&
      stats.cards?.length === 3 &&
      stats.total > 0 &&
      stats.top?.length > 0)
  );
}

export async function scanHost(signal, progress) {
  const response = await fetch("/dsh-open-universe/scan", {
    method: "POST",
    headers: { "X-Universe-Scan": "1" },
    signal,
    mode: "same-origin",
    cache: "no-store",
  });
  if (!response.ok || !response.body) throw Error("Host scan unavailable");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      const lines = (pending + decoder.decode(value, { stream: true })).split(
        "\n",
      );
      pending = lines.pop();
      for (const line of lines) {
        const frame = JSON.parse(line);
        if (
          frame.result &&
          valid(frame.result.stats) &&
          Number.isSafeInteger(frame.result.failed)
        )
          return frame.result;
        if (!Number.isInteger(frame.done) || !Number.isInteger(frame.total))
          throw Error("Invalid scan stream");
        progress(frame.done, frame.total);
      }
    }
    throw Error("Incomplete scan stream");
  } finally {
    await reader.cancel().catch(() => {});
  }
}

function restore(meta, scope) {
  const { installation, legacy, version } = meta;
  const key = cacheKey(installation);
  const local = localStorage.getItem(key);
  const saved = local ?? (legacy && localStorage.getItem(cacheKey(legacy)));
  if (!saved) return;
  const { body, checksum, build, instance } = JSON.parse(saved);
  // A replacement of the same release indicates a fresh install. An upgrade
  // can reuse the same report schema even when the package directory changes.
  if (instance && instance !== meta.instance && build === version) return;
  if (checksum !== digest(scope + body)) return;
  const stats = JSON.parse(body);
  if (!valid(stats)) return;
  if (!local || build !== version || instance !== meta.instance) {
    try {
      save(meta, scope, stats);
    } catch {
      /* A readable cache is usable even when writes are blocked. */
    }
  }
  return { stats, failed: 0, hit: true };
}
function save(meta, scope, stats) {
  const body = JSON.stringify(stats);
  localStorage.setItem(
    cacheKey(meta.installation),
    JSON.stringify({
      body,
      checksum: digest(scope + body),
      build: meta.version,
      instance: meta.instance,
    }),
  );
  if (meta.legacy && meta.legacy !== meta.installation)
    localStorage.removeItem(cacheKey(meta.legacy));
}

export async function snapshot(
  api,
  signal,
  progress,
  force,
  clock = hostClock,
) {
  const meta = await clock(signal);
  const { zone, cutoff } = meta;
  signal.throwIfAborted();
  const scope = JSON.stringify([1, zone, cutoff]);
  if (!force) {
    try {
      const cached = restore(meta, scope);
      if (cached) return cached;
    } catch {
      /* Missing, unreadable or damaged snapshot. */
    }
  }
  let result;
  if (meta.native) result = await scanHost(signal, progress);
  else {
    const { all, genesis, failed } = await load(api, signal, progress, cutoff);
    result = { stats: report(all, 2026, genesis, zone), failed };
  }
  signal.throwIfAborted();
  if (!result.failed) {
    try {
      save(meta, scope, result.stats);
    } catch {
      return { ...result, unsaved: true };
    }
  }
  return result;
}
