/** Soft thermal-printer feedback. Only ever called from save handlers, never on load. */
export const PRINTER_KEY = "receipts.printerSound";
export const PRINTED_EVENT = "receipts:printed";

export function printerSoundOn(): boolean {
  try { return localStorage.getItem(PRINTER_KEY) !== "off"; } catch { return true; }
}
export function setPrinterSound(on: boolean) {
  try { localStorage.setItem(PRINTER_KEY, on ? "on" : "off"); } catch { /* ignore */ }
}
export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let ctx: AudioContext | null = null;
export function playPrinter() {
  if (typeof window === "undefined" || reducedMotion() || !printerSoundOn()) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const t0 = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.26);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 3200; bp.Q.value = 0.9;
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 900;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0);
    // 6 short bursts = line-by-line feed
    for (let k = 0; k < 6; k++) {
      const s = t0 + k * 0.042;
      g.gain.linearRampToValueAtTime(0.06, s + 0.004);
      g.gain.exponentialRampToValueAtTime(0.004, s + 0.032);
    }
    g.gain.linearRampToValueAtTime(0, t0 + 0.26);
    src.connect(bp).connect(hp).connect(g).connect(ctx.destination);
    src.start(t0); src.stop(t0 + 0.26);
  } catch { /* audio unavailable */ }
}

/** Sound + tell the diary which row to feed in. */
export function announcePrinted(id: string) {
  playPrinter();
  window.dispatchEvent(new CustomEvent(PRINTED_EVENT, { detail: id }));
}
