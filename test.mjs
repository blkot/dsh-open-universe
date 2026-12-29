import { flagText, stream } from "./src/appearance.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { load, report, extract } from "./src/data.js";
import {
  normalizeName,
  accountText,
  accountSuggestion,
  readStoredName,
  storeName,
  USER_STORAGE_KEY,
  MAX_NAME_LENGTH,
} from "./src/name.js";
const time = new Date(2026, 0, 1, 23).getTime();
const context = { type: "request/context", seq: 0, data: { model: "A" } };
const msg = {
  type: "assistant/message",
  seq: 1,
  time,
  data: {
    usage: { totalTokens: 10, inputTokens: 7, outputTokens: 3 },
    message: { id: "m" },
  },
};
const compact = {
  type: "compaction/summary",
  time,
  seq: 3,
  data: { model: "B", usage: { inputTokens: 5, outputTokens: 2 } },
};
test("本地年界、模型归属、重启标记与压缩用量", () => {
  const rows = extract([
    context,
    msg,
    { type: "session/end-seed", seq: 2 },
    compact,
    { ...msg, seq: 4, time: new Date(2025, 11, 31, 23).getTime() },
  ]);
  const s = report(rows, 2026);
  assert.equal(s.total, 17);
  assert.deepEqual(s.top, [
    ["A", 10],
    ["B", 7],
  ]);
  assert.equal(s.days, 1);
  assert.equal(s.hour, 23);
  assert.equal(s.cards.length, 3);
  assert.equal(report(rows, 2025).total, 10);
  assert.equal(report([], 2026), null);
});
test("跨页恢复上下文，分叉去重，报告失败的会话", async () => {
  const api = {
    list: () => ({
      ok: true,
      value: { items: [1, 2, 3].map((sessionId) => ({ sessionId })) },
    }),
    async *follow({ address }) {
      if (address.sessionId === 3) throw Error();
      yield {
        type: "snapshot",
        cursor: 1,
        records: [{ event: msg }],
        hasMore: true,
      };
    },
    page: ({ beforeSeq, throughSeq }) => {
      assert.equal(beforeSeq, 1);
      assert.equal(throughSeq, 1);
      return {
        ok: true,
        value: { records: [{ event: context }], hasMore: false },
      };
    },
  };
  const { all, failed } = await load(
    api,
    new AbortController().signal,
    () => {},
  );
  assert.equal(failed, 1);
  assert.equal(all.length, 1);
  assert.equal(all[0].model, "A");
});

test("忽略空白、子代理与 side 会话", async () => {
  const seen = [];
  const api = {
    list: () => ({
      ok: true,
      value: {
        items: [
          { sessionId: "main" },
          { sessionId: "blank", blank: true },
          { sessionId: "subagent", origin: "subagent" },
          { sessionId: "side", origin: "side" },
          { sessionId: "rewind", origin: "rewind" },
        ],
      },
    }),
    async *follow({ address }) {
      seen.push(address.sessionId);
      yield { type: "snapshot", cursor: 0, records: [], hasMore: false };
    },
    page() {
      throw Error("unexpected page");
    },
  };
  const { all, failed } = await load(
    api,
    new AbortController().signal,
    () => {},
  );
  assert.deepEqual(seen, ["main", "rewind"]);
  assert.equal(failed, 0);
  assert.deepEqual(all, []);
});

test("原生插件与预构建客户端使用同一包名", async () => {
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  assert.equal(pkg.name, "dsh-open-universe");
  assert.ok(
    readFileSync(pkg.dsh.bundle.patch, "utf8").includes(
      "name: '" + pkg.name + "'",
    ),
  );
  let loaded;
  runInNewContext(readFileSync(pkg.exports["./client"], "utf8"), {
    window: {
      __ModuleLoader__: {
        load: (entry) => {
          loaded = entry;
        },
      },
    },
  });
  assert.equal(loaded.id, pkg.name);
  for (const name of [
    "@deepseek-ai/dsh-client-ui-sidebar-right",
    "@deepseek-ai/dsh-client-ui-sidebar",
    "@deepseek-ai/dsh-client-ui-layout",
    "@deepseek-ai/dsh-api-remotes",
  ])
    assert.ok(pkg.dsh.client.inject.includes(name), name);

  const plugin = loaded.factory(() => ({}));
  assert.equal(plugin.name, pkg.name);
  const injected = [],
    registered = [];
  plugin.apply({
    effect(fn) {
      fn();
      return () => {};
    },
    sidebarRightTabs: {
      register(definition) {
        registered.push(["sidebarRightTabs", definition.kind, definition.id]);
        return () => {};
      },
    },
    slots: {
      inject(name, fn) {
        injected.push(name);
        return fn();
      },
      register(options) {
        registered.push([
          options.name,
          options.key ?? options.id,
          options.order,
        ]);
        return () => {};
      },
    },
  });
  assert.deepEqual(injected, [
    "sidebar.right.pane.tab",
    "main",
    "sidebar.panellist",
  ]);
  assert.ok(
    registered.some(
      ([name, value]) =>
        name === "sidebarRightTabs" && value === "open-universe",
    ),
  );
  assert.ok(
    registered.some(
      ([name, value]) =>
        name === "sidebar.right.pane.tab" && value === pkg.name,
    ),
  );
  assert.ok(
    registered.some(
      ([name, value]) => name === "main" && value === "open-universe",
    ),
  );
  assert.ok(
    registered.some(
      ([name, value, order]) =>
        name === "sidebar.panellist" &&
        value === "open-universe" &&
        order === 20,
    ),
  );
});

test("用户名支持中英文，空白与 admin 回落为隐藏默认值", () => {
  assert.equal(normalizeName(""), "");
  assert.equal(normalizeName("   "), "");
  assert.equal(normalizeName("admin"), "");
  assert.equal(normalizeName("  ADMIN  "), "");
  assert.equal(normalizeName("小明"), "小明");
  assert.equal(normalizeName("  Alice   Wang "), "Alice Wang");
  assert.equal(
    normalizeName("a".repeat(MAX_NAME_LENGTH + 8)).length,
    MAX_NAME_LENGTH,
  );
});

test("DSH 账号信息只提取显示名与 ID", () => {
  assert.equal(accountText(null), "");
  assert.equal(accountSuggestion(null), "");
  assert.equal(accountText({ name: "小明", id: "10086" }), "小明 · ID 10086");
  assert.equal(accountSuggestion({ name: "小明", id: "10086" }), "小明");
  assert.equal(accountText({ name: null, id: "10086" }), "ID 10086");
  assert.equal(accountSuggestion({ name: null, id: "10086" }), "10086");
});

test("DSH 插件本地化元数据与 README 详情路径有效", async () => {
  const { readFileSync, existsSync } = await import("node:fs");
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  assert.equal(pkg.exports["./locale/*.json"], "./locale/*.json");
  assert.ok(pkg.files.includes("locale/*.json"));
  const { execFileSync } = await import("node:child_process");
  const [pack] = JSON.parse(
    execFileSync("npm", ["pack", "--ignore-scripts", "--dry-run", "--json"], {
      encoding: "utf8",
    }),
  );
  const files = new Set(pack.files.map((f) => f.path));
  assert.ok(pack.size < 8_000_000, "Compressed plugin exceeds 8 MB");
  const shots = JSON.parse(readFileSync("screenshots.json", "utf8"));
  assert.equal(shots.length, 8);
  for (const path of shots) assert.ok(files.has(path), path);
  for (const file of ["README.md", "README.en.md"]) {
    for (const [, path] of readFileSync(file, "utf8").matchAll(
      /(?:src="|\()((?:docs|assets)\/[^")]+)/g,
    ))
      assert.ok(files.has(path), path);
  }
  for (const lang of ["en", "zh"]) {
    const meta = JSON.parse(readFileSync(`locale/${lang}.json`, "utf8")).meta;
    assert.ok(meta.title && meta.description && meta.detail);
    assert.ok(existsSync(meta.detail), meta.detail);
  }
});

test("用户名可以持久化并在下次读取，默认用户会清空记录", () => {
  const data = new Map();
  const prior = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, String(value)),
      removeItem: (key) => data.delete(key),
    },
  });
  try {
    storeName(" 小明 ");
    assert.equal(readStoredName(), "小明");
    assert.equal(data.get(USER_STORAGE_KEY), "小明");
    storeName("admin");
    assert.equal(readStoredName(), "");
    assert.equal(data.has(USER_STORAGE_KEY), false);
  } finally {
    if (prior) Object.defineProperty(globalThis, "localStorage", prior);
    else delete globalThis.localStorage;
  }
});

import { stableReleases } from "./scripts/publish-index.mjs";
test("索引只列出已发布正式版并按语义版本排序", () => {
  const release = (tag_name, extra) => ({
    tag_name,
    published_at: "2026-12-18T00:00:00Z",
    ...extra,
  });
  assert.deepEqual(
    stableReleases([
      release("v0.1.9"),
      release("v0.1.10"),
      release("main"),
      release("v0.2.0-beta.1"),
      release("v1.0.0", { draft: true }),
      release("v2.0.0", { prerelease: true }),
      release("v3.0.0", { published_at: null }),
    ]).map((r) => r.tag_name),
    ["v0.1.10", "v0.1.9"],
  );
});

test("日轨包含闰日与年末空白，柱高源数据和总量相符", () => {
  const row = (month, day, tokens) => ({
    time: new Date(2028, month - 1, day, 23).getTime(),
    tokens,
    model: "A",
  });
  const s = report([row(2, 29, 120), row(2, 29, 30), row(3, 1, 20)], 2028);
  assert.equal(s.calendar.length, 366);
  assert.deepEqual(s.calendar[59], {
    index: 59,
    label: "2月29日",
    tokens: 150,
  });
  assert.equal(s.calendar[60].tokens, 20);
  assert.deepEqual(s.calendar[365], {
    index: 365,
    label: "12月31日",
    tokens: 0,
  });
  assert.equal(
    s.calendar.reduce((n, d) => n + d.tokens, 0),
    s.total,
  );
  assert.equal(s.days, 2);
  assert.deepEqual(s.peak, ["2月29日", 150]);
});
test("年度成就根据模型偏好、时段和活跃日变化", () => {
  const rows = Array.from({ length: 30 }, (_, i) => ({
    time: new Date(2026, 0, i + 1, 8).getTime(),
    tokens: 5,
    model: i % 2 ? "A" : "B",
  }));
  const r = report(rows, 2026);
  assert.equal(r.calendar.length, 365);
  assert.deepEqual(r.cards.map((c) => c.id).sort(), ["D03", "M03", "T03"]);
  assert.deepEqual(
    report(rows.slice(0, 1), 2026)
      .cards.map((c) => c.id)
      .sort(),
    ["D01", "M01", "T03"],
  );
});

import { makeFlight } from "./src/space/flight.js";
import { Group, PerspectiveCamera, Vector2 } from "three";

test("retargeting a flight preserves momentum and leaves each system in place", () => {
  const camera = new PerspectiveCamera(38, 0.46, 0.035, 400);
  const systems = [0, 1, 2].map(() => ({ root: new Group() }));
  const flight = makeFlight(camera, systems);
  flight.layout();
  const fixed = systems.map((w) => w.root.position.clone());
  flight.atlas(new Vector2());
  flight.steer(null, 1 / 60);
  camera.position.set(0, 9, 22);
  flight.fly(1.52);
  for (let i = 0; i < 24; i++) flight.steer(systems[0], 1 / 60);
  const prev = flight.view.position.clone();
  flight.steer(systems[0], 1 / 60);
  const here = flight.view.position.clone();
  flight.fly(1.52);
  flight.steer(systems[1], 1 / 60);
  const next = flight.view.position.clone();
  assert.ok(next.sub(here).distanceTo(here.clone().sub(prev)) < 0.3);
  for (let i = 0; i < 130; i++) flight.steer(systems[1], 1 / 60);
  assert.ok(
    flight.view.position.distanceTo(
      camera.position
        .clone()
        .multiplyScalar(systems[1].root.scale.x)
        .add(fixed[1]),
    ) < 0.001,
  );
  systems.forEach((w, i) => assert.ok(w.root.position.equals(fixed[i])));
});

import { measures } from "./src/space/measure.js";
test("用量星图按所选年份的 Token 数换算四个尺度", () => {
  assert.deepEqual(
    measures(51900000).map((item) => item.title.split(" ")[0]),
    ["6.3", "5,775", "2", "371"],
  );
  assert.notEqual(measures(1)[0].title, measures(0)[0].title);
});

import { catalog } from "./src/achievements.js";

const sample = (day, hour = 8, tokens = 1, model = "A") => ({
  time: new Date(2026, 0, day + 1, hour).getTime(),
  tokens,
  model,
});
const seriesCard = (rows, s) =>
  report(rows, 2026).cards.find((c) => c.id.startsWith(s));

test("24 张卡逐一命中，含未舍入的临界值、按日去重、季度和空档", () => {
  const hit = new Set();
  const check = (rows, id) => {
    const c = seriesCard(rows, id[0]);
    assert.equal(c.id, id);
    assert.doesNotMatch(c.detail, /undefined|NaN|[{}]/);
    hit.add(id);
  };
  [
    [100],
    [80, 20],
    [799, 201],
    [80, 10, 10],
    [60, 20, 20],
    [40, 30, 30],
    [34, 33, 33],
    [20, 20, 20, 20, 10, 10],
  ].forEach((weights, i) =>
    check(
      weights.map((w, j) => sample(0, 8, w, String(j))),
      "M0" + (i + 1),
    ),
  );
  for (let i = 0; i < 8; i++) check([sample(0, i * 3 + 2)], "T0" + (i + 1));
  const seq = (n, step = 1, base = 0) =>
    Array.from({ length: n }, (_, i) => base + i * step);
  const sets = [
    seq(29),
    seq(150),
    seq(30),
    seq(35, 7, 2),
    [...seq(15), ...seq(15, 1, 100)],
    seq(40, 1, 70),
    seq(48, 7, 4),
    seq(35, 7, 4),
  ];
  sets.forEach((days, i) =>
    check(
      days.flatMap((d) => [sample(d), sample(d)]),
      "D0" + (i + 1),
    ),
  );
  assert.equal(hit.size, 24);
  assert.equal(Object.keys(catalog).length, 24);
  assert.match(
    seriesCard(
      sets[4].map((d) => sample(d)),
      "D",
    ).detail,
    /85 天/,
  );
  const tied = [sample(1, 11), sample(2, 2), sample(3, 1)];
  assert.match(seriesCard(tied, "T").detail, /1 点.*67%/);
});

test("相同数据重排后完全复现，六种顺序均可出现且只给末张闪卡", () => {
  const orders = new Set();
  for (let n = 1; n <= 120; n++) {
    const rows = [
      sample(3, 10, n, "A"),
      sample(2, 2, n, "B"),
      sample(1, 2, n, "A"),
    ];
    const { cards } = report(rows, 2026, time + n);
    assert.deepEqual(report(rows.reverse(), 2026, time + n).cards, cards);
    assert.deepEqual(
      cards.map((c) => c.foil),
      [false, false, true],
    );
    orders.add(cards.map((c) => c.id[0]).join(""));
  }
  assert.deepEqual([...orders].sort(), [
    "DMT",
    "DTM",
    "MDT",
    "MTD",
    "TDM",
    "TMD",
  ]);
});

test("追加用量可改变卡名，不能重抽年度闪卡系列", () => {
  const order = (s) => s.cards.map((c) => c.id[0]).join("");
  const initial = [sample(1, 8)];
  const updated = [
    ...initial,
    ...Array.from({ length: 160 }, (_, i) =>
      sample(i + 2, 19, 2, i % 2 ? "A" : "B"),
    ),
  ];
  const genesis = Date.UTC(2025, 2, 1);
  const before = report(initial, 2026, genesis),
    after = report(updated, 2026, genesis);
  assert.equal(order(before), order(after));
  assert.equal(
    order(before),
    order(report([...updated].reverse(), 2026, genesis)),
  );
  assert.notEqual(before.cards[2].id, after.cards[2].id);
  assert.deepEqual(
    report(initial, 2026).cards,
    report(initial, 2026, initial[0].time).cards,
  );
});

import { packOrder } from "./src/achievements.js";
import { createHash } from "node:crypto";
test("Genesis 跨年跨页，忽略系统事件、无效时间及隐藏会话，允许无用量消息", async () => {
  const genesis = Date.UTC(2025, 9, 1);
  const api = {
    list: () => ({
      ok: true,
      value: {
        items: [
          { sessionId: 1 },
          { sessionId: 2 },
          { sessionId: 3, origin: "side" },
        ],
      },
    }),
    async *follow({ address }) {
      yield {
        type: "snapshot",
        cursor: 4,
        hasMore: address.sessionId === 2,
        records: [
          {
            event:
              address.sessionId === 1
                ? msg
                : {
                    seq: 4,
                    type: "assistant/message",
                    time: address.sessionId === 3 ? 1 : genesis + 1,
                    data: {},
                  },
          },
        ],
      };
    },
    page: () => ({
      ok: true,
      value: {
        hasMore: false,
        records: [
          { type: "system/message", time: 1 },
          { type: "user/message", time: 0 },
          { type: "user/message", time: genesis },
        ].map((event) => ({ event })),
      },
    }),
  };
  const data = await load(api, new AbortController().signal, () => {});
  assert.equal(data.genesis, genesis);
  assert.equal(data.all.length, 1);
  assert.equal(
    report(data.all, 2026, data.genesis)
      .cards.map((c) => c.id[0])
      .join(""),
    packOrder(2026, genesis),
  );
});
test("年度排列符合固定盐 SHA-256 规则，包括跳过有偏字节", () => {
  for (const year of [2026, 2027]) {
    for (let t = 1700000000000; t < 1700000001000; t++) {
      const digest = createHash("sha256")
        .update("dsh-universe-foil-v1:" + year + ":" + t)
        .digest();
      assert.equal(
        packOrder(year, t),
        ["MTD", "MDT", "TMD", "TDM", "DMT", "DTM"][
          digest.find((b) => b < 252) % 6
        ],
      );
    }
  }
});

import { makeAtlas } from "./src/space/worlds.js";

test("full-detail flights never substitute atlas spheres, even on retarget", () => {
  const scene = new Group();
  const systems = [0, 1, 2].map(() => ({ root: new Group(), satellites: [] }));
  const views = makeAtlas(scene, systems);
  assert.equal(scene.children.length, 0);
  for (const target of [-1, 0, 2, 1, -1]) {
    for (const progress of [0, 0.1, 0.38, 0.4, 1]) {
      views.forEach((show, i) => {
        const hidden = target === 1 && i !== target && progress >= 0.65;
        show(true, i === target && progress > 0.38, progress, hidden ? 0 : 1);
        assert.equal(systems[i].root.visible, !hidden);
      });
    }
  }
});

import { modelBelt, modelOrbits } from "./src/space/shared.js";

test("model rings and satellites clear adjacent orbits even at conjunction", () => {
  const [first, second, third] = modelOrbits;
  // Satellite panels extend to 1.67, outer ring dust to 1.702 local units.
  assert.ok(second - 0.71 * 1.67 > 1.34);
  assert.ok(first - second > (0.95 + 0.71) * 1.67);
  assert.ok(third - first > 0.95 * 1.67 + 0.85 * 1.702);
  assert.ok(third + 0.85 * 1.702 < modelBelt - 1.32);
});

test("a level flight to a subsystem does not climb mid-flight", () => {
  const camera = new PerspectiveCamera(38, 1.6, 0.035, 400);
  const system = { root: new Group() };
  const flight = makeFlight(camera, [system]);
  camera.position.set(0, 8, 80);
  flight.steer(null, 1 / 60);
  camera.position.z = 20;
  flight.fly(1.52);
  for (let i = 0; i < 100; i++) {
    flight.steer(system, 1 / 60);
    assert.equal(flight.view.position.y, 8);
  }
});

test("host cutoff, aggregate cache, forced scans and recovery", async () => {
  const { snapshot } = await import("./src/cache.js");
  const cutoff = Date.parse("2026-12-19T06:00:00+08:00");
  const scope = { installation: "test", zone: "Asia/Shanghai", cutoff };
  const storage = new Map();
  const prior = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k) => storage.get(k),
      setItem: (k, v) => storage.set(k, v),
    },
  });
  let scans = 0,
    fail = false,
    empty = false;
  const api = {
    list: async () => {
      scans++;
      return {
        ok: true,
        value: { items: empty ? [] : [{ sessionId: "secret-session" }] },
      };
    },
    async *follow() {
      if (fail) throw Error("offline");
      yield {
        type: "snapshot",
        records: [
          { event: context },
          ...[-1, 0, 1].map((offset, i) => ({
            event: {
              ...msg,
              seq: i + 1,
              time: cutoff + offset,
              data: {
                ...msg.data,
                message: { id: "secret-message", text: "private" },
              },
            },
          })),
        ],
      };
    },
  };
  const run = (force = false) =>
    snapshot(
      api,
      new AbortController().signal,
      () => {},
      force,
      async () => scope,
    );
  try {
    const first = await run();
    assert.equal(first.stats.total, 10);
    assert.equal(first.stats.hour, 5);
    assert.equal(first.stats.peak[0], "12月19日");
    const [key, body] = [...storage][0];
    assert.doesNotMatch(body, /secret-session|secret-message|private/);
    assert.deepEqual((await run()).stats, first.stats);
    assert.equal(scans, 1);
    fail = true;
    assert.equal((await run(true)).failed, 1);
    assert.equal((await run()).hit, true);
    assert.equal(scans, 2);
    fail = false;
    storage.set(
      key,
      body.replace("SOLUS", "broken").replace('"checksum":"', '"checksum":"0'),
    );
    await run();
    assert.equal(scans, 3);
    scope.installation = "fresh";
    await run();
    assert.equal(scans, 4);
    empty = true;
    await run(true);
    assert.equal((await run()).stats, null);
    assert.equal(scans, 5);
    storage.clear();
    await run();
    assert.equal(scans, 6);
  } finally {
    if (prior) Object.defineProperty(globalThis, "localStorage", prior);
    else delete globalThis.localStorage;
  }
});

test("host scan limits concurrency, closes observations and preserves list order", async () => {
  const { scan } = await import("./src/host-scan.js");
  const items = Array.from({ length: 310 }, (_, sessionId) => ({ sessionId }));
  items.push({ blank: true }, { origin: "subagent" }, { origin: "side" });
  let active = 0,
    peak = 0,
    closed = 0;
  const progress = [];
  const result = await scan(
    { list: async () => ({ items }) },
    {
      async observeSession(id, { projectionMode }) {
        assert.equal(projectionMode, "none");
        assert.ok(id < 310);
        peak = Math.max(peak, ++active);
        if (id < 3) await new Promise((r) => setImmediate(r));
        return {
          header: { id, cwd: "/" },
          events: [
            { ...context, data: { model: "m" + id } },
            msg,
            { ...msg, seq: 2, time: time + 10 },
          ],
          [Symbol.dispose]() {
            closed++;
            active--;
          },
        };
      },
    },
    new AbortController().signal,
    (i) => progress.push(i),
    { cutoff: time + 10, zone: "Asia/Shanghai" },
  );
  assert.equal(peak, 3);
  assert.equal(closed, 310);
  assert.equal(result.failed, 0);
  assert.deepEqual(result.stats.top, [["m309", 10]]);
  assert.deepEqual(
    progress,
    Array.from({ length: 310 }, (_, i) => i + 1),
  );
});

test("host API denies non-owners and does not read their sessions", async () => {
  const { apply } = await import("./index.js");
  const routes = {};
  apply({
    effect: (fn) => fn(),
    webServer: {
      register: (r) => {
        routes[r.path] = r;
      },
    },
    connection: {},
    get() {
      throw Error("should not access sessions");
    },
  });
  const scan = routes["/dsh-open-universe/scan"];
  assert.equal(scan.auth, "required");
  for (const peer of [undefined, { principal: { kind: "guest" } }]) {
    const res = { end() {}, setHeader() {} };
    await scan.handler(
      { method: "POST", headers: { "x-universe-scan": "1" } },
      res,
      peer,
    );
    assert.equal(res.statusCode, 403);
  }
});

test("host cache survives signature changes and upgrades, but not a fresh install", async (t) => {
  const { snapshot } = await import("./src/cache.js");
  const old = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const storage = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k) => storage.get(k),
      setItem: (k, v) => storage.set(k, v),
      removeItem: (k) => storage.delete(k),
    },
  });
  t.after(() => {
    if (old) Object.defineProperty(globalThis, "localStorage", old);
    else delete globalThis.localStorage;
  });
  const meta = {
    installation: "owner",
    instance: "a",
    version: "1",
    native: true,
    cutoff: time + 10,
    zone: "Asia/Shanghai",
  };
  const stats = report(
    [{ time, model: "星", tokens: 5 }],
    2026,
    time,
    meta.zone,
  );
  let scans = 0;
  t.mock.method(globalThis, "fetch", async () => {
    scans++;
    const bytes = new TextEncoder().encode(
      JSON.stringify({ done: 1, total: 1 }) +
        "\n" +
        JSON.stringify({ result: { stats, failed: 0 } }) +
        "\n",
    );
    return new Response(
      new ReadableStream({
        start(c) {
          for (const b of bytes) c.enqueue(Uint8Array.of(b));
          c.close();
        },
      }),
    );
  });
  const run = () =>
    snapshot(
      null,
      new AbortController().signal,
      () => {},
      false,
      async () => meta,
    );
  assert.deepEqual((await run()).stats, stats);
  storeName("新署名");
  assert.equal((await run()).hit, true);
  Object.assign(meta, { version: "2", instance: "b" });
  assert.equal((await run()).hit, true);
  assert.equal(scans, 1);
  meta.instance = "c";
  await run();
  assert.equal(scans, 2);
});

test("planet appearance follows the foil origin, not usage or model rank", () => {
  const genesis = Date.UTC(2026, 0, 1);
  const rows = [sample(1), sample(2)];
  const { visualSeed } = report(rows, 2026, genesis);
  assert.ok(Number.isInteger(visualSeed));
  assert.equal(
    report([...rows, sample(3, 10, 100, "B")], 2026, genesis).visualSeed,
    visualSeed,
  );
  assert.notEqual(report(rows, 2026, genesis + 1).visualSeed, visualSeed);
  const sequence = (key) => Array.from({ length: 6 }, stream(visualSeed, key));
  assert.deepEqual(sequence("model:A"), sequence("model:A"));
  assert.notDeepEqual(sequence("model:A"), sequence("model:B"));
  assert.notDeepEqual(sequence("usage:0"), sequence("usage:1"));
});

test("flag labels handle model paths and private aliases", () => {
  assert.equal(flagText("openrouter/anthropic/claude-sonnet"), "CL");
  assert.equal(flagText("deepseek-v4-flash"), "DS");
  assert.equal(flagText("custom/星河-7"), "星河");
  assert.equal(flagText("///"), "?");
});

test("独立会话无消息 ID 时保留相同时间、序号和用量的记录", async () => {
  const { collectSessions } = await import("./src/data.js");
  const result = await collectSessions(
    [{ sessionId: "one" }, { sessionId: "two" }],
    new AbortController().signal,
    () => {},
    async (model) => ({
      genesis: time,
      usage: extract([
        { ...context, data: { model } },
        { ...msg, data: { usage: msg.data.usage } },
        compact,
      ]),
    }),
  );
  assert.equal(result.all.length, 4);
  assert.equal(report(result.all, 2026).total, 34);
});
test("并列时以日期、小时和首次使用时间排序，输入顺序无关", () => {
  const rows = [
    { time: Date.UTC(2026, 9, 1, 10), model: "A", tokens: 10 },
    { time: Date.UTC(2026, 1, 1, 2), model: "Z", tokens: 10 },
  ];
  for (const order of [rows, rows.slice().reverse()]) {
    const r = report(order, 2026, null, "UTC");
    assert.deepEqual(r.peak, ["2月1日", 10]);
    assert.equal(r.hour, 2);
    assert.equal(r.top[0][0], "Z");
  }
});
test("宿主重试只读失败或新增会话，排除已删除会话，不传回事件明细", async () => {
  const { apply } = await import("./index.js");
  const routes = {},
    reads = [],
    disposed = [];
  let ids = [1, 2, 3],
    fail = true;
  apply({
    effect: (fn) => disposed.push(fn()),
    webServer: {
      register: (r) => {
        routes[r.path] = r;
      },
    },
    connection: {},
    get: (name) =>
      name === "sessionController"
        ? { list: () => ({ items: ids.map((sessionId) => ({ sessionId })) }) }
        : {
            observeSession(id) {
              reads.push(id);
              if (id === 2 && fail) throw Error();
              return {
                header: { id, cwd: "/" },
                events: [
                  context,
                  {
                    ...msg,
                    data: {
                      usage: { totalTokens: id },
                      message: { id: "private-" + id },
                    },
                  },
                ],
                [Symbol.dispose]() {},
              };
            },
          },
  });
  async function run(retry) {
    let output = "";
    await routes["/dsh-open-universe/scan"].handler(
      {
        method: "POST",
        headers: { "x-universe-scan": "1", "x-universe-retry": retry },
      },
      {
        setHeader() {},
        once() {},
        write(s) {
          output += s;
        },
        end() {},
      },
      { principal: { kind: "owner" } },
    );
    assert.doesNotMatch(output, /private-|resume/);
    return JSON.parse(output.trim().split("\n").at(-1)).result;
  }
  const first = await run();
  assert.equal(first.failed, 1);
  assert.ok(first.retryId);
  ids = [2, 3, 4];
  fail = false;
  const second = await run(first.retryId);
  assert.deepEqual(reads, [1, 2, 3, 2, 4]);
  assert.equal(second.stats.total, 9);
  assert.equal(second.sessions, 3);
  await run(first.retryId);
  assert.deepEqual(reads.slice(5), [2, 3, 4]);
  for (const fn of disposed) fn?.();
});

test("缓存保存来源信息，已确认身份的中断扫描可恢复，未确认身份不读取报告", async (t) => {
  const { snapshot } = await import("./src/cache.js");
  const old = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const storage = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k) => storage.get(k),
      setItem: (k, v) => storage.set(k, v),
      removeItem: (k) => storage.delete(k),
    },
  });
  t.after(() => {
    if (old) Object.defineProperty(globalThis, "localStorage", old);
    else delete globalThis.localStorage;
  });
  const meta = {
    installation: "owner",
    zone: "UTC",
    cutoff: Date.UTC(2026, 11, 19, 6),
  };
  const api = {
    list: () => ({ ok: true, value: { items: [{ sessionId: "one" }] } }),
    async *follow() {
      yield {
        type: "snapshot",
        records: [{ event: { ...msg, time: Date.UTC(2026, 1, 1) } }],
      };
    },
  };
  const run = (force = false, clock = () => meta) =>
    snapshot(api, new AbortController().signal, () => {}, force, clock);
  const fresh = await run();
  assert.equal(fresh.sessions, 1);
  assert.ok(fresh.scannedAt > 0);
  api.list = () => {
    throw Error("offline");
  };
  const failed = await run(true);
  assert.equal(failed.interrupted, true);
  assert.equal(failed.previous.scannedAt, fresh.scannedAt);
  await assert.rejects(
    run(false, () => {
      throw Error("identity unknown");
    }),
    /identity unknown/,
  );
  failed.previous.clear();
  await assert.rejects(run(), /offline/);
});

test("帧率预算适配高刷新屏，恢复显示后立即渲染，慢帧持续才降低分辨率", async () => {
  const { frameBudget } = await import("./src/frame-budget.js");
  for (const hz of [60, 90, 120, 144]) {
    for (const fps of [15, 24, 30, 60]) {
      const budget = frameBudget();
      let frames = 0;
      for (let i = 0; i < hz * 2; i++)
        if (budget.due((i * 1000) / hz, fps)) frames++;
      assert.equal(frames, fps * 2);
      assert.equal(budget.scale, 1);
      budget.reset();
      assert.ok(budget.due(2000, fps));
    }
  }
  const budget = frameBudget();
  for (let i = 0; i < 100; i++) budget.due(i * 60, 15);
  assert.equal(budget.scale, 1);
  for (let i = 100; i < 200; i++) budget.due(i * 60, 60);
  assert.equal(budget.scale, 0.7);
  for (let i = 0; i < 1000; i++) budget.due(12000 + i * 16, 60);
  assert.equal(budget.scale, 1);
});
