// 01 · Scroll film. A pinned stage whose film is played by the scrollbar (scroll back and it un-plays).
// Markup: <section data-scrollfilm data-base="media/ink" data-count="248" data-len="3"> <canvas/> … </section>
// data-len = how many screens of scroll the film takes. Children with data-at="0.2,0.45" fade in over that range.
import gsap from "gsap";
import { frameSequence } from "./frames.js";
import { pinScroll } from "./pin.js";

export function scrollFilm(root, { reduce }) {
  const canvas = root.querySelector("canvas");
  const seq = frameSequence({ base: root.dataset.base, count: +root.dataset.count, phone: true });
  const meter = root.querySelector("[data-meter]");
  const frameNo = root.querySelector("[data-frame]");
  let p = 0;
  const P0 = +(root.dataset.start || 0);           // the first frames are empty water: open a beat in
  const paint = () => { const i = seq.drawTo(canvas, P0 + p * (1 - P0)); if (frameNo) frameNo.textContent = String(i + 1).padStart(3, "0"); };
  seq.onProgress((_, f) => { if (meter) meter.style.setProperty("--f", f); paint(); });
  seq.start();
  addEventListener("resize", paint);

  if (reduce) { p = 0.02; paint(); return; }   // reduced motion: one well-chosen still (the clean opening), no pin

  const len = +(root.dataset.len || 3);
  const beats = [...root.querySelectorAll("[data-at]")].map((el) => {
    const [a, b] = el.dataset.at.split(",").map(Number);
    gsap.set(el, { autoAlpha: a === 0 ? 1 : 0 });
    return { el, a, b };
  });
  pinScroll(root, len, (progress) => {
      p = progress; paint();
      root.style.setProperty("--p", p.toFixed(4));
      for (const { el, a, b } of beats) {
        // fade in over the first 15% of its window, out over the last 15%
        const span = b - a, t = (p - a) / span;
        const o = a === 0 ? (t < 0.85 ? 1 : 1 - (t - 0.85) / 0.15) : t < 0 || t > 1 ? 0 : Math.min(1, t / 0.15, (1 - t) / 0.15);
        el.style.opacity = Math.max(0, Math.min(1, o));
        el.style.visibility = o > 0.01 ? "visible" : "hidden";
        el.style.transform = `translateY(${(1 - Math.min(1, Math.max(0, t / 0.15))) * 24}px)`;
      }
  });
}
