import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { chromium } from "playwright";
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    import {mount} from "./src/story.js";
    import {snapshot} from "./src/cache.js";
    const api={
      list(){return {ok:true,value:{items:[1,2,3].map(sessionId=>({sessionId}))}}},
      async *follow({address:{sessionId}}){
        window.reads.push(sessionId);
        if(window.fail && sessionId===2) throw Error("fixture");
        yield {type:"snapshot",records:[
          {event:{type:"request/context",seq:1,data:{model:"Model "+sessionId}}},
          {event:{type:"assistant/message",seq:2,time:Date.UTC(2026,2,sessionId),data:{usage:{totalTokens:sessionId*12345}}}}
        ]};
      }
    };
    window.reads=[];
    const clock=()=>({installation:"test",zone:"UTC",cutoff:Date.UTC(2026,11,19,6)});
    window.start=()=>{window.stopStory?.();window.stopStory=mount(document.querySelector("#host"),(signal,progress,force)=>snapshot(api,signal,progress,force,clock))};
    window.start();
  `,
  },
  bundle: true,
  write: false,
  loader: {
    ".css": "text",
    ".webp": "dataurl",
    ".woff2": "dataurl",
    ".mp3": "binary",
  },
});
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 820, height: 640 } });
  const errors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" && msg.text().includes("Universe"))
      errors.push(msg.text());
  });
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  await page.route("http://test.local/**", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<style>body{margin:0}#host{position:relative;width:100vw;height:100vh}</style><div id="host"></div>',
    }),
  );
  await page.goto("http://test.local/");
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const loc = (q) => page.locator(q);
  const wait = async (q) =>
    loc(q).waitFor({ state: "visible", timeout: 45000 });
  const key = (label) => page.getByRole("button", { name: label, exact: true });
  const reads = () => page.evaluate(() => window.reads);
  await loc("#login-input").fill("Nova");
  await loc("#login-input").press("Enter");
  await wait("#enter");
  assert.deepEqual(await reads(), [1, 2, 3]);
  console.log("Login and first scan OK");
  await loc("#rescan").click();
  await key("BACK").click();
  await wait("#enter");
  await loc("#edit-user").click();
  await loc("#login-input").fill("Vega");
  await loc("#login-input").press("Enter");
  await wait("#enter");
  await page.evaluate(() => window.start());
  await wait("#enter");
  assert.equal(
    await page.evaluate(() => localStorage.getItem("dsh-open-universe:user")),
    "Vega",
  );
  assert.deepEqual(await reads(), [1, 2, 3]);
  console.log("Cache and rename OK");
  await page.evaluate(() => (window.fail = true));
  await loc("#rescan").click();
  await key("RESCAN").click();
  await key("LAST REPORT").click();
  await wait("#enter");
  await loc("#rescan").click();
  await key("RESCAN").click();
  await page.evaluate(() => (window.fail = false));
  await key("RETRY FAILED").click();
  await wait("#enter");
  assert.deepEqual(await reads(), [1, 2, 3, 1, 2, 3, 1, 2, 3, 2]);
  console.log("Recovery OK");
  await loc("#enter").click();
  await wait('main[data-scene="map"]');
  await loc('#hops [data-scene="year"]').click();
  await key("查看峰值日 →").click();
  await key("返回星图 →").click();
  await key("返回观测台 →").click();
  await wait("#enter");
  await loc("#enter").click();
  await wait("#hint button");
  await page.waitForTimeout(3000);
  await page.mouse.click(22, 320);
  await page.waitForTimeout(700);
  assert.match(await loc("#hint").textContent(), /撕开/);
  await page.mouse.move(410, 250);
  await page.mouse.down();
  await page.mouse.move(455, 260);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.mouse.up();
  assert.match(await loc("#hint").textContent(), /撕开/);
  await page.mouse.move(410, 395);
  await page.mouse.down();
  await page.mouse.move(600, 300, { steps: 5 });
  await page.mouse.up();
  await key("保存单卡").waitFor();
  await key("下一张 →").click();
  await key("下一张 →").click();
  await key("查看收藏 →").click();
  await key("年度星图 →").click();
  await wait(".layouts");
  assert.equal(await loc(".layouts button").count(), 2);
  for (const [index, b] of (await loc(".layouts button").all()).entries()) {
    await b.click();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      loc("#go").click(),
    ]);
    assert.match(download.suggestedFilename(), /2026.*png$/);
    const png = await readFile(await download.path());
    assert.deepEqual(
      [png.readUInt32BE(16), png.readUInt32BE(20)],
      index ? [1350, 2400] : [2400, 1350],
    );
  }
  console.log("Pack and poster OK");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => window.start());
  await key("重新扫描").click();
  await page.evaluate(() => (window.fail = true));
  await key("RESCAN").click();
  await key("CONTINUE").click();
  await loc("nav button")
    .last()
    .evaluate((el) => el.click());
  await loc("#next").click();
  await key("取消").click();
  await loc("#next").click();
  await Promise.all([page.waitForEvent("download"), key("仍然保存").click()]);
  await page.evaluate(() => {
    window.fail = false;
    window.start();
  });
  await key("重新扫描").click();
  await key("CLEAR").click();
  await key("DELETE").click();
  assert.equal(
    await page.evaluate(() =>
      localStorage.getItem("dsh-open-universe:report:test"),
    ),
    null,
  );
  await key("SCAN").click();
  await key("重新扫描").waitFor();
  await page.evaluate(() => window.stopStory());
  assert.deepEqual(errors, []);
  console.log("Flat mode and clear OK");
} finally {
  await browser.close();
}
