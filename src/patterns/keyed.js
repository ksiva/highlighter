// 04 · Keyed subject between type layers + 05 · Zoom-through.
// A subject shot on a flat key colour (here black; magenta for AI clips) is matted to alpha frames, then played by
// scroll between two type layers: a giant word behind it and a caption in front. At the end a disc grows from the
// subject until it fills the screen, and that colour becomes the next section (the "ball flies at the camera" move).
// Markup: <section data-keyed data-base="media/lemon" data-count="89"> .keyed__back  <canvas/>  .keyed__front  .keyed__disc
import { frameSequence } from "./frames.js";
import { pinScroll } from "./pin.js";

export function keyed(root, { reduce }) {
  const canvas = root.querySelector("canvas");
  const back = root.querySelector(".keyed__back");
  const disc = root.querySelector(".keyed__disc");
  const seq = frameSequence({ base: root.dataset.base, count: +root.dataset.count });
  let p = 0;
  const paint = () => seq.drawTo(canvas, Math.min(1, p / 0.78), { fit: "contain" });
  seq.onProgress(paint);
  seq.start();   // eager: a jump straight here must never show an empty canvas
  addEventListener("resize", paint);
  if (reduce) { p = 0.4; paint(); return; }

  pinScroll(root, 1.7, (progress) => {
      p = progress; paint();
      // the word behind drifts the other way, so the subject reads as nearer
      back.style.transform = `translate3d(${(p - 0.4) * -14}vw, 0, 0)`;
      // last 22%: the disc opens from the subject's centre to cover the screen
      const z = Math.max(0, (p - 0.78) / 0.22);
      disc.style.clipPath = `circle(${(z * z * 150).toFixed(2)}% at 50% 58%)`;
      root.classList.toggle("is-through", z > 0.98);
  });
}
