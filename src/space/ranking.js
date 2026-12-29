import { mark } from "../mark.js";
import { measures } from "./measure.js";
import * as T from "three";
import { fmt } from "../art.js";

// Keep the same geometry and textures as the model's orbit view. The portrait
// has its own lighting and camera but shares the stage's WebGL context.
export function makeRanking(report, planet, renderer, measure = false) {
  const scene = new T.Scene();
  const globe = planet.clone();
  globe.position.set(0, 0, 0);
  const key = new T.DirectionalLight(0xfff3d6, 2.5);
  key.position.set(-3, 5, 4);
  const rim = new T.DirectionalLight(0x89d9ff, 3.4);
  rim.position.set(3, 1, -4);
  scene.add(globe, key, rim, new T.HemisphereLight(0xc3eaff, 0x565380, 1.48));
  const lens = new T.PerspectiveCamera(36, 1, 0.1, 20);
  lens.position.set(0, measure ? 0.45 : 1.42, measure ? 3.65 : 4.48);
  lens.lookAt(0, 0, 0);
  const board = document.createElement("section");
  board.className = "board";
  board.innerHTML = `
    <small class="mast">${mark}　DSH UNIVERSE　<span></span></small>
    <section class="portrait">
      <canvas width="600" height="600" aria-hidden="true"></canvas>
      <aside><output></output><small></small></aside>
    </section>
    <section class="copy"><small></small><h2></h2><p></p></section>
    <ol></ol>`;
  const $ = (q) => board.querySelector(q);
  const picture = $("canvas"),
    ctx = picture.getContext("2d");
  const [name, total] = report.top[0],
    items = measures(report.total);
  const share = (total * 100) / report.total;
  $(".mast span").textContent = report.year;
  $("output").textContent = measure
    ? fmt(report.total)
    : (share < 0.1 ? "<0.1" : Number(share.toFixed(1))) + "%";
  $("aside small").textContent = measure ? "TOKENS" : "全年占比";
  $(".copy small").textContent = measure
    ? "MY YEAR IN HUMAN TERMS"
    : "MY #1 MODEL OF " + report.year;
  $("h2").textContent = measure ? items[0].title : name;
  function scaleRow(row, item) {
    row.classList.add("scale-row");
    const number = document.createElement("strong"),
      caption = document.createElement("span");
    number.className = "scale-value";
    number.textContent = item.value + " " + item.label[0];
    caption.textContent = item.label.slice(1).trim();
    row.replaceChildren(number, caption);
  }
  if (measure) scaleRow($("h2"), items[0]);
  $("h2").title = $("h2").textContent;
  $("p").textContent = measure
    ? "如果每个 Token 代表一个人"
    : total.toLocaleString() + " tokens";
  const list = $("ol");
  list.setAttribute(
    "aria-label",
    measure ? "其他用量换算" : "其余模型用量排名",
  );
  const rows = measure ? items.slice(1) : report.top.slice(1);
  if (rows.length > 3) list.tabIndex = 0;
  if (!rows.length) list.hidden = true;
  rows.forEach((entry, i) => {
    const row = document.createElement("li");
    const label = document.createElement("span");
    if (measure) {
      scaleRow(row, entry);
      row.title = entry.detail;
    } else {
      const [model, n] = entry;
      const medal = document.createElement("i"),
        amount = document.createElement("small");
      medal.className = "medal";
      medal.dataset.place = String(i + 2);
      medal.textContent = "#" + (i + 2);
      label.textContent = model;
      amount.textContent = fmt(n) + " tokens";
      row.title = model + " · " + n.toLocaleString() + " tokens";
      row.append(medal, label, amount);
    }
    list.append(row);
  });
  let last = -1;
  function paint(t, follow) {
    // Use the same damped viewport coordinates as the travelling camera.
    const x = T.MathUtils.clamp(follow.x, -1, 1);
    const y = T.MathUtils.clamp(follow.y, -1, 1);
    board.style.setProperty("--rx", (y * 2).toFixed(2) + "deg");
    board.style.setProperty("--ry", (x * 3).toFixed(2) + "deg");
    if (t - last < 1 / 30) return;
    last = t;
    globe.rotation.y = t * 0.32;
    const canvas = renderer.domElement,
      dpr = renderer.getPixelRatio();
    const px = Math.min(canvas.width, canvas.height, picture.width),
      size = px / dpr;
    renderer.setViewport(0, 0, size, size);
    renderer.setScissor(0, 0, size, size);
    renderer.setScissorTest(true);
    try {
      renderer.render(scene, lens);
      ctx.drawImage(
        canvas,
        0,
        canvas.height - px,
        px,
        px,
        0,
        0,
        picture.width,
        picture.height,
      );
    } finally {
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, canvas.width / dpr, canvas.height / dpr);
    }
  }
  // Clones share materials and geometry but own their instance buffers.
  function dispose() {
    globe.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
    });
  }
  return { board, paint, dispose };
}
