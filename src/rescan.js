import { terminalText, rowHeight } from "./space/terminal-text.js";
import { drawGlass } from "./space/title.js";

const y = 408,
  height = 60;
export function paintRescan(c, state, blink) {
  c.save();
  c.shadowBlur = 0;
  c.textAlign = "left";
  drawGlass(c);
  const { line, prompt, lime, white, grey, mint } = terminalText(c);
  prompt(state.user, state.command);
  state.lines.forEach((text, i) =>
    line(text, 72, 178 + i * rowHeight, i === 0 ? white : grey),
  );
  line(state.question + (blink ? " █" : ""), 72, 178 + 5 * rowHeight, white);
  state.items.forEach(({ x, width, label }, i) => {
    const active = state.choice === i;
    c.fillStyle = active ? lime : "#172322";
    c.fillRect(x, y, width, height);
    c.textAlign = "center";
    line(
      label,
      x + width / 2,
      y + height / 2 + 12,
      active ? "#101816" : mint,
      width - 20,
    );
  });
  c.textAlign = "left";
  line("← → Select     Enter Confirm", 72, 568, grey);
  c.restore();
}

// Keep the same keyboard and pointer targets in the CRT and flat renderer.
function dialog(view, boot, terminal, config) {
  if (view.querySelector(".rescan-key")) return;
  const previous = view.getRootNode().activeElement;
  const width = Math.min(304, Math.floor(900 / config.actions.length) - 20);
  const items = config.actions.map(([label, run], i) => ({
    label,
    run,
    width,
    x: 72 + i * (width + 20),
  }));
  const state = { ...config, items, choice: 0, user: boot?.user };
  const controls = [...view.children].filter(
    (el) => !el.hidden && el.tagName !== "CANVAS",
  );
  controls.forEach((el) => (el.hidden = true));
  let glass, screen;
  if (boot) boot.confirm = state;
  else {
    glass = document.createElement("canvas");
    glass.width = 1024;
    glass.height = 700;
    glass.className = "rescan-glass";
    screen = document.createElement("div");
    screen.className = "rescan-screen";
    screen.append(glass);
    view.append(screen);
  }
  function select(i) {
    state.choice = i;
    if (glass) paintRescan(glass.getContext("2d"), state, true);
  }
  function finish(i) {
    if (state.returning) return;
    const action = items[i].run;
    if (!action && boot?.report) {
      state.returning = true;
      buttons.forEach((b) => (b.hidden = true));
      view.focus({ preventScroll: true });
    } else restore(action);
  }
  function restore(action) {
    view.removeEventListener("keydown", key, true);
    if (boot) boot.confirm = null;
    screen?.remove();
    buttons.forEach((b) => b.remove());
    controls.forEach((el) => (el.hidden = false));
    if (action) action();
    else previous?.focus({ preventScroll: true });
  }
  function key(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    event.stopPropagation();
    event.preventDefault();
    if (event.repeat || state.returning || boot?.push > 0) return;
    const k = event.key.toLowerCase();
    if (k === "tab" || k === "arrowleft" || k === "arrowright") {
      const delta = k === "arrowleft" || event.shiftKey ? -1 : 1;
      buttons[(state.choice + delta + items.length) % items.length].focus({
        preventScroll: true,
      });
    } else if (k === "enter" || k === " ") finish(state.choice);
    else if (config.back && (k === "escape" || k === "n")) finish(0);
    else if (config.yes && k === "y") finish(1);
  }
  const buttons = items.map(({ label, x, width }, i) => {
    const b = document.createElement("button");
    b.className = "rescan-key";
    b.hidden = !!boot;
    b.textContent = label;
    b.setAttribute("aria-label", label);
    b.onfocus = b.onpointerenter = () => select(i);
    b.onclick = () => finish(i);
    (screen ?? view).append(b);
    if (glass)
      Object.assign(b.style, {
        left: (x + width / 2) / 10.24 + "%",
        top: (y + height / 2) / 7 + "%",
        width: width / 10.24 + "%",
        height: height / 7 + "%",
      });
    return b;
  });
  state.align = () => {
    if (state.returning) {
      if (boot.push === 1) restore();
      return;
    }
    if (boot.push > 0) return;
    const opening = buttons[0].hidden;
    buttons.forEach((b, i) => {
      terminal.placeRect(b, view, items[i].x, y, width, height);
      b.hidden = false;
    });
    if (opening) buttons[0].focus({ preventScroll: true });
  };
  view.addEventListener("keydown", key, true);
  if (boot) {
    view.focus({ preventScroll: true });
    state.align();
  } else {
    buttons[0].focus({ preventScroll: true });
    select(0);
  }
}

export function confirmRescan(view, run, boot, terminal, data = boot?.data) {
  const show = (config) => dialog(view, boot, terminal, config);
  const clear = () =>
    show({
      command: "--clear",
      back: true,
      lines: [
        "CLEAR LOCAL REPORT",
        "Session history and name are kept.",
        "The next scan reads all sessions.",
      ],
      question: "Delete cached report?",
      actions: [
        ["BACK"],
        [
          "DELETE",
          () => {
            try {
              data.clear();
            } catch {
              show({
                command: "--clear",
                lines: ["Storage unavailable."],
                question: "Report not cleared.",
                actions: [["BACK"]],
              });
              return;
            }
            show({
              command: "--clear",
              lines: [
                "Local report deleted.",
                "Your sessions were not changed.",
              ],
              question: "Scan again to continue.",
              actions: [["SCAN", run]],
            });
          },
        ],
      ],
    });
  const actions = [["BACK"], ["RESCAN", run]];
  if (data?.clear) actions.push(["CLEAR", clear]);
  show({
    command: "--rescan",
    back: true,
    yes: true,
    lines: [
      "2026-01-01 00:00  →  2026-12-19 06:00",
      "Host local time. End time excluded.",
      data?.scannedAt
        ? "Scan: " +
          new Date(data.scannedAt)
            .toISOString()
            .slice(0, 16)
            .replace("T", " ") +
          " UTC   /   " +
          data.sessions +
          " sessions"
        : "",
      data?.failed
        ? "Incomplete scan. Previous cache kept."
        : data?.unsaved
          ? "Cache unavailable."
          : data?.hit
            ? "Cache verified."
            : (data?.reason ?? "Complete scans replace the cache."),
    ],
    question: "Rescan sessions?  [y/N]",
    actions,
  });
}

export function recoverScan(view, data, retry, accept, boot, terminal) {
  const actions = [
    [
      data.retry?.resume || data.retry?.retryId ? "RETRY FAILED" : "RETRY",
      () => retry(data.retry ?? true),
    ],
  ];
  if (data.previous?.stats)
    actions.push(["LAST REPORT", () => accept(data.previous)]);
  if (data.stats) actions.push(["CONTINUE", () => accept(data)]);
  dialog(view, boot, terminal, {
    command: "--recover",
    lines: [
      "SCAN INCOMPLETE",
      data.interrupted
        ? "Connection interrupted."
        : data.failed + " of " + data.sessions + " sessions unread.",
      "Local cache unchanged.",
      data.stats ? "Continuing may change totals and cards." : "",
    ],
    question: "Select a recovery option.",
    actions,
  });
}

export function confirmExport(view, failed, save) {
  if (!failed) return save();
  const modal = document.createElement("dialog");
  modal.style.cssText =
    "background:#101820;color:#dae0ea;padding:24px;border:1px solid #8adbad;border-radius:10px;max-width:85%";
  modal.textContent =
    failed + " 个会话未读取，统计和卡片可能不完整。仍要保存吗？";
  const actions = document.createElement("div");
  actions.style.marginTop = "18px";
  for (const label of ["取消", "仍然保存"]) {
    const button = document.createElement("button");
    button.textContent = label;
    button.onclick = () => {
      modal.close();
      if (label === "仍然保存") save();
    };
    actions.append(button);
  }
  modal.onkeydown = (e) => e.stopPropagation();
  modal.onclose = () => modal.remove();
  modal.append(actions);
  view.append(modal);
  modal.showModal();
}
