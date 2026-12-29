import { stream, flagText } from "../appearance.js";
import { makeSun } from "./sun.js";
import * as T from "three";
import { LOW_POLY, modelOrbits, modelBelt } from "./shared.js";
export function makeSystem({
  sound,
  texture,
  scene,
  camera,
  group,
  glow,
  rand,
  cap,
  details,
  viewport,
  report,
  go,
  clamp,
  smooth,
  ease,
  lerp,
  $,
}) {
  const root = group(scene),
    V = (...a) => new T.Vector3(...a),
    tau = 2 * Math.PI;
  const data = report.top.slice(0, 3).map(([name, n]) => [
    name,
    ((100 * n) / report.total).toLocaleString("zh-CN", {
      maximumFractionDigits: 2,
    }) + "%",
    n.toLocaleString() + " tokens",
  ]);
  const mesh = (p, geom, mat, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(
      geom,
      mat.isMaterial
        ? mat
        : new T.MeshStandardMaterial({ color: mat, flatShading: LOW_POLY }),
    );
    m.position.set(x, y, z);
    p.add(m);
    return m;
  };
  const sphere = (p, r, c, x, y, z) =>
    mesh(p, new T.IcosahedronGeometry(r, LOW_POLY ? 2 : 8), c, x, y, z);
  const cone = (p, a, b, h, n, c, y) =>
    mesh(
      p,
      new T.CylinderGeometry(a, b, h, LOW_POLY ? n : Math.max(12, n * 2)),
      c,
      0,
      y,
      0,
    );
  const light = new T.DirectionalLight(0xffeccd, 2.36);
  light.position.set(-4, 6, 4);
  root.add(light, new T.HemisphereLight(0xc1eaff, 0x60558a, 1.6));
  const rim = new T.DirectionalLight(0x98cfff, 2.6);
  rim.position.set(3, 1, -5);
  root.add(rim, light.target, rim.target);
  const sun = makeSun(root, 1.34, mesh);
  glow(root, 0xff7826, 10, 0.78);
  glow(root, 0xffb039, 4.4, 1.3);
  glow(root, 0x184cba, 53, 0.38, -12, 6, -18);
  glow(root, 0x6c336c, 45, 0.31, 20, -3, -19);
  const orbit = (parent, r, color, opacity, squash = 1) => {
    let points = Array.from({ length: 220 }, (_, i) =>
      V(
        Math.cos((i * tau) / 220) * r,
        0,
        Math.sin((i * tau) / 220) * r * squash,
      ),
    );
    let line = new T.LineLoop(
      new T.BufferGeometry().setFromPoints(points),
      new T.LineBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    );
    parent.add(line);
    return line;
  };
  const starDust = (p, r, w, count, color, size, opacity) => {
    let pos = [];
    for (let i = 0; i < count; i++) {
      let a = rand() * tau,
        d = r + (rand() + rand() - 1) * w;
      pos.push(Math.cos(a) * d, (rand() - 0.5) * w * 0.23, Math.sin(a) * d);
    }
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    let m = new T.Points(
      g,
      new T.PointsMaterial({
        color,
        size,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    p.add(m);
    return m;
  };
  let belt = starDust(root, modelBelt, 1.32, 8900, 0xffd5a2, 0.025, 0.52);
  starDust(root, modelBelt + 0.38, 0.6, 3200, 0xa6c8ff, 0.038, 0.64);
  const objects = [],
    tags = [],
    spheres = [],
    radii = modelOrbits,
    base = [0.55, 3.43, 5.15];
  for (let i = 0; i < data.length; i++) {
    const random = stream(report.visualSeed, "model:" + data[i][0]);
    const phase = random() * tau,
      frequency = 5 + random() * 3;
    const hue = (random() - 0.5) * 0.29;
    const surface = Math.floor(random() * 3);
    const satellite = Math.floor(random() * 3);
    const pivot = group(root),
      planet = group(pivot),
      land = group(planet),
      size = [0.95, 0.71, 0.85][i];
    planet.scale.setScalar(size);
    const path = orbit(root, radii[i], 0xcedcfb, 0.34);
    const geo = new T.IcosahedronGeometry(1, LOW_POLY ? 16 : 24),
      pos = geo.attributes.position,
      colors = [];
    const palettes = [
      [
        "#154b9b",
        "#167dda",
        "#2bc7d9",
        "#fee09b",
        "#83c05a",
        "#37ac64",
        "#417444",
      ],
      [
        "#773739",
        "#b45132",
        "#d05f36",
        "#ed8246",
        "#f7ac63",
        "#fbd28f",
        "#fff2c6",
      ],
      [
        "#483493",
        "#5747c3",
        "#5a76ec",
        "#689bff",
        "#7fe2fa",
        "#c8edff",
        "#fcfaff",
      ],
    ];
    const field = (x, y, z) =>
      Math.sin(frequency * x + phase + Math.sin(7 * y)) *
        Math.cos(7 * z + 4 * y - phase) +
      0.44 * Math.sin(11 * y + 5 * z + 2 * x) +
      0.22 * Math.sin(21 * z + 13 * x) * Math.cos(22 * y);
    for (let j = 0; j < pos.count; j++) {
      let x = pos.getX(j),
        y = pos.getY(j),
        z = pos.getZ(j),
        f = field(x, y, z);
      const cap = !i && Math.abs(y) > 0.92;
      const h = 1 + Math.max(0, f) * (i === 0 ? 0.058 : 0.087);
      pos.setXYZ(j, x * h, y * h, z * h);
      let c;
      if (LOW_POLY) {
        let a = clamp(Math.floor(3 + f * 2.6), 0, 6);
        if (cap) a = 3;
        c = new T.Color(palettes[i][a]).multiplyScalar(0.95 + random() * 0.13);
      } else {
        const t = clamp(3 + f * 2.6, 0, 6),
          a = Math.floor(t),
          b = Math.min(6, a + 1),
          u = t - a;
        c = new T.Color(palettes[i][a])
          .lerp(new T.Color(palettes[i][b]), u)
          .multiplyScalar(0.95 + random() * 0.13);
        if (cap) c.lerp(new T.Color(palettes[i][3]), 0.72);
      }
      colors.push(...c.offsetHSL(hue, 0, 0).toArray());
    }
    if (LOW_POLY) {
      for (let j = 0; j < colors.length; j += 9) {
        for (let ch = 0; ch < 3; ch++) {
          const mean =
            (colors[j + ch] + colors[j + 3 + ch] + colors[j + 6 + ch]) / 3;
          for (let q = 0; q < 3; q++)
            colors[j + ch + 3 * q] = lerp(colors[j + ch + 3 * q], mean, 0.76);
        }
      }
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const ball = mesh(
      land,
      geo,
      new T.MeshStandardMaterial({
        vertexColors: true,
        flatShading: LOW_POLY,
        roughness: LOW_POLY ? 0.78 : 0.58,
      }),
    );
    spheres.push(ball);
    const rings = group(planet);
    rings.rotation.z = i === 2 ? 0.32 : -0.29;
    rings.rotation.x = 0.19;
    orbit(rings, 1.43, 0xe5f4ff, 0.7);
    if (i !== 1) {
      starDust(
        rings,
        1.43,
        i === 0 ? 0.046 : 0.26,
        i === 0 ? 2200 : 6700,
        i === 0 ? 0xe4fff4 : 0xf0c8ff,
        0.011,
        0.64,
      );
      if (i === 2) {
        orbit(rings, 1.67, 0x9becff, 0.8);
        starDust(rings, 1.66, 0.042, 1600, 0x8abaff, 0.012, 0.88);
      }
    }
    const moon = sphere(rings, 0.095, 0xffd9ba),
      lamp = glow(planet, [0x2689ff, 0xff782d, 0x8059ff][i], 3.5, 0.51);
    const up = V(0, 1, 0);
    function place(v) {
      const o = group(land);
      v.normalize();
      o.position
        .copy(v)
        .multiplyScalar(
          0.98 + Math.max(0, field(v.x, v.y, v.z)) * (i === 0 ? 0.058 : 0.087),
        );
      o.quaternion.setFromUnitVectors(up, v);
      return o;
    }
    // Surface props share land's spin. Bake each placement in local space,
    // grouping by shape while keeping the seeded colors and dimensions.
    const batches = new Map();
    function prop(parent, shape, geometry, color, y, xScale, yScale) {
      if (!batches.has(shape))
        batches.set(shape, { geometry: geometry(), instances: [] });
      const node = new T.Object3D();
      node.position.y = y;
      node.scale.set(xScale, yScale, xScale);
      batches.get(shape).instances.push({ parent, node, color });
      return node;
    }
    function trunk(p, a, b, h, n, c, y) {
      prop(
        p,
        [a, b, n].join("/"),
        () =>
          new T.CylinderGeometry(a, b, 1, LOW_POLY ? n : Math.max(12, n * 2)),
        c,
        y,
        1,
        h,
      );
    }
    function rock(p, r, c) {
      return prop(
        p,
        "rock",
        () => new T.IcosahedronGeometry(1, LOW_POLY ? 2 : 8),
        c,
        0.019,
        r,
        r,
      );
    }
    const anchors = [];
    for (let k = 0; k < 76; k++) {
      let a = phase + k * 2.39996,
        y = k / 38 - 1,
        r = Math.sqrt(1 - y * y),
        v = V(r * Math.cos(a), y, r * Math.sin(a)),
        f = field(v.x, v.y, v.z);
      if ((i === 0 && f < 0.26) || random() < 0.14) continue;
      let p = place(v),
        s = 0.6 + random() * 0.8;
      anchors.push(p);
      p.scale.setScalar(s);
      const kind = random() < 0.28 ? surface : i;
      if (kind === 0) {
        trunk(p, 0.012, 0.013, 0.1, 5, 0x603928, 0.047);
        trunk(p, 0.008, 0.066, 0.159, 7, k % 2 ? 0x0a6343 : 0x198051, 0.126);
        trunk(p, 0, 0.047, 0.123, 7, 0x419958, 0.19);
      } else if (kind === 1) {
        let stone = rock(
          p,
          0.043 + random() * 0.044,
          k % 2 ? 0xb95a3e : 0xffc586,
        );
        stone.scale.y *= 0.43 + random();
      } else {
        trunk(
          p,
          0.03,
          0.049,
          0.08 + Math.abs(f) * 0.093,
          5,
          k % 2 ? 0x97dfff : 0xd2e6ff,
          0.054,
        );
        trunk(p, 0, 0.034, 0.09, 5, 0xf6dffe, 0.1 + 0.046 * Math.abs(f));
      }
    }
    const surfaceMaterial = new T.MeshStandardMaterial({
      flatShading: LOW_POLY,
    });
    for (const { geometry, instances } of batches.values()) {
      const batch = new T.InstancedMesh(
        geometry,
        surfaceMaterial,
        instances.length,
      );
      instances.forEach(({ parent, node, color }, index) => {
        parent.updateMatrix();
        node.updateMatrix();
        batch.setMatrixAt(index, node.matrix.premultiply(parent.matrix));
        batch.setColorAt(index, new T.Color(color));
      });
      land.add(batch);
    }
    for (const anchor of anchors) land.remove(anchor);
    const station = place(V(0.03, 0.87, 0.45));
    cone(station, 0.158, 0.195, 0.15, 16, 0xf4e0bb, 0.068);
    cone(station, 0.155, 0.17, 0.042, 16, 0x33476d, 0.155);
    sphere(station, 0.136, 0xeaf4f9, 0, 0.185, 0);
    const flag = group(station);
    flag.position.set(-0.106, 0.176, 0);
    cone(flag, 0.009, 0.009, 0.51, 8, 0xffdb8c, 0.237);
    mesh(
      flag,
      new T.BoxGeometry(0.32, 0.185, 0.012),
      0xfff5d0,
      0.157,
      0.393,
      0,
    );
    const emblem = texture(256, 128, (ctx) => {
      ctx.fillStyle = "#fff5d0";
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = "#14284b";
      ctx.font = "900 104px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(flagText(data[i][0]), 128, 63, 224);
    });
    mesh(
      flag,
      new T.PlaneGeometry(0.31, 0.17),
      new T.MeshBasicMaterial({ map: emblem }),
      0.16,
      0.397,
      0.012,
    );

    if (i === 0) {
      for (let j = 0; j < 7; j++) {
        let hub = place(V(-0.65 + j * 0.07, 0.36 + random() * 0.18, 0.82));
        let h = 0.12 + random() * 0.19;
        mesh(hub, new T.BoxGeometry(0.055, h, 0.065), 0xf8efde, 0, h / 2, 0);
        mesh(
          hub,
          new T.BoxGeometry(0.057, 0.025, 0.069),
          0x295588,
          0,
          h * 0.75,
          0,
        );
      }
    }
    const sat = group(rings);
    if (satellite === 1) {
      sphere(sat, 0.078, 0xe9ddce);
      mesh(sat, new T.TorusGeometry(0.136, 0.012, 6, 32), 0xf0b36e).rotation.x =
        1.12;
    } else if (satellite === 2) {
      mesh(sat, new T.OctahedronGeometry(0.11), 0x83dfff);
      for (const side of [-1, 1])
        sphere(sat, 0.036, 0xffbd85, side * 0.14, 0, 0);
    } else {
      mesh(sat, new T.BoxGeometry(0.105, 0.084, 0.09), 0xffc660);
      for (let side of [-1, 1])
        mesh(
          sat,
          new T.BoxGeometry(0.17, 0.01, 0.095),
          0x3689e9,
          side * 0.142,
          0,
          0,
        );
    }
    const tag = document.createElement("button");
    const medal = document.createElement("i"),
      name = document.createElement("span");
    medal.className = "medal";
    medal.dataset.place = String(i + 1);
    medal.textContent = "#" + (i + 1);
    name.textContent = data[i][0];
    tag.append(medal, name);
    tag.title = data[i][0] + " · " + data[i][1];
    tag.onclick = () => focus(i);
    $("#tags").append(tag);
    tags.push(tag);
    objects.push({ pivot, land, rings, moon, sat, path });
  }
  let lastX = 0,
    now = 0,
    target = -2,
    started = 0,
    angle = 0,
    pitch = 0,
    spin = 0,
    look = V(),
    src = V(),
    srcLook = V(),
    small = false,
    offset = 0,
    camOffset = 0;
  const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
  function resize() {
    small = viewport.clientWidth < 720;
  }
  const visited = new Set();
  function copy() {
    const i = target,
      d = data[i];
    cap.querySelector("b").textContent =
      i < 0
        ? "MODEL SYSTEM  /  " + report.year
        : "MODEL  0" + (i + 1) + "  /  0" + data.length;
    cap.querySelector("h1").textContent = i < 0 ? "你的模型星系" : d[0];
    details(
      i < 0
        ? report.top.length + " 个模型 · 点选行星"
        : d[2] + " · 占全年 " + d[1],
    );
    $("#go").textContent = !visited.size
      ? "探索主星 →"
      : visited.size === data.length
        ? "查看榜单 →"
        : "下一颗 →";
    back.hidden = i < 0;
  }
  const layer = $("#tags");
  function focus(i) {
    if (i >= 0) sound.cue("focus");
    if (i >= 0) visited.add(i);
    layer.hidden = true;
    src.copy(camera.position);
    srcLook.copy(look);
    lastX = camera.projectionMatrix.elements[8];
    offset = camOffset;
    target = i;
    started = now;
    angle = 0;
    pitch = 0;
    copy();
  }
  function next() {
    const i = data.findIndex((_, i) => !visited.has(i));
    if (i < 0) go("ranking");
    else focus(i);
  }
  const back = $("#back");
  function enter(t) {
    cap.hidden = false;
    $("#go").onclick = next;
    back.onclick = () => focus(-1);
    reset(t);
  }
  function reset(t) {
    visited.clear();
    now = t;
    camOffset = 0;
    look.set(0, 0, 0);
    camera.position.set(-6, 17, 43);
    focus(-1);
    started = t - 2;
  }
  function frame(t, dt, mouse) {
    now = t;
    spin += dt * (target < 0 ? 0.033 : 0.008);

    belt.rotation.y = t * 0.013;
    const aspect = camera.aspect;
    for (let i = 0; i < data.length; i++) {
      let { pivot, land, moon, sat } = objects[i],
        a = base[i] + spin * [0.68, -0.53, 0.43][i];
      pivot.position.set(Math.cos(a) * radii[i], 0, Math.sin(a) * radii[i]);
      land.rotation.y = Math.sin(t * 0.19 + i) * 0.45;
      moon.position.set(
        Math.cos(t * 0.57 + i) * 1.43,
        0,
        Math.sin(t * 0.57 + i) * 1.43,
      );
      sat.position.set(
        Math.cos(t * 0.76 + i + 3) * 1.43,
        0,
        Math.sin(t * 0.76 + i + 3) * 1.43,
      );
    }
    let far = target < 0,
      center = far ? V() : objects[target].pivot.position.clone(),
      range = far
        ? Math.max(24.5, 30.8 / aspect)
        : Math.max(small ? 7.25 : 6.35, 5.45 / aspect);
    let rot = angle + mouse.x * 0.075,
      el = clamp((far ? 0.48 : 0.27) + pitch + mouse.y * 0.048, -1.19, 1.36);
    let delta = V(
      Math.sin(rot) * Math.cos(el),
      Math.sin(el),
      Math.cos(rot) * Math.cos(el),
    ).multiplyScalar(range);
    let dest = center.clone().add(delta);
    let u = reduce ? 1 : smooth((t - started) / (far ? 1.54 : 1.3));
    camera.position.lerpVectors(src, dest, u);
    look.lerpVectors(srcLook, center, u);
    camera.lookAt(look);
    camOffset = lerp(offset, small ? -0.29 : -0.075, u);
    camera.projectionMatrix.elements[9] = camOffset;
    camera.projectionMatrix.elements[8] = lerp(
      lastX,
      small ? 0 : far ? -0.05 : -0.245,
      u,
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    back.hidden = far;
  }

  // Use the same world matrices that WebGL just drew. Offset in view space
  // so the label stays above the limb even when looking down on the orbit.
  const anchor = V();
  function projectTags(view, flying) {
    const hidden = target >= 0 || flying || (!reduce && now - started < 1.54);
    if (layer.hidden !== hidden) layer.hidden = hidden;
    if (hidden) return;
    const width = viewport.clientWidth,
      height = viewport.clientHeight;
    tags.forEach((el, i) => {
      const matrix = spheres[i].matrixWorld;
      anchor
        .setFromMatrixPosition(matrix)
        .applyMatrix4(view.matrixWorldInverse);
      anchor.y += 1.24 * matrix.getMaxScaleOnAxis();
      anchor.applyMatrix4(view.projectionMatrix);
      const x = ((1 + anchor.x) * width) / 2,
        y = ((1 - anchor.y) * height) / 2 - 7;
      const room = 2 * Math.min(x, width - x) - 8;
      // Cull at the viewport edge instead of pinning to the HUD.
      const clipped =
        room < 72 ||
        y < (small ? 106 : 100) ||
        y > height ||
        Math.abs(anchor.z) > 1;
      if (el.hidden !== clipped) el.hidden = clipped;
      if (clipped) return;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;
      el.style.setProperty("--room", room + "px");
    });
  }
  function pick(pointer, view) {
    let r = new T.Raycaster();
    r.setFromCamera(pointer, view);
    const item = r.intersectObjects(spheres, false)[0];
    if (item) focus(spheres.indexOf(item.object));
  }
  function preview(t, dt) {
    belt.rotation.y = t * 0.013;
    spin += dt * 0.033;
    for (let i = 0; i < data.length; i++) {
      const { pivot, land, moon, sat } = objects[i],
        a = base[i] + spin * [0.68, -0.53, 0.43][i];
      pivot.position.set(Math.cos(a) * radii[i], 0, Math.sin(a) * radii[i]);
      land.rotation.y = Math.sin(t * 0.19 + i) * 0.45;
      moon.position.set(
        Math.cos(t * 0.57 + i) * 1.43,
        0,
        Math.sin(t * 0.57 + i) * 1.43,
      );
      sat.position.set(
        Math.cos(t * 0.76 + i + 3) * 1.43,
        0,
        Math.sin(t * 0.76 + i + 3) * 1.43,
      );
    }
    sun.rotation.y = t * 0.24;
    sun.material.uniforms.t.value = t;
  }
  return {
    enter,
    preview,
    tick(t) {
      sun.rotation.y = t * 0.24;
      sun.material.uniforms.t.value = t;
    },
    projectTags,
    satellites: objects.map((o) => o.pivot),
    champion: objects[0].pivot,
    frame,
    resize,
    root,
    pick,
    reset,
    next,
    back: () => focus(-1),
    drag(x, y) {
      angle -= x * 0.008;
      pitch = clamp(pitch + y * 0.006, -1.2, 0.85);
    },
  };
}
