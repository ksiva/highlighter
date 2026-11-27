// 09 · Sideways reel. Vertical scroll drives a horizontal track while the section is pinned; cards lean with the
// scroll speed and their media drifts inside the frame (parallax within each card).
// Markup: <section data-sideways> <div class="sw__track"> <article class="sw__card"><div class="sw__media"><img/></div>…</article> … </div> </section>
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function sideways(root, { reduce }) {
  const track = root.querySelector(".sw__track");
  if (reduce || matchMedia("(max-width: 760px)").matches) { root.classList.add("is-static"); return; }
  const dist = () => track.scrollWidth - innerWidth;
  const skew = gsap.quickTo(track, "skewX", { duration: 0.5, ease: "power3" });
  // the section is as tall as the track is wide, so a screen of scroll moves the track a screen
  const setLen = () => root.style.setProperty("--len", String(dist() / innerHeight));
  setLen(); ScrollTrigger.addEventListener("refreshInit", setLen);
  const tween = gsap.to(track, {
    x: () => -dist(), ease: "none",
    scrollTrigger: {
      trigger: root, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true,
      onUpdate: (st) => skew(gsap.utils.clamp(-8, 8, st.getVelocity() / -260)),
    },
  });
  root.querySelectorAll(".sw__media > *").forEach((m) => {
    gsap.fromTo(m, { xPercent: -8 }, { xPercent: 8, ease: "none", scrollTrigger: { trigger: m.closest(".sw__card"), containerAnimation: tween, start: "left right", end: "right left", scrub: true } });
  });
  ScrollTrigger.addEventListener("scrollEnd", () => skew(0));
}
