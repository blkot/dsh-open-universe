import { frameBudget } from "./frame-budget.js";
import { soundscape } from "./sound.js";
import { mark } from "./mark.js";
import { makeDeepSky } from "./space/deep-sky.js";
import { makeRanking } from "./space/ranking.js";
import * as T from "three";
import { mount as flat } from "./fallback.js";
import { confirmRescan, recoverScan, confirmExport } from "./rescan.js";
import {
  normalizeName,
  accountText,
  accountSuggestion,
  openNameDialog,
  readStoredName,
  storeName,
} from "./name.js";
import { poster, fmt } from "./art.js";
import { makeSystem } from "./space/system.js";
import {
  makeAtlas,
  makeTerminal,
  makeTokens,
  makeYear,
} from "./space/worlds.js";
import { loadArt } from "./card-art.js";
import { makePack } from "./space/pack.js";
import { tools } from "./space/shared.js";
import scanlines from "./space/scanlines.css";
import css from "./space/stage.css";

import { makeFlight, makePortal } from "./space/flight.js";
import orbitron from "./space/orbitron.woff2";
import vt from "./space/vt323.woff2";
let brand, terminalFont;
function loadTerminalFont() {
  if (!terminalFont && window.FontFace) {
    const face = new FontFace("DshVT", "url(" + vt + ")");
    document.fonts.add(face);
    terminalFont = face.load().catch(() => document.fonts.delete(face));
  }
  return terminalFont;
}
function loadBrand() {
  if (brand || !window.FontFace) return;
  brand = new FontFace("DshOrbitron", "url(" + orbitron + ")", {
    weight: "700",
  });
  document.fonts.add(brand);
  brand.load().catch(() => document.fonts.delete(brand));
}
const chapters = [
  ["intro", "启程"],
  ["map", "星图"],
  ["models", "模型"],
  ["tokens", "用量"],
  ["year", "轨迹"],
  ["pack", "开包"],
  ["poster", "分享"],
];
function download(image, label) {
  const link = document.createElement("a");
  link.download = "DSH-Universe-" + label + ".png";
  link.href = image.toDataURL("image/png");
  link.click();
}

export function mount(host, fetchData, fetchAccount) {
  loadBrand();
  const shadow = host.shadowRoot || host.attachShadow({ mode: "open" });
  const sound = soundscape(shadow, host);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const rememberedName = readStoredName();
  let teardown = () => {},
    disposed = false,
    chosenName = rememberedName,
    nameKnown = Boolean(rememberedName),
    accountInfo = null;
  let resolveName;
  const nameReady = new Promise((resolve) => {
    resolveName = resolve;
    if (nameKnown) resolve(chosenName);
  });
  const accountPromise = Promise.resolve()
    .then(() => (fetchAccount ? fetchAccount() : null))
    .catch(() => null);
  accountPromise.then((info) => {
    if (!disposed) accountInfo = info;
  });
  function finishName(value) {
    if (nameKnown) return;
    chosenName = normalizeName(value);
    storeName(chosenName);
    nameKnown = true;
    resolveName(chosenName);
  }
  function boot(force = false) {
    teardown();
    const load = (signal, progress) => {
      const result = fetchData(signal, progress, force);
      // Release any retry rows once the request has consumed them.
      force = false;
      return result;
    };
    const rescan = () => boot(true);
    const startFallback = () => {
      if (!nameKnown) {
        const screen = document.createElement("main");
        screen.style.cssText =
          "position:absolute;inset:0;background:#061226;color:#fff;container-type:size";
        shadow.replaceChildren(screen);
        teardown = openNameDialog(screen, {
          current: rememberedName,
          account: accountInfo,
          accountPromise,
          initial: true,
          onSave: (name) => {
            finishName(name);
            boot();
          },
        });
        return;
      }
      teardown = flat(host, load, chosenName, {
        sound,
        rescan,
        retry: boot,
        account: accountInfo,
        accountPromise,
        onChange: (name) => {
          chosenName = name;
          storeName(name);
        },
      });
    };
    if (motion.matches) {
      startFallback();
      return;
    }
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2", {
      antialias: true,
      alpha: false,
    });
    if (!context) {
      startFallback();
      return;
    }
    shadow.innerHTML = `<style>${css}${scanlines}</style><main tabindex="0">
   <div class="aurora"></div><header><b>${mark}　DSH UNIVERSE</b><select hidden aria-label="统计年度"></select><button id="reset" title="重播本章" aria-label="重播本章">↻</button></header><div id="hops" role="group" aria-label="切换星系" hidden></div>
   <button id="enter" hidden aria-label="Enter your universe">ENTER YOUR UNIVERSE</button>
   <button id="rescan" hidden aria-label="Rescan sessions">RESCAN</button>
   <button id="edit-user" hidden aria-label="Edit name">Edit</button>
   <input id="login-input" hidden type="text" maxlength="20" aria-label="Display name" autocomplete="off" autocapitalize="off" spellcheck="false">
   <small id="warning"></small><div id="tags"></div><div id="map"></div><div id="peak-label" hidden></div>
   <section id="caption"><b></b><h1></h1><p></p><select id="dates" aria-label="活跃日" hidden></select>
   <div><button id="go" class="primary"></button><button id="back" hidden>返回全景</button></div></section>
   <div id="collection" hidden>你的年度收藏</div><div id="hint"></div>
   <div id="overlay" hidden></div><div id="announce" aria-live="polite"></div><nav></nav></main>`;
    const $ = (q) => shadow.querySelector(q),
      viewport = $("main"),
      year = $("select"),
      cap = $("#caption"),
      login = $("#login-input");
    viewport.prepend(canvas);
    sound.attach();
    const scan = $("#rescan");
    scan.onclick = () => confirmRescan(viewport, rescan, status, rig.terminal);
    const renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
    const controller = new AbortController(),
      { signal } = controller;
    const status = {
      seen: 0,
      count: null,
      age: force === true ? 0.9 : 0,
      push: 0,
      report: null,
      failed: 0,
      font: false,
      user: chosenName,
      needName: !nameKnown,
      nameDraft: chosenName,
      composing: false,
      editHot: false,
      account: accountText(accountInfo),
      accountSuggest: accountSuggestion(accountInfo),
    };
    scan.onpointerenter = () => (status.scanHot = true);
    scan.onpointerleave = () => (status.scanHot = false);
    let rig;
    let stage,
      snapshot,
      visible = true,
      raf = 0,
      last = null;
    let nameEditApply = null;
    function submitInitial(value) {
      if (!status.needName) return;
      const name = normalizeName(value);
      status.needName = false;
      status.nameDraft = name;
      status.composing = false;
      login.hidden = true;
      login.blur();
      if (nameEditApply) {
        const apply = nameEditApply;
        nameEditApply = null;
        status.user = name;
        storeName(name);
        apply(name);
        return;
      }
      status.user = name;
      status.age = status.push = status.compile = 0;
      rig?.terminal.replay();
      finishName(name);
    }
    function beginNameEdit(current, apply) {
      nameEditApply = apply;
      status.needName = true;
      status.nameDraft = current;
      status.composing = false;
      status.editHot = false;
      status.hot = false;
      login.value = current;
      if (current) login.dataset.touched = "1";
      else delete login.dataset.touched;
      login.hidden = false;
      $("#enter").hidden = true;
      scan.hidden = $("#edit-user").hidden = true;
      $("#announce").textContent = "Edit your name and press Enter to continue";
      requestAnimationFrame(() => login.focus({ preventScroll: true }));
    }
    let composingBase = "";
    login.addEventListener("input", () => {
      login.dataset.touched = "1";
      if (!status.composing) status.nameDraft = login.value;
    });
    login.addEventListener("compositionstart", () => {
      status.composing = true;
      composingBase = login.value;
    });
    login.addEventListener("compositionupdate", (event) => {
      status.nameDraft = composingBase + (event.data || "");
    });
    login.addEventListener("compositionend", () => {
      status.composing = false;
      status.nameDraft = login.value;
    });
    login.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.isComposing && !status.composing) {
        event.preventDefault();
        submitInitial(login.value);
      }
    });
    canvas.addEventListener("pointerdown", () => {
      if (status.needName)
        requestAnimationFrame(() => login.focus({ preventScroll: true }));
    });
    if (status.needName) {
      login.hidden = false;
      requestAnimationFrame(() => login.focus({ preventScroll: true }));
    }
    let appliedAccount = null;
    function applyAccount(info) {
      if (signal.aborted || !info || appliedAccount === info) return;
      appliedAccount = info;
      status.account = accountText(info);
      status.accountSuggest = accountSuggestion(info);
      if (
        status.needName &&
        !login.dataset.touched &&
        !login.value &&
        status.accountSuggest
      ) {
        login.value = status.accountSuggest;
        status.nameDraft = status.accountSuggest;
      }
    }
    if (accountInfo) applyAccount(accountInfo);
    accountPromise.then((info) => {
      if (!signal.aborted) applyAccount(info);
    });
    function placeLogin() {
      if (!status.needName || login.hidden || !rig) return;
      const box = rig.terminal.placeRect(login, viewport, 236, 258, 660, 72);
      login.style.fontSize = Math.max(12, Math.min(26, box.h * 0.42)) + "px";
    }
    const fallback = () => {
      if (disposed || signal.aborted) return;
      teardown();
      startFallback();
    };
    canvas.addEventListener("webglcontextlost", fallback, { signal });
    const budget = frameBudget();
    let activeUntil = 0;
    function wake() {
      activeUntil = performance.now() + 850;
    }
    for (const event of [
      "pointerdown",
      "pointermove",
      "keydown",
      "wheel",
      "input",
    ])
      viewport.addEventListener(event, wake, { signal, passive: true });
    function draw(now) {
      raf = 0;
      if (!visible || document.hidden || !stage || signal.aborted) return;
      const previousScale = budget.scale;
      const rate = now < activeUntil ? 60 : (stage.rate?.() ?? 24);
      if (!budget.due(now, rate)) {
        resume();
        return;
      }
      try {
        if (previousScale !== budget.scale) resize();
        // The first rAF timestamp may precede the visibility callback.
        stage.frame(
          last === null ? 0 : Math.max(0, Math.min((now - last) / 1000, 0.083)),
        );
        status.confirm?.align();
        last = now;
        raf = requestAnimationFrame(draw);
      } catch (e) {
        console.error("Universe rendering failed", e);
        fallback();
      }
    }
    function resume() {
      if (!raf && visible && !document.hidden && stage && !signal.aborted)
        raf = requestAnimationFrame(draw);
    }
    function syncVisibility() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      budget.reset();
      last = null;
      resume();
    }
    document.addEventListener("visibilitychange", syncVisibility, { signal });
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncVisibility();
    });
    io.observe(host);
    function resize() {
      const w = viewport.clientWidth,
        h = viewport.clientHeight;
      if (!w || !h) return;
      const maxRatio = Math.min(
        devicePixelRatio,
        1.75,
        Math.sqrt(3200000 / (w * h)),
      );
      const ratio = Math.min(maxRatio, Math.max(1, maxRatio * budget.scale));
      renderer.setDrawingBufferSize(w, h, ratio);
      stage?.resize();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(viewport);
    resize();
    function showMessage(title, msg, action) {
      status.error = snapshot
        ? "no usage for this year"
        : "session read failed";
      login.hidden = true;
      cap.hidden = false;
      cap.querySelector("b").textContent = "DSH  /  UNIVERSE";
      $("h1").textContent = title;
      $("p").textContent = msg;
      $("#go").hidden = !action;
      $("#go").textContent = "Retry";
      $("#go").onclick = action || null;
      $("#back").hidden = $("#dates").hidden = true;
    }
    let request = 0;
    async function changeYear() {
      const generation = ++request;

      try {
        const stats = snapshot.stats;
        const images = stats ? await loadArt(stats.cards) : [];
        if (signal.aborted || generation !== request) return;
        startYear(stats, images);
      } catch (e) {
        if (signal.aborted || generation !== request) return;
        console.error("Universe initialization failed", e);
        fallback();
      }
    }
    function startYear(stats, images) {
      login.hidden = true;
      if (stage !== loading) {
        stage?.dispose();
        status.age = status.push = 0;
        rig = makeRig(status);
      }
      stage = null;
      $("#enter").hidden = true;
      for (const id of ["#tags", "#map", "#hint", "#overlay", "nav"])
        $(id).replaceChildren();
      $("#overlay").hidden = $("#collection").hidden = true;
      $("#reset").hidden = true;
      viewport.dataset.scene = "intro";

      status.error = null;
      status.report = stats;
      if (!stats) {
        stage = loading;
        resize();
        resume();
        showMessage(
          "No usage found for 2026",
          "Only usage before Dec 19 at 06:00 local host time is included.",
          () => confirmRescan(viewport, rescan, status, rig.terminal),
        );
        return;
      }
      $("#reset").hidden = $("#go").hidden = false;
      stage = createStage({
        sound,
        rig,
        renderer,
        canvas,
        viewport,
        cap,
        report: stats,
        images,
        $,
        setUser: (name) => {
          chosenName = name;
          status.user = name;
          storeName(name);
        },
        beginNameEdit,
        placeLogin,
      });
      resize();
      resume();
    }
    year.disabled = true;
    $("#reset").hidden = true;
    cap.hidden = $("#overlay").hidden = $("#collection").hidden = true;
    viewport.dataset.scene = "boot";
    $("#announce").textContent = "Starting the observatory. Reading sessions.";
    const typeReady = Promise.resolve(loadTerminalFont()).then(() => {
      status.font = true;
    });
    const still = new T.Vector2();
    const loading = {
      resize() {
        rig.camera.aspect =
          Math.max(1, viewport.clientWidth) /
          Math.max(1, viewport.clientHeight);
      },
      frame(dt) {
        const { camera, terminal, scene, common } = rig;
        camera.updateProjectionMatrix();
        common.sky.visible = false;
        if (!status.needName) terminal.approach(dt);
        terminal.frame(
          status.needName ? performance.now() / 1000 : status.age,
          dt,
          still,
        );
        renderer.setClearColor(0x02050f);
        renderer.render(scene, camera);
        placeLogin();
      },
      dispose() {
        release(rig.scene, renderer);
      },
    };
    async function init() {
      let data;
      try {
        await nameReady;
        if (signal.aborted) return;
        [data] = await Promise.all([
          load(signal, (i, n) => {
            if (!signal.aborted) {
              status.seen = i;
              status.count = n;
              if (i === n || i % 25 === 0)
                $("#announce").textContent =
                  "Read " + i + " of " + n + " sessions";
            }
          }),
          typeReady,
        ]);
      } catch (e) {
        if (signal.aborted) return;
        if (!signal.aborted)
          showMessage(
            "Unable to load Universe",
            "Check your DSH connection and try again.",
            () => boot(force),
          );
        return;
      }
      if (signal.aborted) return;
      if (data.failed)
        return recoverScan(viewport, data, boot, accept, status, rig.terminal);
      await accept(data);
    }
    async function accept(data) {
      if (signal.aborted) return;
      try {
        status.data = { ...data, retry: undefined, previous: undefined };
        status.count = data.sessions;
        snapshot = status.data;
        status.hit = data.hit;
        if (data.hit) $("#announce").textContent = "Verifying local cache";
        status.failed = data.failed;
        status.count ??= status.seen;
        $("#warning").textContent = data.failed
          ? data.failed +
            " unread sessions. Report incomplete. Cache unchanged."
          : data.unsaved
            ? "Could not save local cache"
            : "";
        year.add(new Option(2026, 2026));
        year.disabled = false;
        year.onchange = changeYear;
      } catch (e) {
        if (!signal.aborted) {
          console.error("Universe history preparation failed", e);
          showMessage(
            "Unable to load Universe",
            "Check your DSH connection and try again.",
            () => boot(force),
          );
        }
        return;
      }
      await changeYear();
    }
    teardown = () => {
      controller.abort();
      cancelAnimationFrame(raf);
      observer.disconnect();
      io.disconnect();
      stage?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      shadow.replaceChildren();
    };
    try {
      rig = makeRig(status);
      stage = loading;
      resize();
      stage.frame(0);
      resume();
      requestAnimationFrame(() => {
        if (!signal.aborted) init();
      });
    } catch (e) {
      console.error("Observatory initialization failed", e);
      fallback();
    }
  }
  boot();
  motion.addEventListener("change", boot);
  return () => {
    disposed = true;
    sound.dispose();
    motion.removeEventListener("change", boot);
    teardown();
    resolveName("");
  };
}

function makeRig(boot) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1, 0.035, 400);
  const common = tools(scene);
  const terminal = makeTerminal({ ...common, scene, camera, boot });
  return { scene, camera, common, terminal, boot };
}
function createStage({
  sound,
  rig,
  renderer,
  canvas,
  viewport,
  cap,
  report: s,
  images,
  $,
  setUser,
  beginNameEdit,
  placeLogin,
}) {
  const save = (image, label) =>
    confirmExport(viewport, rig.boot.failed, () => download(image, label));
  const { scene, camera, common, terminal, boot } = rig,
    { sky, smooth } = common;
  let user = boot.user || "";
  const pointer = new T.Vector2(),
    cursor = new T.Vector2(),
    follow = new T.Vector2(),
    parallax = new T.Vector2(),
    tags = $("#tags"),
    overlay = $("#overlay"),
    map = $("#map");
  const active = new AbortController();
  const debug = () => viewport.hasAttribute("data-debug");
  function syncControls() {
    $("header select").disabled = !debug() && mode !== "intro";
  }
  $("header b").addEventListener(
    "click",
    (e) => {
      if (e.shiftKey) {
        viewport.toggleAttribute("data-debug");
        syncControls();
      }
    },
    { signal: active.signal },
  );
  let mode,
    world,
    down,
    clock = 0,
    started = 0,
    cardImage,
    transition;
  function details(text) {
    const segments = text.split(/\s+·\s+/);
    $("p").replaceChildren(
      ...segments.map((value) => {
        const item = document.createElement("span");
        for (const part of value.split(/(\d[\d,]*(?:\.\d+)?[KMBT%]?)/g)) {
          if (/^\d/.test(part)) {
            const number = document.createElement("strong");
            number.textContent = part;
            item.append(number);
          } else item.append(part);
        }
        return item;
      }),
    );
  }
  function describe(kicker, title, detail, label, next, back) {
    cap.hidden = false;
    cap.querySelector("b").textContent = kicker;
    $("h1").textContent = title;
    details(detail);
    $("#go").textContent = label;
    $("#go").onclick = next;
    $("#back").hidden = !back;
    $("#back").onclick = back || null;
  }
  const ctx = {
    sound,
    ...common,
    finishSystem,
    scene,
    camera,
    canvas,
    viewport,
    cap,
    $,
    report: s,
    go,
    describe,
    details,
    images,
    save,
    user,
  };
  const models = makeSystem(ctx),
    tokens = makeTokens(ctx),
    year = makeYear(ctx);
  const pack = makePack(ctx),
    systems = [models, tokens, year];
  const editButton = $("#edit-user");
  editButton.onpointerenter = () => {
    if (mode === "intro" && !boot.needName) boot.editHot = true;
  };
  editButton.onpointerleave = () => {
    boot.editHot = false;
  };
  editButton.onclick = () => {
    if (mode !== "intro" || boot.needName) return;
    boot.editHot = false;
    editButton.hidden = true;
    $("#enter").hidden = true;
    beginNameEdit?.(user, (name) => {
      user = name;
      boot.user = name;
      setUser?.(name);
      pack.setUser(name);
      cardImage = null;
    });
  };
  const atlasViews = makeAtlas(scene, systems);
  const flight = makeFlight(camera, systems),
    portal = makePortal(renderer, terminal, scene, smooth);
  const desk = camera.clone();
  const deepSky = makeDeepSky(common);
  let ranking, measure;
  const inSpace = (name) =>
    [
      "map",
      "return",
      "models",
      "tokens",
      "year",
      "ranking",
      "measure",
    ].includes(name);
  let travelUntil = 0,
    portalFrom = 0,
    portalTo = 0,
    portalTime = 0,
    portalAmount = 0;
  function route(name) {
    const was = inSpace(mode),
      will = inSpace(name);
    const through =
      (will && portalAmount < 1 && (was || world === terminal)) ||
      (was && worlds[name] === terminal);
    portalFrom = portalAmount;
    portalTo = will ? 1 : 0;
    portalTime = through
      ? Math.abs(portalTo - portalFrom) * (will ? 2.35 : 1.85)
      : 0;
    if (!portalTime) portalAmount = portalTo;
    transition = mode === "terminal" && name === "pack" ? "emerge" : null;
    if (will && was) {
      flight.fly(1.52);
    } else flight.fly(0);
    travelUntil =
      clock +
      Math.max(portalTime, transition ? 1.46 : 0, was && will ? 1.1 : 0);
    viewport.toggleAttribute("data-travel", clock < travelUntil);
  }
  const worlds = {
    intro: terminal,
    models,
    tokens,
    year,
    pack,
    terminal,
    ranking: models,
    measure: tokens,
  };
  const names = ["模型星系", "用量星系", "年度轨道"];
  const destinations = ["models", "tokens", "year"];
  const completed = new Set();
  const hops = $("#hops");
  hops.replaceChildren(
    ...destinations.map((dest, i) => {
      const dot = document.createElement("button");
      dot.dataset.scene = dest;
      dot.onclick = () => {
        if (world !== systems[i]) {
          go(dest);
          viewport.focus({ preventScroll: true });
        }
      };
      return dot;
    }),
  );
  function finishSystem(current) {
    completed.add(current);
    syncHops(current);
    // Completion only decorates the dots. A manual jump sets the new starting point.
    const next = destinations.indexOf(current) + 1;
    return {
      label: next < destinations.length ? names[next] + " →" : "返回星图 →",
      run: () => go(destinations[next] ?? "return"),
    };
  }
  const labels = names.map((name) => {
    const b = document.createElement("span");
    b.textContent = name;
    map.append(b);
    return b;
  });
  for (const [name, label] of chapters) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => go(name);
    b.dataset.scene = name;
    $("nav").append(b);
  }
  function syncHops(navName) {
    Array.from(hops.children).forEach((dot, i) => {
      const done = completed.has(dot.dataset.scene);
      dot.toggleAttribute("data-done", done);
      dot.setAttribute("aria-current", String(dot.dataset.scene === navName));
      dot.title = names[i] + (done ? " · 已完成" : "");
      dot.setAttribute("aria-label", dot.title);
    });
  }
  // Fit the preview beside or above the fixed caption, whichever gives more space.
  function fitPoster() {
    if (mode !== "poster") return;
    const w = viewport.clientWidth,
      h = viewport.clientHeight;
    if (w < 720) {
      overlay.style.inset = `11% 4% ${h - cap.offsetTop + 16}px`;
      return;
    }
    const gap = Math.max(20, w * 0.022);
    const top = Math.max(64, h * 0.066);
    const bottom = Math.max(32, h * 0.06);
    const left = cap.offsetLeft + cap.offsetWidth + gap;
    const above = h - cap.offsetTop + 22;
    const ratio = cardImage.width / cardImage.height;
    const sideSize = Math.min(w - left - gap, (h - top - bottom) * ratio);
    const aboveSize = Math.min(w - 2 * gap, (h - top - above) * ratio);
    overlay.style.inset =
      aboveSize > sideSize
        ? `${top}px ${gap}px ${above}px`
        : `${top}px ${gap}px ${bottom}px ${left}px`;
  }
  const posterObserver = new ResizeObserver(fitPoster);
  posterObserver.observe(cap);
  posterObserver.observe(viewport);
  function go(name) {
    overlay.style.removeProperty("inset");
    if (name === "intro") completed.clear();
    world?.leave?.();
    year.hideLabel();
    const enter = $("#enter");
    $("#rescan").hidden = true;
    enter.hidden = true;
    editButton.hidden = true;
    boot.hot = false;
    boot.editHot = false;
    if (name === "intro" && mode) terminal.replay();
    down = null;
    route(name);
    if (transition === "emerge") desk.copy(camera);
    mode = name;
    sound.chapter(name);
    world = worlds[name];
    started = clock;
    viewport.dataset.scene = name;
    syncControls();
    $("#back").textContent = name === "poster" ? "重新启程 ↻" : "返回全景";
    if ((name === "map" || name === "return") && !models.ready) {
      models.reset(clock);
      models.frame(clock, 0, parallax);
      models.ready = true;
    }
    const navName =
      { ranking: "models", measure: "tokens", return: "map", terminal: "pack" }[
        mode
      ] || mode;
    for (const el of $("nav").children)
      el.setAttribute("aria-current", String(el.dataset.scene === navName));
    hops.hidden = !inSpace(name);
    syncHops(navName);
    const atlas = mode === "map" || mode === "return";
    terminal.root.position.setScalar(0);
    terminal.root.scale.setScalar(1);
    camera.updateProjectionMatrix();
    tags.hidden = true;
    map.hidden = !atlas;
    cap.hidden = $("#dates").hidden = overlay.hidden = true;
    cap.querySelector(".layouts")?.remove();
    overlay.replaceChildren();
    $("#reset").onclick = () => go(mode);
    if (mode === "intro" || mode === "terminal") {
      const archive = mode === "terminal";
      enter.textContent = archive ? "CLAIM YOUR PACK" : "ENTER YOUR UNIVERSE";
      enter.setAttribute("aria-label", enter.textContent);
      $("#go").onclick = null;
      enter.onpointerenter = () => (boot.hot = true);
      enter.onpointerleave = () => (boot.hot = false);
      enter.onclick = () => {
        if (!enter.hidden) go(archive ? "pack" : "map");
      };
      $("#announce").textContent = archive
        ? "Your annual card pack"
        : "DeepSeek Harness Universe " + s.year + " · Building your star map";
    } else if (atlas) {
      const end = mode === "return";
      describe(
        "UNIVERSE  /  " + s.year + (user ? "  /  " + user : ""),
        end ? "还有最后一站" : "三座星系，一年航程",
        end
          ? "观测台 · 三张年度卡"
          : s.top.length +
              " 个模型　·　" +
              fmt(s.total) +
              " tokens　·　" +
              s.days +
              " 个活跃日",
        end ? "返回观测台 →" : "飞入 →",
        () => go(end ? "terminal" : "models"),
      );
    } else if (mode === "ranking") {
      const next = finishSystem("models");
      models.reset(clock);
      overlay.hidden = false;
      ranking ??= makeRanking(s, models.champion, renderer);
      overlay.append(ranking.board);
      ranking.board.querySelector("ol").scrollTop = 0;
      describe(
        "MODEL SYSTEM",
        "共 " + s.top.length + " 个模型",
        "按全年 Token 用量排序",
        next.label,
        next.run,
      );
    } else if (mode === "measure") {
      const next = finishSystem("tokens");
      tokens.enter(clock);
      overlay.hidden = false;
      measure ??= makeRanking(s, tokens.crowd, renderer, true);
      overlay.append(measure.board);
      measure.board.querySelector("ol").scrollTop = 0;
      describe("MEASURE", "用量星图", "", next.label, next.run);
    } else if (mode === "poster") {
      overlay.hidden = false;
      cardImage = poster(s, user, pack.prints, overlay);
      const layouts = overlay.querySelector(".layouts");
      $("#go").parentElement.append(layouts);
      layouts.addEventListener("click", fitPoster);
      describe(
        "DSH  /  " + s.year,
        "年度星图",
        "包含三张年度卡、昵称和用量统计，仅保存到本机。",
        "保存分享图 ↓",
        () =>
          save(
            cardImage,
            s.year +
              (cardImage.width > cardImage.height ? "-landscape" : "-portrait"),
          ),
        () => go("intro"),
      );
      fitPoster();
    } else world.enter(clock);
  }
  function resize() {
    camera.aspect =
      Math.max(1, viewport.clientWidth) / Math.max(1, viewport.clientHeight);
    camera.updateProjectionMatrix();
    flight.layout();
    models.resize();
    pack.resize();
  }
  function frame(dt) {
    clock += dt;
    cursor.lerp(pointer, 1 - Math.exp(-7 * dt));
    // Dampen only passive camera movement. Picking, dragging and foil tilt stay responsive.
    follow.lerp(pointer, 1 - Math.exp(-4.5 * dt));
    parallax.copy(follow).multiplyScalar(0.42);
    const elapsed = clock - started;
    const ready = mode === "intro" && terminal.approach(dt);
    sky.rotation.y = clock * 0.005;
    const space = inSpace(mode),
      crossing = elapsed < portalTime;
    if (mode !== "year" || crossing) year.hideLabel();
    const emerging = transition === "emerge" && elapsed < 1.46;
    viewport.toggleAttribute("data-travel", clock < travelUntil);
    sky.visible = space || world === pack || mode === "poster" || crossing;
    terminal.root.visible = world === terminal && !crossing;
    pack.root.visible = world === pack;

    camera.updateProjectionMatrix();
    let view = camera;
    if (space || crossing) {
      if (space) world?.tick(clock);
      if (space) {
        if (world) world.frame(clock, dt, parallax);
        else flight.atlas(parallax);
        flight.steer(world, dt);
      }
      view = flight.view;
      if (!world) {
        systems.forEach((w, i) => {
          const v = w.root.position.clone().project(view);
          labels[i].style.left = (1 + v.x) * 50 + "%";
          labels[i].style.top =
            (1 - v.y) * 50 + (camera.aspect < 1.05 ? 6 : 10) + "%";
        });
      }
    } else if (world === terminal)
      terminal.frame(
        mode === "intro" ? boot.age : 2 + elapsed,
        dt,
        parallax,
        mode === "terminal",
      );
    else if (world === pack) {
      pack.frame(clock, dt, cursor);
    } else {
      camera.position.set(0, 0, 8);
      camera.lookAt(0, 0, 0);
    }
    systems.forEach((w, i) => {
      const near =
        w === world &&
        (flight.progress > 0.38 ||
          view.position.distanceTo(w.root.position) < 50);
      // Neighbouring systems can cross the orbit plane when the camera turns.
      const opacity =
        world === tokens && w !== tokens
          ? 1 - smooth(flight.progress / 0.65)
          : 1;
      atlasViews[i](space || crossing, near, clock, opacity);
      if (w !== world && w.root.visible) w.preview(clock, dt);
    });
    sky.position.copy(view.position);
    deepSky(view, canvas.height, space || crossing);
    renderer.setClearColor(mode === "pack" ? 0x050815 : 0x02050f);
    viewport.toggleAttribute(
      "data-crt",
      crossing ? portalAmount > 0.78 : space,
    );
    if (mode === "ranking" && !crossing) ranking.paint(clock, follow);
    if (mode === "measure" && !crossing) measure.paint(clock, follow);
    if (emerging) {
      portal.emerge(camera, desk, pack.root, sky, elapsed / 1.46);
      return;
    }
    if (crossing) {
      portalAmount =
        portalFrom + ((portalTo - portalFrom) * elapsed) / portalTime;
      camera.updateProjectionMatrix();
      terminal.frame(2 + elapsed, dt, parallax, mode === "terminal");
      portal.render(view, camera, portalAmount, portalTo === 1);
    } else {
      portalAmount = portalTo;
      renderer.render(scene, view);
      if (mode === "year") year.updateLabel(view, viewport);
      if (!boot.confirm && !boot.needName && (ready || mode === "terminal")) {
        const enter = $("#enter");
        terminal.align(enter, viewport);
        if (enter.hidden) {
          if (mode === "intro") sound.cue("ready");
          enter.hidden = false;
          $("#announce").textContent =
            mode === "terminal"
              ? "Press Enter to claim your pack"
              : "Star map ready. Press Enter to enter your universe.";
          if (
            document.activeElement === document.body ||
            viewport.getRootNode().activeElement === viewport
          )
            enter.focus({ preventScroll: true });
        }
        if (mode === "intro") {
          const scan = $("#rescan");
          scan.hidden = false;
          terminal.placeRect(scan, viewport, 390, 615, 244, 58);
          editButton.hidden = false;
          const box = terminal.editBox(user);
          terminal.placeRect(editButton, viewport, box.x, box.y, box.w, box.h);
        } else {
          editButton.hidden = true;
        }
      } else {
        editButton.hidden = true;
      }
      if (boot.needName) placeLogin?.();
      if (mode === "models") models.projectTags(view, flight.flying);
    }
  }
  function coords(e) {
    const r = canvas.getBoundingClientRect();
    pointer.set(
      (2 * (e.clientX - r.left)) / r.width - 1,
      1 - (2 * (e.clientY - r.top)) / r.height,
    );
  }
  canvas.onpointerdown = (e) => {
    if (down || e.button !== 0 || (world === pack && clock < travelUntil))
      return;
    viewport.focus({ preventScroll: true });
    coords(e);
    if (world === pack && pack.grab(pointer) === false) return;
    canvas.setPointerCapture(e.pointerId);
    down = { x: e.clientX, y: e.clientY, id: e.pointerId, total: 0, dx: 0 };
  };
  canvas.onpointermove = (e) => {
    if (down && down.id !== e.pointerId) return;
    coords(e);
    if (!down) return;
    const dx = e.clientX - down.x,
      dy = e.clientY - down.y;
    down.total += Math.hypot(dx, dy);
    down.dx += dx;
    down.x = e.clientX;
    down.y = e.clientY;
    if (transition === "emerge" && clock - started < 1.46) return;
    if (mode !== "ranking" && mode !== "measure")
      world?.drag?.(world === pack ? pointer : dx, dy);
  };
  canvas.onpointerup = (e) => {
    if (!down || e.pointerId !== down.id) return;
    const d = down;
    down = null;
    coords(e);
    if (clock < travelUntil) return;
    if (world === pack) pack.release(pointer, d.dx, d.total);
    else if (d.total < 6 && mode !== "ranking" && mode !== "measure") {
      world?.pick?.(pointer, flight.view);
    }
  };
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
    if (down?.id !== e.pointerId) return;
    pack.cancel();
    down = null;
  };
  window.addEventListener(
    "blur",
    () => {
      if (down) pack.cancel();
      down = null;
    },
    { signal: active.signal },
  );
  const onBoard = () => mode === "ranking" || mode === "measure";
  viewport.addEventListener(
    "pointermove",
    (e) => {
      if (onBoard() && e.target !== canvas && e.pointerType !== "touch")
        coords(e);
    },
    { signal: active.signal },
  );
  viewport.addEventListener(
    "pointerleave",
    () => {
      if (onBoard() && !down) pointer.set(0, 0);
    },
    { signal: active.signal },
  );
  canvas.onpointerleave = (e) => {
    if (onBoard() && e.pointerType !== "touch") return;
    if (!down) pointer.set(0, 0);
  };
  viewport.addEventListener(
    "keydown",
    (e) => {
      if (
        e.target.tagName === "SELECT" ||
        (e.target.tagName === "BUTTON" && e.key !== "ArrowRight")
      )
        return;
      if (
        clock < travelUntil ||
        e.repeat ||
        (mode === "intro" && e.key !== "Enter")
      )
        return;
      if (["ArrowRight", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        if (mode === "intro" || mode === "terminal") $("#enter").click();
        else if (mode === "pack") {
          if (transition !== "emerge" || clock - started >= 1.46) pack.next();
        } else $("#go").click();
      }
    },
    { signal: active.signal },
  );
  resize();
  go("intro");
  return {
    frame,
    resize,
    rate() {
      if (
        down ||
        clock < travelUntil ||
        (boot.confirm && (boot.confirm.returning || boot.push > 0))
      )
        return 60;
      if (mode === "poster") return 15;
      if (mode === "intro") return boot.push > 0 && boot.push < 1 ? 60 : 24;
      if (mode === "terminal") return 24;
      if (world === pack && pack.animating()) return 60;
      return 30;
    },
    dispose() {
      active.abort();
      posterObserver.disconnect();
      ranking?.dispose();
      measure?.dispose();
      pack.dispose();
      portal.dispose();
      viewport.removeAttribute("data-travel");
      viewport.removeAttribute("data-crt");
      for (const key of [
        "onpointerup",
        "onpointerdown",
        "onpointermove",
        "onpointercancel",
        "onlostpointercapture",
        "onpointerleave",
      ])
        canvas[key] = null;
      for (const id of ["#go", "#back", "#reset", "#enter", "#edit-user"])
        $(id).onclick = null;
      editButton.onpointerenter = null;
      editButton.onpointerleave = null;
      $("#dates").onchange = null;
      release(scene, renderer);
    },
  };
}

function release(scene, renderer) {
  const assets = new Set();
  scene.traverse((obj) => {
    if (obj.geometry) assets.add(obj.geometry);
    if (obj.isInstancedMesh) assets.add(obj);
    if (obj.material) {
      assets.add(obj.material);
      if (obj.material.map) assets.add(obj.material.map);
      for (const item of Object.values(obj.material.uniforms || {}))
        if (item.value?.isTexture) assets.add(item.value);
    }
  });
  assets.forEach((o) => o.dispose());
  scene.clear();
  renderer.renderLists.dispose();
}
