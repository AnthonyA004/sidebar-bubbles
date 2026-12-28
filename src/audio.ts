/* Lectura del audio de Cider para el visualizador (solo escucha, no modifica el sonido). */
import { w } from "./util";

let analyser: AnalyserNode | null = null;
let tapped: AudioNode | null = null;
let lastCheck = 0;
let buf: Uint8Array | null = null;
let users = 0;

function pickNode(): AudioNode | null {
  const C = w.CiderAudio;
  if (!C?.context) return null;
  const N = C.audioNodes || {};
  return N._outputTruePeakGain || N._compressorLimiter || N.gainNode || C.source || null;
}

function ensure(): AnalyserNode | null {
  const now = performance.now();
  if (analyser && now - lastCheck < 4000) return analyser;
  lastCheck = now;
  const C = w.CiderAudio;
  const node = pickNode();
  if (!node || !C?.context) return null;
  if (analyser && analyser.context !== C.context) {
    try { tapped?.disconnect(analyser); } catch { /* */ }
    analyser = null; tapped = null;
  }
  if (!analyser) {
    const a: AnalyserNode = C.context.createAnalyser();
    a.fftSize = 1024;
    a.smoothingTimeConstant = 0.78;
    a.minDecibels = -88;
    a.maxDecibels = -18;
    buf = new Uint8Array(a.frequencyBinCount);
    analyser = a;
  }
  if (tapped !== node) {
    try { tapped?.disconnect(analyser); } catch { /* */ }
    try { node.connect(analyser); tapped = node; } catch (e) { console.warn("[Mi espacio] no se pudo leer el audio", e); }
  }
  return analyser;
}

export function acquireAudio() { users++; }
export function releaseAudio() {
  users = Math.max(0, users - 1);
  if (!users && analyser) {
    try { tapped?.disconnect(analyser); } catch { /* */ }
    tapped = null;
    analyser = null;
  }
}

/** n bandas (0..1) en escala logarítmica, o null si no hay audio disponible. */
export function bands(n: number): Float32Array | null {
  const a = ensure();
  if (!a || !buf) return null;
  a.getByteFrequencyData(buf as any);
  const out = new Float32Array(n);
  const minF = 2, maxF = Math.floor(buf.length * 0.72);
  for (let i = 0; i < n; i++) {
    const s = Math.floor(minF * Math.pow(maxF / minF, i / n));
    const e = Math.max(s + 1, Math.floor(minF * Math.pow(maxF / minF, (i + 1) / n)));
    let sum = 0;
    for (let k = s; k < e; k++) sum += buf[k];
    out[i] = sum / (e - s) / 255;
  }
  return out;
}

/** Nivel general (los graves pesan más), 0..1 */
export function level(): number {
  const b = bands(16);
  if (!b) return 0;
  let s = 0;
  for (let i = 0; i < b.length; i++) s += b[i] * (i < 4 ? 1.6 : 1);
  return Math.min(1, s / (b.length * 1.15));
}
