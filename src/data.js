import { achievements } from "./achievements.js";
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
        key: JSON.stringify([type, time, tokens, data.message?.id ?? seq]),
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
        time: r.time,
        tokens: r.tokens,
        model: r.own || model,
      });
  });
  return out;
}
export const extract = (events) =>
  calls(events.map((event) => compact({ event })));
async function read(api, sessionId, signal) {
  const address = { kind: "session", sessionId },
    maxMessages = 60;
  let page;
  for await (const frame of api.follow({ address, maxMessages }, signal)) {
    if (frame.type === "snapshot") {
      page = frame;
      break;
    }
  }
  if (!page) throw Error("缺少快照");
  const throughSeq = page.cursor,
    rows = [];
  let beforeSeq = Infinity,
    genesis = Infinity;
  while (true) {
    for (const record of page.records) {
      const { type, time } = record.event;
      if (
        (type === "user/message" || type === "assistant/message") &&
        Number.isSafeInteger(time) &&
        time > 0 &&
        time <= 8640000000000000
      )
        genesis = Math.min(genesis, time);
      const usage = compact(record);
      if (usage) rows.push(usage);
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
  return { usage: calls(rows), genesis };
}
export async function load(api, signal, progress) {
  const res = await api.list({}, signal);
  if (!res.ok) throw res.error;
  const list = res.value.items.filter(
    (x) => !x.blank && x.origin !== "subagent" && x.origin !== "side",
  );
  const all = [];
  let genesis = Infinity,
    failed = 0,
    done = 0;
  for (const item of list) {
    signal.throwIfAborted();
    try {
      const session = await read(api, item.sessionId, signal);
      genesis = Math.min(genesis, session.genesis);
      all.push(...session.usage);
    } catch {
      signal.throwIfAborted();
      failed++;
    }
    progress(++done, list.length);
  }
  return {
    all: [...new Map(all.map((row) => [row.key, row])).values()],
    genesis: Number.isFinite(genesis) ? genesis : null,
    failed,
  };
}
const rank = (m) =>
  [...m].sort(
    (a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0),
  );
export function report(all, year, genesis = null) {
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
  const days = new Map(),
    models = new Map(),
    hours = new Map();
  const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
  for (const { time, tokens, model } of all) {
    const d = new Date(time);
    if (d.getTime() > 0) firstUsage = Math.min(firstUsage, d.getTime());
    if (d.getFullYear() !== year) continue;
    total += tokens;
    count++;
    calendar[
      (Date.UTC(year, d.getMonth(), d.getDate()) - jan) / dayMs
    ].tokens += tokens;
    add(days, d.getMonth() + 1 + "月" + d.getDate() + "日", tokens);
    add(models, model, tokens);
    add(hours, d.getHours(), 1);
  }
  if (!count) return null;
  const top = rank(models),
    hour = rank(hours)[0][0],
    share = Math.round((100 * top[0][1]) / total);
  const daysCount = days.size;
  const stats = {
    total,
    count,
    top,
    hour,
    share,
    days: daysCount,
    calendar,
    peak: rank(days)[0],
    year,
  };
  // Summary-only imports may lack both kinds of message.
  return { ...stats, cards: achievements(stats, hours, genesis ?? firstUsage) };
}
