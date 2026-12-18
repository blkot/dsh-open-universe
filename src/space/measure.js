import * as T from "three";

// Illustrative scales calibrated to the rounded examples on the supplied card.
export function measures(total) {
  return [
    [8200000, "座纽约的人口", "每座城市按 820 万人估算"],
    [8987, "片夜空的繁星", "每片夜空按约 9,000 颗星估算"],
    [26000000, "个 1998 年的互联网", "按约 2,600 万个网页估算"],
    [140000, "只果蝇的脑神经元", "每只按约 14 万个神经元估算"],
  ].map(([unit, label, detail], i) => {
    const n = total / unit;
    return {
      title:
        n.toLocaleString(
          "zh-CN",
          n < 1
            ? { maximumSignificantDigits: 2 }
            : { maximumFractionDigits: i === 0 || n < 10 ? 1 : 0 },
        ) +
        " " +
        label,
      detail,
    };
  });
}
const V = (...a) => new T.Vector3(...a);
export function populate(bodies, { rand, TAU, glow, texture }) {
  const [crowd, nebula, tunnel, cell] = bodies;
  const disc = texture(32, 32, (c) => {
    c.fillStyle = "white";
    c.beginPath();
    c.arc(16, 16, 15, 0, TAU);
    c.fill();
  });
  function particles(parent, count, size, sample, add = true) {
    const pos = [],
      rgb = [];
    for (let i = 0; i < count; i++) {
      const [point, color, light = 1] = sample(i);
      pos.push(...point);
      rgb.push(...new T.Color(color).multiplyScalar(light).toArray());
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    const obj = new T.Points(
      geo,
      new T.PointsMaterial({
        size,
        map: disc,
        alphaTest: 0.2,
        vertexColors: true,
        transparent: add,
        depthWrite: !add,
        blending: add ? T.AdditiveBlending : T.NormalBlending,
      }),
    );
    parent.add(obj);
    return obj;
  }
  const palette = [0xff6930, 0xffb23c, 0xe43223, 0x4874ff, 0xffead1, 0x34de98];
  particles(
    crowd,
    4800,
    0.039,
    (i) => {
      const y = 1 - (i + 0.5) / 2400,
        r = Math.sqrt(1 - y * y),
        a = i * 2.399963;
      return [
        V(r * Math.cos(a), y, r * Math.sin(a)),
        palette[Math.floor(rand() * 6)],
      ];
    },
    false,
  );
  particles(crowd, 460, 0.019, () => [
    V(rand() - 0.5, rand() - 0.5, rand() - 0.5)
      .normalize()
      .multiplyScalar(1 + rand() * 0.42),
    palette[Math.floor(rand() * 6)],
  ]);
  glow(crowd, 0xff8135, 3.2, 0.23);
  // A logarithmic spiral with dusty arms, star nurseries and a hot core.
  const spiral = particles(nebula, 9600, 0.017, (i) => {
    const r = rand() ** 0.8 * 1.34,
      theta =
        ((i % 4) * TAU) / 4 +
        4.6 * Math.log(r + 0.26) +
        (rand() + rand() - 1) * 0.85;
    return [
      V(
        r * Math.cos(theta),
        (rand() + rand() - 1) * (0.12 + 0.25 * (1 - r) ** 2),
        r * Math.sin(theta),
      ),
      r < 0.27 ? 0xffe6be : i % 3 ? 0x75baff : 0xff79ce,
      0.3 + rand() ** 3 * 1.7,
    ];
  });
  for (let i = 0; i < 42; i++) {
    const r = 0.16 + rand(),
      a = ((i % 4) * TAU) / 4 + 4.6 * Math.log(r + 0.26);
    glow(
      nebula,
      i % 2 ? 0x4962ff : 0xff469f,
      0.35 + rand() * 0.63,
      0.24,
      r * Math.cos(a),
      0,
      r * Math.sin(a),
    );
  }
  glow(nebula, 0xffaf94, 1.5, 0.9);
  glow(nebula, 0xfff4bf, 0.56, 1);
  nebula.rotation.z = 0.45;
  // Two mouths joined by a flared throat, with luminous helical data paths.
  const throat = (v, a) => {
    const r = 0.155 + 0.84 * v * v;
    return V(r * Math.cos(a), v * 1.16, r * Math.sin(a));
  };
  const lines = [];
  for (let j = 0; j < 36; j++) {
    for (let i = 0; i < 48; i++) {
      const point = (k) => throat(k / 24 - 1, (j * TAU) / 36 + k * 0.077);
      lines.push(...point(i), ...point(i + 1));
    }
  }
  for (let j = 0; j <= 24; j++)
    for (let i = 0; i < 80; i++)
      lines.push(
        ...throat(j / 12 - 1, (i * TAU) / 80),
        ...throat(j / 12 - 1, ((i + 1) * TAU) / 80),
      );
  tunnel.add(
    new T.LineSegments(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute(lines, 3),
      ),
      new T.LineBasicMaterial({
        color: 0xb886ff,
        transparent: true,
        opacity: 0.35,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  const streams = particles(tunnel, 2200, 0.019, (i) => {
    const v = rand() * 2 - 1;
    return [
      throat(v, ((i % 7) * TAU) / 7 + v * 1.86 + rand() * 0.06),
      i % 2 ? 0x76fcff : 0xf99cff,
    ];
  });
  for (const y of [-1.16, 1.16]) glow(tunnel, 0x7f4aff, 2.65, 0.52, 0, y, 0);
  glow(tunnel, 0x36d8ff, 1.42, 0.85);
  tunnel.rotation.z = -0.48;
  // A soma with tapering, recursively branching dendrites and travelling impulses.
  const soma = new T.IcosahedronGeometry(0.255, 5),
    p = soma.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = V().fromBufferAttribute(p, i);
    v.multiplyScalar(1 + 0.19 * Math.sin(31 * v.x) * Math.cos(20 * v.z));
    p.setXYZ(i, ...v);
  }
  cell.add(
    new T.Mesh(
      soma,
      new T.MeshBasicMaterial({
        color: 0xff9850,
        transparent: true,
        opacity: 0.55,
      }),
    ),
  );
  glow(cell, 0xff7121, 1.55, 0.98);
  glow(cell, 0xfffdb9, 0.45, 1);
  const branches = [],
    colors = [],
    paths = [];
  function branch(origin, dir, depth) {
    const points = [origin];
    let end = origin;
    for (let k = 0; k < 6; k++) {
      const next = end
        .clone()
        .addScaledVector(dir, 0.036 + depth * 0.011)
        .add(V(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.075));
      for (let n = 0; n <= depth * 2; n++) {
        const offset = V(
          rand() - 0.5,
          rand() - 0.5,
          rand() - 0.5,
        ).multiplyScalar(0.016 * depth);
        branches.push(...end.clone().add(offset), ...next.clone().add(offset));
        const color = new T.Color(
          [0x57bcac, 0x5dfbdb, 0xf8bb73, 0xff8752][depth],
        );
        colors.push(...color, ...color);
      }
      points.push(next);
      end = next;
    }
    if (depth > 0)
      for (let n = 0; n < 2; n++)
        branch(
          end,
          dir
            .clone()
            .add(
              V(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(1.55),
            )
            .normalize(),
          depth - 1,
        );
    if (depth === 2) paths.push(new T.CatmullRomCurve3(points));
  }
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4;
    branch(V(), V(Math.cos(a), Math.sin(a), rand() * 1.6 - 0.8).normalize(), 3);
  }
  const tree = new T.BufferGeometry();
  tree.setAttribute("position", new T.Float32BufferAttribute(branches, 3));
  tree.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  cell.add(
    new T.LineSegments(
      tree,
      new T.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.64,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  );
  const pulses = paths.map(() => glow(cell, 0x92fffa, 0.21, 1));
  return (t) => {
    spiral.rotation.y = t * 0.13;
    streams.rotation.y = t * 1.25;
    pulses.forEach((spark, i) =>
      paths[i].getPoint((t * 0.64 + i * 0.381) % 1, spark.position),
    );
    bodies.forEach((o, i) => (o.rotation.y = t * [0.27, 0.09, 0.26, 0.18][i]));
  };
}
