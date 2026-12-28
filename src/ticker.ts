/* Bucle de dibujo que solo corre mientras el lienzo se ve, a un máximo de cuadros por segundo. */
export class Ticker {
  private raf = 0;
  private last = 0;
  private visible = false;
  private io: IntersectionObserver;
  constructor(private el: Element, private fps: number, private draw: (now: number) => void) {
    this.io = new IntersectionObserver((e) => {
      this.visible = e[e.length - 1].isIntersecting;
      if (this.visible) this.kick();
    });
  }
  start() { this.io.observe(this.el); }
  stop() { this.io.disconnect(); this.visible = false; cancelAnimationFrame(this.raf); this.raf = 0; }
  private kick() { if (!this.raf) this.raf = requestAnimationFrame(this.step); }
  private step = (now: number) => {
    this.raf = 0;
    if (!this.visible || !this.el.isConnected) return;
    if (now - this.last >= 1000 / this.fps - 2 && !document.body.classList.contains("sbb-anim")) { this.last = now; this.draw(now); }
    this.kick();
  };
}

/** Ajusta el lienzo a su tamaño en pantalla. Devuelve [ancho, alto] o null si no se ve. */
export function fit(c: HTMLCanvasElement, x: CanvasRenderingContext2D, maxDpr = 1.25): [number, number] | null {
  const dpr = Math.min(devicePixelRatio || 1, maxDpr);
  const W = c.clientWidth, H = c.clientHeight;
  if (!W || !H) return null;
  const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
  if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.clearRect(0, 0, W, H);
  return [W, H];
}
