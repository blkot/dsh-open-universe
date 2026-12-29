import { achievements, visualSeed } from "./achievements.js";
// Discard content immediately, including for pages read in reverse order.
function compact({ event: { type, time, seq, data } }) {
  if (type === "request/context") return { seq, model: data.model };

  if (type === "assistant/message" || type === "compaction/summary") {
    const u = data.usage;
    const tokens =
      u?.totalTokens ?? (u?.inputTokens || 0) + (u?.outputTokens || 0);
    if (Number.isSafeInteger(tokens) && tokens > 0)
      return {
        seq,
        time,
        tokens,
        key: JSON.stringify([
          type,
          time,
          tokens,
          data.message?.id || null,
          data.message?.id ? null : seq,
        ]),
        local: !data.message?.id,
        own: type === "compaction/summary" ? data.model : null,
      };
  }
}
export function calls(records) {
  const sorted = records.filter(Boolean).sort((a, b) => a.seq - b.seq);

  let model = "未知模型";
  const out = [];
  sorted.forEach((r) => {
    if (r.model) model = r.model;
    if (r.tokens)
      out.push({
        key: r.key,
        local: r.local,
        time: r.time,
        tokens: r.tokens,
        model: r.own || model,
      });
  });
  return out;
}
export const extract = (events) =>
  calls(events.map((event) => compact({ event })));
export function sessionCollector(cutoff) {
  const rows = [];
  let genesis = Infinity;
  return {
    add(record) {
      const { type, time } = record.event;
      if (time >= cutoff) return;
      if (
        (type === "user/message" || type === "assistant/message") &&
        Number.isSafeInteger(time) &&
        time > 0 &&
        time <= 8640000000000000
      )
        genesis = Math.min(genesis, time);
      const usage = compact(record);
      if (usage) rows.push(usage);
    },
    finish() {
      return { usage: calls(rows), genesis };
    },
  };
}
async function read(api, sessionId, signal, cutoff) {
  const address = { kind: "session", sessionId },
    maxMessages = 100;
  let page;
  for await (const frame of api.follow({ address, maxMessages }, signal)) {
    if (frame.type === "snapshot") {
      page = frame;
      break;
    }
  }
  if (!page) throw Error("缺少快照");
  const throughSeq = page.cursor,
    collector = sessionCollector(cutoff);
  let beforeSeq = Infinity;
  while (true) {
    for (const record of page.records) {
      collector.add(record);
    }
    if (!page.hasMore) break;
    const next = page.records[0]?.event.seq;
    if (!(next < beforeSeq)) throw Error("分页游标无效");
    beforeSeq = next;
    const res = await api.page(
      { address, throughSeq, beforeSeq, maxMessages },
      signal,
    );
    if (!res.ok) throw res.error;
    page = res.value;
  }
  return collector.finish();
}
export async function load(api, signal, progress, cutoff = Infinity, resume) {
  const res = await api.list({}, signal);
  if (!res.ok) throw res.error;
  return collectSessions(
    res.value.items,
    signal,
    progress,
    (id) => read(api, id, signal, cutoff),
    resume,
  );
}

// The winner of a duplicate key must not depend on which worker finishes first.
export async function collectSessions(
  items,
  signal,
  progress,
  readOne,
  resume,
) {
  const list = items.filter(
    (x) => !x.blank && x.origin !== "subagent" && x.origin !== "side",
  );
  // Retry only failed sessions. Re-list each time so removed sessions disappear.
  const completed = new Map();
  const pending = list.filter(({ sessionId }) => {
    if (!resume?.has(sessionId)) return true;
    completed.set(sessionId, resume.get(sessionId));
    return false;
  });
  let next = 0,
    done = 0,
    failed = 0,
    genesis = Infinity;
  async function worker() {
    while (next < pending.length) {
      signal.throwIfAborted();
      const i = next++;
      try {
        const id = pending[i].sessionId;
        completed.set(id, await readOne(id));
      } catch {
        signal.throwIfAborted();
        failed++;
      }
      signal.throwIfAborted();
      progress(++done, pending.length);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(3, pending.length) }, worker),
  );
  const unique = new Map();
  for (const { sessionId } of list) {
    const batch = completed.get(sessionId);
    if (!batch) continue;
    genesis = Math.min(genesis, batch.genesis);
    for (const row of batch.usage) {
      const key = row.local ? JSON.stringify([sessionId, row.key]) : row.key;
      unique.set(key, row);
    }
  }
  return {
    all: [...unique.values()],
    sessions: list.length,
    resume: failed ? completed : undefined,
    genesis: Number.isFinite(genesis) ? genesis : null,
    failed,
  };
}
const rank = (m, tie = (a, b) => a - b) =>
  [...m].sort((a, b) => b[1] - a[1] || tie(a[0], b[0]));
export function report(all, year, genesis = null, zone) {
  const clock =
    zone &&
    new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
    });
  let firstUsage = Infinity;
  let total = 0,
    count = 0;
  const dayMs = 86400000;
  const jan = Date.UTC(year, 0, 1);
  const calendar = Array.from(
    { length: (Date.UTC(year + 1, 0, 1) - jan) / dayMs },
    (_, index) => {
      const day = new Date(jan + index * dayMs);
      return {
        index,
        label: day.getUTCMonth() + 1 + "月" + day.getUTCDate() + "日",
        tokens: 0,
      };
    },
  );
  const first = new Map(),
    models = new Map(),
    hours = new Map();
  const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
  for (const { time, tokens, model } of all) {
    const d = new Date(time);
    if (d.getTime() > 0) firstUsage = Math.min(firstUsage, d.getTime());
    if (!Number.isFinite(d.getTime())) continue;
    const parts =
      clock &&
      Object.fromEntries(
        clock.formatToParts(d).map((p) => [p.type, Number(p.value)]),
      );
    if ((parts ? parts.year : d.getFullYear()) !== year) continue;
    const month = parts ? parts.month - 1 : d.getMonth();
    const date = parts ? parts.day : d.getDate();
    total += tokens;
    count++;
    calendar[(Date.UTC(year, month, date) - jan) / dayMs].tokens += tokens;
    first.set(model, Math.min(first.get(model) ?? Infinity, d.getTime()));
    add(models, model, tokens);
    add(hours, parts ? parts.hour : d.getHours(), 1);
  }
  if (!count) return null;
  const top = rank(
      models,
      (a, b) => first.get(a) - first.get(b) || (a < b ? -1 : a > b ? 1 : 0),
    ),
    hour = rank(hours)[0][0],
    share = Math.round((100 * top[0][1]) / total);
  const daysCount = calendar.filter((day) => day.tokens > 0).length;
  const stats = {
    total,
    count,
    top,
    hour,
    share,
    days: daysCount,
    calendar,
    peak: calendar.reduce(
      (best, day) => (day.tokens > best[1] ? [day.label, day.tokens] : best),
      [null, 0],
    ),
    year,
  };
  // Summary-only imports may lack both kinds of message.
  const origin = genesis ?? firstUsage;
  return {
    ...stats,
    visualSeed: visualSeed(year, origin),
    cards: achievements(stats, hours, origin),
  };
}
