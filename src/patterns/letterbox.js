// 03 · Letterbox reveal with halation. Black bars hold a film at a thin 2.39:1 slit and slide open as you scroll;
// a blurred, screen-blended copy of the film glows around the bright parts like light bleeding on film stock.
// Markup: <section data-letterbox> <div class="lb__frame"><video class="lb__v"/><video class="lb__glow"/></div> <i class="lb__bar top"/><i class="lb__bar bot"/> </section>
import { pinScroll } from "./pin.js";

export function letterbox(root, { reduce }) {
  const [a, b] = root.querySelectorAll("video");
  const sync = () => { if (Math.abs(b.currentTime - a.currentTime) > 0.08) b.currentTime = a.currentTime; };
  a.addEventListener("timeupdate", sync);
  const io = new IntersectionObserver(([e]) => { [a, b].forEach((v) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause())); }, { threshold: 0.05 });
  io.observe(root);
  if (reduce) { root.style.setProperty("--open", 1); return; }
  pinScroll(root, 0.9, (p) => root.style.setProperty("--open", Math.min(1, p * 1.15).toFixed(4)));
}
