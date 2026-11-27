// 07 · Shader background, ordered dither. A slow flowing field (domain-warped noise) is reduced to two inks with
// an 8×8 Bayer matrix, so it reads as print, not as a gradient. The pointer pushes a ripple through it.
// Markup: <section data-dither data-a="#0e0e0c" data-b="#e8ff3a"> <canvas/> … </section>
const FRAG = `precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uPtr; uniform float uPx; uniform vec3 uA; uniform vec3 uB;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*n(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return v; }
// 8x8 ordered-dither threshold, built recursively from the 2x2 Bayer pattern
float bayer2(vec2 a){ a = floor(a); return fract(dot(a, vec2(.5, a.y * .75))); }
float bayer4(vec2 a){ return bayer2(.5 * a) * .25 + bayer2(a); }
float bayer(vec2 a){ return bayer4(.5 * a) * .25 + bayer2(a); }
void main(){
  vec2 px = floor(gl_FragCoord.xy / uPx);
  vec2 uv = (px * uPx) / uRes.y;
  float t = uTime * .06;
  vec2 w = vec2(fbm(uv * 1.6 + t), fbm(uv * 1.6 - t + 4.2));
  float v = fbm(uv * 2.2 + w * 1.8 + t * .7);
  // pointer ripple
  vec2 pp = uPtr * vec2(uRes.x / uRes.y, 1.);
  float d = length(uv - pp);
  v += .22 * sin(d * 26. - uTime * 3.) * exp(-d * 4.);
  v = smoothstep(.28, .78, v);
  float on = step(bayer(px), v);
  gl_FragColor = vec4(mix(uA, uB, on), 1.);
}`;

import gsap from "gsap";

const hex = (s) => s.match(/\w\w/g).map((x) => parseInt(x, 16) / 255);

export function dither(root, { reduce }) {
  const c = root.querySelector("canvas");
  const gl = c.getContext("webgl", { antialias: false });
  if (!gl) { root.classList.add("no-gl"); return; }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }"));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(p, n);
  const inks = { a: hex(root.dataset.a || "#0e0e0c"), b: hex(root.dataset.b || "#e8ff3a") };
  root.querySelectorAll("[data-ink]").forEach((btn) => btn.addEventListener("click", () => {
    const [a, b] = btn.dataset.ink.split(",");
    root.querySelectorAll("[data-ink]").forEach((x) => x.setAttribute("aria-pressed", String(x === btn)));
    const from = { a: [...inks.a], b: [...inks.b] }, to = { a: hex(a), b: hex(b) }, k = { t: 0 };
    gsap.to(k, { t: 1, duration: reduce ? 0 : 0.6, ease: "power2.out", onUpdate: () => {
      inks.a = from.a.map((v, i) => v + (to.a[i] - v) * k.t); inks.b = from.b.map((v, i) => v + (to.b[i] - v) * k.t);
      if (reduce) frame();
    } });
  }));
  const ptr = { x: .7, y: .5, tx: .7, ty: .5 };
  root.addEventListener("pointermove", (e) => { const r = c.getBoundingClientRect(); ptr.tx = (e.clientX - r.left) / r.width; ptr.ty = 1 - (e.clientY - r.top) / r.height; });
  let on = false; const t0 = performance.now();
  const frame = () => {
    if (!on) return;
    const dpr = Math.min(devicePixelRatio, 2);
    const w = c.clientWidth * dpr | 0, h = c.clientHeight * dpr | 0;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
    ptr.x += (ptr.tx - ptr.x) * .06; ptr.y += (ptr.ty - ptr.y) * .06;
    gl.uniform3fv(U("uA"), inks.a); gl.uniform3fv(U("uB"), inks.b);
    gl.uniform2f(U("uRes"), w, h);
    gl.uniform1f(U("uTime"), reduce ? 8 : (performance.now() - t0) / 1000);
    gl.uniform2f(U("uPtr"), ptr.x, ptr.y);
    gl.uniform1f(U("uPx"), Math.round(3 * dpr));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!reduce) requestAnimationFrame(frame);
  };
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) frame(); }).observe(root);
}
