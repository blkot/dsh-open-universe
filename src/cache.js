import { sha256 } from "@noble/hashes/sha2";
import { bytesToHex } from "@noble/hashes/utils";
import { load, report } from "./data.js";

const digest = (value) => bytesToHex(sha256(new TextEncoder().encode(value)));
const SCHEMA = 2;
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

export async function scanHost(signal, progress, retryId) {
  const response = await fetch("/dsh-open-universe/scan", {
    method: "POST",
    headers: {
      "X-Universe-Scan": "1",
      ...(retryId ? { "X-Universe-Retry": retryId } : {}),
    },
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
  const { body, checksum, build, instance, schema } = JSON.parse(saved);
  // A replacement of the same release indicates a fresh install. An upgrade
  // can reuse the same report schema even when the package directory changes.
  if (instance && instance !== meta.instance && build === version) return;
  if (schema !== SCHEMA) throw Error("Outdated report");
  if (checksum !== digest(scope + body)) throw Error("Invalid report");
  const { stats, sessions, scannedAt } = JSON.parse(body);
  if (
    !valid(stats) ||
    !Number.isSafeInteger(scannedAt) ||
    !Number.isSafeInteger(sessions)
  )
    throw Error("Invalid report");
  if (!local || build !== version || instance !== meta.instance) {
    try {
      save(meta, scope, { stats, sessions, scannedAt });
    } catch {
      /* A readable cache is usable even when writes are blocked. */
    }
  }
  return { stats, sessions, scannedAt, failed: 0, hit: true };
}
function save(meta, scope, { stats, sessions, scannedAt }) {
  const body = JSON.stringify({ stats, sessions, scannedAt });
  localStorage.setItem(
    cacheKey(meta.installation),
    JSON.stringify({
      schema: SCHEMA,
      body,
      checksum: digest(scope + body),
      build: meta.version,
      instance: meta.instance,
    }),
  );
  if (meta.legacy && meta.legacy !== meta.installation)
    localStorage.removeItem(cacheKey(meta.legacy));
}

function clearReport(meta) {
  if (meta.legacy) localStorage.removeItem(cacheKey(meta.legacy));
  localStorage.removeItem(cacheKey(meta.installation));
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
  const scope = JSON.stringify([SCHEMA, zone, cutoff]);
  const identity = JSON.stringify([meta.installation, meta.instance, scope]);
  const retry = force?.identity === identity ? force : null;
  const clear = clearReport.bind(null, meta);
  let previous, reason;
  try {
    previous = restore(meta, scope);
    if (previous) previous.clear = clear;
    if (!force && previous) return previous;
  } catch (error) {
    reason =
      error.message === "Outdated report"
        ? "UPDATED RULES"
        : "CACHE UNREADABLE";
  }
  let result,
    count = 0;
  const update = (done, total) => {
    count = total;
    progress(done, total);
  };
  try {
    if (meta.native) result = await scanHost(signal, update, retry?.retryId);
    else {
      const { all, genesis, failed, sessions, resume } = await load(
        api,
        signal,
        update,
        cutoff,
        retry?.resume,
      );
      result = {
        stats: report(all, 2026, genesis, zone),
        failed,
        sessions,
        resume,
      };
    }
  } catch (error) {
    signal.throwIfAborted();
    if (!previous?.stats) throw error;
    return { failed: 1, interrupted: true, previous, stats: null };
  }
  signal.throwIfAborted();
  result.sessions ??= count;
  result.scannedAt = Date.now();
  result.clear = clear;
  result.reason = reason;
  if (result.failed) {
    result.previous = previous;
    result.retry = { identity, retryId: result.retryId, resume: result.resume };
    delete result.resume;
    return result;
  }
  try {
    save(meta, scope, result);
  } catch {
    result.unsaved = true;
  }
  return result;
}
