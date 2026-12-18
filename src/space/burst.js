// One screen-space flash for the foil reveal. Independent of camera aspect and deck tilt.
export function foilBurst(host) {
  const layer = document.createElement("canvas");
  layer.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:8";
  layer.hidden = true;
  host.append(layer);
  const ctx = layer.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const sparks = Array.from({ length: 580 }, (_, i) => {
    const angle = 2.399963 * i + Math.random() * 0.12;
    return {
      x: Math.cos(angle),
      y: Math.sin(angle),
      size: i % 10 === 0 ? 4 + Math.random() * 6 : 0.65 + Math.random() * 2,
      delay: i % 4 === 0 ? Math.random() * 0.24 : 0,
      speed: 0.24 + Math.random() ** 0.76,
      phase: Math.random() * 6.28,
      life: 0.78 + Math.random() * 0.82,
      color: ["#fff8e6", "#ffe19c", "#ffaff0", "#b4eaff", "#fff"][i % 5],
    };
  });
  let start = null;
  function clear() {
    start = null;
    layer.hidden = true;
  }
  function paint(time) {
    if (start === null) return;
    const t = (time - start) / 1.65;
    if (t > 1.85 || reduce.matches) return clear();
    const w = host.clientWidth,
      h = host.clientHeight,
      dpr = Math.min(devicePixelRatio, 1.6);
    if (
      layer.width !== Math.round(w * dpr) ||
      layer.height !== Math.round(h * dpr)
    ) {
      layer.width = Math.round(w * dpr);
      layer.height = Math.round(h * dpr);
    }
    layer.hidden = false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const cx = w * 0.5,
      cy = h * 0.405,
      unit = Math.min(w, h) / 750;
    const glow = ctx.createRadialGradient(
      cx,
      cy,
      0,
      cx,
      cy,
      Math.hypot(w, h) * 0.56,
    );
    glow.addColorStop(0, "#fffbe9");
    glow.addColorStop(0.32, "#ffca88aa");
    glow.addColorStop(0.7, "#ac74ff5a");
    glow.addColorStop(1, "#8150ff00");
    ctx.globalAlpha = Math.exp(-t * 4.9);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    for (const s of sparks) {
      const a = t - s.delay;
      if (a < 0 || a > s.life) continue;
      const dist = Math.hypot(w, h) * 0.57 * s.speed;
      const r = dist * (1 - Math.exp(-a * 4.6));
      const x = cx + s.x * r,
        y = cy + s.y * r + a * a * h * 0.16;
      const fade = 1 - a / s.life;
      const size =
        s.size * Math.min(1.6, Math.max(0.7, unit)) * Math.sqrt(fade);
      ctx.globalAlpha = fade * (0.78 + 0.22 * Math.sin(s.phase + 16 * a));
      ctx.fillStyle = ctx.strokeStyle = s.color;
      if (a < 0.38) {
        const tail = r * 0.24 * Math.exp(-a * 9);
        ctx.lineWidth = Math.max(0.6, size * 0.48);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - s.x * tail, y - s.y * tail);
        ctx.stroke();
      }
      if (s.size > 3) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(0.32 * Math.sin(s.phase + a * 6));
        ctx.beginPath();
        for (let j = 0; j < 8; j++) {
          const l = j % 2 ? size * 0.22 : size * 1.45;
          ctx.lineTo(
            l * Math.cos((j * Math.PI) / 4),
            l * Math.sin((j * Math.PI) / 4),
          );
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
    // Hold the first frame white even if a slow renderer missed the scheduled instant.
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - 0.032) / 0.19) ** 2;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }
  return {
    dispose: () => layer.remove(),
    clear,
    paint,
    fire(time) {
      if (!reduce.matches) start = time;
    },
  };
}
