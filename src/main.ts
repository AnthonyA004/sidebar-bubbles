import config from "./plugin.config";
import { registerSpace, openSpace } from "./space";
import { applyTheme } from "./sky";
import { w, h, art, fetchList, openItem, lsGet, lsSet, reducedMotion, Item } from "./util";

const RAIL_ID = "sbb-rail";
const STYLE_ID = "sbb-styles";
const COLLAPSED = "sbb-collapsed"; // clase del body y clave guardada
const MAX_ITEMS = 40;

let items: Item[] = [];
const isCollapsed = () => document.body.classList.contains(COLLAPSED);

function setCollapsed(v: boolean) {
  lsSet(COLLAPSED, v ? "1" : "0");
  document.body.classList.toggle(COLLAPSED, v);
  updateToggle();
}

function installStyles() {
  document.getElementById(STYLE_ID)?.remove();
  const C = `body.${COLLAPSED}`, O = `body:not(.${COLLAPSED})`, R = `#${RAIL_ID}`;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = `
  ${C} #app-viewport,${C} .new-shell{--leftSidebarWidth:84px!important}
  ${C} .cider-sidebar :is(.search-widget,.sidebar-scroll-content){display:none!important}
  /* mientras se mueve: nada de volver a medir la página en cada cuadro */
  body.sbb-anim :is(.new-shell-page-container,.ns-sidebar){transition:none!important} /* Cider anima el ancho por su cuenta */
  body.sbb-fly ${R} .sbb-list{overflow:visible!important}
  body.sbb-fly ${R} .sbb-bubble:nth-child(n+17){visibility:hidden}
  ${O}.sbb-fly .cider-sidebar .sidebar-column{overflow:clip}
  body.sbb-anim :is(#sbb-sky canvas,.mes-shoot,.mes-imm .bg,[class*="holiday-"]){animation-play-state:paused!important}

  /* capas fijas: si nacieran al pulsar, la GPU tendría que volver a pintar medio Cider */
  .cider-sidebar :is(.search-widget,.sidebar-scroll-content),${R} .sbb-btn{will-change:opacity}

  ${R}{display:flex;flex-direction:column;align-items:center;gap:10px;padding:6px 0 10px}
  ${C} ${R}{flex:1 1 auto;min-height:0}
  ${R} .sbb-btn{flex:0 0 auto;display:flex;align-items:center;justify-content:center;height:34px;min-width:52px;padding:0 12px;border-radius:999px;
    border:1px solid rgba(255,255,255,.16);background:linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,.06));box-shadow:inset 0 1px 0 rgba(255,255,255,.22);
    color:inherit;font:inherit;font-size:12px;font-weight:600;white-space:nowrap;cursor:pointer;transition:background-color .2s,transform .15s}
  ${R} .sbb-btn:hover{background-color:rgba(255,255,255,.12)}
  ${R} .sbb-btn:active{transform:scale(.95)}
  ${R} .sbb-list{display:flex;flex-direction:column;align-items:center;gap:10px;width:100%;overflow:hidden auto;scrollbar-width:none;padding:4px 0;overscroll-behavior:contain}
  ${R} .sbb-list::-webkit-scrollbar{display:none}
  ${C} ${R} .sbb-list{flex:1 1 auto;min-height:0}
  ${R} .sbb-bubble{flex:0 0 auto;width:46px;height:46px;will-change:transform;border-radius:50%;padding:0;border:0;background:#18204d center/cover no-repeat;
    box-shadow:0 0 0 1px rgba(255,255,255,.2),0 4px 12px rgba(0,0,30,.35);cursor:pointer;color:#fff;font-weight:700;font-size:18px;transition:box-shadow .2s}
  ${R} .sbb-bubble:hover{box-shadow:0 0 0 2px rgba(255,255,255,.75),0 4px 14px rgba(0,0,30,.4)}

  ${O} ${R}{padding:4px 10px 8px;align-items:stretch}
  ${O} ${R} .sbb-btn{align-self:flex-start}
  ${O} ${R} .sbb-list{flex-direction:row;overflow:auto hidden;gap:8px;padding:4px 2px}

  [data-sbb-elastic]>*{translate:var(--sbb-ox,0px) var(--sbb-oy,0px)}
  ${R} .sbb-empty{font-size:11px;opacity:.6;text-align:center;padding:0 6px}`;
  document.head.append(s);
}

/* ---------- biblioteca ---------- */

async function fetchItems(): Promise<boolean> {
  if (typeof w.CiderApp?.mkfetch !== "function") return false;
  const out = (await fetchList("/v1/me/library/recently-added?limit=10", MAX_ITEMS)).filter((i) => /album|playlist/.test(i.type));
  if (!out.some((i) => i.type.includes("album"))) {
    for (const p of await fetchList("/v1/me/library/playlists?limit=50", 50)) if (!out.some((o) => o.id === p.id)) out.push(p);
  }
  if (!out.length || out.map((i) => i.id).join() === items.map((i) => i.id).join()) return false;
  items = out.slice(0, MAX_ITEMS);
  return true;
}

function updateToggle() {
  const btn = document.querySelector<HTMLElement>(`#${RAIL_ID} .sbb-toggle`);
  if (!btn) return;
  const c = isCollapsed();
  btn.textContent = c ? "☰ Más" : "✕ Menos";
  btn.title = c ? "Mostrar el menú completo" : "Volver a las burbujas";
  btn.setAttribute("aria-expanded", String(!c));
  const sp = document.querySelector<HTMLElement>(`#${RAIL_ID} .sbb-space`);
  if (sp) sp.textContent = c ? "✦" : "✦ Mi espacio";
}

function renderList(list: HTMLElement) {
  if (!items.length) { list.replaceChildren(h("div", { class: "sbb-empty" }, "Cargando…")); return; }
  list.replaceChildren(...items.map((item) => {
    const name = item.attributes?.name ?? "", artist = item.attributes?.artistName, a = art(item, 144);
    return h("button", { type: "button", class: "sbb-bubble", title: artist ? `${name} — ${artist}` : name, "aria-label": name,
      style: a && `background-image:url("${a}")`, onClick: () => openItem(item) }, a ? null : (name.trim()[0] || "♪").toUpperCase());
  }));
  requestAnimationFrame(() => edgeScale(list));
}

/* ---------- animación Más / Menos ----------
   La página cambia de tamaño UNA vez y todo lo demás es transform/opacity: el navegador
   no tiene que volver a medir Cider entero en cada cuadro. Se puede pulsar a mitad de camino. */

const EASE = "cubic-bezier(.22,1,.36,1)", SPRING = "cubic-bezier(.25,1.12,.4,1)";
let running: Animation[] = [];
let endTimer = 0;

function menuEls(): HTMLElement[] {
  const side = document.querySelector(".cider-sidebar");
  return side ? Array.from(side.querySelectorAll<HTMLElement>(".search-widget,.sidebar-scroll-content")) : [];
}

function toggleRail() {
  const collapsing = !isCollapsed();
  clearTimeout(endTimer);
  if (reducedMotion()) { setCollapsed(collapsing); return; }
  document.body.classList.add("sbb-anim");
  swap(collapsing);
}

function finish() {
  running.forEach((a) => a.cancel());
  running = [];
  document.body.classList.remove("sbb-fly");
  const list = document.querySelector<HTMLElement>(`#${RAIL_ID} .sbb-list`);
  if (list) edgeScale(list, true);
  // las demás animaciones siguen en pausa hasta que todo se haya vuelto a pintar en su sitio:
  // si se reanudaran a la vez, la GPU enseñaría un cuadro sin burbujas ni reproductor
  endTimer = window.setTimeout(() => document.body.classList.remove("sbb-anim"), 350);
}

function swap(collapsing: boolean) {
  const page = document.querySelector<HTMLElement>(".new-shell-page-container");
  const list = document.querySelector<HTMLElement>(`#${RAIL_ID} .sbb-list`);
  const bubbles = Array.from(document.querySelectorAll<HTMLElement>(`#${RAIL_ID} .sbb-bubble`)).slice(0, 16);
  const btns = Array.from(document.querySelectorAll<HTMLElement>(`#${RAIL_ID} .sbb-btn`));

  // 1) medir cómo está (con lo que se vea en este instante, por si se interrumpió)
  const movers = [...btns, ...bubbles];
  const from = movers.map((b) => b.getBoundingClientRect());
  const alpha = () => movers.map((b) => +(b.style.opacity || 1));
  const a0 = alpha();
  const seen = (rects: DOMRect[]) => { // cuáles se ven dentro de la lista
    const L = list?.getBoundingClientRect();
    return rects.map((r) => { const x = r.left + r.width / 2, y = r.top + r.height / 2; return !L || (x > L.left - 23 && x < L.right + 23 && y > L.top - 23 && y < L.bottom + 23); });
  };
  const seen0 = seen(from);
  const x0 = page?.getBoundingClientRect().left ?? 0;
  running.forEach((a) => a.cancel());
  running = [];
  clearTimeout(endTimer);
  document.body.classList.add("sbb-fly");

  // 2) cambiar todo de golpe y medir cómo queda
  setCollapsed(collapsing);
  if (list) { list.scrollTop = list.scrollLeft = 0; list.style.removeProperty("--sbb-ox"); list.style.removeProperty("--sbb-oy"); }
  if (list) edgeScale(list, true); // el tamaño y brillo finales quedan puestos desde ya: nada salta al terminar
  const a1 = alpha();
  const to = movers.map((b) => b.getBoundingClientRect());
  const seen1 = seen(to);
  const x1 = page?.getBoundingClientRect().left ?? 0;

  // 3) preparar el movimiento desde donde estaba hasta donde queda
  const opts = (o: KeyframeAnimationOptions): KeyframeAnimationOptions => ({ easing: EASE, fill: "backwards", ...o });
  if (page && x0 !== x1) running.push(page.animate([{ transform: `translate3d(${x0 - x1}px,0,0)` }, { transform: "translate3d(0,0,0)" }], opts({ duration: 420 })));
  movers.forEach((el, i) => {
    const f = from[i], l = to[i], k = i - btns.length, btn = k < 0;
    if (!f.width || !l.width) return;
    const o0 = btn || seen0[i] ? a0[i] : 0, o1 = btn || seen1[i] ? a1[i] : 0;
    const dx = btn ? f.left - l.left : f.left + f.width / 2 - l.left - l.width / 2;
    const dy = btn ? f.top - l.top : f.top + f.height / 2 - l.top - l.height / 2;
    running.push(el.animate([{ transform: `translate3d(${dx}px,${dy}px,0)`, opacity: o0 }, { transform: "none", opacity: o1 }],
      opts({ fill: o1 ? "backwards" : "both", duration: btn ? 420 : 520, delay: btn ? 0 : k * 14, easing: btn ? EASE : SPRING })));
  });
  // opacidad 0.01 y no 0: así el menú ya queda dibujado antes de aparecer
  if (!collapsing) running.push(...menuEls().map((el, i) =>
    el.animate([{ opacity: 0.01, transform: "translate3d(-18px,0,0)" }, { opacity: 1, transform: "none" }], opts({ duration: 340, delay: 60 + i * 50 }))));

  // 4) empiezan en pausa y arrancan un instante después, con todo ya pintado. Si arrancaran ya,
  //    la GPU enseñaría cuadros a medio dibujar: burbujas, menú y reproductor parpadearían.
  const mine = running;
  const t0 = performance.now(); // por tiempo y no solo por cuadros: a 144 Hz tres cuadros son 20 ms
  let n = 3;
  const go = () => {
    if (running !== mine) return;
    if (--n > 0 || performance.now() - t0 < 80) { requestAnimationFrame(go); return; }
    mine.forEach((a) => a.play());
    endTimer = window.setTimeout(finish, 760);
  };
  mine.forEach((a) => a.pause());
  requestAnimationFrame(go);
}

/* ---------- desplazamiento elástico ---------- */

type Ctl = { pos: number; target: number; raf: number; at: number; y: boolean };
const ctls = new WeakMap<HTMLElement, Ctl>();

function axisOf(el: HTMLElement): "x" | "y" | null {
  const cs = getComputedStyle(el);
  if (/auto|scroll/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) return "y";
  if (/auto|scroll/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1) return "x";
  return null;
}
const rubber = (o: number, dim: number) => Math.sign(o) * (1 - 1 / ((Math.abs(o) * 0.55) / dim + 1)) * dim;

/** Las burbujas de los bordes se encogen y se desvanecen. Primero lee todo, luego escribe. */
function edgeScale(list: HTMLElement, force = false) {
  if (!list.isConnected || !force && document.body.classList.contains("sbb-anim")) return;
  const v = isCollapsed(), zone = v ? 70 : 40;
  const a = v ? list.scrollTop : list.scrollLeft, len = v ? list.clientHeight : list.clientWidth;
  const total = v ? list.scrollHeight : list.scrollWidth;
  const o0 = v ? list.offsetTop : list.offsetLeft;
  const els = Array.from(list.children) as HTMLElement[];
  const same = els[0]?.offsetParent === list ? 0 : o0;
  const ks = els.map((b) => {
    const c = (v ? b.offsetTop + b.offsetHeight / 2 : b.offsetLeft + b.offsetWidth / 2) - same - a;
    // el borde solo se atenúa si hay más burbujas escondidas hacia ese lado
    const side = (d: number, hidden: number) => 1 - (1 - Math.max(0, Math.min(1, d / zone))) * Math.max(0, Math.min(1, hidden / 30));
    return Math.min(side(c, a), side(len - c, total - len - a));
  });
  els.forEach((b, i) => {
    const k = ks[i];
    b.style.scale = k >= 1 ? "" : (0.62 + 0.38 * k).toFixed(3);
    b.style.opacity = k >= 1 ? "" : (0.25 + 0.75 * k).toFixed(3);
  });
}

function step(el: HTMLElement, c: Ctl) {
  const max = c.y ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
  const dim = c.y ? el.clientHeight : el.clientWidth;
  const idle = performance.now() - c.at > 110;
  if (idle) c.target = Math.max(0, Math.min(max, c.target));
  c.pos += (c.target - c.pos) * (idle ? 0.14 : 0.2);
  const inside = Math.max(0, Math.min(max, c.pos)), over = c.pos - inside, done = Math.abs(c.target - c.pos) < 0.3 && Math.abs(over) < 0.3;
  if (c.y) el.scrollTop = inside; else el.scrollLeft = inside;
  const prop = c.y ? "--sbb-oy" : "--sbb-ox";
  if (done || Math.abs(over) < 0.3) el.style.removeProperty(prop); else el.style.setProperty(prop, `${-rubber(over, dim).toFixed(2)}px`);
  c.raf = done ? 0 : requestAnimationFrame(() => step(el, c));
}

function onWheel(e: WheelEvent) {
  if (e.ctrlKey || reducedMotion()) return;
  const side = e.currentTarget as HTMLElement;
  let el = e.target as HTMLElement | null, axis: "x" | "y" | null = null;
  while (el && el !== side && !(axis = axisOf(el))) el = el.parentElement;
  if (!el || el === side || !axis) return;
  e.preventDefault();
  const y = axis === "y";
  let d = y ? e.deltaY : Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  if (e.deltaMode === 1) d *= 40;
  el.setAttribute("data-sbb-elastic", "");
  let c = ctls.get(el);
  if (!c || c.y !== y) ctls.set(el, (c = { pos: 0, target: 0, raf: 0, at: 0, y }));
  if (!c.raf) c.pos = c.target = y ? el.scrollTop : el.scrollLeft;
  const max = y ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
  if (c.target < 0 || c.target > max) d *= 0.35;
  c.target = Math.max(-160, Math.min(max + 160, c.target + d));
  c.at = performance.now();
  const cc = c, ee = el;
  if (!c.raf) c.raf = requestAnimationFrame(() => step(ee, cc));
}

/* ---------- montaje ---------- */

function ensureRail() {
  const column = document.querySelector<HTMLElement>(".cider-sidebar .sidebar-column");
  if (!column) return;
  const side = column.closest(".cider-sidebar") as any;
  if (!side.__sbbElastic) { side.__sbbElastic = true; side.addEventListener("wheel", onWheel, { passive: false }); }
  const old = document.getElementById(RAIL_ID);
  if (old && column.contains(old)) return;
  old?.remove();
  const list = h("div", { class: "sbb-list" });
  let q = 0;
  list.addEventListener("scroll", () => { q ||= requestAnimationFrame(() => { q = 0; edgeScale(list); }); }, { passive: true });
  const rail = h("div", { id: RAIL_ID },
    h("button", { type: "button", class: "sbb-btn sbb-toggle", onClick: toggleRail }),
    h("button", { type: "button", class: "sbb-btn sbb-space", title: "Mi espacio", "aria-label": "Mi espacio", onClick: () => openSpace() }), list);
  const search = column.querySelector(".search-widget");
  if (search) search.after(rail); else column.append(rail);
  updateToggle();
  renderList(list);
  if (!items.length) fetchItems().then((ok) => { if (ok) renderList(list); });
}

function start() {
  installStyles();
  applyTheme();
  registerSpace();
  document.body.classList.toggle(COLLAPSED, lsGet(COLLAPSED, "1") === "1");
  ensureRail();
  // Cider vuelve a crear la barra a veces: se comprueba como mucho una vez por cuadro
  let q = 0;
  new MutationObserver(() => { q ||= requestAnimationFrame(() => { q = 0; ensureRail(); }); }).observe(document.body, { childList: true, subtree: true });
  setInterval(async () => {
    const list = document.querySelector<HTMLElement>(`#${RAIL_ID} .sbb-list`);
    if (!document.hidden && (await fetchItems()) && list) renderList(list);
  }, 10 * 60 * 1000);
  try { w.__PLUGINSYS__?.Components?.MainMenu?.addMenuItem?.({ label: "Mi espacio", onClick: () => openSpace() }); } catch { /* */ }
}

export default {
  ...config,
  setup() {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
    else start();
  },
  pluginKitVersion: 4,
};
