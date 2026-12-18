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
  let beforeSeq = Infinity;
  while (true) {
    rows.push(...page.records.map(compact).filter(Boolean));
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
  return calls(rows);
}
export async function load(api, signal, progress) {
  const res = await api.list({}, signal);
  if (!res.ok) throw res.error;
  const list = res.value.items.filter(
    (x) => !x.blank && x.origin !== "subagent" && x.origin !== "side",
  );
  const all = [];
  let failed = 0,
    done = 0;
  for (const item of list) {
    signal.throwIfAborted();
    try {
      all.push(...(await read(api, item.sessionId, signal)));
    } catch {
      signal.throwIfAborted();
      failed++;
    }
    progress(++done, list.length);
  }
  return {
    all: [...new Map(all.map((row) => [row.key, row])).values()],
    failed,
  };
}
const rank = (m) =>
  [...m].sort(
    (a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])),
  );
export function report(all, year) {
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
  return {
    total,
    count,
    top,
    hour,
    share,
    days: daysCount,
    calendar,
    peak: rank(days)[0],
    year,
    cards: [
      [
        share >= 75 ? "恒星守望者" : "星际旅行家",
        top[0][0] + " 占全年用量的 " + share + "%",
      ],
      [
        ["午夜观星人", "晨光捕手", "白昼领航员", "暮色追光者"][
          Math.floor(hour / 6)
        ],
        hour + " 点是回复与压缩记录最多的时段",
      ],
      [
        daysCount >= 30 ? "长航探索家" : "星图绘制者",
        daysCount + " 个活跃日，留下 " + count + " 条用量记录",
      ],
    ],
  };
}
