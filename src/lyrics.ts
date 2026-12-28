/* Letra sincronizada (línea y palabra por palabra). */
import { h, store } from "./util";

export type Word = { start: number; end: number; text: string };
export type Line = { start: number; end: number; text: string; words?: Word[] };

/* Reloj suavizado: según la versión de Cider avanza una fuente u otra; se usa la que se mueva
   y se interpola entre lecturas. */
const clk = { v: 0, at: 0, last: [NaN, NaN], out: 0, id: "" };
export function currentTime(): number {
  const s = store(), np = s?.nowPlayingItem, now = performance.now();
  const id = String(np?.id ?? "");
  if (id !== clk.id) { clk.id = id; clk.v = 0; clk.at = now; clk.out = 0; clk.last = [NaN, NaN]; }
  [s?.audioElement?.currentTime, np?.attributes?.currentPlaybackTime].forEach((v, i) => {
    if (typeof v !== "number" || !isFinite(v) || v === clk.last[i]) return;
    const first = isNaN(clk.last[i]);
    clk.last[i] = v;
    if (first && v === 0) return;
    clk.v = v;
    clk.at = now;
  });
  let t = clk.v + (s?.isPlaying !== false ? Math.min(1.5, (now - clk.at) / 1000) : 0);
  if (t < clk.out && clk.out - t < 0.6) t = clk.out; // sin temblores hacia atrás
  clk.out = t;
  return t;
}

export function parseLyrics(r: any): Line[] {
  return (Array.isArray(r) ? r : []).filter((l: any) => !l.empty && l.text).map((l: any) => ({
    start: +l.start || 0, end: +l.end || 0, text: String(l.text),
    words: Array.isArray(l.words) && l.words.length
      ? l.words.filter((x: any) => x?.text).map((x: any) => ({ start: +x.start || 0, end: +x.end || 0, text: String(x.text) }))
      : undefined,
  }));
}

export class LyricsView {
  root: HTMLElement;
  private vp: HTMLElement;
  private tr = h("div", { class: "tr" });
  private dots = h("div", { class: "dots", "aria-hidden": "true" }, h("i"), h("i"), h("i"));
  private lines: Line[] = [];
  private ps: HTMLElement[] = [];
  private ws: (HTMLElement[] | null)[] = [];
  private idx = -2;
  private gap = false;
  private visible = false;
  private io: IntersectionObserver;

  constructor(label: string | null, private big: boolean, private anchor: number) {
    this.vp = h("div", { class: "vp" }, this.tr, this.dots);
    this.root = h("div", { class: big ? "mes-imm-lyr" : "mes-lyr" }, label && h("div", { class: "mes-mono lab" }, label), this.vp);
    this.io = new IntersectionObserver((e) => { this.visible = e[e.length - 1].isIntersecting; });
  }
  start() { this.io.observe(this.root); }
  stop() { this.io.disconnect(); }

  message(text: string) {
    this.lines = []; this.ps = []; this.ws = []; this.idx = -2; this.gap = false;
    this.dots.classList.remove("on");
    this.tr.style.transform = "";
    this.tr.replaceChildren(h("div", { class: "msg" }, text));
  }

  private renderLine(l: Line): [HTMLElement, HTMLElement[] | null] {
    const p = h("p");
    const plain = (): [HTMLElement, null] => { p.replaceChildren(h("span", { class: "s" }, l.text)); return [p, null]; };
    if (!this.big || !l.words?.length) return plain();
    const spans: HTMLElement[] = [];
    let cur = 0;
    for (const wd of l.words) {
      const at = l.text.indexOf(wd.text, cur);
      if (at < 0) return plain();
      if (at > cur) p.append(l.text.slice(cur, at));
      const sp = h("span", { class: "w" }, wd.text);
      p.append(sp);
      spans.push(sp);
      cur = at + wd.text.length;
    }
    p.append(l.text.slice(cur));
    p.classList.add("has-w");
    return [p, spans];
  }

  setLines(lines: Line[]) {
    this.lines = lines;
    this.idx = -2;
    this.gap = false;
    const r = lines.map((l) => this.renderLine(l));
    this.ps = r.map((x) => x[0]);
    this.ws = r.map((x) => x[1]);
    this.tr.style.transition = "none";
    this.tr.style.transform = "";
    this.tr.replaceChildren(...this.ps);
    requestAnimationFrame(() => { this.tr.style.transition = ""; });
  }

  /** Recoloca la letra (cambió el tamaño del panel). */
  relayout() { this.idx = -2; }

  update(t: number) {
    const L = this.lines;
    if (!L.length || !this.visible) return;
    let i = -1;
    while (i + 1 < L.length && t >= L[i + 1].start) i++;
    // pausas instrumentales largas: puntos que respiran
    const next = L[i + 1];
    const endCur = i >= 0 ? (L[i].end > L[i].start ? L[i].end : next?.start ?? L[i].start + 5) : 0;
    const gap = this.big && !!next && next.start - t > 1.2 && next.start - endCur > 4 && (i < 0 || t > endCur + 0.6);
    if (i !== this.idx || gap !== this.gap) {
      this.idx = i;
      this.gap = gap;
      const ref = gap ? i + 1 : i;
      const target = this.ps[Math.max(ref, 0)];
      const off = target.offsetTop - this.vp.clientHeight * (this.anchor + (gap ? 0.1 : 0)); // lee antes de escribir
      this.ps.forEach((p, k) => {
        const on = k === i && !gap, d = Math.abs(k - ref);
        if (p.classList.contains("now") && !on) {
          p.style.removeProperty("--p");
          this.ws[k]?.forEach((s) => { s.style.removeProperty("--p"); s.classList.remove("act"); });
        }
        // d0..d4 = distancia a la línea actual; "far" ni se dibuja
        const c = `${this.ws[k] ? "has-w " : ""}${on ? "now" : d > 4 ? "far" : "d" + Math.max(1, d)}${k < ref ? " past" : ""}`;
        if (p.className !== c) p.className = c;
      });
      this.dots.classList.toggle("on", gap);
      this.tr.style.transform = `translate3d(0,${-Math.max(0, off).toFixed(1)}px,0)`;
    }
    if (i < 0 || gap) return;
    const l = L[i], spans = this.ws[i];
    if (spans && l.words) {
      spans.forEach((s, k) => {
        const wd = l.words![k];
        const p = Math.min(1, Math.max(0, (t - wd.start) / Math.max(0.08, wd.end - wd.start))).toFixed(2);
        if (s.dataset.p === p) return;
        s.dataset.p = p;
        s.style.setProperty("--p", p);
        s.classList.toggle("act", +p > 0 && +p < 1);
      });
    } else {
      const end = l.end > l.start ? l.end : L[i + 1]?.start ?? l.start + 4;
      this.ps[i].style.setProperty("--p", Math.min(1, Math.max(0, (t - l.start) / Math.max(0.3, end - l.start))).toFixed(3));
    }
  }
}
