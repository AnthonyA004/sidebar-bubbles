/* Registro local de escucha: alimenta "Tu semana" y la constelación.
   Se guarda dentro de Cider (AppFS); nunca sale del equipo. */
import { fetchList, nowPlaying, isPlaying, readJSON, writeText, Item } from "./util";

export type TrackInfo = { id: string; cat?: string; name: string; artist: string; album?: string; art?: string; genre?: string; dur?: number };
export type Play = { k: string; t: number; s: number };
export type History = { v: 1; seeded?: boolean; since?: number; tracks: Record<string, TrackInfo>; plays: Play[] };

const FILE = "history.json";
const MIN_SECONDS = 30; // cuenta como escucha a partir de 30 s
const MAX_PLAYS = 6000;
const DAY = 86400000;
const IGNORE_GENRES = /^(m[uú]sica|music)$/i;

let hist: History = { v: 1, tracks: {}, plays: [] };
let loaded: Promise<void> | null = null;
let dirty = false;
let cur: { key: string; secs: number; logged: Play | null } | null = null;
let lastTick = 0;
const listeners = new Set<() => void>();
export function onHistory(fn: () => void): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }
const emit = () => listeners.forEach((f) => { try { f(); } catch { /* */ } });

function info(it: Item): TrackInfo | null {
  const A = it?.attributes;
  if (!A?.name) return null;
  const cat = String(A.playParams?.catalogId ?? (String(it.id).startsWith("i.") ? "" : it.id) ?? "");
  return {
    id: String(it.id), cat: cat || undefined, name: A.name, artist: A.artistName ?? "Desconocido", album: A.albumName,
    art: A.artwork?.url, genre: (A.genreNames ?? []).find((g: string) => !IGNORE_GENRES.test(g)), dur: A.durationInMillis,
  };
}
const keyOf = (t: TrackInfo) => t.cat || t.id;

async function save() {
  if (!dirty) return;
  dirty = false;
  if (hist.plays.length > MAX_PLAYS) hist.plays = hist.plays.slice(-MAX_PLAYS);
  const used = new Set(hist.plays.map((p) => p.k));
  for (const k of Object.keys(hist.tracks)) if (!used.has(k) && k !== cur?.key) delete hist.tracks[k];
  await writeText(FILE, JSON.stringify(hist));
}

async function seed() {
  // primera vez: usa lo escuchado recientemente para no empezar en blanco
  const recent = await fetchList("/v1/me/recent/played/tracks?limit=30", 120);
  const now = Date.now();
  recent.forEach((it, i) => {
    const t = info(it);
    if (!t) return;
    const k = keyOf(t);
    hist.tracks[k] = t;
    hist.plays.push({ k, t: now - (i + 1) * 4 * 60 * 1000, s: Math.round((t.dur ?? 180000) / 1000) });
  });
  hist.plays.sort((a, b) => a.t - b.t);
  hist.seeded = true;
  hist.since = now;
  dirty = true;
  await save();
}

export function loadHistory(): Promise<void> {
  loaded ??= (async () => {
    const h = await readJSON<History | null>(FILE, null);
    if (h && h.v === 1 && Array.isArray(h.plays)) hist = h;
    if (!hist.seeded && !hist.plays.length) await seed();
    emit();
  })();
  return loaded;
}

function tick() {
  const now = performance.now();
  const dt = lastTick ? Math.min(5, (now - lastTick) / 1000) : 0;
  lastTick = now;
  const np = nowPlaying();
  const t = np ? info(np) : null;
  const key = t ? keyOf(t) : "";
  if (!cur || cur.key !== key) {
    if (cur?.logged) dirty = true; // guarda los segundos finales de la canción anterior
    cur = key ? { key, secs: 0, logged: null } : null;
    if (t) hist.tracks[key] = t;
  }
  if (!cur || !t || !isPlaying()) return;
  cur.secs += dt;
  if (cur.logged) cur.logged.s = Math.round(cur.secs);
  else if (cur.secs >= MIN_SECONDS) {
    cur.logged = { k: key, t: Date.now(), s: Math.round(cur.secs) };
    hist.plays.push(cur.logged);
    dirty = true;
    emit();
  }
}

let started = false;
export function startHistory() {
  if (started) return;
  started = true;
  loadHistory().then(() => {
    setInterval(tick, 1000);
    setInterval(save, 30000);
    addEventListener("beforeunload", () => { if (cur?.logged) dirty = true; save(); });
  });
}
export const getHistory = (): History => hist;

export type Stats = {
  minutes: number; plays: number; days: number[]; dayLabels: string[]; hours: number[];
  artists: { name: string; plays: number; mins: number; art?: string; topKey: string; genre?: string }[];
  genres: { name: string; plays: number }[];
  topSong?: { t: TrackInfo; plays: number };
  estimated: boolean;
};

export function weekStats(daysBack = 7): Stats {
  const since = Date.now() - daysBack * DAY;
  const n = Math.min(daysBack, 7);
  const days: number[] = new Array(n).fill(0);
  const hours: number[] = new Array(24).fill(0);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const dayLabels = days.map((_, i) => new Date(today.getTime() - (n - 1 - i) * DAY).toLocaleDateString("es", { weekday: "short" }).replace(".", ""));
  type A = { plays: number; secs: number; art?: string; genre?: string; songs: Map<string, number> };
  const arts = new Map<string, A>();
  const gen = new Map<string, number>();
  const song = new Map<string, number>();
  let secs = 0, count = 0;
  for (const p of hist.plays) {
    if (p.t < since) continue;
    const t = hist.tracks[p.k];
    if (!t) continue;
    count++;
    secs += p.s;
    const at = new Date(p.t);
    hours[at.getHours()] += p.s / 60;
    at.setHours(0, 0, 0, 0);
    const idx = n - 1 - Math.round((today.getTime() - at.getTime()) / DAY);
    if (idx >= 0) days[idx] += p.s / 60;
    let a = arts.get(t.artist);
    if (!a) arts.set(t.artist, (a = { plays: 0, secs: 0, art: t.art, genre: t.genre, songs: new Map() }));
    a.plays++; a.secs += p.s;
    a.genre ??= t.genre;
    a.songs.set(p.k, (a.songs.get(p.k) ?? 0) + 1);
    if (t.genre) gen.set(t.genre, (gen.get(t.genre) ?? 0) + 1);
    song.set(p.k, (song.get(p.k) ?? 0) + 1);
  }
  const best = (m: Map<string, number>) => [...m.entries()].sort((x, y) => y[1] - x[1])[0];
  const top = best(song);
  return {
    minutes: Math.round(secs / 60), plays: count, days, dayLabels, hours,
    artists: [...arts.entries()].map(([name, a]) => ({ name, plays: a.plays, mins: Math.round(a.secs / 60), art: a.art, genre: a.genre, topKey: best(a.songs)[0] }))
      .sort((x, y) => y.plays - x.plays || y.mins - x.mins),
    genres: [...gen.entries()].map(([name, plays]) => ({ name, plays })).sort((x, y) => y.plays - x.plays),
    topSong: top ? { t: hist.tracks[top[0]], plays: top[1] } : undefined,
    estimated: !!hist.seeded && Date.now() - (hist.since ?? 0) < daysBack * DAY,
  };
}
export const allArtists = () => weekStats(3650).artists;
