// 19 · Bento expand. A compact card grows into a full-bleed case sheet without a page cut: the View Transitions
// API snapshots the card, the DOM changes, and the browser morphs image, title and frame into their new places.
// Browsers without it just switch instantly. Esc or the close button reverses it.
// Markup: <section data-bento> <article class="bn__card" style="--n:1">…<img class="bn__img"/>…</article> … </section>
import { sound } from "./sound.js";

export function bento(root, { reduce }) {
  const cards = [...root.querySelectorAll(".bn__card")];
  let open = null, vt = null;
  // a new toggle while a morph is running finishes the old one at once, so state can never get stuck
  const swap = (fn) => {
    vt?.skipTransition?.();
    if (reduce || !document.startViewTransition || document.hidden) { fn(); return; }
    vt = document.startViewTransition(fn);
    vt.finished.finally(() => { vt = null; });
  };
  // each card gets unique transition names only while it's the one moving (names must be unique on the page)
  const name = (c, on) => {
    const n = c.style.getPropertyValue("--n");
    c.style.viewTransitionName = on ? `bn-card-${n}` : "";
    c.querySelector(".bn__img").style.viewTransitionName = on ? `bn-img-${n}` : "";
    c.querySelector(".bn__t").style.viewTransitionName = on ? `bn-t-${n}` : "";
  };
  // Every DOM update applies the current state, never a toggle, so late or skipped callbacks can't disagree.
  const render = () => {
    cards.forEach((x) => { x.classList.toggle("is-open", x === open); x.setAttribute("aria-expanded", String(x === open)); });
    root.classList.toggle("has-open", !!open);
  };
  const toggle = (c) => {
    const prev = open;
    open = open === c ? null : c;
    cards.forEach((x) => name(x, x === c));
    if (prev && prev !== c) { prev.classList.remove("is-open"); prev.setAttribute("aria-expanded", "false"); }
    sound.whoosh();
    swap(render);
  };
  cards.forEach((c) => {
    c.tabIndex = 0; c.setAttribute("role", "button"); c.setAttribute("aria-expanded", "false");
    c.addEventListener("click", (e) => { if (e.target.closest("a")) return; toggle(c); });
    c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(c); } });
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) toggle(open); });
}
