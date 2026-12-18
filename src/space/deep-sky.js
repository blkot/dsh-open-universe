import * as T from "three";

// Build the distant objects once. A separate seed leaves the planetary
// terrain and collectible artwork unchanged when the background is tuned.
export function makeDeepSky({ sky, texture, group }) {
  const root = group(sky),
    worlds = group(root),
    galaxies = group(root);
  let seed = 91378;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const tau = Math.PI * 2;
  const normal = () => rand() + rand() + rand() + rand() - 2;
  function direction(i, count, d) {
    const y = 1 - (2 * (i + rand() * 0.8)) / count,
      r = Math.sqrt(1 - y * y),
      a = i * 2.399963 + rand() * 0.23;
    return new T.Vector3(r * Math.cos(a), y, r * Math.sin(a)).multiplyScalar(d);
  }
  // Small shaded discs, a rim catching light, and a much fainter halo.
  const positions = [],
    colors = [],
    sizes = [];
  const palette = [0xb1d5ff, 0xffcc8b, 0x89fff5, 0xc0a4ff, 0xffaf93, 0xe7edff];
  for (let i = 0; i < 2470; i++) {
    const d = 62 + rand() * 98;
    positions.push(...direction(i, 2470, d));
    sizes.push(0.0023 + 0.0062 * rand() ** 3);
    colors.push(
      ...new T.Color(palette[i % palette.length])
        .multiplyScalar(0.32 + 0.68 * rand())
        .toArray(),
    );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("tint", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("size", new T.Float32BufferAttribute(sizes, 1));
  const material = new T.ShaderMaterial({
    uniforms: { pixels: { value: 800 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec3 tint;attribute float size;uniform float pixels;varying vec3 col;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(pixels*size*4.*length(position)/max(1.,-p.z),4.,56.);
      col=tint;
    }`,
    fragmentShader: `varying vec3 col;
    void main(){
      vec2 q=(gl_PointCoord-.5)*8.;
      float r=length(q);
      float disc=1.-smoothstep(.8,1.07,r);
      float light=max(0.,dot(vec3(q,sqrt(max(0.,1.-r*r))),vec3(-.55,-.57,.6)));
      float alpha=disc*.85+.32*exp(-r*r*.38);
      vec3 c=col*mix(.8,.18+.87*light+.33*pow(min(1.,r),4.),disc);
      gl_FragColor=vec4(c,min(1.,alpha));
      #include <colorspace_fragment>
    }`,
  });
  const planets = new T.Points(geo, material);
  planets.renderOrder = -3;
  worlds.add(planets);

  // Star clouds are drawn with individual dust lanes and clusters into
  // reusable transparent textures, not composited onto the host page.
  function cloud(type) {
    return texture(384, 384, (c) => {
      c.translate(192, 192);
      c.globalCompositeOperation = "lighter";
      function mist(x, y, rx, ry, color, opacity) {
        c.save();
        c.translate(x, y);
        c.scale(rx, ry);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, color);
        g.addColorStop(1, "transparent");
        c.globalAlpha = opacity;
        c.fillStyle = g;
        c.fillRect(-1, -1, 2, 2);
        c.restore();
      }
      const elliptic = type === 2,
        edge = type === 3,
        barred = type === 1;
      const flatten = [0.74, 0.91, 0.62, 0.16][type];
      mist(0, 0, 176, 176 * flatten, elliptic ? "#f2bc83" : "#677bed", 0.31);
      if (barred) mist(0, 0, 94, 17, "#e09778", 0.45);
      for (let i = 0; i < 9400; i++) {
        const r = rand() ** 1.32;
        let x, y;
        if (elliptic || edge) {
          const spread = edge ? 112 : 91;
          x = normal() * spread;
          y = normal() * spread * flatten;
        } else {
          const arm = ((i % (barred ? 2 : 3)) * tau) / (barred ? 2 : 3);
          const a = arm + 4.8 * r + (rand() - 0.5) * 0.27;
          const d = r * (barred ? 124 : 151);
          x =
            d * Math.cos(a) +
            normal() * 10 +
            (barred ? Math.cos(arm) * 43 * (1 - r) : 0);
          y = (d * Math.sin(a) + normal() * 10) * flatten;
        }
        const radius = Math.hypot(x, y / flatten);
        if (radius > 164) continue;
        const hot = radius < 35 || elliptic;
        c.fillStyle = hot
          ? i % 3
            ? "#ffe3b6"
            : "#fff6dd"
          : i % 7
            ? "#a0c7ff"
            : "#ff95c4";
        c.globalAlpha = (0.09 + rand() * 0.62) * (1 - radius / 168) ** 0.7;
        const size = 0.45 + rand() ** 4 * 1.8;
        c.fillRect(x, y, size, size);
        if (i % 64 === 0) mist(x, y, 14, 11, c.fillStyle, 0.1);
      }
      c.globalAlpha = 1;
      mist(0, 0, 57, edge ? 21 : 43, "#ffbf8d", 0.68);
      mist(0, 0, 21, edge ? 10 : 18, "#ffedd3", 0.96);
      if (edge) {
        c.globalCompositeOperation = "destination-out";
        mist(0, 4, 163, 5, "#000", 0.93);
      }
    });
  }
  const maps = Array.from({ length: 4 }, (_, i) => cloud(i));
  for (let i = 0; i < 202; i++) {
    const type = i % 4;
    const mat = new T.SpriteMaterial({
      map: maps[type],
      rotation: (rand() - 0.5) * 2.6,
      opacity: (type === 2 ? 0.48 : 0.74) * (0.34 + rand() * 0.42),
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    const item = new T.Sprite(mat);
    item.position.copy(direction(i, 202, 235 + rand() * 60));
    item.scale.setScalar(19 + rand() ** 2 * 30);
    item.renderOrder = -4;
    galaxies.add(item);
  }
  return (view, pixels, show) => {
    root.visible = show;
    if (!show) return;
    material.uniforms.pixels.value = pixels;
    // The closer points have stronger parallax than the distant galaxies.
    worlds.position.copy(view.position).multiplyScalar(-0.12);
    galaxies.position.copy(view.position).multiplyScalar(-0.035);
  };
}
