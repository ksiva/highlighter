// 14 · The hero is a tool. Instead of a picture, the first screen does a small, real job for the visitor: here,
// type a name and get it set three ways with a palette pulled from the letters, instantly. (displace.agency's
// "paste your store link → check it" is the same move.) The point: the visitor's own input is the hero.
// Markup: <section data-tool> <input/> <div class="tool__out">(three .tool__card)</div> </section>

const PALETTES = [
  ["#0e0e0c", "#e8ff3a"], ["#1d1b4b", "#ff8a5c"], ["#f6efe2", "#c2410c"], ["#0b3d2e", "#e9f5c9"],
  ["#2a0f2e", "#ff5fa2"], ["#f2f4f7", "#2f5cff"], ["#311b0b", "#ffd28a"], ["#10202b", "#7ee0d6"],
];
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export function tool(root) {
  const input = root.querySelector("input");
  const cards = [...root.querySelectorAll(".tool__card")];
  const render = () => {
    const name = input.value.trim() || input.placeholder;
    const h = hash(name.toLowerCase());
    cards.forEach((card, k) => {
      const [bg, fg] = PALETTES[(h + k * 3) % PALETTES.length];
      card.style.setProperty("--bg", bg); card.style.setProperty("--fg", fg);
      card.querySelector(".tool__word").textContent = k === 1 ? name.toUpperCase() : k === 2 ? name.toLowerCase() : name;
      card.querySelector(".tool__hex").textContent = `${bg} / ${fg}`;
    });
  };
  input.addEventListener("input", render);
  const axes = { wght: 800, wdth: 75 };
  root.querySelectorAll("[data-axis]").forEach((r) => r.addEventListener("input", () => {
    axes[r.dataset.axis] = +r.value;
    root.querySelector(`[data-axis-out="${r.dataset.axis}"]`).textContent = r.value;
    root.querySelector(".tool__card--0 .tool__word").style.fontVariationSettings = `"wght" ${axes.wght}, "wdth" ${axes.wdth}`;
  }));
  render();
}
