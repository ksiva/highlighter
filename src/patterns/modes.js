// 16 · Modes as a design element. Switches in the header change the whole page: Text (media steps aside for its
// description, like a print proof), Dark, Mono. Seen on harryjatkins.com. The choice is remembered per visitor.
// Markup: <div class="modes"><button data-mode="text">…</button>…</div>; media wrappers carry data-alt="description".
const KEY = "hl-modes";

export function modes() {
  const html = document.documentElement;
  let on = new Set();
  try { on = new Set(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch { /* storage blocked: defaults */ }
  const buttons = document.querySelectorAll("[data-mode]");
  const apply = () => {
    for (const m of ["text", "dark", "mono"]) html.classList.toggle(`mode-${m}`, on.has(m));
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(on.has(b.dataset.mode))));
    try { localStorage.setItem(KEY, JSON.stringify([...on])); } catch { /* fine */ }
  };
  buttons.forEach((b) => b.addEventListener("click", () => { on.has(b.dataset.mode) ? on.delete(b.dataset.mode) : on.add(b.dataset.mode); apply(); }));
  apply();
}
