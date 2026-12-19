import * as T from "three";

// Low-poly planet styling toggle. Set true to restore faceted terrain and flat shading.
export const LOW_POLY = false;

// Rank order, not radial order. Allow for rings and the satellite solar panels.
export const modelOrbits = [6.9, 3.7, 10.4];
export const modelBelt = modelOrbits[2] + 3.25;

export function tools(scene) {
  const group = (p) => {
    let g = new T.Group();
    p.add(g);
    return g;
  };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
    smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
    ease = (x) => 1 - (1 - clamp(x)) ** 3,
    lerp = (a, b, t) => a + (b - a) * t;
  let seed = 32813;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const TAU = Math.PI * 2;
  function texture(w, h, paint) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d"), w, h);
    let t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const stars = new T.BufferGeometry(),
    pts = [],
    cols = [];
  for (let i = 0; i < 6800; i++) {
    const d = 45 + rand() * 55,
      a = TAU * rand(),
      z = 2 * rand() - 1,
      r = Math.sqrt(1 - z * z);
    pts.push(d * r * Math.cos(a), d * z, d * r * Math.sin(a));
    const c = new T.Color(
      [0x88caff, 0xffe4b6, 0xeeeeff, 0xc7bbff][i % 4],
    ).multiplyScalar(rand() ** 3 + 0.12);
    cols.push(...c.toArray());
  }
  stars.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  stars.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  const sky = new T.Points(
    stars,
    new T.PointsMaterial({
      size: 0.098,
      vertexColors: true,
      transparent: true,
      opacity: 0.83,
      depthWrite: false,
    }),
  );
  scene.add(sky);
  const glowMap = texture(256, 256, (c) => {
    let g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "white");
    g.addColorStop(0.26, "#ffffff8a");
    g.addColorStop(0.62, "#ffffff28");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  function glow(p, color, size, opacity, x = 0, y = 0, z = 0) {
    let sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glowMap,
        color,
        opacity,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    sprite.scale.setScalar(size);
    sprite.position.set(x, y, z);
    p.add(sprite);
    return sprite;
  }

  return { sky, texture, clamp, smooth, ease, lerp, group, glow, rand, TAU };
}
