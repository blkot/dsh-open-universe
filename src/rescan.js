import { terminalText, rowHeight } from "./space/terminal-text.js";
import { drawGlass } from "./space/title.js";

const choices = [
  { x: 72, label: "Back", text: "[ N ]  BACK" },
  { x: 424, label: "Rescan", text: "[ Y ]  RESCAN" },
];
const y = 396,
  width = 304,
  height = 60;

export function paintRescan(c, state, blink) {
  c.save();
  c.shadowBlur = 0;
  c.textAlign = "left";
  drawGlass(c);
  const { line, prompt, lime, white, grey, mint } = terminalText(c);
  prompt(state.user, "--rescan");
  line("2026-01-01 00:00  →  2026-12-19 06:00", 72, 188, grey);
  line("Host local time. End time excluded.", 72, 188 + rowHeight, grey);
  line("A full scan will replace the cache.", 72, 188 + 2 * rowHeight, grey);
  const question = "Rescan sessions?  [y/N]";
  line(question, 72, 188 + 4 * rowHeight, white);
  const cell = c.measureText("0").width;
  if (blink)
    c.fillRect(
      72 + c.measureText(question).width + cell,
      188 + 4 * rowHeight - 29,
      cell,
      32,
    );
  choices.forEach(({ x, text }, i) => {
    const active = state.choice === i;
    c.fillStyle = active ? lime : "#172322";
    c.fillRect(x, y, width, height);
    c.fillStyle = active ? "#101816" : mint;
    c.textAlign = "center";
    line(text, x + width / 2, y + height / 2 + 12, c.fillStyle, width);
  });
  c.textAlign = "left";
  line(
    "← → Select     Enter Confirm     Esc Back",
    72,
    188 + 10 * rowHeight,
    grey,
  );
  c.restore();
}

// With WebGL the terminal owns the pixels. Only the hit targets live in the DOM.
export function confirmRescan(view, run, boot, terminal) {
  if (view.querySelector(".rescan-key")) return;
  const previous = view.getRootNode().activeElement;
  const state = { choice: 0, user: boot?.user };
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
  function finish(yes) {
    if (boot?.confirm && boot.report && !yes) {
      state.returning = true;
      buttons.forEach((b) => (b.hidden = true));
      view.focus({ preventScroll: true });
      return;
    }
    restore(yes);
  }
  function restore(yes) {
    view.removeEventListener("keydown", key, true);
    if (boot) boot.confirm = null;
    screen?.remove();
    buttons.forEach((b) => b.remove());
    controls.forEach((el) => (el.hidden = false));
    if (yes) run();
    else previous?.focus({ preventScroll: true });
  }
  function key(event) {
    const k = event.key.toLowerCase();
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    event.stopPropagation();
    if (
      ![
        "y",
        "n",
        "escape",
        "enter",
        " ",
        "arrowleft",
        "arrowright",
        "tab",
      ].includes(k)
    )
      return;
    event.preventDefault();
    if (event.repeat || state.returning) return;
    if (boot?.push > 0 && k !== "escape" && k !== "n") return;
    if (k === "tab" || k.startsWith("arrow")) {
      buttons[
        k === "tab" ? 1 - state.choice : Number(k === "arrowright")
      ].focus({ preventScroll: true });
    } else
      finish(k === "y" || ((k === "enter" || k === " ") && state.choice === 1));
  }
  const buttons = choices.map(({ label, x }, i) => {
    const button = document.createElement("button");
    button.className = "rescan-key";
    button.hidden = !!boot;
    button.textContent = label;
    button.setAttribute("aria-label", "Rescan sessions? " + label);
    button.onfocus = button.onpointerenter = () => select(i);
    button.onclick = () => finish(i === 1);
    (screen ?? view).append(button);
    if (glass) {
      button.style.left = (x + width / 2) / 10.24 + "%";
      button.style.top = (y + height / 2) / 7 + "%";
      button.style.width = width / 10.24 + "%";
      button.style.height = height / 7 + "%";
    }
    return button;
  });
  state.align = () => {
    if (state.returning) {
      if (boot.push === 1) restore(false);
      return;
    }
    if (boot.push > 0) return;
    const opening = buttons[0].hidden;
    buttons.forEach((b, i) => {
      terminal.placeRect(b, view, choices[i].x, y, width, height);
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
