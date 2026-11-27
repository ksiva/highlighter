// 18 · Velocity-warped editorial grid. Photographs bend with scroll speed (skew + a touch of scale, eased back to
// rest), and on hover their red and blue channels slide apart through an SVG filter, like a lens with fringing.
// Markup: <section data-vgrid> <figure class="vg__item"><img/></figure> … </section>
//         plus <svg><filter id="rgb-split">…<feOffset id="rgb-r"/><feOffset id="rgb-b"/>…</filter></svg>
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function vgrid(root, { reduce }) {
  const items = [...root.querySelectorAll(".vg__item")];
  const r = document.getElementById("rgb-r"), b = document.getElementById("rgb-b");
  // hover: only the hovered figure takes the filter; the offset eases in and out
  const split = { v: 0 };
  const setSplit = () => { r?.setAttribute("dx", String(split.v)); b?.setAttribute("dx", String(-split.v)); };
  items.forEach((it) => {
    it.addEventListener("pointerenter", () => { it.classList.add("is-split"); if (!reduce) gsap.to(split, { v: 7, duration: 0.5, ease: "power3.out", onUpdate: setSplit }); });
    it.addEventListener("pointerleave", () => gsap.to(split, { v: 0, duration: 0.4, ease: "power2.out", onUpdate: setSplit, onComplete: () => it.classList.remove("is-split") }));
  });
  if (reduce) return;
  const state = { v: 0 };
  const apply = gsap.quickSetter(root, "--vel");
  ScrollTrigger.create({
    trigger: root, start: "top bottom", end: "bottom top",
    onUpdate: (st) => {
      const v = gsap.utils.clamp(-30, 30, st.getVelocity() / 140);
      gsap.to(state, { v, duration: 0.25, ease: "power2.out", overwrite: true, onUpdate: () => apply(state.v.toFixed(2)) });
    },
  });
  ScrollTrigger.addEventListener("scrollEnd", () => gsap.to(state, { v: 0, duration: 0.8, ease: "elastic.out(1, 0.5)", onUpdate: () => apply(state.v.toFixed(2)) }));
}
