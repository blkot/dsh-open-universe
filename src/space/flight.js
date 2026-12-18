import { phosphor } from "./title.js";
import * as T from "three";

// Each chapter specifies a local camera. Only the travelling camera renders
// space. Its momentum survives a change of destination, even mid-flight.
export function makeFlight(camera, systems) {
  const view = camera.clone(),
    velocity = new T.Vector3(),
    target = new T.Vector3();
  const offsets = new T.Vector2();
  let remaining = 0,
    duration = 0,
    lift = 0,
    tracking = false;
  function layout() {
    const narrow = camera.aspect < 1.05;
    const points = narrow
      ? [
          [-9.6, 19, 0],
          [9.4, 6.2, -4],
          [-8, -6.8, 1],
        ]
      : [
          [-33, 6, 0],
          [0, -4.8, -5],
          [32.5, 7.6, 0],
        ];
    systems.forEach(({ root }, i) => {
      root.position
        .set(...points[i])
        .applyAxisAngle(new T.Vector3(1, 0, 0), -0.47);
      const scale = (narrow ? 7.2 : 11.6) / [8, 7.95, 4.6][i];
      root.scale.setScalar(scale);
      root.traverse((o) => {
        if (o.isPoints) {
          o.userData.baseSize ??= o.material.size;
          o.material.size = o.userData.baseSize * scale;
        }
      });
      root.updateMatrixWorld(true);
    });
  }
  function atlas(cursor) {
    const a = camera.aspect;
    const distance = a < 1.05 ? Math.max(87, 70 / a) : Math.max(78, 158 / a);
    camera.position
      .set(cursor.x * 5, cursor.y * 5, distance)
      .applyAxisAngle(new T.Vector3(1, 0, 0), -0.47);
    camera.lookAt(0, 0, 0);
  }
  function steer(world, dt) {
    target.copy(camera.position);
    if (world)
      target.multiplyScalar(world.root.scale.x).add(world.root.position);
    const proj = camera.projectionMatrix.elements;
    if (tracking) {
      remaining = Math.max(0, remaining - dt);
      const u = duration ? 1 - remaining / duration : 1;
      // A short climb clears the orbital plane before the next descent.
      target.y += lift * Math.sin(Math.PI * u) ** 2 * (1 - u);
      const rate = remaining ? (7 + 6 * u) / duration : 24,
        decay = Math.exp(-rate * dt);
      for (const axis of ["x", "y", "z"]) {
        const diff = view.position[axis] - target[axis];
        const step = (velocity[axis] + rate * diff) * dt;
        view.position[axis] = target[axis] + (diff + step) * decay;
        velocity[axis] = (velocity[axis] - rate * step) * decay;
      }
      const turn = 1 - Math.exp(-dt * rate * 0.85);
      view.quaternion.slerp(camera.quaternion, turn);
      offsets.lerp(new T.Vector2(proj[8], proj[9]), turn);
    } else {
      velocity.set(0, 0, 0);
      view.position.copy(target);
      view.quaternion.copy(camera.quaternion);
      offsets.set(proj[8], proj[9]);
      tracking = true;
    }
    view.projectionMatrix.copy(camera.projectionMatrix);
    view.projectionMatrix.elements[8] = offsets.x;
    view.projectionMatrix.elements[9] = offsets.y;
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
    view.updateMatrixWorld();
  }
  return {
    view,
    layout,
    atlas,
    steer,
    get progress() {
      return duration ? 1 - remaining / duration : 1;
    },
    get flying() {
      return remaining > 0;
    },
    fly(seconds, arc = 0) {
      remaining = duration = seconds;
      lift = arc;
      if (!seconds) {
        velocity.setScalar(0);
        tracking = false;
      }
    },
  };
}

// Render the live star field into the CRT glass. As the camera reaches the
// screen the sampled image aligns with the viewport, in either direction.
export function makePortal(renderer, terminal, scene, smooth) {
  const buffer = new T.WebGLRenderTarget(1, 1);
  const glass = terminal.panel,
    original = glass.material;
  const uniforms = {
    display: { value: original.map },
    space: { value: buffer.texture },
    progress: { value: 0 },
    outbound: { value: false },
    resolution: { value: new T.Vector2() },
  };
  const shader = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
    varying vec2 v;uniform sampler2D display,space;uniform float progress;uniform vec2 resolution;
    ${phosphor}
    uniform bool outbound;
    // Use projected tunnel coordinates for the wire lattice. Derivatives
    // keep distant lines narrow without flicker, even on small viewports.
    vec3 wormhole(vec2 xy,float t){
      float r=max(.001,length(xy));
      float depth=1.44/r;
      // Equal spacing and constant twist in tunnel space, projected as 1/z.
      float angle=atan(xy.y,xy.x)+.045*depth-.46*t;
      vec2 uv=vec2(angle*2.54647909,depth+12.*t);
      float pixel=1./min(resolution.x,resolution.y);
      vec2 width=vec2(2.54647909*length(vec2(1.,.045*depth)),depth)*pixel/r;
      vec2 dist=abs(fract(uv+.5)-.5)/width;
      float line=1.-smoothstep(.05,1.,min(dist.x,dist.y));
      float fade=1.-smoothstep(25.,46.,depth);
      return vec3(.41,.53,.54)*line*fade;
    }
    void main(){
      float grid=sin(progress*3.14159);
      vec2 uv=mix(v,gl_FragCoord.xy/resolution,smoothstep(.40,.96,progress));
      vec2 cell=uv*resolution/(1.+grid*grid*13.);
      vec2 sampleUV=(floor(cell)+.5)*(1.+grid*grid*13.)/resolution;
      vec3 rgb=texture2D(space,sampleUV).rgb;
      vec3 crt=texture2D(display,v).rgb;
      vec3 col=mix(crt,rgb,smoothstep(.06,.54,progress));
      vec2 f=abs(fract(cell)-.5);
      float edge=smoothstep(.37,.50,max(f.x,f.y));
      col=mix(col,vec3(.06,1.,.62)*(.018+dot(col,vec3(.3,.55,.15))*1.6),grid*.70);
      col*=1.-edge*grid*.63;
      col+=vec3(.02,.38,.22)*grid*exp(-abs(v.y-progress)*42.);
      if(outbound){
        vec2 xy=(gl_FragCoord.xy-.5*resolution)/min(resolution.x,resolution.y);
        float r=length(xy);
        float t=smoothstep(.02,.99,progress);
        float front=smoothstep(.01,.19,progress-.12*min(1.,r));
        float exitWave=smoothstep(.56,.68,progress-.32*min(1.,r));
        vec3 sky=texture2D(space,.5+(gl_FragCoord.xy/resolution-.5)*(1.+1.8*(1.-smoothstep(.56,1.,progress)))).rgb;
        vec3 tunnel=wormhole(xy,t);
        col=mix(mix(crt,tunnel,front),sky,exitWave);
      }
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb=mix(oldGlass(gl_FragColor.rgb,v),gl_FragColor.rgb,smoothstep(.0,.28,progress));
    }`,
  });
  const lens = new T.PerspectiveCamera(38, 1, 0.035, 400);
  function render(view, camera, p, outbound) {
    renderer.getDrawingBufferSize(uniforms.resolution.value);
    const { x, y } = uniforms.resolution.value;
    buffer.setSize(x, y);
    renderer.setRenderTarget(buffer);
    renderer.render(scene, view);
    renderer.setRenderTarget(null);
    const visible = scene.children.filter((c) => c.visible);
    visible.forEach((c) => (c.visible = false));
    terminal.root.visible = true;
    glass.material = shader;
    uniforms.progress.value = p;
    uniforms.outbound.value = outbound;
    lens.copy(camera);
    const u = smooth(outbound ? p / 0.49 : p);
    lens.position.lerp(
      new T.Vector3(0, 0.23, 0.234 + Math.min(3.25, 4.9 / camera.aspect)),
      u,
    );
    lens.quaternion.slerp(new T.Quaternion(), u);
    lens.projectionMatrix.elements[9] *= 1 - u;
    renderer.render(scene, lens);
    glass.material = original;
    terminal.root.visible = false;
    visible.forEach((c) => (c.visible = true));
  }
  // Composite the growing foil over the same desk view without moving
  // the desk into the pack's coordinate system.
  const dim = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      color: 0x050815,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  ortho.position.z = 1;
  function emerge(camera, desk, pack, sky, p) {
    sky.visible = pack.visible = false;
    terminal.root.visible = true;
    lens.copy(desk);
    lens.position.z += smooth(p) * 5;
    renderer.render(scene, lens);
    terminal.root.visible = false;
    sky.visible = pack.visible = true;
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    try {
      dim.material.opacity = smooth(p);
      renderer.render(dim, ortho);
      renderer.clearDepth();
      renderer.render(scene, camera);
    } finally {
      renderer.autoClear = auto;
    }
  }
  return {
    render,
    emerge,
    dispose() {
      dim.geometry.dispose();
      dim.material.dispose();
      buffer.dispose();
      shader.dispose();
    },
  };
}
