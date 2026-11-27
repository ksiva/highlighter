// Pinning without pin: the section is tall (100svh × (1 + len)) and its stage is `position: sticky`, so the browser
// does the holding and ScrollTrigger only reads progress. Sturdier than ScrollTrigger's pin (no spacer maths, works
// with any smooth scroller, nothing jumps when fonts or images load), and the layout is plain CSS.
//   pinScroll(section, 2.5, (p, self) => …)          len = screens of scroll the scene lasts
//   markup: <section data-pin> <div class="pin">…stage…</div> </section>
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function pinScroll(root, len, onUpdate, { scrub = true } = {}) {
  const setLen = (l) => root.style.setProperty("--len", String(l));
  setLen(typeof len === "function" ? len() : len);
  if (typeof len === "function") ScrollTrigger.addEventListener("refreshInit", () => setLen(len()));
  return ScrollTrigger.create({
    trigger: root, start: "top top", end: "bottom bottom", scrub,
    onUpdate: (self) => onUpdate(self.progress, self),
    onRefresh: (self) => onUpdate(self.progress, self),
  });
}
