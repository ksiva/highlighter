// Frame sequences: the engine behind scroll films, keyed subjects and cursor scrubs.
// Why frames and not <video>: scrubbing a video means setting currentTime on every tick, and browsers answer
// with asynchronous seeks that drop or bunch up under fast scrolling. A decoded frame is an array index and one
// drawImage. (Method from scrolltide/ai-studio-skill patterns/film.md, MIT.)
//
//   const seq = frameSequence({ base: "media/ink", count: 248, phone: true });
//   seq.drawTo(canvas, progress0to1, { fit: "cover" | "contain" })

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/** Order to load: the first frame, the last, then every 32nd, 16th, … so a fast scroller always has a neighbour. */
function loadOrder(count) {
  const seen = new Set(), order = [];
  const push = (i) => { if (i >= 0 && i < count && !seen.has(i)) { seen.add(i); order.push(i); } };
  push(0); push(count - 1);
  for (let stride = 32; stride >= 1; stride /= 2) for (let i = 0; i < count; i += stride) push(i);
  return order;
}

export function frameSequence({ base, count, phone = false, ext = "webp", parallel = 6 }) {
  // Phones get the 9:16 cut (m/), wide screens the landscape cut (d/). Sequences without cuts sit in base/.
  const usePhone = phone && matchMedia("(max-aspect-ratio: 4/5)").matches;
  const dir = phone ? `${BASE}/${base}/${usePhone ? "m" : "d"}` : `${BASE}/${base}`;
  const url = (i) => `${dir}/f${String(i + 1).padStart(3, "0")}.${ext}`;
  // HTMLImageElement, not ImageBitmap: a bitmap pins its decoded pixels (~6 MB at 1600×900); hundreds crash a phone.
  const imgs = new Array(count).fill(null);
  const listeners = new Set();
  let loaded = 0, started = false;

  const start = () => {
    if (started) return; started = true;
    const queue = loadOrder(count);
    const worker = async () => {
      while (queue.length) {
        const i = queue.shift();
        const img = new Image();
        img.decoding = "async";
        img.src = url(i);
        try { await img.decode(); imgs[i] = img; loaded++; listeners.forEach((fn) => fn(i, loaded / count)); } catch { /* a neighbour fills in */ }
      }
    };
    for (let k = 0; k < parallel; k++) worker();
  };

  /** Nearest frame already decoded (searching outward), so a gap never shows as a blank. */
  const nearest = (i) => {
    for (let d = 0; d < count; d++) {
      if (imgs[i - d]) return imgs[i - d];
      if (imgs[i + d]) return imgs[i + d];
    }
    return null;
  };

  const drawn = new WeakMap();   // canvas -> what it shows now, so an unchanged frame is not redrawn
  const drawTo = (canvas, p, { fit = "cover", align = 0.5 } = {}) => {
    const i = Math.round(Math.min(1, Math.max(0, p)) * (count - 1));
    const img = nearest(i);
    if (!img) return i;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); drawn.delete(canvas);
    }
    const key = img.src + fit + align;
    if (drawn.get(canvas) === key) return i;
    drawn.set(canvas, key);
    const s = fit === "cover"
      ? Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight)
      : Math.min(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, (canvas.width - dw) * align, (canvas.height - dh) / 2, dw, dh);
    return i;
  };

  return {
    start, drawTo, count,
    onProgress(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    get progress() { return loaded / count; },
    /** Starts loading when the element gets within a screen of the viewport. */
    startNear(el) {
      if (!("IntersectionObserver" in window)) return start();
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: "150% 0px" });
      io.observe(el);
    },
  };
}
