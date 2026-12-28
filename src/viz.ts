/* Visualizador de audio en los colores de la portada. */
import { acquireAudio, releaseAudio, bands } from "./audio";
import { reducedMotion } from "./util";
import { Ticker, fit } from "./ticker";

export class Visualizer {
  canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private tk: Ticker;
  private vals: Float32Array;
  private peak = 0.25;
  colors: [number, number, number][] = [[159, 180, 255], [210, 160, 255], [130, 220, 255]];
  enabled = true;

  constructor(private n: number, private style: "bars" | "wave", cls: string) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = cls;
    this.canvas.setAttribute("aria-hidden", "true");
    this.ctx = this.canvas.getContext("2d")!;
    this.vals = new Float32Array(n);
    this.tk = new Ticker(this.canvas, 40, () => this.draw());
  }
  start() { acquireAudio(); this.tk.start(); }
  stop() { this.tk.stop(); releaseAudio(); }

  private draw() {
    const x = this.ctx;
    const size = fit(this.canvas, x, 1);
    if (!size || !this.enabled) return;
    const [W, H] = size;
    const b = reducedMotion() ? null : bands(this.n);
    let mx = 0;
    for (let i = 0; i < this.n; i++) {
      const target = b ? b[i] : 0, v = this.vals[i];
      this.vals[i] = target > v ? v + (target - v) * 0.65 : v + (target - v) * 0.22;
      mx = Math.max(mx, this.vals[i]);
    }
    if (mx < 0.004) return;
    this.peak = Math.max(0.18, this.peak * 0.99, mx); // ganancia automática
    const [c1, c2, c3] = this.colors;
    const g = x.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, `rgba(${c1},.95)`);
    g.addColorStop(0.5, `rgba(${c2 ?? c1},.95)`);
    g.addColorStop(1, `rgba(${c3 ?? c1},.95)`);
    x.fillStyle = g;
    const total = this.n * 2;
    const at = (i: number) => this.vals[i < this.n ? this.n - 1 - i : i - this.n] / this.peak; // graves al centro
    if (this.style === "wave") {
      const px = (i: number) => (i / (total - 1)) * W;
      const py = (i: number) => H - Math.pow(at(i), 1.4) * H * 0.92;
      x.beginPath();
      x.moveTo(0, H);
      for (let i = 0; i < total; i++) {
        const j = Math.min(total - 1, i + 1);
        x.quadraticCurveTo(px(i), py(i), (px(i) + px(j)) / 2, (py(i) + py(j)) / 2);
      }
      x.lineTo(W, H);
      x.closePath();
      x.fill();
      return;
    }
    const gap = Math.max(2, (W / total) * 0.32), bw = W / total - gap;
    x.beginPath();
    for (let i = 0; i < total; i++) {
      const bh = Math.max(3, Math.pow(at(i), 1.35) * H * 0.92), r = Math.min(bw / 2, 6);
      x.roundRect(i * (bw + gap) + gap / 2, H - bh, bw, bh, [r, r, 2, 2]);
    }
    x.fill();
  }
}
