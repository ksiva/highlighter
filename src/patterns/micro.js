// 15 · Micro-interactions, Default vs Tuned. Three components clients actually ship: a billing toggle whose price
// counts to its new value, tabs with an indicator that slides to the chosen tab, and a copy-link pill that confirms
// in place. "Default" is what most AI-built pages ship (transition: all, ease-in, jumps); "Tuned" follows
// emilkowalski/skills: ease-out on enter and exit, named properties, a .97 press, motion only where it explains.
// Markup: <section data-micro> [data-variant-set] buttons, .mi[data-variant] with .mi__bill, .mi__tabs, .mi__copy
import gsap from "gsap";
import { sound } from "./sound.js";

export function micro(root, { reduce }) {
  const box = root.querySelector(".mi");
  const tuned = () => box.dataset.variant === "after" && !reduce;
  root.querySelectorAll("[data-variant-set]").forEach((b) => b.addEventListener("click", () => {
    box.dataset.variant = b.dataset.variantSet;
    root.querySelectorAll("[data-variant-set]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    sound.click();
    placeTabs(true);
  }));

  // billing toggle: the price counts from the old value to the new one (tuned) or just swaps (default)
  const price = root.querySelector(".mi__price b");
  const per = root.querySelector(".mi__price span");
  const bill = { v: +price.textContent };
  root.querySelectorAll(".mi__bill button").forEach((b) => b.addEventListener("click", () => {
    root.querySelectorAll(".mi__bill button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    root.querySelector(".mi__bill").dataset.on = b.dataset.plan;
    const to = +b.dataset.price;
    per.textContent = b.dataset.plan === "year" ? "/ mo, billed yearly" : "/ mo";
    sound.click();
    if (tuned()) gsap.to(bill, { v: to, duration: 0.6, ease: "power3.out", onUpdate: () => (price.textContent = String(Math.round(bill.v))) });
    else { bill.v = to; price.textContent = String(to); }
  }));

  // tabs: the indicator slides under the chosen tab (tuned) or jumps (default)
  const tabs = [...root.querySelectorAll(".mi__tabs [role=tab]")];
  const ind = root.querySelector(".mi__ind");
  const panel = root.querySelector(".mi__panel");
  let cur = 0;
  function placeTabs(instant = false) {
    const t = tabs[cur], r = t.getBoundingClientRect(), p = t.parentElement.getBoundingClientRect();
    const to = { x: r.left - p.left, width: r.width };
    if (tuned() && !instant) gsap.to(ind, { ...to, duration: 0.45, ease: "expo.out" }); else gsap.set(ind, to);
  }
  tabs.forEach((t, i) => t.addEventListener("click", () => {
    cur = i;
    tabs.forEach((x, k) => x.setAttribute("aria-selected", String(k === i)));
    panel.textContent = t.dataset.text;
    if (tuned()) gsap.fromTo(panel, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" });
    sound.click();
    placeTabs();
  }));
  addEventListener("resize", () => placeTabs(true));
  document.fonts?.ready.then(() => placeTabs(true));
  placeTabs(true);

  // copy-link pill: confirms in place, then returns
  const copy = root.querySelector(".mi__copy");
  copy.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(location.href.split("#")[0] + "#p15"); } catch { /* clipboard blocked: still confirm the gesture */ }
    copy.classList.add("is-done");
    copy.querySelector(".mi__copy-l").textContent = "Copied";
    sound.click();
    setTimeout(() => { copy.classList.remove("is-done"); copy.querySelector(".mi__copy-l").textContent = "Copy link"; }, 1600);
  });
}
