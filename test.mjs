import { test } from "node:test";
import assert from "node:assert/strict";
import { load, report, extract } from "./src/data.js";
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

test("原生插件与预构建客户端使用同一包名", async () => {
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  assert.equal(pkg.name, "dsh-open-universe");
  assert.ok(readFileSync(pkg.dsh.bundle.patch, "utf8").includes("name: '" + pkg.name + "'"));
  let loaded;
  runInNewContext(readFileSync(pkg.exports["./client"], "utf8"), {
    window: { __ModuleLoader__: { load: (entry) => { loaded = entry; } } },
  });
  assert.equal(loaded.id, pkg.name);
  assert.equal(loaded.factory(() => ({})).name, pkg.name);
});

import { stableReleases } from "./scripts/publish-index.mjs";
test("索引只列出已发布正式版并按语义版本排序", () => {
  const release = (tag_name, extra) => ({ tag_name, published_at: "2026-12-18T00:00:00Z", ...extra });
  assert.deepEqual(stableReleases([
    release("v0.1.9"), release("v0.1.10"), release("main"), release("v0.2.0-beta.1"),
    release("v1.0.0", { draft: true }), release("v2.0.0", { prerelease: true }),
    release("v3.0.0", { published_at: null }),
  ]).map(r => r.tag_name), ["v0.1.10","v0.1.9"]);
});
