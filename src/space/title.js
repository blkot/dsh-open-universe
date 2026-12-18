// A stepped arcade wordmark drawn at low resolution before nearest-neighbour scaling.
function wordmark() {
  const glyphs = {
    U: [
      [0, 0],
      [8, 0],
      [8, 24],
      [13, 24],
      [13, 0],
      [21, 0],
      [21, 28],
      [17, 32],
      [4, 32],
      [0, 28],
    ],
    N: [
      [0, 0],
      [8, 0],
      [14, 14],
      [14, 0],
      [21, 0],
      [21, 32],
      [13, 32],
      [7, 17],
      [7, 32],
      [0, 32],
    ],
    I: [
      [0, 0],
      [9, 0],
      [9, 32],
      [0, 32],
    ],
    V: [
      [0, 0],
      [8, 0],
      [11, 21],
      [15, 0],
      [23, 0],
      [16, 32],
      [6, 32],
    ],
    E: [
      [0, 0],
      [20, 0],
      [20, 7],
      [8, 7],
      [8, 12],
      [18, 12],
      [18, 19],
      [8, 19],
      [8, 25],
      [20, 25],
      [20, 32],
      [0, 32],
    ],
    R: [
      [0, 0],
      [18, 0],
      [22, 4],
      [22, 16],
      [18, 20],
      [23, 32],
      [14, 32],
      [10, 21],
      [8, 21],
      [8, 32],
      [0, 32],
    ],
    S: [
      [4, 0],
      [21, 0],
      [21, 9],
      [14, 9],
      [14, 7],
      [8, 7],
      [8, 12],
      [17, 12],
      [21, 16],
      [21, 28],
      [17, 32],
      [0, 32],
      [0, 23],
      [7, 23],
      [7, 25],
      [13, 25],
      [13, 20],
      [4, 20],
      [0, 16],
      [0, 4],
    ],
  };
  const canvas = document.createElement("canvas");
  canvas.width = 190;
  canvas.height = 40;
  const c = canvas.getContext("2d");
  let x = 2;
  for (const char of "UNIVERSE") {
    const poly = glyphs[char],
      width = Math.max(...poly.map((p) => p[0]));
    c.beginPath();
    poly.forEach(([a, b]) => c.lineTo(x + a, b));
    c.closePath();
    if (char === "R") c.rect(x + 8, 7, 6, 7);
    const pixels = [];
    for (let j = 0; j < 32; j++)
      for (let i = 0; i < width; i++) {
        if ((j === 0 || j === 31) && (i === 0 || i === width - 1)) continue;
        if (c.isPointInPath(x + i + 0.5, j + 0.5, "evenodd"))
          pixels.push([x + i + Math.round((31 - j) * 0.2), j + 1]);
      }
    const colors = c.createLinearGradient(0, 1, 0, 33);
    for (const [k, color] of [
      [0, "#e9ffae"],
      [0.045, "#222b18"],
      [0.16, "#101820"],
      [0.18, "#4b5729"],
      [0.42, "#ceee5e"],
      [0.51, "#fffed9"],
      [0.57, "#e8ff91"],
      [0.75, "#8fa331"],
      [1, "#535a22"],
    ])
      colors.addColorStop(k, color);
    for (const [a, b, color] of [
      [1, 4, "#8d9938"],
      [1, 3, "#0b1114"],
      [1, 1, "#151d11"],
      [-1, 0, "#9cae51"],
      [0, -1, "#feffd4"],
      [0, 0, colors],
    ]) {
      c.fillStyle = color;
      for (const [i, j] of pixels) c.fillRect(i + a, j + b, 1, 1);
    }
    x += width + 3;
  }
  return canvas;
}
/** Hit area of the small edit pencil beside the startup username line, in CRT pixels. */
export function titleEditBox(user, c) {
  c.save();
  c.font = "49px DshVT,monospace";
  const label = user ? user + "  /  YEAR IN TOKENS" : "YOUR YEAR IN TOKENS";
  const width = Math.min(760, c.measureText(label).width);
  c.restore();
  const cx = 518 - width / 2 - 30,
    cy = 488;
  return { x: cx - 28, y: cy - 28, w: 56, h: 56, cx, cy };
}

function pencil(c, x, y, size, hot) {
  const s = size;
  c.save();
  c.translate(x, y);
  c.rotate(-Math.PI / 4);
  c.shadowColor = "#ddff71";
  c.shadowBlur = hot ? 16 : 0;
  c.fillStyle = hot ? "#f7ffd7" : "#dfe97f";
  c.fillRect(-s * 0.24, -s * 0.13, s * 0.52, s * 0.26);
  c.fillRect(s * 0.28, -s * 0.13, s * 0.16, s * 0.26);
  c.beginPath();
  c.moveTo(-s * 0.24, -s * 0.13);
  c.lineTo(-s * 0.54, 0);
  c.lineTo(-s * 0.24, s * 0.13);
  c.closePath();
  c.fill();
  c.shadowBlur = 0;
  c.fillStyle = "#263010";
  c.fillRect(s * 0.26, -s * 0.15, Math.max(2, s * 0.055), s * 0.3);
  c.fillStyle = "#0c1209";
  c.beginPath();
  c.moveTo(-s * 0.46, -s * 0.035);
  c.lineTo(-s * 0.54, 0);
  c.lineTo(-s * 0.46, s * 0.035);
  c.closePath();
  c.fill();
  c.restore();
}

export function makeTitle() {
  const logo = wordmark();
  return (c, year, hot, ready, archive = false, user = "", editHot = false) => {
    c.save();
    c.fillStyle = "#080e15";
    c.fillRect(0, 0, 1024, 700);
    for (let i = 1; i < 85; i++) {
      c.fillStyle = "rgba(204,237,255," + (0.06 + (0.48 * (i % 7)) / 7) + ")";
      c.fillRect(
        (i * 521.69) % 1024,
        (i * i * 8.37) % 700,
        i % 9 ? 1 : 3,
        i % 9 ? 1 : 3,
      );
    }
    const shine = c.createRadialGradient(73, 90, 8, 73, 90, 540);
    shine.addColorStop(0, "#f3a45944");
    shine.addColorStop(1, "#88482000");
    c.fillStyle = shine;
    c.fillRect(0, 0, 1024, 700);
    c.fillStyle = "#ffcf8e19";
    c.beginPath();
    c.ellipse(96, 83, 74, 21, -0.37, 0, Math.PI * 2);
    c.fill();
    c.textAlign = "center";
    function text(str, y, size) {
      c.font = size + "px DshVT,monospace";
      c.fillStyle = "#454b19";
      c.fillText(str, 516, y + 5, 850);
      const tint = c.createLinearGradient(0, y - size * 0.62, 0, y);
      tint.addColorStop(0, "#fffdd9");
      tint.addColorStop(0.5, "#d6f16c");
      tint.addColorStop(1, "#8e9c31");
      c.fillStyle = tint;
      c.fillText(str, 512, y, 850);
    }
    if (archive) {
      text("DSH UNIVERSE  /  " + year, 112, 65);
      for (const i of [-1, 1, 0]) {
        c.save();
        c.translate(512 + i * 112, 240 + Math.abs(i) * 22);
        c.rotate(i * 0.19);
        c.fillStyle = "#101822";
        c.fillRect(-65, -84, 130, 168);
        c.strokeStyle = i ? "#8cae94" : "#d8ea85";
        c.lineWidth = 5;
        c.strokeRect(-65, -84, 130, 168);
        c.fillStyle = c.strokeStyle;
        for (let j = -5; j <= 5; j++) {
          const w = 5 + 10 * Math.max(0, 4 - Math.abs(j) * 2);
          c.fillRect(-w, j * 9, w * 2, 9);
        }
        c.restore();
      }
      c.fillStyle = "#dae890";
      c.font = "bold 62px monospace";
      c.fillText("你的年度卡包", 512, 420);
      c.font = "34px monospace";
      c.fillStyle = "#b2bdb6";
      c.fillText("模型偏好 · 活跃时段 · 航行足迹", 512, 484);
    } else {
      text("DEEPSEEK HARNESS", 165, 76);
      c.imageSmoothingEnabled = false;
      c.shadowColor = "#ddff7138";
      c.shadowBlur = 16;
      c.drawImage(logo, 89, 197, 866, 171);
      c.save();
      c.translate(512, 433);
      c.transform(1.27, 0, -0.16, 1, 0, 0);
      c.translate(-512, -433);
      text(String(year), 433, 116);
      c.restore();
      const editBox = titleEditBox(user, c);
      c.font = "49px DshVT,monospace";
      c.fillStyle = "#e7ef82";
      c.fillText(
        user ? user + "  /  YEAR IN TOKENS" : "YOUR YEAR IN TOKENS",
        518,
        505,
        760,
      );
      if (ready) pencil(c, editBox.cx, editBox.cy, 40, editHot);
    }
    c.shadowBlur = 0;
    if (ready) {
      // Paint the Enter key on the phosphor surface. The DOM only receives input.
      c.fillStyle = "#44491f";
      c.fillRect(273, 535, 494, 76);
      c.fillStyle = "#f8ffd7";
      c.fillRect(265, 527, 494, 76);
      c.fillStyle = hot ? "#f1ff96" : "#cfdf67";
      c.fillRect(269, 531, 490, 72);
      c.font = "54px DshVT,monospace";
      c.fillStyle = "#111812";
      if (archive) c.font = "bold 44px monospace";
      c.fillText(archive ? "领取卡包" : "ENTER YOUR UNIVERSE", 512, 581, 442);
      if (hot) {
        c.fillStyle = "#e2ec95";
        c.fillText(">", 242, 581);
        c.fillText("<", 782, 581);
      }
    }
    c.restore();
  };
}

// Both the resting monitor and the first frames of the portal use the
// same display response. Apply it after conversion to display colour.
export const phosphor = `
vec3 oldGlass(vec3 rgb, vec2 uv){
  float pitch=clamp(floor(1.0/(max(fwidth(uv.x),.0001)*260.)+.5),2.,5.);
  vec2 edge=step(mod(gl_FragCoord.xy,pitch),vec2(.75));
  vec3 triad=vec3(1.)+.055*cos(gl_FragCoord.x*6.283185/pitch+vec3(0.,2.094,4.188));
  vec2 p=uv*2.-1.;
  float beam=.80-.15*smoothstep(.34,1.78,dot(p,p));
  vec3 signal=rgb*beam*(1.-.09*rgb);
  return vec3(.009,.012,.013)+signal*triad*(1.-.17*edge.x)*(1.-.24*edge.y);
}
`;
