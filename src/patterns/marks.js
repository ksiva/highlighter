// The marker swipe: any <mark data-mark> gets highlighted, left to right, the first time it scrolls into view.
// Plus the index rail that follows the reader through the patterns.
export function marks() {
  document.documentElement.classList.add("js");
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-on"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -18% 0px" });
  document.querySelectorAll("mark[data-mark]").forEach((m, i) => { m.style.transitionDelay = `${(i % 3) * 60}ms`; io.observe(m); });
}

export function rail() {
  const links = [...document.querySelectorAll(".rail a")];
  const map = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    links.forEach((a) => a.classList.remove("is-active"));
    map.get(e.target.id)?.classList.add("is-active");
  }), { rootMargin: "-45% 0px -50% 0px" });
  map.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
  // Hide the rail over the hero, where the wordmark needs the whole width.
  const top = () => document.documentElement.classList.toggle("at-top", scrollY < innerHeight * 0.6);
  addEventListener("scroll", top, { passive: true }); top();
}
