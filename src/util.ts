/* Utilidades compartidas */
export const w = window as any;
export const PLUGIN_DIR = "plugins/dev.tonymixoreo.sidebar-bubbles";

export type Item = { id: string; type: string; href?: string; attributes?: any };
type Child = Node | string | null | undefined | false;

export function h(tag: string, attrs: Record<string, any> = {}, ...children: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "style") el.setAttribute("style", v);
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  }
  return el;
}

export function artUrl(url: string | undefined | null, size = 400): string | null {
  if (!url) return null;
  return url.replace(/\{w\}/g, String(size)).replace(/\{h\}/g, String(size)).replace(/\{c\}/g, "bb").replace(/\{f\}/g, "jpg");
}
export const art = (item: Item | null | undefined, size = 400) => artUrl(item?.attributes?.artwork?.url, size);

export const store = () => w.__PLUGINSYS__?.Stores?.appleMusicStore;
export const nowPlaying = (): Item | null => store()?.nowPlayingItem ?? null;
export const isPlaying = (): boolean => store()?.isPlaying !== false;

export async function openItem(item: Item) {
  try { await w.__PLUGINSYS__.MK.composables.interact(item); }
  catch (e) { console.warn("[Mi espacio] no se pudo abrir", item, e); }
}

export async function playTrack(track: Item) {
  try { await w.__PLUGINSYS__.MK.composables.interact(track, false, { skipQueueWarning: true }); }
  catch (e) { console.warn("[Mi espacio] no se pudo reproducir", track, e); }
}

/** Reproduce una canción del catálogo por id (o de la biblioteca si solo hay id local). */
export async function playSongId(catId: string | undefined, libId?: string) {
  const C = w.__PLUGINSYS__?.MK?.composables;
  try {
    if (catId && !catId.startsWith("i.")) { await C.playSong(catId); return; }
  } catch (e) { console.warn("[Mi espacio] playSong falló", e); }
  const id = libId || catId;
  if (id) await playTrack({ id, type: id.startsWith("i.") ? "library-songs" : "songs", attributes: { playParams: { id, kind: "song" } } });
}

export async function fetchList(href: string, max = 20): Promise<Item[]> {
  const out: Item[] = [];
  try {
    let next: string | null = href;
    while (next && out.length < max) {
      const res: any = await w.CiderApp.mkfetch(next);
      const page: any = res?.data;
      out.push(...(page?.data ?? []));
      next = page?.next ?? null;
    }
  } catch (e) { console.warn("[Mi espacio] error leyendo", href, e); }
  return out.slice(0, max);
}

export function fmtDur(ms?: number): string {
  if (!ms) return "";
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/* ---- archivos del plugin (AppFS de Cider) ---- */
const FS = () => w.CiderApp?.AppFS;
export async function readText(name: string): Promise<string | null> {
  try {
    const v = await FS().readFile(`${PLUGIN_DIR}/${name}`);
    return v == null ? null : String(v);
  } catch { return null; }
}
export async function writeText(name: string, text: string): Promise<boolean> {
  try { await FS().writeFile(`${PLUGIN_DIR}/${name}`, text); return true; }
  catch (e) { console.warn("[Mi espacio] no se pudo guardar", name, e); return false; }
}
export async function readJSON<T>(name: string, fallback: T): Promise<T> {
  const t = await readText(name);
  if (!t) return fallback;
  try { return (JSON.parse(t) ?? fallback) as T; } catch { return fallback; }
}

export function lsGet(key: string, fallback: string): string {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
export function lsSet(key: string, v: string) {
  try { localStorage.setItem(key, v); } catch { /* */ }
}
export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function loadImg(url: string, cors: boolean): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    if (cors) img.crossOrigin = "anonymous";
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = url;
  });
}

/** Pinta la portada ya desenfocada en un lienzo diminuto que luego se estira.
    El desenfoque se calcula una sola vez, en vez de en cada cuadro como con filter/backdrop-filter. */
export async function blurInto(cv: HTMLCanvasElement, url: string | null, radius = 7) {
  const x = cv.getContext("2d");
  if (!x) return;
  cv.dataset.url = url ?? "";
  if (!url) { x.clearRect(0, 0, cv.width, cv.height); return; }
  try {
    const img = await loadImg(url, false);
    if (cv.dataset.url !== url) return;
    const S = 96;
    cv.width = cv.height = S;
    const m = radius * 2;
    x.filter = `blur(${radius}px) saturate(1.6)`;
    x.drawImage(img, -m, -m, S + m * 2, S + m * 2);
    x.filter = "none";
  } catch { x.clearRect(0, 0, cv.width, cv.height); }
}

/** Colores vivos de una portada (si no se pueden leer, null). */
const colorCache = new Map<string, Promise<[number, number, number][] | null>>();
export function artColors(url: string | null): Promise<[number, number, number][] | null> {
  if (!url) return Promise.resolve(null);
  const hit = colorCache.get(url);
  if (hit) return hit;
  const p = (async () => {
    try {
      const img = await loadImg(url, true);
      const c = document.createElement("canvas");
      c.width = c.height = 12;
      const x = c.getContext("2d", { willReadFrequently: true })!;
      x.drawImage(img, 0, 0, 12, 12);
      const d = x.getImageData(0, 0, 12, 12).data;
      const px: [number, number, number, number][] = [];
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        px.push([r, g, b, (mx ? (mx - mn) / mx : 0) * 0.7 + (mx / 255) * 0.3]);
      }
      px.sort((a, b) => b[3] - a[3]);
      return px.slice(0, 3).map(([r, g, b]) => [r, g, b] as [number, number, number]);
    } catch { return null; }
  })();
  if (colorCache.size > 60) colorCache.clear();
  colorCache.set(url, p);
  return p;
}
