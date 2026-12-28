/* "Mi espacio": la página personal del plugin. */
import { w, h, art, artUrl, nowPlaying, openItem, playTrack, fetchList, fmtDur, readText, writeText, lsGet, lsSet, artColors, blurInto, playSongId, reducedMotion, Item } from "./util";
import { LyricsView, currentTime, parseLyrics, Line } from "./lyrics";
import { Visualizer } from "./viz";
import { startHistory, loadHistory, onHistory, weekStats, getHistory } from "./history";
import { Constellation } from "./constellation";
import { applySign, signEditor } from "./sign";
import { skyAnimOn, setSkyAnim, ambient, setAmbient } from "./sky";
import { css } from "./space.css";

const SPACE_TAG = "sidebar-bubbles-mi-espacio";
const FB_KEY = "mes-fallback"; // "stars" | "cover"
const VIZ_KEY = "mes-viz";
const IMG_FILE = "user-image.txt";
const NO_SONG = "Pon una canción para ver la letra.";

/** Botón real de Cider para ver el videoclip. */
const ciderVideoButton = () => document.querySelector<HTMLElement>(".watch-video-slot button");
function hasVideo(): boolean {
  if (w.__PLUGINSYS__?.Stores?.appleMusicStore?.nowPlayingHasVideo === true) return true;
  const b = ciderVideoButton();
  return !!b && b.offsetParent !== null;
}
function greeting(): string {
  const hr = new Date().getHours();
  return hr < 5 ? "Buenas noches" : hr < 12 ? "Buenos días" : hr < 19 ? "Buenas tardes" : "Buenas noches";
}
const vizOn = () => lsGet(VIZ_KEY, "1") !== "0";
const stars = () => [h("div", { class: "mes-stars" }), h("div", { class: "mes-shoot" }), h("div", { class: "mes-shoot b" })];
const canvas = (cls: string) => h("canvas", { class: cls, width: 96, height: 96, "aria-hidden": "true" }) as HTMLCanvasElement;
const btn = (label: string, onClick: (e: Event) => void, cls = "mes-btn") => h("button", { type: "button", class: cls, onClick }, label);
const icon = (glyph: string, label: string, onClick: () => void, cls = "") => h("button", { type: "button", class: cls, title: label, "aria-label": label, onClick }, glyph);

class MiEspacio extends HTMLElement {
  private R: Record<string, HTMLElement> = {};
  private timers: number[] = [];
  private raf = 0;
  private trackId: string | null = null;
  private lyricsFor = "";
  private userImage = "";
  private lastVideo: boolean | null = null;
  private lyrSmall = new LyricsView("Letra en vivo", false, 0.3);
  private lyrBig = new LyricsView(null, true, 0.38);
  private vizImm = new Visualizer(48, "bars", "imm-viz");
  private vizHero = new Visualizer(32, "wave", "mes-hero-viz");
  private constel = new Constellation();
  private rows: { el: HTMLElement; id: string; name: string }[] = [];
  private lazy: IntersectionObserver | null = null;
  private loaders = new Map<Element, () => void>();
  private unsub: (() => void)[] = [];
  private immHome: Comment | null = null;
  private immBg = canvas("bg");
  private heroBg = canvas("mes-blur");

  connectedCallback() {
    document.getElementById("mes-styles")?.remove();
    const st = h("style", { id: "mes-styles" });
    st.textContent = css(SPACE_TAG);
    document.head.append(st);
    this.trackId = null;
    this.render();
    this.loadLists();
    readText(IMG_FILE).then((v) => { this.userImage = v?.startsWith("data:image") ? v : ""; this.renderImage(); });
    this.tick();
    this.timers = [window.setInterval(() => this.tick(), 500), window.setInterval(() => this.clock(), 15000)];
    const loop = () => {
      const t = currentTime();
      this.lyrSmall.update(t);
      this.lyrBig.update(t);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
    for (const v of [this.vizImm, this.vizHero]) { v.enabled = vizOn(); v.start(); }
    this.lyrSmall.start();
    this.lyrBig.start();
    this.constel.start();
    const refresh = () => { this.renderWeek(); this.constel.rebuild(); };
    let q = 0;
    this.unsub = [onHistory(() => { clearTimeout(q); q = window.setTimeout(refresh, 1500); })];
    loadHistory().then(refresh);
    document.addEventListener("keydown", this.onKey);
  }

  disconnectedCallback() {
    this.timers.forEach(clearInterval);
    cancelAnimationFrame(this.raf);
    this.lazy?.disconnect();
    [this.vizImm, this.vizHero, this.constel, this.lyrSmall, this.lyrBig].forEach((x) => x.stop());
    this.unsub.forEach((f) => f());
    document.removeEventListener("keydown", this.onKey);
    if (this.isFull()) this.R.imm.remove();
    document.querySelector(".mes-zoom")?.remove();
  }

  private onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && this.isFull()) this.toggleFull(); };
  private isFull = () => !!this.R.imm?.classList.contains("mes-full");

  private render() {
    const R = this.R;
    this.lazy?.disconnect();
    this.loaders.clear();
    this.lazy = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) { this.loaders.get(e.target)?.(); this.loaders.delete(e.target); this.lazy?.unobserve(e.target); }
    }, { rootMargin: "500px" });

    /* inicio */
    R.hello = h("h1", { class: "mes-h1" });
    R.greet = h("p", { class: "mes-mono" });
    R.clock = h("div", { class: "mes-mono" });
    R.cover = h("img", { alt: "", onError: () => { R.coverBtn.style.display = "none"; } });
    R.title = h("div", { class: "t" });
    R.artist = h("div", { class: "a" });
    const edit = btn("Personalizar", () => (pop ? close() : open()));
    edit.setAttribute("aria-haspopup", "dialog");
    let pop: HTMLElement | null = null;
    const close = () => { pop?.remove(); pop = null; edit.focus(); };
    const open = () => {
      pop = signEditor(() => this.clock(), close, [
        { label: "Estrellas que titilan y fugaces", get: skyAnimOn, set: setSkyAnim },
        { label: "Visualizador de audio", get: vizOn, set: (on) => this.setViz(on) },
      ], { current: ambient(), cover: art(nowPlaying(), 160), pick: setAmbient });
      hero.append(pop);
      pop.querySelector("button")?.focus();
    };
    const hero = h("div", { class: "mes-hero mes-glass" }, this.heroBg, this.vizHero.canvas, h("div", { class: "mes-shade" }),
      h("div", { class: "mes-hero-in" },
        h("div", { class: "mes-row" }, R.clock, edit),
        h("div", { style: "display:flex;flex-direction:column;gap:18px" }, h("div", {}, R.hello, R.greet),
          h("div", { class: "mes-np" }, (R.coverBtn = h("button", { type: "button", title: "Ampliar portada", "aria-label": "Ampliar portada", onClick: () => this.zoom() }, R.cover)), h("div", { style: "min-width:0" }, R.title, R.artist)))));

    R.recent = h("div", { class: "mes-strip" });
    R.added = h("div", { class: "mes-strip" });
    R.img = h("div", { class: "mes-tile mes-glass" });
    R.vid = h("div", { class: "mes-tile mes-glass" });
    R.week = h("div", { class: "mes-week" });
    R.weekNote = h("p", { class: "mes-note" });
    R.trail = h("div", { class: "mes-trail" });
    const empty = h("div", { class: "mes-const-empty", style: "display:none" }, "Escucha un poco de música y aquí irán apareciendo tus artistas como estrellas.");
    this.constel.onEmpty = (e) => { empty.style.display = e ? "" : "none"; };
    const head = (title: string, note: HTMLElement | string) => h("div", { style: "padding:14px 6px 14px;display:flex;flex-direction:column;gap:4px" }, h("h2", { class: "mes-t" }, title), typeof note === "string" ? h("p", { class: "mes-note" }, note) : note);

    this.replaceChildren(h("div", { class: "mes-col" },
      h("section", { class: "mes-top", "aria-label": "Inicio" }, hero, h("div", { class: "mes-glass" }, this.lyrSmall.root)),
      this.strip("Escuchado recientemente", R.recent),
      h("section", { class: "mes-duo", "aria-label": "Tu imagen y videoclip" }, R.img, R.vid),
      this.immersive(),
      h("section", { "aria-label": "Tu semana" }, head("Tu semana", R.weekNote), R.week),
      h("section", { class: "mes-const", "aria-label": "Tu constelación" }, h("h2", { class: "mes-t" }, "Tu constelación"),
        h("p", { class: "mes-note" }, "Cada estrella es un artista: más grande cuanto más lo escuchas. Las líneas unen artistas del mismo género."),
        h("div", { class: "sky" }, this.constel.canvas, this.constel.tip, empty)),
      this.strip("Agregado recientemente", R.added),
      h("div", {}, head("Tu recorrido", "Lo último que escuchaste. Toca la portada para abrir el álbum o elige una canción."), R.trail)));
    this.lyrSmall.message(NO_SONG);
    this.lyrBig.message(NO_SONG);
    this.clock();
  }

  private clock() {
    const d = new Date();
    this.R.clock.textContent = `${d.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" })} · ${d.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}`;
    applySign(this.R.hello, this.R.greet, greeting());
  }

  /** La portada crece desde donde está hasta el centro; un clic o Esc la devuelve a su sitio. */
  private zoom() {
    const np = nowPlaying(), src = this.R.cover as HTMLImageElement, url = art(np, 1200);
    if (!np || !url) return;
    const img = h("img", { src: src.src, alt: `Portada de ${np.attributes?.name ?? ""}` }) as HTMLImageElement;
    const hd = new Image(); // empieza con la que ya está cargada y cambia a la grande cuando llega
    hd.onload = () => { img.src = url; };
    hd.src = url;
    const bk = h("div", { class: "bk" }), cap = h("div", {}, h("b", {}, np.attributes?.name ?? ""), np.attributes?.artistName ?? "");
    const box = h("div", { class: "mes-zoom", role: "dialog", "aria-label": "Portada ampliada", tabindex: "-1" }, bk, img, cap);
    document.body.append(box);
    box.focus({ preventScroll: true });
    const go = (open: boolean) => {
      const a = src.getBoundingClientRect(), b = img.getBoundingClientRect();
      const small = `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})`;
      const o: KeyframeAnimationOptions = { duration: reducedMotion() ? 1 : open ? 480 : 320, easing: "cubic-bezier(.22,1,.36,1)", fill: "both", direction: open ? "normal" : "reverse" };
      if (!open) o.easing = "cubic-bezier(.64,0,.78,0)";
      for (const el of [bk, cap]) el.animate([{ opacity: 0 }, { opacity: 1 }], o);
      return img.animate([{ transform: small }, { transform: "none" }], o);
    };
    src.style.visibility = "hidden";
    let first: Animation | null = go(true);
    first.onfinish = () => { first?.cancel(); first = null; };
    const close = () => {
      if (box.dataset.x) return;
      box.dataset.x = "1";
      first?.cancel();
      go(false).onfinish = () => { box.remove(); src.style.visibility = ""; this.R.coverBtn.focus({ preventScroll: true }); };
    };
    box.addEventListener("click", close);
    box.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Escape") { e.stopPropagation(); close(); } });
  }

  private setViz(on: boolean) {
    lsSet(VIZ_KEY, on ? "1" : "0");
    this.vizImm.enabled = this.vizHero.enabled = on;
    this.R.vizBtn.classList.toggle("on", on);
  }

  /* ---- modo solo letra ---- */
  private immersive() {
    const R = this.R, C = () => w.CiderApp;
    R.immCover = h("div", { class: "cover" });
    R.immTitle = h("div", { class: "t" });
    R.immArtist = h("div", { class: "a" });
    R.full = icon("⤢", "Pantalla completa (Esc para salir)", () => this.toggleFull());
    R.vizBtn = icon("〰", "Visualizador de audio", () => this.setViz(!vizOn()), vizOn() ? "on" : "");
    R.play = icon("▶", "Reproducir", () => C()?.togglePlayPause?.());
    return (R.imm = h("section", { class: "mes-imm", "aria-label": "Modo solo letra" }, this.immBg, R.immCover, h("div", { class: "mes-shade" }), this.vizImm.canvas, this.lyrBig.root,
      h("div", { class: "imm-tools" }, R.full, R.vizBtn),
      h("div", { class: "imm-card" }, h("div", { class: "meta" }, R.immTitle, R.immArtist),
        icon("⏮", "Anterior", () => C()?.previous?.()), R.play, icon("⏭", "Siguiente", () => C()?.next?.()))));
  }

  private toggleFull() {
    const el = this.R.imm, full = !this.isFull();
    if (full) { // los paneles de Cider encierran a los elementos fijos: se lleva al <body>
      this.immHome = document.createComment("mes-imm");
      el.replaceWith(this.immHome);
      document.body.append(el);
    } else {
      if (this.immHome?.isConnected) this.immHome.replaceWith(el); else el.remove();
      this.immHome = null;
    }
    el.classList.toggle("mes-full", full);
    this.R.full.textContent = full ? "⤡" : "⤢";
    this.lyrBig.relayout();
  }

  /* ---- tu semana ---- */
  private renderWeek() {
    const st = weekStats(7), W = this.R.week;
    this.R.weekNote.textContent = st.estimated ? "Se va llenando mientras escuchas. Al principio usa tu historial reciente de Apple Music." : "Los últimos 7 días. Se guarda solo en tu Cider.";
    const play = (key: string) => () => { const t = getHistory().tracks[key]; if (t) playSongId(t.cat, t.id); };
    const pic = (url?: string, s = 120) => h("img", { src: artUrl(url, s), alt: "", loading: "lazy", decoding: "async" });
    const num = h("span", {}, String(st.minutes));
    const top = st.topSong, arts = st.artists.slice(0, 5);
    const maxA = Math.max(1, ...arts.map((a) => a.plays)), maxG = Math.max(1, ...st.genres.map((g) => g.plays)), maxD = Math.max(1, ...st.days), maxH = Math.max(1, ...st.hours);
    const kpi = (v: string, l: string) => h("div", {}, h("b", {}, v), l);
    W.classList.remove("in");
    W.replaceChildren(
      h("div", { class: "mes-wk mes-glass" }, h("div", { class: "mes-mono" }, "Esta semana escuchaste"),
        h("div", { class: "mes-n" }, num, h("small", {}, "min")),
        h("div", { class: "mes-kpis" }, st.minutes >= 60 && kpi(`${Math.floor(st.minutes / 60)} h ${st.minutes % 60} min`, "en total"), kpi(String(st.plays), "canciones"), kpi(String(st.artists.length), "artistas")),
        top && h("button", { type: "button", class: "mes-line mes-song", onClick: () => playSongId(top.t.cat, top.t.id) }, pic(top.t.art),
          h("div", { style: "min-width:0" }, h("div", { class: "mes-mono" }, "Tu canción de la semana"), h("div", { class: "ell", style: "font-weight:700;font-size:16px" }, top.t.name),
            h("div", { class: "mes-mono ell" }, `${top.t.artist} · ${top.plays} ${top.plays === 1 ? "vez" : "veces"}`)))),
      h("div", { class: "mes-wk mes-glass" }, h("div", { class: "mes-mono" }, "Tus artistas"),
        ...arts.map((a, i) => h("button", { type: "button", class: "mes-line mes-artist", title: `Escuchar ${a.name}`, onClick: play(a.topKey) }, h("span", { class: "n" }, String(i + 1)), pic(a.art, 90),
          h("div", { style: "min-width:0" }, h("div", { class: "ell", style: "font-weight:650" }, a.name), h("div", { class: "mes-meter" }, h("i", { style: `width:${Math.max(4, (a.plays / maxA) * 100)}%` }))),
          h("span", { class: "m" }, `${a.mins} min`))), !arts.length && h("p", { class: "mes-note" }, "Aún no hay datos de esta semana.")),
      h("div", { class: "mes-wk mes-glass" }, h("div", { class: "mes-mono" }, "Géneros"),
        h("div", { class: "mes-genres" }, ...st.genres.slice(0, 7).map((g) => h("span", { style: `font-size:${13 + Math.round((6 * g.plays) / maxG)}px` }, g.name))),
        h("div", { class: "mes-mono" }, "Minutos por día"),
        h("div", { class: "mes-days" }, ...st.days.map((d, i) => h("div", { title: `${Math.round(d)} min` }, h("i", { style: `height:${Math.max(3, (d / maxD) * 90)}px` }), st.dayLabels[i]))),
        h("div", { class: "mes-mono" }, "A qué hora escuchas"),
        h("div", { class: "mes-hours" }, ...st.hours.map((m, i) => h("b", { title: `${i}:00 · ${Math.round(m)} min`, style: `--a:${(0.1 + (0.85 * m) / maxH).toFixed(2)}` }))),
        h("div", { class: "mes-hours-l" }, ...["0 h", "6 h", "12 h", "18 h", "24 h"].map((x) => h("span", {}, x)))));
    this.loaders.delete(W);
    const io = new IntersectionObserver((e) => {
      if (!e.some((x) => x.isIntersecting)) return;
      io.disconnect();
      W.classList.add("in");
      if (reducedMotion()) return;
      const t0 = performance.now();
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / 1100);
        num.textContent = String(Math.round(st.minutes * (1 - Math.pow(1 - k, 3))));
        if (k < 1 && num.isConnected) requestAnimationFrame(step);
      };
      step();
    }, { threshold: 0.15 });
    io.observe(W);
  }

  /* ---- tiras ---- */
  private strip(title: string, strip: HTMLElement) {
    const go = (d: number) => strip.scrollBy({ left: d * strip.clientWidth * 0.8, behavior: "smooth" });
    return h("section", { class: "mes-sec", "aria-label": title },
      h("div", { class: "mes-row" }, h("h2", {}, title), h("div", { class: "mes-arrows" }, icon("‹", "Anterior", () => go(-1), "mes-round"), icon("›", "Siguiente", () => go(1), "mes-round"))), strip);
  }

  private card(item: Item) {
    const A = item.attributes ?? {};
    return h("button", { type: "button", class: "mes-card", title: A.name, onClick: () => openItem(item) }, h("img", { src: art(item, 360), alt: "", loading: "lazy", decoding: "async" }),
      h("div", { class: "t" }, A.name ?? ""), h("div", { class: "a" }, A.artistName ?? A.curatorName ?? ""));
  }

  private async loadLists() {
    const [played, added] = await Promise.all([fetchList("/v1/me/recent/played?limit=10", 20), fetchList("/v1/me/library/recently-added?limit=10", 20)]);
    this.R.recent.replaceChildren(...played.filter((i) => /album|playlist|station/.test(i.type)).map((i) => this.card(i)));
    this.R.added.replaceChildren(...added.filter((i) => /album|playlist/.test(i.type)).map((i) => this.card(i)));
    this.rows = [];
    this.R.trail.replaceChildren(...played.filter((i) => /album|playlist/.test(i.type)).slice(0, 10).map((i, n) => this.album(i, n % 2 === 1)));
  }

  /* ---- recorrido: la portada llena el cuadro y se funde con su propio desenfoque ---- */
  private album(item: Item, rev: boolean) {
    const A = item.attributes ?? {};
    const many = item.type.includes("playlist") || (A.trackCount ?? 0) > 1;
    const bg = canvas("mes-blur"), cov = h("button", { type: "button", class: "cov", title: `Abrir ${A.name ?? ""}`, "aria-label": `Abrir ${A.name ?? ""}`, onClick: () => openItem(item) });
    const n = A.trackCount ? `${A.trackCount} ${A.trackCount === 1 ? "canción" : "canciones"}` : "";
    const meta = h("div", { class: "meta" }, [String(A.releaseDate ?? "").slice(0, 4), n, (A.genreNames ?? []).find((g: string) => !/^(m[uú]sica|music)$/i.test(g))].filter(Boolean).join(" · "));
    const actions = h("div", { style: "display:flex;gap:10px;flex:none" });
    const body = h("div", { class: "body" }, h("h3", {}, A.name ?? ""), h("div", { style: "flex:none" }, h("div", { class: "who ell" }, A.artistName ?? A.curatorName ?? ""), meta), actions);
    const el = h("article", { class: `mes-alb${rev ? " rev" : ""}${many ? " tall" : ""}`, "aria-label": A.name }, bg, h("div", { class: "mes-shade" }), cov, body);
    this.loaders.set(el, async () => {
      blurInto(bg, art(item, 160));
      const big = art(item, 800);
      if (big) cov.style.backgroundImage = `url("${big}")`;
      const base = (item.href ?? "").split("?")[0];
      // Apple incluye pistas que no se pueden reproducir (sin playParams): no se cuentan
      const tracks = base ? (await fetchList(`${base}/tracks?limit=50`, 60)).filter((t) => /song/.test(t.type) && t.attributes?.playParams) : [];
      if (tracks.length) actions.append(btn("Reproducir", () => playTrack(tracks[0]), "mes-btn main"));
      actions.append(btn("Abrir", () => openItem(item)));
      if (tracks.length < 2) { el.classList.remove("tall"); return; }
      el.classList.add("tall");
      const np = nowPlaying();
      const list = tracks.map((t, i) => {
        const T = t.attributes, id = String(T.playParams?.catalogId ?? t.id);
        const row = h("button", { type: "button", class: "mes-trk", title: T.name, onClick: () => playTrack(t) }, h("span", { class: "n" }, String(i + 1)), h("span", { class: "ell" }, T.name ?? ""), h("span", { class: "d" }, fmtDur(T.durationInMillis)));
        this.rows.push({ el: row, id, name: T.name ?? "" });
        row.classList.toggle("on", this.same(np, id, T.name));
        return row;
      });
      body.append(h("div", { class: "mes-tracks" }, ...list));
    });
    this.lazy!.observe(el);
    return el;
  }

  private same = (np: Item | null, id: string, name?: string) => !!np && (String(np.attributes?.playParams?.catalogId ?? np.id) === id || (!!name && np.attributes?.name === name));

  /* ---- tu imagen ---- */
  private renderImage() {
    const input = h("input", { type: "file", accept: "image/*", style: "display:none" }) as HTMLInputElement;
    const set = async (v: string) => { this.userImage = v; this.renderImage(); await writeText(IMG_FILE, v); };
    input.addEventListener("change", () => {
      const f = input.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => set(String(r.result));
      r.readAsDataURL(f);
    });
    const pick = () => input.click();
    this.R.img.replaceChildren(...(this.userImage
      ? [h("img", { src: this.userImage, alt: "Tu imagen", decoding: "async" }), h("div", { class: "mes-tools" }, btn("Cambiar", pick), btn("Quitar", () => set("")))]
      : [...stars(), h("div", { class: "mes-mid" }, h("div", { style: "font-size:20px;font-weight:700" }, "Tu imagen aquí"), h("p", { class: "mes-note" }, "Elige una foto o un GIF para hacer tuyo este espacio."), btn("Elegir imagen", pick))]), input);
  }

  /* ---- videoclip ---- */
  private renderVideo() {
    const vid = (this.lastVideo = hasVideo()), np = nowPlaying(), url = art(np, 500), fb = lsGet(FB_KEY, "stars");
    const T = this.R.vid, nodes: Node[] = [];
    const cover = (vid || fb === "cover") && !!url;
    if (cover) {
      const bg = canvas("mes-blur");
      blurInto(bg, art(np, 160));
      nodes.push(bg, h("div", { class: "mes-shade", style: "background:rgba(4,7,24,.35)" }));
    } else nodes.push(...stars());
    if (vid) nodes.push(h("div", { class: "mes-mid" }, icon("▶", "Ver el videoclip", () => ciderVideoButton()?.click(), "mes-round big")), h("div", { class: "mes-cap" }, "Esta canción tiene videoclip"));
    else {
      if (cover) nodes.push(h("div", { class: "mes-mid" }, h("img", { class: "mes-cover", src: url, alt: "" })));
      const opt = (k: string, label: string) => btn(label, () => { lsSet(FB_KEY, k); this.renderVideo(); }, fb === k ? "on" : "");
      nodes.push(h("div", { class: "mes-seg", role: "group", "aria-label": "Qué mostrar si no hay videoclip" }, opt("stars", "Lluvia de estrellas"), opt("cover", "Portada grande")));
    }
    T.replaceChildren(...nodes);
    const big = T.querySelector<HTMLElement>(".big");
    if (big) big.style.cssText = "width:88px;height:88px;font-size:28px;background-color:rgba(18,22,52,.72)";
  }

  /* ---- letra ---- */
  private message(t: string) { this.lyrSmall.message(t); this.lyrBig.message(t); }
  private async loadLyrics(np: Item, attempt = 0) {
    const id = (this.lyricsFor = np.id);
    if (!attempt) this.message("Cargando letra…");
    let lines: Line[] = [];
    try { lines = parseLyrics(await w.CiderApp.lyrics.getLyrics({ ...np })); } catch (e) { console.warn("[Mi espacio] error de letra", e); }
    if (this.lyricsFor !== id) return;
    if (lines.length) { this.lyrSmall.setLines(lines); this.lyrBig.setLines(lines); }
    else if (attempt < 3) setTimeout(() => { if (this.lyricsFor === id && this.isConnected) this.loadLyrics(np, attempt + 1); }, 2000 * (attempt + 1));
    else this.message(np.attributes?.hasLyrics === false ? "Esta canción no tiene letra." : "No se encontró letra sincronizada para esta canción.");
  }

  /* ---- cada medio segundo ---- */
  private tick() {
    const np = nowPlaying(), id = np?.id ?? "", R = this.R;
    if (id !== this.trackId) {
      this.trackId = id;
      const A = np?.attributes ?? {}, small = art(np, 160);
      R.title.textContent = R.immTitle.textContent = np ? A.name ?? "" : "Nada sonando por ahora";
      R.artist.textContent = R.immArtist.textContent = A.artistName ?? "";
      const cover = art(np, 240);
      if (cover) R.cover.setAttribute("src", cover);
      R.coverBtn.style.display = cover ? "" : "none";
      blurInto(this.heroBg, small);
      blurInto(this.immBg, small);
      const large = art(np, 1200);
      R.immCover.style.backgroundImage = large ? `url("${large}")` : "none";
      artColors(art(np, 100)).then((c) => { if (c && this.trackId === id) this.vizImm.colors = this.vizHero.colors = c; });
      if (np) this.loadLyrics(np); else { this.lyricsFor = ""; this.message(NO_SONG); }
      for (const r of this.rows) r.el.classList.toggle("on", this.same(np, r.id, r.name));
      this.renderVideo();
    } else if (hasVideo() !== this.lastVideo) this.renderVideo();
    const g = w.__PLUGINSYS__?.Stores?.appleMusicStore?.isPlaying ? "⏸" : "▶";
    if (R.play.textContent !== g) { R.play.textContent = g; R.play.title = g === "▶" ? "Reproducir" : "Pausar"; R.play.setAttribute("aria-label", R.play.title); }
  }
}

export function registerSpace() {
  startHistory();
  if (!customElements.get(SPACE_TAG)) customElements.define(SPACE_TAG, MiEspacio);
}

export async function openSpace() {
  try { await (w.CiderApp?.pluginRouter ?? w.CiderApp?.router).push(`/ugc/plugins/ce/${SPACE_TAG}`); }
  catch (e) { console.warn("[Mi espacio] no se pudo abrir la página", e); }
}
