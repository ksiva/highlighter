// 08 · Cursor scrub. The pointer's x position (or a drag on touch) is the playhead: move right and the spray
// fires, move back and it un-sprays. The same frame engine as the scroll film, driven by the hand instead.
// Markup: <section data-scrub data-base="media/mist" data-count="130"> <canvas/> <div data-head/> </section>
import gsap from "gsap";
import { frameSequence } from "./frames.js";
import { sound } from "./sound.js";

export function scrub(root, { reduce }) {
  const canvas = root.querySelector("canvas");
  const head = root.querySelector("[data-head]");
  const seq = frameSequence({ base: root.dataset.base, count: +root.dataset.count, phone: true });
  const s = { p: 0.02, t: 0.02 };
  const paint = () => seq.drawTo(canvas, s.p);
  seq.onProgress(paint);
  seq.startNear(root);
  const set = (x) => { const r = root.getBoundingClientRect(); s.t = Math.min(1, Math.max(0, (x - r.left) / r.width)); };
  root.addEventListener("pointermove", (e) => set(e.clientX));
  root.addEventListener("pointerdown", (e) => { set(e.clientX); root.setPointerCapture?.(e.pointerId); });
  // Keyboard: arrows move the playhead too.
  root.tabIndex = 0;
  root.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { s.t = Math.min(1, s.t + 0.05); e.preventDefault(); }
    if (e.key === "ArrowLeft") { s.t = Math.max(0, s.t - 0.05); e.preventDefault(); }
  });
  gsap.ticker.add(() => {
    const k = reduce ? 1 : 0.14;              // a little inertia makes the hand feel like it has weight
    if (Math.abs(s.t - s.p) < 0.0005) return;
    s.p += (s.t - s.p) * k;
    const before = Math.round(s.last ?? 0); s.last = s.p * (seq.count - 1);
    if (Math.round(s.last) !== before) sound.tick();
    paint();
    if (head) head.style.transform = `translateX(${(s.p * 100).toFixed(2)}%)`;
    root.style.setProperty("--p", s.p.toFixed(3));
  });
  addEventListener("resize", paint);
}
