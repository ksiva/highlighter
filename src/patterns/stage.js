// 12 · Layered stage. Several cut-out layers move at different speeds as you scroll, so the scene parts like a
// paper theatre; the headline sits between layers (behind the front ridges), which sells the depth.
// Markup: <section data-stage> <div class="st__layer" data-depth="0.1">…</div> … </section>  (depth 0 = far, 1 = near)
import gsap from "gsap";

export function stage(root, { reduce }) {
  if (reduce) return;
  root.style.setProperty("--len", "1.5");
  const tl = gsap.timeline({ scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: 0.5 } });
  root.querySelectorAll("[data-depth]").forEach((el) => {
    const d = +el.dataset.depth;
    tl.to(el, { yPercent: d * 55, scale: 1 + d * 0.18, ease: "none" }, 0);
  });
  const sun = root.querySelector(".st__sun");
  if (sun) tl.fromTo(sun, { yPercent: 60 }, { yPercent: -40, ease: "none" }, 0);
  const title = root.querySelector(".st__title");
  if (title) tl.fromTo(title, { yPercent: 30, opacity: 0.2 }, { yPercent: -10, opacity: 1, ease: "none" }, 0);
}
