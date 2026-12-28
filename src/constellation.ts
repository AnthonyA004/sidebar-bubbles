/* Constelación musical: cada artista es una estrella; más grande cuanto más lo escuchas. */
import { allArtists, getHistory } from "./history";
import { level, acquireAudio, releaseAudio } from "./audio";
import { playSongId, reducedMotion, h } from "./util";
import { Ticker, fit } from "./ticker";

type S = { name: string; plays: number; genre?: string; topKey: string; x: number; y: number; r: number; ph: number; hue: number; glow: HTMLCanvasElement };

function hash(s: string) {
  let v = 2166136261;
  for (let i = 0; i < s.length; i++) { v ^= s.charCodeAt(i); v = Math.imul(v, 16777619); }
  return (v >>> 0) / 4294967295;
}
const hueFor = (g?: string) => (g ? Math.round(hash(g + "#h") * 360) : 225);

const glows = new Map<number, HTMLCanvasElement>();
function glowFor(hue: number): HTMLCanvasElement {
  let c = glows.get(hue);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = c.height = 96;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, `hsla(${hue},90%,85%,.6)`);
  g.addColorStop(1, `hsla(${hue},90%,70%,0)`);
  x.fillStyle = g;
  x.fillRect(0, 0, 96, 96);
  glows.set(hue, c);
  return c;
}

export class Constellation {
  canvas = h("canvas", { class: "mes-const-cv", role: "img", "aria-label": "Constelación de tus artistas" }) as HTMLCanvasElement;
  tip = h("div", { class: "mes-const-tip" });
  private ctx = this.canvas.getContext("2d")!;
  private tk = new Ticker(this.canvas, 30, (n) => this.draw(n));
  private stars: S[] = [];
  private links: [number, number][] = [];
  private hover = -1;
  private mouse = { x: 0.5, y: 0.5 };
  onEmpty?: (empty: boolean) => void;

  constructor() {
    this.canvas.addEventListener("mousemove", (e) => this.onMove(e));
    this.canvas.addEventListener("mouseleave", () => { this.hover = -1; this.tip.style.opacity = "0"; this.canvas.style.cursor = ""; });
    this.canvas.addEventListener("click", () => {
      const s = this.stars[this.hover], t = s && getHistory().tracks[s.topKey];
      if (t) playSongId(t.cat, t.id);
    });
  }
  start() { acquireAudio(); this.tk.start(); this.rebuild(); }
  stop() { this.tk.stop(); releaseAudio(); }

  rebuild() {
    const arts = allArtists().slice(0, 42);
    this.onEmpty?.(!arts.length);
    const max = Math.max(1, ...arts.map((a) => a.plays));
    const stars: S[] = arts.map((a) => {
      const hue = hueFor(a.genre);
      return { name: a.name, plays: a.plays, genre: a.genre, topKey: a.topKey, x: 0.06 + hash(a.name) * 0.88, y: 0.1 + hash(a.name + "y") * 0.8,
        r: 1.6 + 6.5 * Math.sqrt(a.plays / max), ph: hash(a.name + "p") * 6.28, hue, glow: glowFor(hue) };
    });
    // separa las que quedaron encimadas
    for (let it = 0; it < 60; it++) {
      for (let i = 0; i < stars.length; i++) for (let j = i + 1; j < stars.length; j++) {
        const A = stars[i], B = stars[j];
        const dx = (B.x - A.x) * 2.4, dy = B.y - A.y, d = Math.hypot(dx, dy) || 0.001;
        if (d < 0.11) {
          const p = (0.11 - d) / 2, ux = dx / d, uy = dy / d;
          A.x -= (ux * p) / 2.4; A.y -= uy * p; B.x += (ux * p) / 2.4; B.y += uy * p;
        }
      }
      for (const s of stars) { s.x = Math.min(0.95, Math.max(0.05, s.x)); s.y = Math.min(0.9, Math.max(0.1, s.y)); }
    }
    // cada estrella se une con la más cercana de su mismo género
    const links: [number, number][] = [];
    stars.forEach((s, i) => {
      let best = -1, bd = 0.75;
      stars.forEach((o, j) => {
        if (i === j || !s.genre || o.genre !== s.genre) return;
        const d = Math.hypot((o.x - s.x) * 2.4, o.y - s.y);
        if (d < bd) { bd = d; best = j; }
      });
      if (best >= 0 && !links.some(([a, b]) => a === best && b === i)) links.push([i, best]);
    });
    this.stars = stars;
    this.links = links;
  }

  private pos(s: S, W: number, H: number): [number, number] {
    return [s.x * W + (this.mouse.x - 0.5) * 14 * (s.r / 6), s.y * H + (this.mouse.y - 0.5) * 10 * (s.r / 6)];
  }

  private onMove(e: MouseEvent) {
    const rc = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rc.left, my = e.clientY - rc.top;
    this.mouse = { x: mx / rc.width, y: my / rc.height };
    let best = -1, bd = 22;
    this.stars.forEach((s, i) => {
      const [x, y] = this.pos(s, rc.width, rc.height);
      const d = Math.hypot(x - mx, y - my) - s.r;
      if (d < bd) { bd = d; best = i; }
    });
    this.canvas.style.cursor = best >= 0 ? "pointer" : "";
    const changed = best !== this.hover;
    this.hover = best;
    if (best < 0) { this.tip.style.opacity = "0"; return; }
    if (!changed) return;
    const s = this.stars[best];
    const [x, y] = this.pos(s, rc.width, rc.height);
    this.tip.replaceChildren(h("b", {}, s.name),
      h("span", {}, `${s.plays} ${s.plays === 1 ? "escucha" : "escuchas"}${s.genre ? " · " + s.genre : ""} · clic para escuchar`));
    this.tip.style.left = `${Math.min(rc.width - 220, Math.max(8, x + 14))}px`;
    this.tip.style.top = `${Math.max(8, y - 54)}px`;
    this.tip.style.opacity = "1";
  }

  private draw(now: number) {
    const x = this.ctx;
    const size = fit(this.canvas, x);
    if (!size) return;
    const [W, H] = size;
    const still = reducedMotion(), t = now / 1000, beat = still ? 0 : level();
    const P = this.stars.map((s) => this.pos(s, W, H));
    x.lineWidth = 1;
    for (const [a, b] of this.links) {
      x.strokeStyle = `hsla(${this.stars[a].hue},80%,80%,${this.hover === a || this.hover === b ? 0.6 : 0.2})`;
      x.beginPath(); x.moveTo(...P[a]); x.lineTo(...P[b]); x.stroke();
    }
    this.stars.forEach((s, i) => {
      const [sx, sy] = P[i];
      const tw = still ? 1 : 0.75 + 0.25 * Math.sin(t * 1.7 + s.ph);
      const r = s.r * (1 + beat * 0.35 * (s.r / 8)) * (this.hover === i ? 1.35 : 1);
      x.globalAlpha = tw;
      x.drawImage(s.glow, sx - r * 5, sy - r * 5, r * 10, r * 10);
      x.fillStyle = "#fff";
      x.beginPath(); x.arc(sx, sy, r * 0.55, 0, 6.2832); x.fill();
      if (s.r > 5) {
        x.globalAlpha = 0.35 * tw;
        x.strokeStyle = "#fff";
        x.beginPath(); x.moveTo(sx - r * 2.4, sy); x.lineTo(sx + r * 2.4, sy); x.moveTo(sx, sy - r * 2.4); x.lineTo(sx, sy + r * 2.4); x.stroke();
      }
      x.globalAlpha = 1;
      if (i < 8 || this.hover === i) {
        x.font = `600 ${i < 3 ? 14 : 12}px system-ui, sans-serif`;
        x.fillStyle = `rgba(230,236,255,${this.hover === i ? 1 : 0.78})`;
        x.fillText(s.name, sx + r + 6, sy + 4);
      }
    });
  }
}
