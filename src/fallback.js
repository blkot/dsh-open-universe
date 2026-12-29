import { mark } from "./mark.js";
import { images, loadArt, drawPrint } from "./card-art.js";
import { sky, art, fmt, analogies, poster } from "./art.js";
import { confirmRescan, recoverScan, confirmExport } from "./rescan.js";
import scanlines from "./space/scanlines.css";
import css from "./style.css";
import { openNameDialog } from "./name.js";
export function mount(host, fetchData, user = "", options = {}) {
  let currentUser = user;
  const root = host.shadowRoot || host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>${css}${scanlines}</style><main><canvas class="sky"></canvas><header><b>${mark}　DSH UNIVERSE</b><select hidden aria-label="统计年度"></select></header><section aria-live="polite"></section><footer><small></small><nav></nav><div class="actions"><button id="edit" hidden title="修改用户名" aria-label="修改用户名">修改</button><button id="back" aria-label="上一步">←</button><button id="next"></button></div></footer></main>`;
  const $ = (q) => root.querySelector(q),
    year = $("select"),
    section = $("section"),
    next = $("#next"),
    back = $("#back");
  const view = $("main");
  options.sound?.attach();
  function syncControls() {
    year.disabled = step !== 0 && !view.hasAttribute("data-debug");
  }
  $("header b").onclick = (e) => {
    if (e.shiftKey) {
      view.toggleAttribute("data-debug");
      syncControls();
    }
  };
  const editButton = $("#edit");
  editButton.onclick = () => {
    openNameDialog(view, {
      current: currentUser,
      account: options.account,
      accountPromise: options.accountPromise,
      onSave: (name) => {
        currentUser = name;
        options.onChange?.(name);
        render();
      },
    });
  };
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let controller,
    step = 0,
    variant = 0,
    s,
    scanInfo,
    unsaved,
    frame,
    failed,
    visible = true;
  function size(canvas) {
    const { width: w, height: h } = canvas.getBoundingClientRect(),
      d = Math.min(devicePixelRatio, 2);
    canvas.width = w * d;
    canvas.height = h * d;
    const c = canvas.getContext("2d");
    c.scale(d, d);
    return { c, w, h };
  }
  let scene,
    last = 0;
  function draw(t) {
    if (!scene) return;
    const { c, w, h } = scene;
    c.clearRect(0, 0, w, h);
    c.save();
    c.translate(w / 2, h / 2);
    const k = Math.min(w / 357, h / 278);
    c.scale(k, k);
    art(c, step, t / 1000);
    c.restore();
  }
  function tick(t) {
    if (!visible || !scene || motion.matches) return;
    if (t - last > 40) {
      draw(t);
      last = t;
    }
    frame = requestAnimationFrame(tick);
  }
  function resize() {
    cancelAnimationFrame(frame);
    const { c, w, h } = size($(".sky"));
    sky(c, w, h);
    scene = $(".scene") ? size($(".scene")) : null;
    draw(0);
    tick(performance.now());
  }
  const obs = new ResizeObserver(resize);
  obs.observe($("main"));
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    resize();
  });
  io.observe(host);
  motion.addEventListener("change", resize);
  function button(text, fn, parent) {
    const el = document.createElement("button");
    el.textContent = text;
    el.onclick = fn;
    parent.append(el);
    return el;
  }
  function page(title, sub) {
    section.innerHTML = "<h1></h1><p></p>";
    $("h1").textContent = title;
    $("p").textContent = sub;
  }
  function go(i) {
    step = i;
    options.sound?.chapter(
      ["intro", "models", "tokens", "year", "pack", "cards", "poster"][i],
    );
    view.dataset.scene = i === 0 ? "intro" : "chapter";
    syncControls();
    variant = 0;
    render();
  }
  function render() {
    const a = analogies(s.total)[variant];
    const titles = [
      currentUser ? currentUser + " 的年度宇宙" : "你的年度宇宙",
      "你的主星",
      "如果把 Token 换算成…",
      "你的时间轨迹",
      "年度成就卡包",
      "你的年度成就",
      "年度星图",
    ];
    const subs = [
      s.year + " 年，你和 " + s.top.length + " 个模型一起航行",
      s.top.length + " 个模型，按 Token 用量排列",
      a[2],
      "一天中，" + s.hour + " 点的用量记录最多",
      "根据模型偏好、活跃时段和频率生成",
      (currentUser ? "✦ " + currentUser + " · " : "") +
        "点击卡片，揭晓你的航行记录",
      (currentUser ? "✦ " + currentUser + " · " : "") +
        "保存图片，分享这一年的旅程",
    ];
    page(titles[step], subs[step]);
    if (step === 0)
      button(
        "重新扫描",
        () => confirmRescan(view, options.rescan, null, null, scanInfo),
        section,
      );
    const append = (tag, txt, cls = "") => {
      const el = document.createElement(tag);
      el.textContent = txt;
      el.className = cls;
      section.append(el);
      return el;
    };
    const flip = () => {
      let n = 0;
      for (const [i, { id, name, title, detail, foil }] of s.cards.entries()) {
        const el = button(
          "",
          () => {
            if (i !== n) return;
            options.sound?.cue(foil ? "foil" : "flip");
            const img = document.createElement("img");
            img.src = images[id];
            img.alt = title;
            el.querySelector("i").replaceWith(img);
            if (foil) el.classList.add("foil");
            if (el.nextElementSibling) el.nextElementSibling.disabled = false;
            el.classList.add("open");
            el.querySelector("strong").textContent =
              (foil ? "✦ 闪卡 · " : "") + name;
            el.querySelector("span").textContent = detail;
            if (++n === 3) next.textContent = "查看年度星图  →";
          },
          $(".cards"),
        );
        el.disabled = i !== 0;
        el.innerHTML =
          "<i>" +
          "✧" +
          "</i><div><strong>" +
          "0" +
          (i + 1) +
          " / 03" +
          "</strong><span>依次翻开</span></div>";
        if (currentUser) {
          const mark = document.createElement("em");
          mark.className = "owner";
          const owner = document.createElement("b");
          owner.textContent = "Owner";
          mark.append(owner, currentUser);
          el.querySelector("div").append(mark);
        }
      }
    };
    if (step <= 3) {
      append("canvas", "", "scene");
      const [name, n] = s.top[step === 1 ? variant : 0];
      const values = [
        fmt(s.total) + " tokens",
        name,
        Number(a[0].toPrecision(3)) + " " + a[1],
        s.days + " 个活跃日",
      ];
      append("strong", values[step], step === 1 ? "metric model" : "metric");
      append(
        "div",
        [
          s.total.toLocaleString() +
            " Token  ·  " +
            s.count.toLocaleString() +
            " 条用量记录",
          fmt(n) +
            " tokens  ·  占全年 " +
            Math.round((n / s.total) * 100) +
            "%",
          s.total.toLocaleString() + " tokens",
          s.peak[0] + " 达到峰值  ·  " + fmt(s.peak[1]) + " tokens",
        ][step],
        "detail",
      );
      if (step === 2 || (step === 1 && s.top.length > 1)) {
        const len = step === 1 ? s.top.length : 3;
        button(
          (step === 1 ? "切换模型" : "下一站") +
            "　" +
            (variant + 1) +
            " / " +
            len +
            "　→",
          () => {
            variant++;
            render();
          },
          section,
        ).hidden = variant >= len - 1;
      }
    } else if (step === 4) {
      const pack = button(
        "",
        () => {
          options.sound?.cue("tear");
          if (motion.matches) return go(5);
          pack.onanimationend = (e) => {
            if (e.animationName === "unseal" && pack.isConnected) go(5);
          };
          pack.classList.add("unseal");
        },
        section,
      );
      pack.className = "pack";
      pack.innerHTML =
        "<b>U N I V E R S E</b><i>✧</i><strong>" +
        s.year +
        "</strong><span>✦　3 张限定卡　✦</span>";
    } else if (step === 5) {
      append("div", "", "cards");
      flip();
    } else {
      const mount = document.createElement("div");
      section.append(mount);
      loadArt(s.cards)
        .then((art) => {
          if (!section.contains(mount)) return;
          const prints = art.map((img, i) => {
            const canvas = document.createElement("canvas");
            canvas.width = 960;
            canvas.height = 1440;
            drawPrint(
              s,
              currentUser,
              img,
              i,
              canvas.getContext("2d"),
              960,
              1440,
            );
            return canvas;
          });
          poster(s, currentUser, prints, mount);
          next.disabled = false;
        })
        .catch(() => {
          mount.textContent = "卡面加载失败，请返回重试。";
        });

      button("重新启程 ↻", () => go(0), section);
    }
    $("small").textContent = failed
      ? "有 " + failed + " 个会话读取失败，统计不完整"
      : unsaved
        ? "无法保存本机缓存"
        : "";
    $("nav").replaceChildren();
    titles.forEach((title, i) => {
      const b = button("", () => go(i), $("nav"));
      b.title = title;
      b.setAttribute("aria-label", title);
      b.className = i === step ? "current" : "";
    });
    back.hidden = !step;
    back.onclick = () => go(step - 1);
    editButton.hidden = step !== 0;
    next.disabled = step === 6;
    next.textContent = [
      "开始探索  →",
      "看看用量  →",
      "查看时间轨迹  →",
      "领取年度卡包  →",
      "拆开卡包  ✦",
      "翻开下一张",
      "保存分享图  ↓",
    ][step];
    next.onclick = () => {
      if (step === 5 && $(".cards button:not(.open)")) {
        $(".cards button:not(.open)").click();
        return;
      }
      if (step === 4) return $(".pack").click();
      if (step !== 6) return go(step + 1);
      confirmExport(view, failed, () => {
        const link = document.createElement("a");
        link.href = $(".poster").toDataURL();
        link.download = "DSH-Universe-" + s.year + ".png";
        link.click();
      });
    };
    resize();
  }
  function select() {
    if (s) return go(0);
    cancelAnimationFrame(frame);
    scene = null;
    $("nav").replaceChildren();
    back.hidden = true;
    page(year.value + " 年暂无记录", "有模型用量后，再来探索你的宇宙。");
    next.textContent = "重新读取";
    next.onclick = () =>
      confirmRescan(view, options.rescan, null, null, scanInfo);
  }
  year.onchange = select;
  async function start() {
    controller?.abort();
    controller = new AbortController();
    const { signal } = controller;
    next.disabled = true;
    next.textContent = "正在读取…";
    back.hidden = true;
    page("正在绘制星图", "读取 DSH 可见会话的用量记录");
    try {
      const data = await fetchData(signal, (i, n) => {
        $("p").textContent = "已读取 " + i + " / " + n + " 个会话";
      });
      if (signal.aborted) return;
      if (data.hit) {
        $("p").textContent = "正在验证本机星图缓存…";
        await new Promise((resolve) => setTimeout(resolve, 2000));
        if (signal.aborted) return;
      }
      if (data.failed) return recoverScan(view, data, options.retry, accept);
      accept(data);
      function accept(data) {
        scanInfo = { ...data, retry: undefined, previous: undefined };
        s = data.stats;
        failed = data.failed;
        unsaved = data.unsaved;
        if (failed && !s) throw Error();
        year.replaceChildren(new Option(2026, 2026));
        next.disabled = false;
        select();
      }
    } catch {
      if (signal.aborted) return;
      page("暂时无法读取用量", "请检查 DSH 会话连接后重试。");
      next.disabled = false;
      next.textContent = "重试";
      next.onclick = start;
    }
  }
  start();
  return () => {
    controller.abort();
    obs.disconnect();
    io.disconnect();
    motion.removeEventListener("change", resize);
    cancelAnimationFrame(frame);
    root.replaceChildren();
  };
}
