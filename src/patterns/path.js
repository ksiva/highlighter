// 10 · Self-drawing path. A route draws itself as you scroll (stroke-dashoffset tied to progress); stops light up
// when the line reaches them, and a dot rides the tip. Works with any <path>: draw it in a vector tool, paste it in.
// Markup: <section data-path> <svg><path class="route" d="…"/><g class="stop" data-at="0.3">…</g></svg> </section>
import { pinScroll } from "./pin.js";

export function drawPath(root, { reduce }) {
  const path = root.querySelector(".route");
  const tip = root.querySelector(".tip");
  const stops = [...root.querySelectorAll(".stop")];
  const len = path.getTotalLength();
  path.style.strokeDasharray = `${len} ${len}`;
  const set = (p) => {
    path.style.strokeDashoffset = String(len * (1 - p));
    const pt = path.getPointAtLength(len * p);
    tip?.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
    stops.forEach((s) => s.classList.toggle("is-on", p >= +s.dataset.at - 0.005));
    root.style.setProperty("--p", p.toFixed(3));
  };
  if (reduce) { set(1); return; }
  set(0);
  pinScroll(root, 1.8, (p) => set(Math.min(1, p * 1.08)), { scrub: 0.4 });
}
