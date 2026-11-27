// 11 · Kinetic type. Rows of giant words run in opposite directions, faster and leaning while you scroll, then
// settle to a slow drift. The font's width axis stretches with speed (variable fonts make this free).
// Markup: <section data-kinetic> <div class="kt__row" data-dir="1"><span>WORD · WORD · </span>×2</div> … </section>
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function kinetic(root, { reduce }) {
  const rows = [...root.querySelectorAll(".kt__row")];
  if (reduce) return;
  const state = rows.map((r) => ({ el: r, x: 0, dir: +r.dataset.dir || 1, w: r.firstElementChild.offsetWidth }));
  let boost = 0, on = false;
  ScrollTrigger.create({ trigger: root, start: "top bottom", end: "bottom top",
    onToggle: (st) => (on = st.isActive),
    onUpdate: (st) => { boost = gsap.utils.clamp(-40, 40, st.getVelocity() / 120); } });
  const measure = () => state.forEach((s) => (s.w = s.el.firstElementChild.offsetWidth));
  addEventListener("resize", measure);
  document.fonts?.ready.then(measure);
  new ResizeObserver(measure).observe(rows[0].firstElementChild);
  gsap.ticker.add((_, dt) => {
    if (!on) return;
    boost *= 0.92;
    const speed = 0.04 + Math.abs(boost) * 0.06;
    for (const s of state) {
      s.x -= s.dir * speed * dt * (boost >= 0 ? 1 : -1);
      s.x = ((s.x % s.w) + s.w) % s.w * -1;
      s.el.style.transform = `translate3d(${s.x}px,0,0) skewX(${(-boost * 0.35 * s.dir).toFixed(2)}deg)`;
      s.el.style.fontVariationSettings = `"wdth" ${Math.max(75, 100 - Math.abs(boost) * 0.9).toFixed(1)}`;
    }
  });
}
