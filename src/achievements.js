import { sha256 } from "@noble/hashes/sha2";
export const catalog = {
  M01: {
    id: "M01",
    name: "孤星守望者",
    title: "SOLUS",
    template: "全年只点亮 {top} · 100% 的用量都给了它",
  },
  M02: {
    id: "M02",
    name: "主星伴航",
    title: "PRIME",
    template: "{top} 占 {share}% · 另一颗星也留下了光",
  },
  M03: {
    id: "M03",
    name: "双星共舞",
    title: "BINARY",
    template: "{top} 占 {share}% · 两个模型，各有主场",
  },
  M04: {
    id: "M04",
    name: "恒星守望者",
    title: "VIGIL",
    template: "{top} 占 {share}% · {N} 个模型与它同行",
  },
  M05: {
    id: "M05",
    name: "众星拱月",
    title: "ORBIT",
    template: "{top} 占 {share}% · {N} 个模型组成星系联盟",
  },
  M06: {
    id: "M06",
    name: "星系联盟",
    title: "NEXUS",
    template: "{top} 占 {share}% · {N} 个模型组成星系联盟",
  },
  M07: {
    id: "M07",
    name: "星际旅行家",
    title: "ROVER",
    template: "全年换过 {N} 个模型 · 最常用占 {share}%",
  },
  M08: {
    id: "M08",
    name: "群星收藏家",
    title: "COSMOS",
    template: "全年点亮 {N} 个模型 · 最常用仅占 {share}%",
  },
  T01: {
    id: "T01",
    name: "午夜观星人",
    title: "NIGHTOWL",
    template: "{H} 点最常亮起 · {窗口} 占全年记录的 {bs}%",
  },
  T02: {
    id: "T02",
    name: "拂晓摆渡人",
    title: "EOS",
    template: "{H} 点最常亮起 · {窗口} 占全年记录的 {bs}%",
  },
  T03: {
    id: "T03",
    name: "晨光捕手",
    title: "AURORA",
    template: "{H} 点最常亮起 · {窗口} 占全年记录的 {bs}%",
  },
  T04: {
    id: "T04",
    name: "日上铸星师",
    title: "VULCAN",
    template: "{H} 点最常亮起 · {窗口} 占全年记录的 {bs}%",
  },
  T05: {
    id: "T05",
    name: "白昼领航员",
    title: "ZENITH",
    template: "{H} 点最常亮起 · {窗口} 占全年记录的 {bs}%",
  },
  T06: {
    id: "T06",
    name: "斜阳漫游者",
    title: "DRIFTER",
    template: "{H} 点最常亮起 · {窗口} 占全年记录的 {bs}%",
  },
  T07: {
    id: "T07",
    name: "暮色追光者",
    title: "VESPER",
    template: "{H} 点最常亮起 · {窗口} 占全年记录的 {bs}%",
  },
  T08: {
    id: "T08",
    name: "夜航织星师",
    title: "WEAVER",
    template: "{H} 点最常亮起 · {窗口} 占全年记录的 {bs}%",
  },
  D01: {
    id: "D01",
    name: "星图绘制者",
    title: "ATLAS",
    template: "{D} 个活跃日 · 每一次点亮都被星图记住",
  },
  D02: {
    id: "D02",
    name: "长航探索家",
    title: "VOYAGER",
    template: "{D} 个活跃日 · 一条贯穿全年的长航迹",
  },
  D03: {
    id: "D03",
    name: "季风旅人",
    title: "MONSOON",
    template: "{D} 个活跃日 · 最集中的一季占 {qs}% 的活跃日",
  },
  D04: {
    id: "D04",
    name: "周末宇航员",
    title: "OTIUM",
    template: "{D} 个活跃日 · 周末占 {ws}% 的活跃日",
  },
  D05: {
    id: "D05",
    name: "远航归客",
    title: "NOSTOS",
    template: "{D} 个活跃日 · 最长停航 {G} 天后归来",
  },
  D06: {
    id: "D06",
    name: "连星跑者",
    title: "STREAK",
    template: "{D} 个活跃日 · 最长连续 {L} 天不断航",
  },
  D07: {
    id: "D07",
    name: "四季巡游者",
    title: "SEASONS",
    template: "{D} 个活跃日 · 四季都留下了足迹",
  },
  D08: {
    id: "D08",
    name: "星港常客",
    title: "HAVEN",
    template: "{M} 个月里稳步点亮 {D} 个活跃日",
  },
};
// Stable across replay, storage resets and changes to presentation strings.
// Keep the seed format and permutation order fixed across releases.
const orders = ["MTD", "MDT", "TMD", "TDM", "DMT", "DTM"];
const foilSource = (year, genesis) =>
  "dsh-universe-foil-v1:" + year + ":" + genesis;

export function visualSeed(year, genesis) {
  return new DataView(sha256(foilSource(year, genesis)).buffer).getUint32(0);
}

export function packOrder(year, genesis) {
  const base = foilSource(year, genesis);
  for (let round = 0; ; round++) {
    const digest = sha256(round ? base + ":" + round : base);
    // 252 is divisible by six. Reject the four surplus byte values.
    for (const byte of digest) if (byte < 252) return orders[byte % 6];
  }
}

export function achievements(
  { year, top, total, count, hour, calendar },
  hours,
  genesis,
) {
  const N = top.length,
    ratio = top[0][1] / total;
  const model =
    N === 1
      ? 1
      : N === 2
        ? ratio >= 0.8
          ? 2
          : 3
        : ratio >= 0.8
          ? 4
          : ratio >= 0.6
            ? 5
            : ratio >= 0.4
              ? 6
              : N <= 5
                ? 7
                : 8;
  const start = hour - (hour % 3);
  const hourly = Array.from({ length: 24 }, (_, h) => hours.get(h) || 0);
  const active = calendar.filter((d) => d.tokens);
  const D = active.length,
    quarters = [0, 0, 0, 0],
    months = new Set();
  let weekends = 0,
    G = 0,
    L = 0,
    run = 0,
    last;
  for (const { index } of active) {
    const date = new Date(Date.UTC(year, 0, index + 1)),
      month = date.getUTCMonth();
    quarters[Math.floor(month / 3)]++;
    months.add(month);
    if (date.getUTCDay() % 6 === 0) weekends++;
    if (last !== undefined) G = Math.max(G, index - last - 1);
    run = index === last + 1 ? run + 1 : 1;
    L = Math.max(L, run);
    last = index;
  }
  const qs = Math.max(...quarters) / D,
    ws = weekends / D;
  const date =
    D < 30
      ? 1
      : D >= 150
        ? 2
        : qs >= 0.6
          ? 3
          : ws >= 0.6
            ? 4
            : G >= 60
              ? 5
              : L >= 14
                ? 6
                : quarters.every(Boolean)
                  ? 7
                  : 8;
  const ids = { M: "M0" + model, T: "T0" + (start / 3 + 1), D: "D0" + date };
  const fmt = (n) => String(n).padStart(2, "0");
  const fields = {
    N,
    top: top[0][0],
    share: Math.round(ratio * 100),
    H: hour,
    窗口: fmt(start) + "–" + fmt(start + 2) + " 点",
    bs: Math.round(
      (100 * hourly.slice(start, start + 3).reduce((a, b) => a + b, 0)) / count,
    ),
    D,
    qs: Math.round(qs * 100),
    ws: Math.round(ws * 100),
    G,
    L,
    M: months.size,
  };
  return [...packOrder(year, genesis)].map((series, i) => {
    const { id, name, title, template } = catalog[ids[series]];
    return {
      id,
      name,
      title,
      detail: template.replace(/\{([^}]+)\}/g, (_, key) => fields[key]),
      foil: i === 2,
    };
  });
}
