// 20 · Micro-sound. Zero-asset sounds synthesised with Web Audio: a soft tick for scrubbing, a click for toggles,
// mallet notes for the demo pad, a filtered air whoosh for big moves. Off by default; one switch in the header turns
// it on (that click is the user gesture browsers require), and the choice is remembered on this device.
const KEY = "hl-sound";
let ctx = null, on = false, last = 0;
try { on = localStorage.getItem(KEY) === "1"; } catch { /* storage blocked: stays off */ }

function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function blip(freq, { dur = 0.05, gain = 0.06, type = "sine", attack = 0.002 } = {}) {
  if (!on) return;
  const a = audio(), t = a.currentTime;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sound = {
  get on() { return on; },
  /** a dry tick, throttled so a fast scrub doesn't buzz */
  tick() { const n = performance.now(); if (n - last < 38) return; last = n; blip(2200 + Math.random() * 300, { dur: 0.018, gain: 0.035, type: "triangle" }); },
  click() { blip(1400, { dur: 0.04, gain: 0.05, type: "square" }); blip(700, { dur: 0.06, gain: 0.04 }); },
  /** a soft mallet: fundamental + a quiet octave, slow decay */
  note(freq) { blip(freq, { dur: 0.9, gain: 0.09, attack: 0.004 }); blip(freq * 2, { dur: 0.35, gain: 0.02, attack: 0.002 }); },
  whoosh() {
    if (!on) return;
    const a = audio(), t = a.currentTime, len = 0.45;
    const buf = a.createBuffer(1, a.sampleRate * len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; f.type = "bandpass"; f.Q.value = 0.8;
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2400, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f).connect(g).connect(a.destination); src.start(t);
  },
};

/** Header switch: <button data-sound aria-pressed="false">Sound off</button> */
export function soundSwitch() {
  document.querySelectorAll("[data-sound]").forEach((b) => {
    const show = () => { b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "Sound on" : "Sound off"; b.setAttribute("aria-label", on ? "Sound on" : "Sound off"); };
    b.addEventListener("click", () => {
      on = !on; show();
      try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* fine */ }
      if (on) sound.click();
    });
    show();
  });
}
