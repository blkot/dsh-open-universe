import { drawMark } from "./mark.js";
const tau = Math.PI * 2;
function random(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
function dot(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
}
function halo(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  dot(c, x, y, r, g);
}
export function sky(c, w, h) {
  const g = c.createRadialGradient(
    w * 0.5,
    h * 0.46,
    0,
    w * 0.5,
    h * 0.46,
    Math.max(w, h) * 0.7,
  );
  g.addColorStop(0, "#183462");
  g.addColorStop(0.57, "#09172f");
  g.addColorStop(1, "#030711");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const rand = random(9);
  for (let i = 0; i < (w * h) / 700; i++) {
    const x = rand() * w,
      y = rand() * h,
      r = rand() ** 4 * 1.2 + 0.28;
    c.globalAlpha = 0.15 + rand() * 0.75;
    dot(c, x, y, r, "#d5ebff");
    if (i % 31 === 0) {
      halo(c, x, y, 9, "#75bcff99");
      c.fillRect(x - 4, y - 0.35, 8, 0.7);
      c.fillRect(x - 0.35, y - 4, 0.7, 8);
    }
  }
  c.globalAlpha = 1;
}
const cache = new Map();
// Orthographic sphere with turbulent cloud bands and a grazing atmosphere.
function planet(tone) {
  if (cache.has(tone)) return cache.get(tone);
  const a = document.createElement("canvas");
  a.width = a.height = 600;
  const c = a.getContext("2d"),
    img = c.createImageData(600, 600),
    rand = random(21);
  const palette = [
    [
      [20, 48, 148],
      [66, 162, 253],
      [160, 249, 242],
      [255, 225, 182],
    ],
    [
      [74, 29, 150],
      [160, 108, 255],
      [255, 167, 196],
      [255, 238, 211],
    ],
    [
      [190, 50, 6],
      [255, 121, 38],
      [255, 182, 64],
      [255, 242, 173],
    ],
  ][tone];
  for (let i = 0; i < 360000; i++) {
    const x = ((i % 600) - 300) / 299,
      y = (Math.floor(i / 600) - 300) / 299,
      z = Math.sqrt(1 - x * x - y * y);
    if (!z) continue;
    let u = Math.atan2(x, z),
      v = Math.asin(y);
    for (let j = 1; j < 8; j++) {
      const k = 2 ** j;
      v += (0.17 * Math.sin(k * u + 2 * Math.cos(k * v))) / k;
      u += (0.26 * Math.cos(k * v + u)) / k;
    }
    const f = Math.min(
      2.999,
      Math.max(
        0,
        1.36 +
          0.64 * Math.sin(v * 14) +
          0.48 * Math.sin(v * 39 + u) +
          0.3 * Math.sin(v * 90) +
          0.17 * Math.sin(v * 250) +
          rand() * 0.27,
      ),
    );
    const b = Math.floor(f),
      light = Math.max(0, -x * 0.58 - y * 0.65 + z * 0.42);
    for (let m = 0; m < 3; m++) {
      const base = palette[b][m] * (1 - f + b) + palette[b + 1][m] * (f - b);
      img.data[i * 4 + m] =
        [6, 12, 39][m] +
        base * (tone === 2 ? 0.98 : 0.06 + light ** 0.75) +
        [146, 218, 255][m] * (1 - z) ** 3 * (0.36 + light);
    }
    img.data[i * 4 + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  cache.set(tone, a);
  return a;
}
export function art(c, mode, t = 0) {
  const rand = random(71);
  c.save();
  if (mode === 2) {
    c.rotate(-0.32);
    for (let i = 0; i < 2900; i++) {
      const y = 1 - (2 * i) / 2900,
        a = i * 2.39996 + t * 0.48,
        r = 115 * Math.sqrt(1 - y * y),
        z = Math.sin(a);
      dot(
        c,
        r * Math.cos(a),
        115 * y,
        1.2 + z * 0.66,
        ["#ff8c57", "#59ebff", "#ff508c", "#faefb0"][i % 4],
      );
    }
  } else if (mode === 3) {
    c.rotate(-0.26);
    for (let i = 1; i < 5; i++) {
      c.strokeStyle = "#a2d5ff66";
      c.lineWidth = 0.7;
      c.beginPath();
      c.ellipse(0, 0, i * 39, i * 24, 0, 0, tau);
      c.stroke();
      const a = (t * 0.48) / i + i * 4.6,
        s = [0, 6, 11, 18, 8][i];
      c.drawImage(
        planet(i % 2),
        Math.cos(a) * 39 * i - s,
        Math.sin(a) * 24 * i - s,
        2 * s,
        2 * s,
      );
    }
    halo(c, 0, 0, 103, "#ff9b37");
    c.drawImage(planet(2), -38, -38, 76, 76);
  } else {
    c.rotate(-0.36);
    const tone = mode % 2;
    halo(c, 0, 0, 155, tone ? "#9b5fffaa" : "#3aafffbb");
    for (let side = 0; side < 2; side++) {
      if (side) c.drawImage(planet(tone), -93, -93, 186, 186);
      for (let i = 0; i < 8500; i++) {
        const a = rand() * tau + t * 0.12;
        const radius = 111 + rand() * 54;
        const x = Math.cos(a) * radius,
          y = Math.sin(a) * radius * 0.285 + (rand() - 0.5) * 2;
        if (y > 0 !== !!side || (radius > 137 && radius < 143)) continue;
        c.globalAlpha = (0.25 + rand() * 0.7) * (radius > 151 ? 0.4 : 1);
        dot(
          c,
          x,
          y,
          rand() * 0.94 + 0.22,
          ["#98eaff", "#ffb891", "#ffe5bd", "#d6c7ff"][i % 4],
        );
      }
      c.globalAlpha = 1;
    }
    for (let i = 0; i < 3; i++) {
      const a = t * 0.23 + i * 2.21 - 0.37,
        x = 160 * Math.cos(a),
        y = 106 * Math.sin(a),
        s = [13, 7, 5][i];
      c.drawImage(planet((i + 1) % 3), x - s, y - s, 2 * s, 2 * s);
    }
  }
  c.restore();
}
export const fmt = (n) =>
  new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
export const analogies = (n) => [
  [n / 8200000, "座纽约", "每个 Token 代表一个人，每城按 820 万人计"],
  [n / 100000, "本长篇小说", "每本按 10 万 Token 计"],
  [n / 86400, "天", "每秒读一个 Token，昼夜不停"],
];
// A fixed print of the foil finish. Keep the lettering clear of the prism.
function posterFoil(c) {
  c.save();
  c.globalCompositeOperation = "screen";
  const sheen = c.createLinearGradient(-190, -265, 190, 130);
  [
    "#84cfff08",
    "#c398ff21",
    "#ffb6cd30",
    "#ffefbf3b",
    "#86ffe823",
    "#93aaff14",
    "#cb97ff06",
  ].forEach((color, i) => sheen.addColorStop(i / 6, color));
  c.fillStyle = sheen;
  c.fillRect(-194, -291, 388, 582);
  const fade = c.createLinearGradient(0, -291, 0, 145);
  fade.addColorStop(0, "#ffffff00");
  fade.addColorStop(0.28, "#ffeac735");
  fade.addColorStop(0.57, "#afffff42");
  fade.addColorStop(1, "#c6afff00");
  c.strokeStyle = fade;
  c.lineWidth = 0.85;
  c.rotate(0.24);
  c.beginPath();
  for (let i = -16; i <= 16; i++) {
    const d = i * 43;
    c.moveTo(d, -420);
    c.lineTo(d, 420);
    c.moveTo(-420, d);
    c.lineTo(420, d);
    c.moveTo(-420, d + 420);
    c.lineTo(420, d - 420);
  }
  c.stroke();
  c.restore();
}

export function poster(s, user, prints, host) {
  const a = document.createElement("canvas"),
    controls = document.createElement("div");
  a.className = "poster";
  controls.className = "layouts";
  function paint(vertical) {
    a.width = vertical ? 1350 : 2400;
    a.height = vertical ? 2400 : 1350;
    const c = a.getContext("2d");
    sky(c, a.width, a.height);
    function label(str, x, y, size, color = "#fff", weight = 600, width = 990) {
      c.font = weight + " " + size + "px system-ui";
      c.fillStyle = color;
      c.fillText(str, x, y, width);
    }
    const x = vertical ? 120 : 105;
    const g = c.createLinearGradient(x, 0, x + 1030, 0);
    const palette = ["#ffe1ff", "#c1eaff", "#e2ffe6", "#fff0c4", "#f7d9ff"];
    palette.forEach((v, i) => g.addColorStop(i / 4, v));
    c.font = "700 41px DshOrbitron, sans-serif";
    c.fillStyle = "#e6f4ff";
    drawMark(c, x + 30, 128);
    c.fillText("DSH UNIVERSE   " + s.year, x + 83, 144);
    label(fmt(s.total) + " tokens", x, 330, 150, g, 800, vertical ? 1110 : 810);
    label(
      s.top.length +
        " 个模型   ·   " +
        s.count.toLocaleString() +
        " 条用量记录",
      x,
      409,
      40,
      "#b3c8df",
      500,
    );
    const columns = [
      ["最常用模型", s.top[0][0], "占全年 Token 的 " + s.share + "%"],
      [
        "用量换算",
        Number((s.total / 100000).toPrecision(3)) + " 本长篇小说",
        "每本按 10 万 Token 计",
      ],
      ["年度足迹", s.days + " 个活跃日", s.peak[0] + " 用量最高"],
    ];
    columns.forEach(([title, value, detail], i) => {
      const y = 600 + i * (vertical ? 286 : 247);
      c.fillStyle = "#a2d8ff36";
      c.fillRect(x, y - 123, vertical ? 1110 : 970, 2);
      c.save();
      c.translate(x + 113, y);
      c.scale(0.54, 0.54);
      art(c, i + 1);
      c.restore();
      const textX = x + (vertical ? 265 : 226);
      label(title, textX, y - 52, 32, "#afcedf");
      label(value, textX, y + 22, 57, "white", 750, vertical ? 835 : 513);
      label(detail, textX, y + 83, 34, "#bdcfe7", 400);
    });
    // Let the fan overlap the rules while keeping the text inside its own column.
    const cx = vertical ? 675 : 1620,
      cy = vertical ? 1805 : 654,
      scale = vertical ? 1.085 : 1.24,
      spacing = vertical ? 427 : 477;
    c.textAlign = "center";
    label(
      "✦    A N N U A L    C O L L E C T I O N    ✦",
      cx,
      cy - 405 * scale,
      29,
      "#b6d1de",
    );
    // Change the poster composition without changing the pack's reveal order.
    const slots = [-1, 1];
    const layers = prints.map((img, i) => {
      const foil = s.cards[i].foil;
      return { img, foil, slot: foil ? 0 : slots.shift() };
    });
    layers.sort((a, b) => Number(a.foil) - Number(b.foil));
    layers.forEach(({ img, foil, slot }) => {
      c.save();
      c.translate(
        cx + slot * spacing + (slot === 1 ? 10 : 0),
        cy + (foil ? -12 : 52),
      );
      const size = scale * (foil ? 1.075 : vertical ? 0.955 : 0.985);
      c.scale(size, size);
      c.rotate(slot * (vertical ? 0.037 : 0.048));
      c.beginPath();
      c.roundRect(-194, -291, 388, 582, 18);
      c.shadowColor = foil ? "#8be5ff99" : "#000b";
      c.shadowBlur = 52;
      c.fillStyle = "#101527";
      c.fill();
      c.shadowBlur = 0;
      if (foil) {
        const edge = c.createLinearGradient(-194, -291, 194, 291);
        palette.forEach((v, i) => edge.addColorStop(i / 4, v));
        c.strokeStyle = edge;
      } else c.strokeStyle = "#bfdbff88";
      c.lineWidth = 5;
      c.stroke();
      c.clip();
      c.drawImage(img, -194, -291, 388, 582);
      if (foil) posterFoil(c);
      c.restore();
    });
    // The signature is centered under the collection, sized to the actual name.
    c.save();
    c.translate(cx, vertical ? 2282 : 1190);
    const signature = user || "DSH UNIVERSE";
    c.font = "700 44px system-ui";
    const textWidth = Math.min(730, c.measureText(signature).width);
    const half = (textWidth + 316) / 2;
    const ink = c.createLinearGradient(-half, 0, half, 0);
    palette.forEach((v, i) => ink.addColorStop(i / 4, v));
    for (const dir of [-1, 1]) {
      const rule = c.createLinearGradient(
        dir * (half + 24),
        0,
        dir * (half + 185),
        0,
      );
      rule.addColorStop(0, "#aacde699");
      rule.addColorStop(1, "#aacde600");
      c.fillStyle = rule;
      c.fillRect(dir * (half + 24), -1, dir * 161, 2);
      dot(c, dir * (half + 24), 0, 4, "#c1eaff");
    }
    c.beginPath();
    c.roundRect(-half, -52, 2 * half, 104, 52);
    c.fillStyle = "#071426df";
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 2;
    c.globalAlpha = 0.65;
    c.stroke();
    c.globalAlpha = 1;
    c.save();
    c.translate(62 - half, 0);
    c.rotate(-0.42);
    c.shadowColor = "#9bdcff";
    c.shadowBlur = 14;
    dot(c, 0, 0, 16, "#d0e7ff");
    c.beginPath();
    c.ellipse(0, 0, 31, 9, 0, 0, 2 * Math.PI);
    c.strokeStyle = "#f9dffe";
    c.lineWidth = 3;
    c.stroke();
    dot(c, 27, -14, 3, "#fff");
    c.restore();
    c.fillStyle = ink;
    c.textAlign = "left";
    c.fillText(signature, 110 - half, 15, 730);
    c.fillStyle = "#c1eaff63";
    c.fillRect(half - 172, -24, 2, 48);
    c.font = "700 34px DshOrbitron,sans-serif";
    c.fillStyle = "#b9cedf";
    c.fillText(String(s.year), half - 144, 13, 116);
    c.restore();
    Array.from(controls.children).forEach((b, i) =>
      b.setAttribute("aria-pressed", String(!!i === vertical)),
    );
  }
  ["横版", "竖版"].forEach((name, i) => {
    const b = document.createElement("button");
    b.textContent = name;
    b.onclick = () => paint(!!i);
    controls.append(b);
  });
  host.append(a, controls);
  paint(
    host.clientWidth < host.clientHeight ||
      host.closest("main").clientWidth < 660,
  );
  return a;
}
