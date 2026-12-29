import { terminalText, rowHeight } from "./terminal-text.js";
import { paintRescan } from "../rescan.js";
import { drawGlass, makeTitle, phosphor, titleEditBox } from "./title.js";
import { makeSun } from "./sun.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { stream } from "../appearance.js";
import { measures, populate } from "./measure.js";
import { fmt } from "../art.js";
import { LOW_POLY } from "./shared.js";

const V = (...v) => new T.Vector3(...v);
function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(
    geometry,
    material.isMaterial
      ? material
      : new T.MeshBasicMaterial({ color: material }),
  );
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function orbit(parent, r, color, opacity = 0.38) {
  const points = Array.from({ length: 240 }, (_, i) =>
    V(r * Math.sin((i * Math.PI) / 120), 0, r * Math.cos((i * Math.PI) / 120)),
  );
  const line = new T.LineLoop(
    new T.BufferGeometry().setFromPoints(points),
    new T.LineBasicMaterial({ color, transparent: true, opacity }),
  );
  parent.add(line);
  return line;
}
function sphere(parent, r, color) {
  return mesh(parent, new T.SphereGeometry(r, 48, 32), color);
}
function shift(camera, viewport, x = -0.15, y = -0.055) {
  const narrow = viewport.clientWidth < 720;
  camera.projectionMatrix.elements[9] = narrow ? -0.24 : y;
  camera.projectionMatrix.elements[8] = narrow ? 0 : x;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld();
}
export function makeTerminal({
  group,
  scene,
  texture,
  boot,
  glow,
  camera,
  smooth,
}) {
  const root = group(scene),
    pc = group(root);
  const shell = new T.MeshStandardMaterial({ color: 0xb3a99a, roughness: 0.6 });
  function box(w, h, d, x, y, z, mat, r = 0.06) {
    return mesh(pc, new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z);
  }
  const key = new T.MeshStandardMaterial({ color: 0x48453f });
  const light = new T.DirectionalLight(0xffe6c6, 1.28);
  light.position.set(-4, 6, 4);
  const fill = new T.DirectionalLight(0x9daed2, 0.78);
  fill.position.set(5, 2, -1);
  root.add(light, fill, new T.AmbientLight(0xeee6dc, 0.16));
  box(4.75, 3.99, 2.31, 0, 0, -1.1, shell, 0.23);
  box(4.32, 3.05, 0.23, 0, 0.23, 0.046, key, 0.17);
  box(4.11, 2.89, 0.19, 0, 0.23, 0.13, 0x101719, 0.15);
  box(4.45, 0.31, 1.96, 0, -2.06, -1.08, key);
  box(5.02, 0.19, 1.34, 0, -2.13, 1.34, shell);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 16; i++)
      box(
        0.262,
        0.095,
        0.235,
        (i - 7.5) * 0.296,
        -2,
        0.92 + j * 0.28,
        i === 15 ? key : shell,
        0.022,
      );
  box(1.43, 0.068, 0.035, 1.25, -1.63, 0.06, 0x332b23);
  box(0.14, 0.14, 0.034, -1.9, -1.63, 0.065, 0x90ff95);
  for (let i = 0; i < 11; i++)
    box(0.036, 0.18, 0.03, -1.57 + i * 0.067, -1.63, 0.064, key, 0.008);
  box(
    40,
    0.16,
    12,
    0,
    -2.33,
    -1,
    new T.MeshStandardMaterial({ color: 0x392e29 }),
  );
  glow(root, 0xc39068, 11, 0.28, -3, 1, -3);
  glow(root, 0x536787, 11, 0.33, 3, 2, -4);
  const screen = texture(1024, 700, () => {});
  const panel = mesh(
    pc,
    new T.PlaneGeometry(3.89, 2.65),
    new T.MeshBasicMaterial({ map: screen }),
    0,
    0.23,
    0.234,
  );
  panel.material.onBeforeCompile = (shader) => {
    shader.fragmentShader =
      phosphor +
      shader.fragmentShader.replace(
        "#include <colorspace_fragment>",
        `
      #include <colorspace_fragment>
      gl_FragColor.rgb=oldGlass(gl_FragColor.rgb,vMapUv);
    `,
      );
  };
  const c = screen.image.getContext("2d");

  const drawTitle = makeTitle();
  let last = "",
    zoom = 0;
  function frame(t, dt, mouse, closing = false) {
    const dim = closing ? 0 : zoom;
    // Match the fixed loading camera at the far end of the rescan move.
    const sway = boot.confirm ? 0 : 1;
    const distance = closing
      ? Math.max(6.8, 7.4 / camera.aspect)
      : Math.max(6.55, 7.42 / camera.aspect);
    const close = Math.max(4.58, 6.05 / camera.aspect);
    camera.position.set(
      (mouse.x * sway * 0.5 + (closing ? 0 : 0.72)) * (1 - dim),
      0.23 + (0.52 + mouse.y * sway * 0.38) * (1 - dim),
      distance + (close - distance) * dim,
    );
    camera.lookAt(0, closing ? -0.32 : -0.15 + 0.38 * dim, 0);
    camera.projectionMatrix.elements[9] = 0;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const { report, seen, count, failed } = boot;
    const step = Math.min(100, Math.floor((100 * boot.compile) / 2));
    const blocks = boot.hit
      ? 14
      : Math.floor(14 * (report ? 1 : seen / Math.max(count || 1, seen)));
    const ready = !!report && step === 100;
    const blink = Math.floor(t * 2) % 2;
    if (boot.confirm && !boot.confirm.returning && boot.push === 0) {
      const key =
        "confirm/" +
        boot.confirm.command +
        "/" +
        boot.confirm.question +
        "/" +
        boot.confirm.choice +
        "/" +
        blink;
      if (last === key) return;
      last = key;
      paintRescan(c, boot.confirm, blink);
      screen.needsUpdate = true;
      return;
    }
    if (boot.needName) {
      const shown = boot.nameDraft || "";
      const cursorOn = Math.floor(t * 2) % 2 === 0;
      const loginKey =
        "login/" +
        (boot.account || "") +
        "/" +
        shown +
        "/" +
        (cursorOn ? "1" : "0");
      if (last === loginKey) return;
      last = loginKey;
      c.shadowBlur = 0;
      c.textAlign = "left";
      drawGlass(c);
      c.font = "42px DshVT, monospace";
      c.fillStyle = "#d3e77e";
      c.fillText("DSH/UNIX   ::   OBSERVATORY", 72, 92, 880);
      c.fillStyle = "#879553";
      c.fillText("--------------------------------------", 72, 144, 880);
      c.fillStyle = "#dae0ea";
      c.font = "54px DshVT, monospace";
      c.fillText("login:", 72, 306, 150);
      c.fillStyle = "#e1ef9e";
      c.fillText(shown, 244, 306, 660);
      const typedW = Math.min(c.measureText(shown).width, 660);
      if (cursorOn) c.fillRect(244 + typedW + 7, 264, 24, 46);
      c.font = "30px DshVT, system-ui, sans-serif";
      c.fillStyle = boot.account ? "#8adbad" : "#8a95a4";
      c.fillText(
        boot.account
          ? "DSH account: " + boot.account
          : "Enter your display name.",
        72,
        492,
        880,
      );
      c.fillStyle = "#8a95a4";
      c.fillText(
        "Press Enter to continue. Leave blank for admin.",
        72,
        546,
        880,
      );
      screen.needsUpdate = true;
      return;
    }
    const title = !closing && (boot.confirm || zoom > 0.38);
    const key = title
      ? "title" +
        report.year +
        boot.font +
        boot.hot +
        String(boot.scanHot) +
        boot.user +
        (boot.editHot ? "e" : "") +
        (zoom === 1)
      : [
          closing,
          boot.hot,
          step,
          blocks,
          boot.age < 0.9,
          boot.hit,
          blink,
          seen,
          count,
          failed,
          boot.error,
          report?.year,
          boot.font,
          boot.user,
        ].join("/");
    if (last === key) return;
    last = key;
    if (title || closing) {
      drawTitle(
        c,
        report.year,
        boot.hot,
        closing || zoom === 1,
        closing,
        boot.user,
        boot.editHot,
        boot.scanHot,
      );
      screen.needsUpdate = true;
      return;
    }
    const g = c.createRadialGradient(500, 302, 16, 512, 350, 645);
    g.addColorStop(0, "#09291e");
    g.addColorStop(1, "#02110f");
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 700);
    c.shadowColor = "#5cff87";
    c.shadowBlur = 9;
    function print(line, y, size = 52, color = "#9dffae") {
      c.font = size + "px DshVT, monospace";
      c.fillStyle = color;
      c.fillText(line, 54, y, 920);
    }
    if (boot.error) {
      print("DSH/UNIX   ::   OBSERVATORY", 76, 55, "#d0ffb2");
      print("--------------------------------------", 117, 48, "#579573");
    }
    if (boot.error) {
      print("$ universe --boot", 180, 57);
      print("[FAIL] " + boot.error, 262, 54, "#ffb08e");
      print("$ _", 410);
    } else {
      c.shadowBlur = 0;
      drawGlass(c);
      const { line, prompt, lime, white, grey, mint } = terminalText(c);
      if (!boot.hit && boot.age < 0.9) {
        c.textAlign = "center";
        line(">_", 512, 335, lime, 200, 166);
        for (let j = 0; j < 14; j++) {
          c.fillStyle = j < blocks ? lime : "#343a39";
          c.fillRect(318 + j * 28, 380, 20, 19);
        }
        line("DEEPSEEK HARNESS", 512, 458, white, 480, 42);
        c.textAlign = "left";
      } else {
        prompt(boot.user, report?.year ?? "");
        line(
          boot.user
            ? boot.user + "  /  your year on DeepSeek Harness"
            : "Your year on DeepSeek Harness",
          72,
          188,
          white,
          880,
          boot.user ? 32 : 39,
        );
        if (ready) {
          line(
            failed
              ? "! Partial map  /  " + failed + " unread sessions"
              : "✓ 3 galaxies compiled and waiting",
            72,
            252,
            failed ? "#ffbe85" : mint,
          );
        } else {
          line(
            boot.hit ? "* verifying local cache" : "* reading sessions",
            72,
            252,
            white,
            402,
          );
          c.fillStyle = "#303642";
          c.fillRect(499, 224, 302, 32);
          c.fillStyle = lime;
          c.fillRect(
            499,
            224,
            302 *
              (boot.hit
                ? step / 100
                : report
                  ? 1
                  : seen / Math.max(count || 1, seen)),
            32,
          );
          line(
            boot.hit ? step + "%" : seen + "/" + (count ?? "?"),
            832,
            252,
            grey,
            126,
          );
        }
        if (report) {
          const peakDay = report.calendar.find(
            (d) => d.label === report.peak[0],
          );
          const peakDate = new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
            timeZone: "UTC",
          }).format(Date.UTC(report.year, 0, peakDay.index + 1));
          const rows = [
            ["reading usage", report.count + " records"],
            ["mapping models", report.top.length + " models"],
            ["counting tokens", fmt(report.total) + " tokens"],
            ["tracing activity", report.days + " active days"],
            ["finding your rhythm", "peak " + peakDate],
            ["packing achievements", report.cards.length + " cards"],
            ["building your galaxies", "3 galaxies"],
          ];
          const complete = Math.floor((step * rows.length) / 100);
          rows.slice(0, complete + 1).forEach(([name, value], j) => {
            const y = 316 + j * rowHeight,
              done = j < complete;
            line(done ? "✓" : "*", 93, y, done ? mint : lime);
            line(name, 132, y, done ? grey : white, 445);
            if (done) line(value, 612, y, grey, 340);
          });
          if (ready)
            line(
              report.top
                .slice(0, 3)
                .map(([name]) => name)
                .join("  ·  "),
              75,
              624,
              lime,
              862,
              34,
            );
        }
      }
    }
    c.shadowBlur = 0;
    c.fillStyle = "#00110e42";
    for (let i = 0; i < 700; i += 5) c.fillRect(0, i, 1024, 1);
    screen.needsUpdate = true;
  }
  function approach(dt) {
    boot.age += dt;
    if (boot.confirm) {
      const delta = dt / 0.85;
      boot.push = boot.confirm.returning
        ? Math.min(1, boot.push + delta)
        : Math.max(0, boot.push - delta);
      zoom = smooth(boot.push);
      return false;
    }
    boot.compile = boot.hit
      ? boot.age
      : boot.report && boot.age >= 0.9
        ? Math.max(2, boot.compile || 0) + dt
        : 0;
    if (boot.report && boot.compile >= (boot.hit ? 2.15 : 2.7))
      boot.push = Math.min(1, boot.push + dt / 1.12);
    zoom = smooth(boot.push);
    return boot.push === 1;
  }
  const center = V(),
    edge = V(),
    edgeY = V();
  function placeRect(node, viewport, x, y, width, height) {
    camera.updateMatrixWorld();
    panel.updateWorldMatrix(true, false);
    const ww = 3.89,
      wh = 2.65,
      px = ((x + width / 2 - 512) / 1024) * ww,
      py = (0.5 - (y + height / 2) / 700) * wh;
    center.set(px, py, 0).applyMatrix4(panel.matrixWorld).project(camera);
    edge
      .set(px + (width / 2 / 1024) * ww, py, 0)
      .applyMatrix4(panel.matrixWorld)
      .project(camera);
    edgeY
      .set(px, py - (height / 2 / 700) * wh, 0)
      .applyMatrix4(panel.matrixWorld)
      .project(camera);
    const w = viewport.clientWidth * (edge.x - center.x);
    const h = Math.abs(edgeY.y - center.y) * viewport.clientHeight;
    node.style.left = (1 + center.x) * 50 + "%";
    node.style.top = (1 - center.y) * 50 + "%";
    node.style.width = Math.max(80, w) + "px";
    node.style.height = (node.id === "rescan" ? h : Math.max(50, h)) + "px";
    return { w, h };
  }
  function align(button, viewport) {
    // Project the button from the glass, keeping a real focusable DOM target.
    const y = (0.5 - 565 / 700) * 2.65;
    center.set(0, y, 0).applyMatrix4(panel.matrixWorld).project(camera);
    edge
      .set((247 * 3.89) / 1024, y, 0)
      .applyMatrix4(panel.matrixWorld)
      .project(camera);
    const w = viewport.clientWidth * (edge.x - center.x);
    button.style.left = (1 + center.x) * 50 + "%";
    button.style.top = (1 - center.y) * 50 + "%";
    button.style.width = w + "px";
    button.style.height = Math.max(32, (w * 76) / 494) + "px";
  }
  function replay() {
    boot.compile = boot.age = 0;
    boot.push = zoom = 0;
    last = "";
  }
  return {
    root,
    frame,
    panel,
    approach,
    align,
    placeRect,
    replay,
    editBox: (user) => titleEditBox(user, c),
  };
}

export function makeTokens({
  sound,
  $,
  texture,
  group,
  scene,
  glow,
  TAU,
  camera,
  viewport,
  report,
  smooth,
  clamp,
  describe,
  go,
}) {
  const root = group(scene),
    bodies = [],
    targets = [],
    items = measures(report.total);
  const core = makeSun(root, 1.06, mesh, true);
  glow(root, 0x3160ff, 7, 0.87);
  // A single orbital plane keeps the projected rings nested at any azimuth.
  // Each transparent particle body needs a gap in its own path.
  const tracks = [
    [3.45, 2.56, 1.2],
    [5.2, 0.52, 1.35],
    [6.95, -2.15, 1.48],
    [8.7, -0.98, 1.4],
  ];
  for (const [radius, phase, clearance] of tracks) {
    const node = group(root);
    node.position.set(radius * Math.cos(phase), 0, radius * Math.sin(phase));
    node.scale.setScalar(0.82);
    bodies.push(node);
    const gap = 2 * Math.asin(clearance / (2 * radius));
    const points = [],
      colors = [];
    for (let j = 0; j <= 240; j++) {
      const a = phase + gap + ((TAU - 2 * gap) * j) / 240;
      points.push(V(radius * Math.cos(a), 0, radius * Math.sin(a)));
      const fade = smooth(Math.min(j, 240 - j) / 6);
      colors.push(0.32 * fade, 0.5 * fade, fade, fade);
    }
    const path = new T.BufferGeometry().setFromPoints(points);
    path.setAttribute("color", new T.Float32BufferAttribute(colors, 4));
    root.add(
      new T.Line(
        path,
        new T.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.21,
          depthWrite: false,
        }),
      ),
    );
    const hit = sphere(node, 1.2, 0xffffff);
    hit.visible = false;
    targets.push(hit);
  }
  const animate = populate(bodies, {
    rand: stream(report.visualSeed, "particles"),
    TAU,
    glow,
    texture,
  });
  bodies.forEach((body, i) => {
    const hue = (stream(report.visualSeed, "usage:" + i)() - 0.5) * 0.54;
    const tint = new T.Color();
    body.traverse(({ geometry, material }) => {
      material?.color?.offsetHSL(hue, 0, 0);
      const colors = geometry?.attributes.color;
      if (!colors) return;
      for (let j = 0; j < colors.count; j++) {
        tint.fromBufferAttribute(colors, j).offsetHSL(hue, 0, 0);
        colors.setXYZ(j, tint.r, tint.g, tint.b);
      }
    });
  });
  let target = -1,
    start = 0,
    time = 0,
    angle = 0,
    prev = V(),
    prevLook = V(),
    look = V();
  const visited = new Set();
  function focus(i) {
    if (i >= 0) sound.cue("focus");
    if (i >= 0) visited.add(i);
    target = i;
    start = time;
    prev.copy(camera.position);
    prevLook.copy(look);
    angle = 0;
    const item = items[i];
    describe(
      i < 0 ? "用量星系  /  USAGE" : "SCALE   /   0" + (i + 1),
      i < 0 ? fmt(report.total) + " tokens" : item.title,
      i < 0
        ? report.total.toLocaleString() + " tokens · 四种尺度"
        : item.detail,
      visited.size === items.length
        ? "用量星图 →"
        : !visited.size
          ? "飞入 →"
          : "下一站 →",
      next,
      i >= 0 ? () => focus(-1) : null,
    );
    if (item) {
      const number = document.createElement("strong");
      number.className = "scale-value";
      number.textContent = item.value;
      $("h1").replaceChildren(number, " " + item.label);
    }
  }
  function next() {
    const i = items.findIndex((_, i) => !visited.has(i));
    if (i < 0) go("measure");
    else focus(i);
  }
  function frame(t, dt, mouse) {
    time = t;

    const far = target < 0,
      dist = far
        ? viewport.clientWidth < 720
          ? Math.max(24, 30.5 / camera.aspect)
          : Math.max(24, 38 / camera.aspect)
        : Math.max(target === 0 ? 5.7 : 6.7, 4.45 / camera.aspect);
    const center = far ? V() : bodies[target].position;
    const a =
        (far ? 0 : [0.76, -0.82, -0.66, 0.68][target]) +
        angle +
        mouse.x * 0.16 +
        0.043 * Math.sin(t * 0.42),
      b = far ? 0.81 : (target === 1 ? 0.83 : 0.36) + mouse.y * 0.14;
    const dest = center
      .clone()
      .add(
        V(
          Math.sin(a) * Math.cos(b),
          Math.sin(b),
          Math.cos(a) * Math.cos(b),
        ).multiplyScalar(dist),
      );
    const f = smooth((t - start) / 1.25);
    camera.position.lerpVectors(prev, dest, f);
    look.lerpVectors(prevLook, center, f);
    camera.lookAt(look);
    shift(camera, viewport, -0.24, far ? -0.18 : -0.055);
  }
  return {
    root,
    satellites: bodies,
    crowd: bodies[0],
    tick(t) {
      animate(t);
      core.rotation.y = t * 0.24;
      core.material.uniforms.t.value = t;
    },
    preview(t) {
      animate(t);
      core.rotation.y = t * 0.24;
      core.material.uniforms.t.value = t;
    },
    frame,
    enter(t) {
      time = t;
      visited.clear();
      camera.position.set(-7, 12, 27);
      look.set(0, 0, 0);
      focus(-1);
      start = t - 2;
    },
    next,
    drag(dx) {
      angle -= dx * 0.008;
    },
    pick(point, view) {
      const ray = new T.Raycaster();
      ray.setFromCamera(point, view);
      const hit = ray.intersectObjects(targets, false)[0];
      if (hit) focus(targets.indexOf(hit.object));
    },
  };
}

export function makeYear({
  sound,
  finishSystem,
  group,
  scene,
  glow,
  TAU,
  camera,
  viewport,
  report,
  smooth,
  describe,
  $,
}) {
  const root = group(scene),
    sun = makeSun(root, 1.22, mesh);
  glow(root, 0xff8726, 8, 0.93);
  const earth = mesh(
    root,
    new T.IcosahedronGeometry(0.52, LOW_POLY ? 6 : 16),
    new T.MeshBasicMaterial({ vertexColors: true }),
  );
  const pos = earth.geometry.attributes.position,
    colors = [];
  for (let i = 0; i < pos.count; i += 3) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const c = new T.Color(
      Math.abs(y) > 0.45
        ? 0xe5f7ff
        : Math.sin(14 * x + 6 * z) + Math.cos(12 * y + z * 9) > 0.48
          ? 0x64cd91
          : 0x398dec,
    );
    c.multiplyScalar(0.64 + 0.36 * Math.sin(i * 42) + 0.48);
    for (let j = 0; j < 3; j++) colors.push(...c.toArray());
  }
  earth.geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const ring = group(root);
  orbit(ring, 4.1, 0xd6eeff, 0.68);
  const days = report.calendar.filter((d) => d.tokens),
    peak = days.find((d) => d.label === report.peak[0]);
  const bars = new T.InstancedMesh(
    new T.CylinderGeometry(0.024, 0.031, 1, 7),
    new T.MeshBasicMaterial(),
    days.length,
  );
  const a = (d) => (d.index / report.calendar.length) * TAU;
  const dummy = new T.Object3D();
  let peakHeight = 0;
  days.forEach((day, i) => {
    const h =
      0.12 + 1.47 * (Math.log1p(day.tokens) / Math.log1p(peak.tokens)) ** 4;
    if (day === peak) peakHeight = h;
    dummy.position.set(4.1 * Math.sin(a(day)), h / 2, 4.1 * Math.cos(a(day)));
    dummy.scale.y = h;
    dummy.updateMatrix();
    bars.setMatrixAt(i, dummy.matrix);
    bars.setColorAt(i, new T.Color(day === peak ? 0xffc151 : 0xc5ecff));
  });
  ring.add(bars);
  // Concentric, additive shells track the complete peak bar at all view angles.
  const beam = group(ring);
  bars.getMatrixAt(days.indexOf(peak), dummy.matrix);
  dummy.matrix.decompose(beam.position, beam.quaternion, beam.scale);
  const shells = Array.from({ length: 9 }, (_, i) => {
    const radius = 0.04 + 0.022 * i;
    return mesh(
      beam,
      new T.CylinderGeometry(radius, radius, 1 + 0.01 * i, 16, 1, true),
      new T.MeshBasicMaterial({
        color: 0xffab31,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
  });
  let angle = 0,
    desired = 0,
    selected = null,
    time = 0,
    zoom = 0;
  const picker = $("#dates");
  function choose(d) {
    if (d) sound.cue("focus");
    selected = d;
    const destination = d ? finishSystem("year") : null;
    days.forEach((day, i) =>
      bars.setColorAt(
        i,
        new T.Color(day === d ? 0xcdff60 : day === peak ? 0xffc151 : 0xc5ecff),
      ),
    );
    bars.instanceColor.needsUpdate = true;
    desired = d ? -a(d) - 0.49 : -0.5;
    picker.hidden = false;
    picker.options[0].disabled = !!d;
    picker.value = d ? String(d.index) : "";
    describe(
      "SOLAR YEAR  /  " + report.year,
      d
        ? d.label + (d === peak ? " · 用量峰值" : "")
        : report.days + " 个活跃日",
      d
        ? d.tokens.toLocaleString() +
            " tokens · 占全年 " +
            ((100 * d.tokens) / report.total).toFixed(2) +
            "%"
        : report.hour + " 点的用量记录最多 · 每根光柱代表一天",
      d ? destination.label : "查看峰值日 →",
      d ? destination.run : next,
      d ? () => choose(null) : null,
    );
  }
  function next() {
    if (selected) finishSystem("year").run();
    else choose(peak);
  }
  function enter() {
    picker.replaceChildren(
      new Option("按日查看", ""),
      ...days.map((d) => new Option(d.label, d.index)),
    );
    picker.onchange = () =>
      choose(days.find((d) => String(d.index) === picker.value) || null);
    angle = -1.1;
    time = 2;
    zoom = 0;
    choose(null);
  }
  function frame(t, dt, mouse) {
    time += dt;
    if (!selected) desired += dt * 0.095;
    angle +=
      Math.atan2(Math.sin(desired - angle), Math.cos(desired - angle)) *
      (1 - Math.exp(-dt * 5));
    const orbitView = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), -angle);

    zoom += ((selected ? 1 : 0) - zoom) * (1 - Math.exp(-dt * 4));
    const phase = selected ? a(selected) + 0.97 : t * 0.36;
    earth.position.set(Math.sin(phase) * 3.36, 0.14, Math.cos(phase) * 3.36);
    earth.rotation.y = t * 0.65;
    const dist =
      Math.max(13.8, 15.8 / camera.aspect) * (1 - 0.45 * zoom) +
      (1 - smooth(time / 1.35)) * 14;
    camera.position.set(
      mouse.x * 0.5,
      dist * (0.45 + mouse.y * 0.06),
      dist * 0.88 + 3.85 * zoom,
    );
    camera.position.applyQuaternion(orbitView);
    camera.lookAt(
      V(-0.48 * zoom, 0.25 + 0.48 * zoom, 3.85 * zoom).applyQuaternion(
        orbitView,
      ),
    );
    shift(camera, viewport);
    camera.projectionMatrix.elements[9] -=
      viewport.clientWidth < 720 ? 0.09 : 0;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  const peakLabel = $("#peak-label"),
    peakPoint = V();
  function hideLabel() {
    if (peakLabel) peakLabel.hidden = true;
  }
  function updateLabel(view, viewport) {
    if (!peakLabel) return;
    if (selected !== peak) return hideLabel();
    root.updateMatrixWorld(true);
    const phase = a(peak);
    peakPoint.set(
      4.1 * Math.sin(phase),
      peakHeight + 0.34,
      4.1 * Math.cos(phase),
    );
    ring.localToWorld(peakPoint);
    peakPoint.project(view);
    if (peakPoint.z < -1 || peakPoint.z > 1) return hideLabel();
    peakLabel.textContent = fmt(peak.tokens);
    peakLabel.style.left = (1 + peakPoint.x) * 50 + "%";
    peakLabel.style.top = (1 - peakPoint.y) * 50 + "%";
    peakLabel.hidden = false;
  }
  return {
    root,
    satellites: [earth],
    updateLabel,
    hideLabel,
    tick(t) {
      sun.rotation.y = t * 0.24;
      sun.material.uniforms.t.value = t;
      shells.forEach(
        (o, i) =>
          (o.material.opacity =
            (0.45 + 0.075 * Math.sin(t * 3)) * Math.exp(-i * 0.44)),
      );
    },
    preview(t) {
      sun.rotation.y = t * 0.24;
      sun.material.uniforms.t.value = t;
      shells.forEach(
        (o, i) =>
          (o.material.opacity =
            (0.45 + 0.075 * Math.sin(t * 3)) * Math.exp(-i * 0.44)),
      );
      earth.position.set(
        Math.sin(t * 0.36) * 3.36,
        0.14,
        Math.cos(t * 0.36) * 3.36,
      );
      earth.rotation.y = t * 0.65;
    },
    frame,
    next,
    enter,
    drag(dx) {
      desired += dx * 0.008;
    },
    pick(point, view) {
      const ray = new T.Raycaster();
      ray.setFromCamera(point, view);
      const hit = ray.intersectObject(bars)[0];
      if (hit) choose(days[hit.instanceId]);
    },
  };
}

// Lightweight atlas counterparts share the detailed bodies' orbital positions.
export function makeAtlas(scene, systems) {
  // Keep the same scene graph throughout portal crossings and interrupted flights.
  if (!LOW_POLY) {
    return systems.map(({ root }) => (visible, _detail, _t, opacity = 1) => {
      root.visible = visible && opacity > 0;
    });
  }
  const geometry = new T.IcosahedronGeometry(1, 1);
  const palette = [
    [0xffdf99, 0xb8ef93, 0x74dcd9, 0xb0ffcc],
    [0x467aff, 0xff994a, 0xff84ae, 0x82ddff, 0xeb66c7],
    [0xffb34d, 0x75caff],
  ];
  return systems.map(({ root, satellites }, i) => {
    const proxy = new T.Group();
    scene.add(proxy);
    const ball = (r, color) => {
      const body = mesh(proxy, geometry, color);
      body.scale.setScalar(r);
      return body;
    };
    const sun = ball([1.34, 1.06, 1.22][i], palette[i][0]);
    const moons = satellites.map((_, j) =>
      ball(
        [[0.95, 0.71, 0.85], [0.72, 0.65, 0.68, 0.64], [0.52]][i][j],
        palette[i][j + 1],
      ),
    );
    const paths = moons.map(() => orbit(proxy, 1, 0xb5c6dc, 0.32));
    const proxyBodies = [sun, ...moons];
    for (const body of proxyBodies) body.material.transparent = true;
    return (visible, detailed, t, opacity = 1) => {
      root.visible = visible && detailed;
      proxy.visible = visible && !detailed && opacity > 0;
      if (!proxy.visible) return;
      for (const body of proxyBodies) body.material.opacity = opacity;
      for (const path of paths) path.material.opacity = 0.32 * opacity;
      proxy.position.copy(root.position);
      proxy.scale.copy(root.scale);
      sun.rotation.y = t * 0.24;
      moons.forEach((moon, j) => {
        const p = moon.position.copy(satellites[j].position);
        if (i === 2) {
          p.set(Math.sin(t * 0.36) * 3.36, 0.14, Math.cos(t * 0.36) * 3.36);
        }
        paths[j].scale.setScalar(Math.hypot(p.x, p.z));
        paths[j].position.y = p.y;
      });
    };
  });
}
