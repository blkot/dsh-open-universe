import { drawPrint } from "../card-art.js";
import * as T from "three";
import { foilBurst } from "./burst.js";
export function makePack({
  sound,
  scene,
  camera,
  viewport,
  report,
  images,
  $,
  go,
  save,
  user,
  texture,
  clamp,
  smooth,
  ease,
  lerp,
  group,
  glow,
  rand,
  TAU,
}) {
  const hint = $("#hint"),
    pack = group(scene),
    bag = group(pack),
    deck = group(pack);
  if (user) $("#collection").textContent = user + " 的年度收藏";
  const ink = texture(1024, 1600, (c, w, h) => {
    c.fillStyle = "white";
    c.fillRect(0, 0, w, h);
    const black = "#0c101a",
      blue = "#123cc4";
    function line(x, y, u, v, d = 3) {
      c.lineWidth = d;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.stroke();
    }
    function text(str, x, y, s, weight = 700) {
      c.font = weight + " " + s + "px Arial";
      c.fillText(str, x, y);
    }
    c.fillStyle = c.strokeStyle = black;
    text("✦  DSH", 76, 159, 40, 900);
    text("COLLECTOR’S SERIES     /     03 CARDS", 448, 155, 25);
    line(77, 186, 946, 186);
    c.save();
    c.translate(58, 410);
    c.scale(0.91, 1);
    c.letterSpacing = "-12px";
    text("Universe", 0, 0, 232, 900);
    c.restore();
    c.save();
    c.letterSpacing = "-9px";
    text(String(report.year), 64, 578, 198, 900);
    c.restore();
    text("YOUR YEAR", 683, 506, 35);
    text("IN TOKENS", 683, 549, 35);
    c.fillStyle = c.strokeStyle = blue;
    c.save();
    c.translate(518, 948);
    c.rotate(-0.38);
    function ellipse(x, y, a, b, width, rot = 0) {
      c.lineWidth = width;
      c.beginPath();
      c.ellipse(x, y, a, b, rot, 0, TAU);
      c.stroke();
    }
    c.fillStyle = blue;
    c.beginPath();
    c.arc(0, 0, 276, 0, TAU);
    c.fill();
    c.strokeStyle = "#f4f6ff";
    for (let i = 1; i < 18; i++) {
      let a = (i * Math.PI) / 18;
      ellipse(
        0,
        276 * Math.cos(a) * 0.953,
        276 * Math.sin(a),
        Math.sin(a) * 83,
        3.5,
      );
    }
    for (let j = 1; j < 10; j++)
      ellipse(0, 0, 276 * Math.sin((j * Math.PI) / 20), 276, 3.4);
    c.strokeStyle = blue;
    ellipse(0, 0, 480, 111, 11);
    ellipse(0, 0, 460, 135, 3);
    c.strokeStyle = "#f8f9ff";
    c.beginPath();
    c.ellipse(0, 0, 480, 111, 0, 0.99, 2.15);
    c.lineWidth = 13;
    c.stroke();
    c.restore();
    function star(x, y, s) {
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        let r = i % 2 ? 0.23 * s : s;
        c.lineTo(
          x + r * Math.cos((i * Math.PI) / 4),
          y + r * Math.sin((i * Math.PI) / 4),
        );
      }
      c.fill();
    }
    star(159, 781, 69);
    star(262, 679, 29);
    star(863, 1135, 57);
    star(815, 1192, 19);
    for (let i = 0; i < 62; i++) {
      let x = 60 + rand() * 904,
        y = 625 + rand() * 640;
      if (Math.hypot(x - 520, y - 944) > 322) star(x, y, rand() * 10 + 3);
    }
    c.fillStyle = c.strokeStyle = black;
    line(74, 1310, 948, 1310);
    text("年度宇宙", 76, 1400, 66);
    text("ANNUAL ARCHIVE     •     NO. 026", 78, 1454, 24);
    for (let x = 592; x < 949; ) {
      const d = rand() * 10 + 2;
      c.fillRect(x, 1352, d, 84);
      x += d + rand() * 8 + 2;
    }
    text("D S H    /    2 0 2 6    /    0 0 3", 596, 1469, 21);
  });
  const noiseGL = `
float hash(vec2 p){ vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`;
  const foil = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ink: { value: ink }, time: { value: 0 }, build: { value: 1 } },
    vertexShader: `
varying vec2 v; varying vec3 pos; void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.); pos=p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec2 v;varying vec3 pos; uniform sampler2D ink;uniform float time,build;
${noiseGL}
void main(){
vec2 p=v*vec2(1.,1.56);float edge=min(v.x,1.-v.x);float end=min(v.y,1.-v.y);
float mask=1.-smoothstep(0.,.22,min(edge,end));
vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
vec2 jig=vec2(n(p*18.)-.5,n(p*28.+9.)-.5)*(.032+mask*.09);
jig+=.013*(vec2(hash(gl_FragCoord.xy),hash(gl_FragCoord.yx))-.5);
N.xy+=jig;vec3 r=reflect(normalize(pos),normalize(N));
float u=r.x+.42*r.y+.05*sin(time*.8);
vec3 silver=mix(vec3(.19,.215,.27),vec3(.93,.94,.97),.48+.38*sin(7.*u+1.9)+.12*sin(21.*u));
silver+=.51*exp(-pow(abs((u-.34)*10.),2.))+.38*exp(-pow(abs((r.y+.22)*10.),2.));
silver+=vec3(.17,.125,.065)*smoothstep(.22,.88,-r.x);
silver+=.08*(hash(v*1600.)-.5);
if(end<.052){silver*=.75+.22*sin(470.*v.x)+.16*sin(940.*v.x)+.11*sin(end*1190.);}
if(abs(end-.052)<.002||edge<.009)silver*=.59;
vec3 printed=texture2D(ink,v).rgb;
vec3 color=silver*printed+vec3(.012,.018,.026)*(1.-printed)+.055*pow(max(0.,r.y),6.);
if(!gl_FrontFacing)color=silver*.68;
if(build < 1.){
  vec2 cell=v*vec2(14.,22.);
  float stepAge=build*1.66 - floor(cell.y)/22. - .17*hash(floor(cell));
  if(stepAge<0.)discard;
  vec2 dist=abs(fract(cell)-.5);
  float line=smoothstep(.415,.48,max(dist.x,dist.y));
  vec3 wire=mix(vec3(.008,.055,.082),vec3(.27,1.,.89),line);
  wire+=vec3(.64,1.,.87)*exp(-stepAge*19.);
  color=mix(wire,color,smoothstep(.19,.47,stepAge));
}
gl_FragColor=vec4(color,1.);
#include <colorspace_fragment>
}`,
  });
  const pieces = [];
  const nx = 132;
  let direction = 1,
    lastColumn = 0,
    pivotY = 0;
  const path = new Float32Array(nx + 1).fill(0.815);
  const cut = new Float32Array(nx + 1);
  const plane = new T.Plane(new T.Vector3(0, 0, 1), -0.13);
  const localRay = new T.Ray(),
    inverse = new T.Matrix4(),
    point = new T.Vector3();
  function foilDepth(u, v) {
    const x = u - 0.5,
      y = v - 0.5,
      d = Math.min(v, 1 - v),
      edge = 0.5 - Math.abs(x);
    let z =
      0.022 +
      0.147 * Math.pow(Math.sin(Math.PI * u), 0.32) * smooth((d - 0.047) * 12);
    const soft = Math.exp(-edge * 15) + Math.exp(-Math.abs(d - 0.06) * 13);
    z +=
      0.008 * Math.cos(13 * x + 7 * y) +
      0.005 * Math.sin(24 * x - 11 * y) +
      soft *
        (0.008 * Math.sin(41 * x + 9 * Math.sin(7 * y)) +
          0.006 * Math.sin(83 * x + 28 * y) +
          0.004 * Math.cos(61 * y + 29 * x));
    if (d < 0.05)
      z = 0.018 + 0.003 * Math.cos(x * 129) + 0.003 * Math.sin(31 * x);

    return z;
  }
  const lifts = new Float32Array(nx + 1);
  for (const top of [false, true])
    for (const back of [false, true]) {
      const ny = 92,
        geo = new T.PlaneGeometry(1, 1, nx, ny),
        p = geo.attributes.position,
        uv = geo.attributes.uv;
      const mesh = new T.Mesh(geo, foil);
      mesh.frustumCulled = false;
      bag.add(mesh);
      const original = new Float32Array(p.count * 3);
      function updateColumn(i) {
        const u = i / nx,
          x = u - 0.5;
        for (let j = 0; j <= ny; j++) {
          const k = j * (nx + 1) + i,
            v = top ? lerp(1, cut[i], j / ny) : cut[i] * (1 - j / ny),
            y = v - 0.5;
          const z = foilDepth(u, v);
          uv.setXY(k, u, v);
          original[3 * k] = x * 2.48 * (1 - 0.025 * Math.sin(v * Math.PI));
          original[3 * k + 1] = y * 3.83;
          original[3 * k + 2] = back ? -z : z;
        }
      }
      if (back) {
        const a = geo.index.array;
        for (let i = 0; i < a.length; i += 3) {
          let m = a[i + 1];
          a[i + 1] = a[i + 2];
          a[i + 2] = m;
        }
      }
      pieces.push({ mesh, top, p, uv, original, updateColumn });
    }
  function fold(t) {
    // Keep the unbroken part welded. The wrapper only flies off after release.
    // While dragging, only vertices behind the cursor can separate.
    const front = (t / 0.42) * 1.08;
    for (let i = 0; i <= nx; i++) {
      const distance = direction > 0 ? i / nx : 1 - i / nx;
      lifts[i] = smooth((front - distance) / 0.08);
    }
    let dirty = false;
    for (let i = 0; i <= nx; i++) {
      const height = Math.fround(clamp(path[i], 0.001, 0.999));
      if (cut[i] === height) continue;
      cut[i] = height;
      for (const part of pieces) part.updateColumn(i);
      dirty = true;
    }
    // Rotate the loose sheet about the cut, with its upper edge coming
    // towards the viewer. Gravity carries both pieces below the frame.
    const f = clamp((t - 0.44) / 0.85),
      angle = 2.65 * smooth(f * 1.25),
      fall = clamp((t - 0.43) / 0.74) ** 2;
    for (let { mesh, top, p, uv, original } of pieces) {
      if (dirty) uv.needsUpdate = true;
      mesh.position.set(
        top ? direction * f * 0.52 : fall * -0.34,
        top
          ? pivotY * (1 - Math.cos(angle)) - f * f * (viewH + 3)
          : -fall * (viewH + 1),
        top ? 1.9 * f - pivotY * Math.sin(angle) : -fall,
      );
      mesh.rotation.set(
        top ? angle : fall * 0.24,
        top ? direction * f * 0.21 : 0,
        top ? -direction * f * 0.32 : fall * 0.2,
      );
      for (let k = 0; k < p.count; k++) {
        const col = k % (nx + 1),
          x = original[3 * k],
          y = original[3 * k + 1],
          z = original[3 * k + 2],
          u = col / nx,
          v = uv.getY(k),
          lift = lifts[col],
          edgeWeight = Math.exp(-Math.abs(cut[col] - v) * 10);
        const curl = top ? lift * (direction > 0 ? 1 - u : u) : 0;
        p.setXYZ(
          k,
          x - direction * 0.04 * curl,
          y + (top ? 0.23 : -0.065) * lift * edgeWeight + 0.12 * curl,
          z + curl * (0.24 + 0.12 * f),
        );
      }
      p.needsUpdate = true;
    }
  }

  const cards = [],
    faces = [];
  const prints = [],
    cardMaps = [];
  function paintCard(i, c, w, h) {
    drawPrint(report, user, images[i], i, c, w, h);
  }
  function createCards() {
    for (let i = 0; i < 3; i++) {
      const map = texture(960, 1440, (c, w, h) => paintCard(i, c, w, h));
      cardMaps.push(map);
      prints.push(map.image);
      let shape = new T.Shape();
      shape.moveTo(-1.01, -1.65);
      shape.lineTo(1.01, -1.65);
      shape.quadraticCurveTo(1.1, -1.65, 1.1, -1.56);
      shape.lineTo(1.1, 1.56);
      shape.quadraticCurveTo(1.1, 1.65, 1.01, 1.65);
      shape.lineTo(-1.01, 1.65);
      shape.quadraticCurveTo(-1.1, 1.65, -1.1, 1.56);
      shape.lineTo(-1.1, -1.56);
      shape.quadraticCurveTo(-1.1, -1.65, -1.01, -1.65);
      let mesh = group(deck),
        body = new T.Mesh(
          new T.ExtrudeGeometry(shape, {
            depth: 0.024,
            bevelSize: 0.007,
            bevelThickness: 0.005,
            bevelSegments: 2,
          }),
          new T.MeshBasicMaterial({
            color: report.cards[i].foil ? 0xffddb0 : 0x9fa8c6,
          }),
        );
      mesh.add(body);
      const geo = new T.ShapeGeometry(shape),
        mat = new T.ShaderMaterial({
          uniforms: {
            map: { value: map },
            foil: { value: report.cards[i].foil ? 1 : 0 },
          },
          vertexShader: `
varying vec2 v;
varying vec3 eye;
void main(){
  v=position.xy/vec2(2.2,3.3)+.5;
  vec4 pos=modelViewMatrix*vec4(position,1.);
  // Eye vector in the card's own tangent frame, including collection fan rotation.
  eye=-pos.xyz*mat3(modelViewMatrix);
  gl_Position=projectionMatrix*pos;
}`,
          fragmentShader: `
varying vec2 v; uniform sampler2D map;uniform float foil; varying vec3 eye;
${noiseGL}
vec3 spectrum(float x){return .5+.5*cos(6.2831853*(x+vec3(0.,.33,.67)));}
void main(){
vec3 col=texture2D(map,v).rgb;
vec3 view=normalize(eye);
vec3 light=normalize(vec3(-.26,.36,1.));
vec3 halfRay=normalize(view+light);
float gloss=exp(-pow(abs(dot(halfRay.xy,vec2(.81,.59)))*15.,2.));
float art=smoothstep(.14,.45,v.y);
col+=vec3(.064)*gloss*art;
if(foil>.5){
  // Only local UVs define the embossed lattice and each triangle's micro-normal.
  vec2 uv=v*vec2(1.,1.5);
  const float a=.24;
  vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*uv*9.;
  vec2 f=fract(p);
  vec2 id=floor(p)+step(1.,f.x+f.y)*vec2(5.3,2.1);
  float r=hash(id);
  vec2 facets=vec2(r,hash(id+7.1))-.5;
  vec3 normal=normalize(vec3(facets*.36,1.));
  vec2 edge=min(f,1.-f);
  float d=min(min(edge.x,edge.y),abs(f.x+f.y-1.)*.707);
  float line=1.-smoothstep(.002,.012+max(fwidth(p.x),fwidth(p.y))*.55,d);
  float spec=pow(max(dot(halfRay,normal),0.),94.);
  float phase=dot(view.xy,vec2(1.68,1.36))+dot(facets,vec2(.38,.24));
  vec3 prism=spectrum(phase+.28);
  float speck=pow(hash(floor(uv*310.)),26.);
  float rim=1.-smoothstep(.005,.034,min(min(v.x,1.-v.x),min(v.y,1.-v.y)*1.5));
  float shine=(.026+.22*spec+.12*gloss)*(.55+.45*r);
  col+=art*(prism*(shine+line*(.044+.24*spec)+speck*.32*spec)+vec3(.12*spec*gloss));
  col+=prism*rim*.22;
}
gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
}`,
        });
      const face = new T.Mesh(geo, mat);
      face.position.z = 0.031;
      mesh.add(face);
      faces.push(face);
      cards.push(mesh);
    }
  }

  createCards();
  function setUser(nextUser) {
    user = nextUser;
    $("#collection").textContent = user ? user + " 的年度收藏" : "你的年度收藏";
    for (let i = 0; i < cardMaps.length; i++) {
      paintCard(i, cardMaps[i].image.getContext("2d"), 960, 1440);
      cardMaps[i].needsUpdate = true;
    }
  }
  glow(pack, 0x3559c0, 12, 0.51, -0.4, 0.5, -2);
  glow(pack, 0x90462e, 7, 0.27, 2, -1, -2);
  for (let i = 0; i < 160; i++) {
    let x = (rand() - 0.5) * 18,
      y = (rand() - 0.5) * 10;
    glow(
      pack,
      i % 3 ? 0x80aaff : 0xffdaa9,
      0.025 + rand() ** 5 * 0.21,
      0.2 + rand() * 0.7,
      x,
      y,
      -rand() * 4,
    );
  }
  const dust = group(pack),
    flecks = [];
  for (let i = 0; i < 94; i++) {
    const m = new T.Mesh(
      new T.OctahedronGeometry(rand() * 0.029 + 0.006),
      new T.MeshBasicMaterial({ color: i % 3 ? 0xfff2ba : 0xccf6ff }),
    );
    dust.add(m);
    flecks.push({ m, x: rand() * 2 - 1, v: rand() * 4, a: rand() * 2 - 1 });
  }

  let state,
    current = 0,
    start = 0,
    from = 0,
    clock = 0,
    tear = 0,
    viewH = 6,
    viewW = 10,
    selected = -1;
  const mouse = new T.Vector2(),
    burst = foilBurst(viewport),
    ray = new T.Raycaster();
  let foldPending = false,
    armed = false,
    holding = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function resize() {
    const aspect = camera.aspect;
    viewH = Math.max(viewport.clientHeight < 640 ? 7.55 : 6.55, 3.55 / aspect);
    viewW = viewH * aspect;
  }
  function change(to) {
    if (to === "next" || to === "toRead" || to === "toCollection")
      sound.cue("flip");
    state = to;
    start = clock;
    $("#collection").hidden = to !== "collection";
    hint.replaceChildren();
    function action(title, fn, main = false) {
      const b = document.createElement("button");
      b.textContent = title;
      b.onclick = fn;
      if (main) b.className = "primary";
      hint.append(b);
    }
    if (to === "sealed") action("拖动撕开 · 或点击开包", next);
    if (to === "read") {
      action("保存单卡", () =>
        save(prints[current], report.cards[current].name),
      );
      action(
        selected >= 0 ? "返回收藏" : current === 2 ? "查看收藏 →" : "下一张 →",
        next,
        true,
      );
      $("#announce").textContent =
        (report.cards[current].foil ? "闪卡 " : "") +
        report.cards[current].name +
        " " +
        report.cards[current].detail;
    }
    if (to === "collection") {
      action("保存合集", () => save(collectionImage(), "年度收藏"));
      action("年度星图 →", () => go("poster"), true);
    }
  }
  function collectionImage() {
    const canvas = document.createElement("canvas");
    canvas.width = 2400;
    canvas.height = 1350;
    const c = canvas.getContext("2d"),
      g = c.createRadialGradient(1200, 660, 0, 1200, 660, 1420);
    g.addColorStop(0, "#294279");
    g.addColorStop(1, "#050b19");
    c.fillStyle = g;
    c.fillRect(0, 0, 2400, 1350);
    c.fillStyle = "white";
    c.font = "bold 52px DshOrbitron, system-ui";
    c.textAlign = "center";
    c.fillText("DSH UNIVERSE   /   " + report.year + "    年度收藏", 1200, 111);
    if (user) {
      c.save();
      const owner = "Owner";
      c.font = "700 22px DshOrbitron, system-ui, sans-serif";
      const ownerW = c.measureText(owner).width;
      c.font = "600 32px system-ui, sans-serif";
      const nameW = Math.min(1000, c.measureText(user).width);
      const gap = 12;
      const start = 1200 - (ownerW + gap + nameW) / 2;
      c.textAlign = "left";
      c.fillStyle = "#9fd2e6";
      c.font = "700 22px DshOrbitron, system-ui, sans-serif";
      c.fillText(owner, start, 156);
      c.fillStyle = "rgba(220, 235, 255, .3)";
      c.fillRect(start + ownerW + 6, 136, 1.5, 28);
      c.fillStyle = "#eef5ff";
      c.font = "600 32px system-ui, sans-serif";
      c.fillText(user, start + ownerW + gap, 158, 1000);
      c.restore();
    }
    for (const i of [0, 2, 1]) {
      c.save();
      c.translate(1200 + (i - 1) * 722, i === 1 ? 692 : 755);
      c.rotate((i - 1) * 0.125);
      c.beginPath();
      c.roundRect(-335, -502, 670, 1004, 28);
      c.clip();
      c.drawImage(prints[i], -335, -502, 670, 1004);
      c.restore();
    }
    return canvas;
  }
  function enter(t) {
    clock = t;
    burst.clear();
    armed = holding = foldPending = false;
    tear = 0;
    path.fill(0.815);
    direction = 1;
    current = 0;
    selected = -1;
    fold(0);
    change("sealed");
  }
  function open() {
    sound.cue("tear");
    const manual = holding;
    holding = false;
    pivotY = 3.83 * (path.reduce((sum, h) => sum + h, 0) / path.length - 0.5);
    from = Math.max(tear, manual ? 0.0001 : 0);
    change("open");
  }
  function next() {
    if (state === "sealed") open();
    else if (state === "read") {
      if (selected >= 0 || current === 2) {
        selected = -1;
        change("toCollection");
      } else {
        armed = current === 1;
        change("next");
      }
    }
  }
  function animatePack(t, dt) {
    camera.updateProjectionMatrix();
    let age = t - start,
      k = reduced ? 4 : age;
    camera.position.set(
      0,
      0,
      viewH / (2 * Math.tan((camera.fov * Math.PI) / 360)),
    );
    camera.lookAt(0, 0, 0);
    pack.position.y = viewport.clientHeight < 600 ? 0.48 : 0.26;
    foil.uniforms.time.value = t;
    foil.uniforms.build.value =
      state === "sealed" && !holding ? clamp(k / 1.46) : 1;
    const opening = state === "open";
    bag.visible = state === "sealed" || opening;
    if (holding && foldPending) {
      fold(tear);
      foldPending = false;
    }
    if (state === "sealed" && !holding) {
      const intro = smooth(k / 1.46);
      bag.position.set(
        0,
        Math.sin(t * 1.58) * 0.044 + (1 - intro) * 1.08,
        -(1 - intro) * 6.8,
      );
      bag.rotation.set(
        -mouse.y * 0.16 + 0.028 * Math.cos(t),
        mouse.x * 0.35 +
          Math.sin(t * 0.92) * 0.087 +
          Math.sin(intro * Math.PI) * 0.52,
        0.035 * Math.sin(t * 1.3) - 0.16 * (1 - intro),
      );
      if (tear > 0) {
        tear = Math.max(0, tear - dt * 1.6);
        fold(tear);
      }
    }
    if (opening) {
      // A manual release rapidly finishes the remaining seal, then rejoins
      // the existing card reveal timeline. Click/keyboard retain the full intro.
      tear =
        from > 0
          ? k < 0.12
            ? lerp(from, 0.44, ease(k / 0.12))
            : 0.44 + k - 0.12
          : k;
      fold(tear);
      bag.rotation.y *= 0.89;
      bag.rotation.x *= 0.89;
      bag.rotation.z *= 0.89;
      bag.position.y *= Math.exp(-12 * dt);
      if (tear > 1.66) change("read");
    }
    if (armed && state === "next" && age >= 0.22) {
      armed = false;
      burst.fire(t);
      sound.cue("foil");
    }
    if (state === "fan") burst.clear();
    const spark = opening
      ? tear - 0.28
      : state === "next" && current === 1
        ? k - 0.11
        : state === "read" && current === 2
          ? k + 0.43
          : 2;
    dust.visible = spark > 0 && spark < 1.04;
    if (dust.visible)
      for (let { m, x, v, a } of flecks) {
        m.position.set(
          x * (0.9 + spark * 3.3),
          (opening ? pivotY : 1.13) + spark * v - spark * spark * 5.5,
          a + 0.42 + spark,
        );
        m.rotation.set(v * spark, 8 * spark, x * 25);
        m.scale.setScalar(1 - spark * 0.96);
      }
    deck.visible = state !== "sealed" || tear > 0.001;
    if (!deck.visible) return;
    const inside = state === "sealed" || opening;
    deck.rotation.set(0, 0, 0);
    deck.position.set(0, 0, 0);
    if (inside) {
      deck.rotation.copy(bag.rotation);
      deck.position.copy(bag.position);
    }
    const toRead = state === "toRead",
      toCollection = state === "toCollection";
    let spread =
      state === "fan"
        ? smooth(k / 0.7)
        : state === "collection"
          ? 1
          : toCollection
            ? smooth(k / 0.55)
            : toRead
              ? 1 - smooth(k / 0.5)
              : 0;
    if (state === "fan" && k > 0.72) change("collection");
    const span = Math.min(2.28, viewW * 0.285),
      sc = Math.min(0.85, viewW / 7.25),
      collectionZ = [-0.08, 0.05, 0.16];
    for (let i = 0; i < cards.length; i++) {
      const m = cards[i],
        j = i - current;
      m.visible =
        toRead ||
        toCollection ||
        spread > 0 ||
        state === "fan" ||
        (selected >= 0 ? i === selected : j >= 0);
      if (!m.visible) continue;
      const u = state === "next" ? smooth(k / 0.24) : 0;
      const off =
        state === "next" && j === 0 ? 1 - (1 - clamp(k / 0.21)) ** 2 : 0;
      const stack = selected >= 0 ? 0 : Math.max(0, j - u);
      let fly = inside ? smooth((tear - 0.47) / 0.53) : 1,
        settle = inside ? ease((tear - 0.98) / 0.55) : 1;
      let size, x, y, z, rotZ;
      if (toCollection) {
        const p = smooth(k / 0.55),
          rel = i - current,
          sx = rel * 0.045,
          sy = -rel * 0.035,
          sz = 0.027 - Math.abs(rel) * 0.045,
          srot = -rel * 0.028,
          tx = (i - 1) * span,
          ty = i === 1 ? 0.04 : -0.24,
          tz = collectionZ[i],
          trot = (1 - i) * 0.17;
        x = lerp(sx, tx, p);
        y = lerp(sy, ty, p);
        z = lerp(sz, tz, p);
        size = lerp(1, sc, p);
        rotZ = lerp(srot, trot, p);
      } else if (toRead) {
        const p = smooth(k / 0.5),
          keep = 1 - p;
        x = lerp(0, (i - 1) * span, keep);
        y = lerp(i === selected ? 0 : -0.06, i === 1 ? 0.04 : -0.24, keep);
        z =
          lerp(i === selected ? 0.027 : 0, collectionZ[i], keep) +
          (i === selected ? 0.08 * Math.sin(Math.PI * p) : 0);
        size = lerp(1, sc, keep) * (i === selected ? 1 : Math.max(0, keep));
        rotZ = lerp(0, (1 - i) * 0.17, keep);
      } else {
        size = lerp(
          inside ? 0.94 + 0.06 * smooth((tear - 0.55) * 2) : 1,
          sc,
          spread,
        );
        x = lerp(
          stack * 0.042 - off * (viewW * 0.56 + 2.05),
          (i - 1) * span,
          spread,
        );
        y = lerp(
          -stack * 0.045 + off * 1.3 + 1.64 * (fly - settle),
          i === 1 ? 0.04 : -0.24,
          spread,
        );
        z = lerp(0.027 - stack * 0.056 + off * 0.69, collectionZ[i], spread);
        rotZ = lerp(-0.028 * stack + off * 0.69, (1 - i) * 0.17, spread);
      }
      m.position.set(x, y, z);
      m.scale.setScalar(Math.max(0.001, size));
      const tilt = (1 - spread) * settle;
      deck.rotation.set(
        -mouse.y * 0.19 * tilt + bag.rotation.x * (1 - settle),
        (mouse.x * 0.26 + 0.075 * Math.sin(t * 1.25)) * tilt +
          bag.rotation.y * (1 - settle),
        bag.rotation.z * (1 - settle),
      );
      m.rotation.set(0, 0, rotZ);
    }
    if (state === "next" && k >= (current === 1 ? 0.52 : 0.24)) {
      current++;
      change("read");
    } else if (toRead && k >= 0.5) {
      change("read");
    } else if (toCollection && k >= 0.55) {
      selected = -1;
      change("collection");
    }
  }
  function frame(t, dt, cursor) {
    clock = t;
    mouse.copy(cursor);
    animatePack(t, dt);
    burst.paint(t);
  }
  // Work in the resting wrapper's local coordinates, independent of the
  // bending foil. Both sides share the same cut and retain their printed UVs.
  function locate(pointer) {
    bag.updateWorldMatrix(true, false);
    camera.updateMatrixWorld();
    ray.setFromCamera(pointer, camera);
    localRay.copy(ray.ray).applyMatrix4(inverse.copy(bag.matrixWorld).invert());
    // Refine the hit against the same curved front surface used by the mesh.
    let u = 0.5;
    plane.constant = -0.13;
    for (let i = 0; i < 4; i++) {
      if (!localRay.intersectPlane(plane, point)) return lastColumn;
      point.y = clamp(point.y / 3.83 + 0.5);
      u = clamp(
        0.5 + point.x / (2.48 * (1 - 0.025 * Math.sin(point.y * Math.PI))),
      );
      plane.constant = -foilDepth(u, point.y);
    }
    return Math.round(nx * u);
  }
  function grab(pointer) {
    if (state !== "sealed") return;
    bag.updateWorldMatrix(true, true);
    camera.updateMatrixWorld();
    ray.setFromCamera(pointer, camera);
    // The foil vertices move after each tear. Discard stale raycast bounds.
    for (const mesh of bag.children) mesh.geometry.boundingSphere = null;
    if (!ray.intersectObjects(bag.children, true).length) return false;
    holding = true;
    lastColumn = locate(pointer);
    direction = lastColumn < nx / 2 ? 1 : -1;
    path.fill(point.y);
    drag(pointer);
  }
  function drag(pointer) {
    if (!holding || state !== "sealed") return;
    const column = locate(pointer);
    const span = Math.abs(column - lastColumn),
      step = Math.sign(column - lastColumn);
    const startHeight = path[lastColumn];
    if (span > 0 || Math.abs(startHeight - point.y) > 0.005) sound.cue("drag");
    for (let j = 1; j < span; j++)
      path[lastColumn + j * step] = lerp(startHeight, point.y, j / span);
    path[column] = point.y;
    lastColumn = column;
    // Extend the recent tangent into untouched foil for a continuous release.
    const behind = clamp(column - direction * 12, 0, nx);
    const slope = clamp(
      (point.y - path[behind]) / Math.max(1, Math.abs(column - behind)),
      -0.009,
      0.009,
    );
    for (let i = column + direction; i >= 0 && i <= nx; i += direction)
      path[i] = clamp(point.y + slope * Math.abs(i - column), 0, 1);
    const distance = direction > 0 ? column / nx : 1 - column / nx;
    tear = (0.42 * distance) / 1.08;
    // Coalesce high-frequency pointer events into one mesh update per frame.
    foldPending = true;
  }
  function release(pointer, dx, distance) {
    if (state === "sealed" && holding) {
      drag(pointer);
      open();
    } else if (state === "read" && (distance < 8 || dx < -35)) next();
    else if (state === "collection") {
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObjects(faces, false)[0];
      if (hit) {
        selected = current = faces.indexOf(hit.object);
        change("toRead");
      }
    }
  }
  return {
    prints,
    root: pack,
    animating: () =>
      holding ||
      clock - start < 1.6 ||
      !["sealed", "read", "collection"].includes(state),
    frame,
    enter,
    next,
    resize,
    grab,
    drag,
    release,
    cancel: () => {
      holding = false;
    },
    leave: () => {
      burst.clear();
      hint.replaceChildren();
      $("#collection").hidden = true;
    },
    setUser,
    dispose: burst.dispose,
  };
}
