// 15 · Micro-interactions, before and after. The same three controls with default motion and with the rules from
// emilkowalski/skills: ease-out on enter and exit, never `transition: all`, scale from .95 with opacity (never
// from 0), buttons answer a press at .97, popovers grow from their trigger, toasts stack and leave the way they came.
// Markup: <section data-micro> <button data-mode-toggle/> <div class="mi" data-variant="after">…controls…</div> </section>

export function micro(root) {
  const box = root.querySelector(".mi");
  root.querySelectorAll("[data-variant-set]").forEach((b) => b.addEventListener("click", () => {
    box.dataset.variant = b.dataset.variantSet;
    root.querySelectorAll("[data-variant-set]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  }));
  // popover
  const trig = root.querySelector(".mi__trigger"), pop = root.querySelector(".mi__pop");
  const close = () => { pop.classList.remove("is-open"); trig.setAttribute("aria-expanded", "false"); };
  trig.addEventListener("click", (e) => { e.stopPropagation(); const o = pop.classList.toggle("is-open"); trig.setAttribute("aria-expanded", String(o)); });
  document.addEventListener("click", (e) => { if (!pop.contains(e.target)) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  // toasts
  const stack = root.querySelector(".mi__toasts");
  let n = 0;
  root.querySelector(".mi__toast-btn").addEventListener("click", () => {
    const t = document.createElement("div");
    t.className = "mi__toast"; t.role = "status";
    t.textContent = ["Saved to the library", "Pattern copied", "Link ready to share", "Export finished"][n++ % 4];
    stack.prepend(t);
    requestAnimationFrame(() => t.classList.add("is-in"));
    setTimeout(() => { t.classList.remove("is-in"); t.classList.add("is-out"); setTimeout(() => t.remove(), 400); }, 2600);
    while (stack.children.length > 3) stack.lastElementChild.remove();
  });
}
