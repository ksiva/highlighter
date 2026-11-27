// 06 · Interactive field: the whole section is one toy. Instanced grass in a vertex shader, a trail texture the
// pointer paints into (blades flatten there, and glow at night), and one control that changes everything: the time
// of day. Renders only while on screen; blade count scales with the device.
// Markup: <section data-field> <canvas/> <div class="field__ui"><button data-tod="morning|golden|night"/>…</div> </section>
import * as THREE from "three";
import gsap from "gsap";
import { sound } from "./sound.js";

const TOD = {
  morning: { skyTop: "#5d97d8", skyBot: "#dfe9ee", sun: "#fff8e6", base: "#1d4a16", tip: "#a3cf62", light: 1.0, night: 0, sunY: 0.36 },
  golden:  { skyTop: "#e7895a", skyBot: "#ffd9a0", sun: "#fff0c0", base: "#1c330a", tip: "#e0b64e", light: 1.0, night: 0, sunY: 0.07 },
  night:   { skyTop: "#03081a", skyBot: "#16244c", sun: "#eef0ff", base: "#020c08", tip: "#174c40", light: 0.3, night: 1, sunY: 0.34 },
};

const bladeVert = /* glsl */ `
  attribute vec3 offset; attribute vec2 shape; // shape.x = height scale, shape.y = random
  uniform float uTime; uniform sampler2D uTrail; uniform float uSize; uniform float uWind; uniform float uHeight;
  varying float vH; varying float vR; varying float vTrail; varying vec2 vXZ; varying float vPatch;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  void main(){
    vec3 p = position;
    float h = clamp(p.y, 0.0, 1.0);
    p.y *= shape.x * uHeight;
    // turn each blade to a random heading
    float a = shape.y * 6.2831;
    p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
    vec3 w = p + offset;
    vec2 uv = w.xz / uSize + 0.5;
    float trail = texture2D(uTrail, uv).r;
    // wind: slow gusts rolling across the field
    float gust = noise(w.xz * 0.12 + vec2(uTime * 0.35, uTime * 0.12));
    float bend = (0.12 + gust * 0.9) * uWind * h * h;
    w.x += bend * 0.55; w.z += bend * 0.2 * sin(uTime * 1.3 + shape.y * 6.0);
    // pressed by the hand: lie down, away from the trail centre
    float press = trail * h * h;
    w.y -= press * shape.x * 0.8;
    w.x += press * 0.45 * (shape.y - 0.5) * 2.0;
    w.z += press * 0.35;
    vH = h; vR = shape.y; vTrail = trail; vXZ = w.xz; vPatch = noise(offset.xz * 0.16);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.0);
  }`;
const bladeFrag = /* glsl */ `
  uniform vec3 uBase; uniform vec3 uTip; uniform float uLight; uniform float uNight; uniform vec3 uFog; uniform float uTime; uniform vec3 uSun;
  varying float vH; varying float vR; varying float vTrail; varying vec2 vXZ; varying float vPatch;
  void main(){
    // root in shadow, tip in light; patches of drier and greener grass; each blade a touch different
    vec3 tip = mix(uTip, uTip * vec3(1.12, 0.92, 0.7), smoothstep(0.45, 0.8, vPatch));
    vec3 c = mix(uBase * 0.55, tip, pow(vH, 1.25)) * (0.8 + vR * 0.4);
    c *= 0.82 + vPatch * 0.36;
    c *= uLight;
    // backlight: thin blades glow at the tips against a low sun
    c += uSun * pow(vH, 4.0) * 0.22 * (1.0 - uNight) * (0.6 + vR * 0.8);
    // night: brushed grass keeps a soft teal glow, like dew catching moonlight
    c += uNight * vTrail * vec3(0.25, 0.95, 0.75) * (0.35 + vH * 0.8) * (0.8 + 0.2 * sin(uTime * 2.0 + vR * 9.0));
    float d = length(vXZ - vec2(0.0, -6.0));
    float fog = smoothstep(8.0, 30.0, d);
    gl_FragColor = vec4(mix(c, uFog, fog), 1.0);
  }`;

export function field(root, { reduce }) {
  const canvas = root.querySelector("canvas");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); }
  catch { root.classList.add("no-gl"); return; }
  const small = matchMedia("(max-width: 760px)").matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  camera.position.set(0, 1.35, 7.2);
  camera.lookAt(0, 0.9, -4);

  const SIZE = 40, N = small ? 32000 : 95000;
  // --- trail texture the pointer paints into ---
  const TR = 128, trailData = new Uint8Array(TR * TR * 4);
  const trailTex = new THREE.DataTexture(trailData, TR, TR, THREE.RGBAFormat);
  trailTex.magFilter = trailTex.minFilter = THREE.LinearFilter; trailTex.needsUpdate = true;

  // --- sky dome ---
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uTop: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 0.1, -1) }, uNight: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uTop, uBot, uSunCol, uSunDir; uniform float uNight; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        float t = smoothstep(-0.05, 0.55, vP.y);
        vec3 c = mix(uBot, uTop, t);
        float g = max(dot(vP, normalize(uSunDir)), 0.0);
        c += uSunCol * (pow(g, 12.0) * 0.55 + pow(g, 3.0) * 0.12) * (1.0 - uNight * 0.6);
        // stars at night
        vec2 sp = floor(vP.xy * 420.0 + vP.z * 300.0);
        c += uNight * step(0.9975, h(sp)) * smoothstep(0.05, 0.4, vP.y) * 0.9;
        gl_FragColor = vec4(c, 1.); }`,
  }));
  scene.add(sky);
  // sun / moon: a soft disc with a glow
  const sunMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uC: { value: new THREE.Color() } },
    vertexShader: `varying vec2 vU; void main(){ vU = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uC; varying vec2 vU; void main(){ float d = length(vU); float a = smoothstep(.11,.10,d) + .35*exp(-d*10.); gl_FragColor = vec4(uC * 1.25, clamp(a, 0., 1.)); }`,
  });
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), sunMat);
  scene.add(sun);
  // distant hills, so the horizon isn't a ruler line
  const hillGeo = new THREE.PlaneGeometry(160, 30, 160, 1);
  const hp = hillGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) if (hp.getY(i) > 0) hp.setY(i, 2 + Math.sin(hp.getX(i) * 0.09) * 1.8 + Math.sin(hp.getX(i) * 0.23 + 1) * 0.9);
  const hillMat = new THREE.MeshBasicMaterial({ color: "#3c5a2a" });
  const hills = new THREE.Mesh(hillGeo, hillMat); hills.position.set(0, -15, -45); scene.add(hills);
  // ground under the blades
  const groundMat = new THREE.MeshBasicMaterial({ color: "#20380f" });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(SIZE * 2, SIZE * 2), groundMat);
  ground.rotation.x = -Math.PI / 2; scene.add(ground);

  // --- blades ---
  const blade = new THREE.BufferGeometry();
  const seg = 6, wB = 0.04, verts = [];
  for (let i = 0; i <= seg; i++) { const y = i / seg, w = wB * (1 - y * 0.92); verts.push(-w, y, 0, w, y, 0); }
  const idx = [];
  for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(idx);
  const off = new Float32Array(N * 3), shp = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    // denser toward the camera, where it's seen
    const r = Math.random(), z = 6 - Math.pow(r, 0.75) * SIZE * 0.9, x = (Math.random() - 0.5) * SIZE * (0.5 + (6 - z) / SIZE);
    off.set([x, 0, z], i * 3);
    shp.set([0.55 + Math.random() * 0.75, Math.random()], i * 2);
  }
  geo.setAttribute("offset", new THREE.InstancedBufferAttribute(off, 3));
  geo.setAttribute("shape", new THREE.InstancedBufferAttribute(shp, 2));
  geo.instanceCount = N;
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, vertexShader: bladeVert, fragmentShader: bladeFrag,
    uniforms: {
      uTime: { value: 0 }, uTrail: { value: trailTex }, uSize: { value: SIZE }, uWind: { value: 1 }, uHeight: { value: 1 },
      uBase: { value: new THREE.Color() }, uTip: { value: new THREE.Color() }, uLight: { value: 1 }, uNight: { value: 0 }, uFog: { value: new THREE.Color() }, uSun: { value: new THREE.Color() },
    },
  });
  const grass = new THREE.Mesh(geo, mat); grass.frustumCulled = false; scene.add(grass);

  // --- fireflies (night only) ---
  const FN = 140, fpos = new Float32Array(FN * 3), fseed = new Float32Array(FN);
  for (let i = 0; i < FN; i++) { fpos.set([(Math.random() - .5) * 18, 0.3 + Math.random() * 1.6, 4 - Math.random() * 16], i * 3); fseed[i] = Math.random() * 100; }
  const fgeo = new THREE.BufferGeometry();
  fgeo.setAttribute("position", new THREE.BufferAttribute(fpos, 3));
  fgeo.setAttribute("seed", new THREE.BufferAttribute(fseed, 1));
  const fmat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uNight: { value: 0 } },
    vertexShader: `attribute float seed; uniform float uTime; varying float vA;
      void main(){ vec3 p = position; p.x += sin(uTime*.4+seed)*.6; p.y += sin(uTime*.7+seed*1.7)*.25; p.z += cos(uTime*.3+seed)*.5;
        vA = .5+.5*sin(uTime*2.2+seed*3.);
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_PointSize = 90./-mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uNight; varying float vA; void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,0.,d); gl_FragColor = vec4(vec3(.85,1.,.45), a*a*vA*uNight); }`,
  });
  scene.add(new THREE.Points(fgeo, fmat));

  // --- time of day ---
  const cur = { ...TOD.golden };
  const toColor = (k) => new THREE.Color(cur[k]);
  const apply = () => {
    sky.material.uniforms.uTop.value.set(cur.skyTop); sky.material.uniforms.uBot.value.set(cur.skyBot);
    sunMat.uniforms.uC.value.set(cur.sun);
    mat.uniforms.uBase.value.set(cur.base); mat.uniforms.uTip.value.set(cur.tip);
    mat.uniforms.uLight.value = cur.light; mat.uniforms.uNight.value = cur.night; fmat.uniforms.uNight.value = cur.night;
    mat.uniforms.uFog.value.set(cur.skyBot);
    hillMat.color.set(cur.base).lerp(new THREE.Color(cur.skyBot), 0.55);
    groundMat.color.set(cur.base).multiplyScalar(0.7);
    sun.position.set(6, 2 + cur.sunY * 30, -70); sun.lookAt(camera.position);
    sky.material.uniforms.uSunCol.value.set(cur.sun); sky.material.uniforms.uSunDir.value.copy(sun.position).sub(camera.position).normalize(); sky.material.uniforms.uNight.value = cur.night;
    mat.uniforms.uSun.value.set(cur.sun);
  };
  apply();
  const buttons = root.querySelectorAll("[data-tod]");
  const setTod = (name) => {
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tod === name)));
    root.dataset.tod = name;
    const to = TOD[name], from = { ...cur };
    const k = { t: 0 };
    gsap.to(k, { t: 1, duration: reduce ? 0 : 1.6, ease: "power2.inOut", onUpdate: () => {
      for (const key of ["skyTop", "skyBot", "sun", "base", "tip"]) cur[key] = "#" + new THREE.Color(from[key]).lerp(new THREE.Color(to[key]), k.t).getHexString();
      for (const key of ["light", "night", "sunY"]) cur[key] = from[key] + (to[key] - from[key]) * k.t;
      apply();
    } });
  };
  buttons.forEach((b) => b.addEventListener("click", () => { setTod(b.dataset.tod); sound.click(); }));
  root.querySelectorAll("[data-knob]").forEach((inp) => inp.addEventListener("input", () => {
    mat.uniforms[inp.dataset.knob === "wind" ? "uWind" : "uHeight"].value = +inp.value;
  }));
  setTod("golden");

  // --- pointer → trail ---
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  let paintAt = null;
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(plane, hit)) paintAt = { x: hit.x / SIZE + 0.5, y: hit.z / SIZE + 0.5 };
    cam.tx = ndc.x * 0.35; cam.ty = ndc.y * 0.12;
  };
  root.addEventListener("pointermove", onMove);
  root.addEventListener("pointerdown", onMove);
  root.addEventListener("pointerleave", () => { paintAt = null; });
  const stamp = (u, v) => {
    const cx = u * TR, cy = v * TR, rad = 5.5;
    for (let y = Math.max(0, cy - rad | 0); y < Math.min(TR, cy + rad + 1); y++)
      for (let x = Math.max(0, cx - rad | 0); x < Math.min(TR, cx + rad + 1); x++) {
        const d = Math.hypot(x - cx, y - cy) / rad;
        if (d < 1) { const i = (y * TR + x) * 4; trailData[i] = Math.min(255, trailData[i] + (1 - d * d) * 70); }
      }
  };
  const decay = () => { for (let i = 0; i < trailData.length; i += 4) if (trailData[i]) trailData[i] = Math.max(0, trailData[i] - 1); };

  // --- loop, only while visible ---
  const cam = { x: 0, y: 0, tx: 0, ty: 0 };
  const resize = () => {
    const w = root.clientWidth, h = root.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  resize(); addEventListener("resize", resize);
  let on = false, frame = 0;
  const clock = new THREE.Clock();
  const tick = () => {
    if (!on) return;
    requestAnimationFrame(tick);
    const t = clock.getElapsedTime();
    mat.uniforms.uTime.value = t; fmat.uniforms.uTime.value = t;
    if (paintAt) stamp(paintAt.x, paintAt.y);
    if (++frame % 2 === 0) decay();
    trailTex.needsUpdate = true;
    cam.x += (cam.tx - cam.x) * 0.04; cam.y += (cam.ty - cam.y) * 0.04;
    camera.position.x = cam.x; camera.position.y = 1.35 + cam.y;
    camera.lookAt(cam.x * 0.4, 0.9, -4);
    renderer.render(scene, camera);
  };
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { clock.start(); tick(); } }, { threshold: 0.01 }).observe(root);
}
