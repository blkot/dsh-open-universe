// Simplified three-arm mark from the plugin's icon.svg for small sizes.
const arm =
  "M-14 -18 C-5 -58 45 -63 74 -34 C62 -60 26 -85 -13 -72 C-54 -58 -55 -21 -36 4 C-34 -10 -25 -17 -14 -18Z";
const colors = ["#91f6de", "#92baff", "#dfadff"];
export const mark = `<svg aria-hidden="true" viewBox="-80 -80 160 160" style="width:1.42em;height:1.42em;vertical-align:middle;pointer-events:none">${colors.map((color, i) => `<path fill="${color}" transform="rotate(${120 * i - 18})" d="${arm}"/>`).join("")}<circle r="14" fill="#fff7d6"/></svg>`;
export function drawMark(c, x, y) {
  c.save();
  c.translate(x, y);
  c.scale(0.39, 0.39);
  c.rotate(-Math.PI / 10);
  const path = new Path2D(arm);
  for (const color of colors) {
    c.fillStyle = color;
    c.fill(path);
    c.rotate((2 * Math.PI) / 3);
  }
  c.beginPath();
  c.arc(0, 0, 14, 0, Math.PI * 2);
  c.fillStyle = "#fff7d6";
  c.fill();
  c.restore();
}
