/* Ambiente de toda la app: el fondo detrás de Cider.
   Todo se dibuja una sola vez; titileo, fugaces y cambio de canción solo animan opacidad y
   transform, así que los mueve la GPU sin repintar la ventana. */
import { lsGet, lsSet, reducedMotion, h, art, artColors, blurInto, nowPlaying } from "./util";

export type Ambient = "cover" | "night" | "graphite" | "sky" | "off";
export const AMBIENTS: { id: Ambient; label: string; hint: string; swatch: string }[] = [
  { id: "cover", label: "Portada", hint: "El color de lo que suena, oscuro y difuminado", swatch: "linear-gradient(135deg,#5a2a4a,#1a1a20 60%,#3a4a3a)" },
  { id: "night", label: "Noche", hint: "Negro con estrellas, sin azul", swatch: "radial-gradient(1.5px 1.5px at 30% 30%,#fff,transparent),radial-gradient(1px 1px at 70% 60%,#fff,transparent),radial-gradient(1.5px 1.5px at 55% 20%,#fff,transparent),#08080a" },
  { id: "graphite", label: "Grafito", hint: "Gris oscuro liso, sin estrellas", swatch: "linear-gradient(180deg,#232326,#161618)" },
  { id: "sky", label: "Cielo azul", hint: "El cielo de antes", swatch: "linear-gradient(180deg,#02030a,#111c4d)" },
  { id: "off", label: "Cider", hint: "Sin fondo del plugin", swatch: "repeating-linear-gradient(135deg,#3a3a40 0 6px,#2a2a2e 6px 12px)" },
];
const ANIM_KEY = "sbb-sky-anim", KEY = "sbb-ambient", CSS_ID = "sbb-global-fixes";
export const skyAnimOn = () => lsGet(ANIM_KEY, "1") !== "0";
export const ambient = (): Ambient => {
  const v = lsGet(KEY, lsGet("sbb-theme", "1") === "0" ? "off" : "cover") as Ambient;
  return AMBIENTS.some((a) => a.id === v) ? v : "cover";
};

const BASE: Record<string, { bg: string; surface: string; accent: string; stars: number }> = {
  cover: { bg: "#0b0b0e", surface: "#1b1b1f", accent: "#fa586a", stars: 0.55 },
  night: { bg: "radial-gradient(120% 80% at 50% 0%,#131316,transparent 70%),#070709", surface: "#17171a", accent: "#fa586a", stars: 0.9 },
  graphite: { bg: "linear-gradient(180deg,#1f1f22,#151517)", surface: "#242428", accent: "#fa586a", stars: 0 },
  sky: { bg: "radial-gradient(140% 90% at 80% -10%,rgba(60,80,170,.35),transparent 60%),linear-gradient(180deg,#02030a 0%,#050a1f 45%,#0a1338 85%,#111c4d 100%)", surface: "#1a2763", accent: "#8ea6ff", stars: 1 },
};

const css = (m: (typeof BASE)[string]) => `
/* Capas de Cider que tapan el fondo */
#adaptive-bg-container,#adaptive-bg,html:root body .top-blurmap{display:none!important}
html:root{--sbb-acc:${m.accent}}
html:root,html:root body{--q-dark:transparent!important;--q-dark-page:transparent!important;--mes-acc:var(--sbb-acc);
  --keyColor:var(--sbb-acc)!important;--musicKeyColor:var(--sbb-acc)!important;--surfaceColor:${m.surface}!important}
html:root body #app-viewport{background-color:transparent!important}
html:root::before{content:""!important;position:fixed!important;top:0;left:0;width:100vw!important;height:100vh!important;z-index:-3!important;pointer-events:none;
  background:${m.bg}!important;background-size:100% 100%!important}
/* versiones anteriores (fragmento CSS "Starry Night"): se sustituyen por este fondo */
html:root::after,html:root body::after,html:root body #app::after{display:none!important}
html:root body .new-shell-page-container,html:root body .cider-sidebar{background:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;border:0!important;box-shadow:none!important}
html:root body .cider-sidebar{border-right:1px solid rgba(255,255,255,.07)!important}
html:root body .new-shell-page-container{will-change:transform}
html:root body :is([layer-pagebg],[layer-pagebg-scroll],.ns-qlayout,.q-layout-container,.root-layout-container,.new-shell,.new-shell-content,
  .layer-pagebg,.layer-pagebg-scroll,.q-page-container,#app-scroll-bounds,.pod-tab-view,.page-stack-container,.page-stack-item,.q-page.q-page.q-page.q-page){
  background-image:none!important;background-color:transparent!important}
#sbb-sky{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden;contain:strict}
#sbb-sky canvas{position:absolute;inset:0;width:100%;height:100%}
#sbb-sky .amb{opacity:0;transition:opacity 1.4s ease}
#sbb-sky .amb.on{opacity:1}
#sbb-sky .dim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(9,9,12,.66),rgba(9,9,12,.84))}
#sbb-sky .st{position:absolute;inset:0;opacity:${m.stars}}
#sbb-sky.anim .st canvas{animation:sbb-tw 4s ease-in-out infinite alternate}
#sbb-sky.anim .st canvas:nth-child(2){animation-duration:2.7s;animation-delay:-1.4s}
#sbb-sky.anim .st canvas:nth-child(3){animation-duration:5.6s;animation-delay:-3s}
@keyframes sbb-tw{from{opacity:.3}to{opacity:1}}
#sbb-sky>i{position:absolute;height:2px;border-radius:9px;opacity:0;background:linear-gradient(90deg,#fff,rgba(220,220,230,.5) 25%,transparent)}
`;

let root: HTMLElement | null = null;
let timer = 0, coverTimer = 0, shown: string | null = null;

function drawStars() {
  if (!root) return;
  const W = innerWidth, H = innerHeight;
  root.querySelectorAll<HTMLCanvasElement>(".st canvas").forEach((cv) => {
    cv.width = W; cv.height = H;
    const x = cv.getContext("2d")!;
    x.fillStyle = "#fff";
    const n = Math.round((W * H) / 15000);
    for (let i = 0; i < n; i++) {
      const big = Math.random() < 0.05, r = big ? 1 + Math.random() * 0.5 : 0.4 + Math.random() * 0.6;
      x.globalAlpha = big ? 1 : 0.4 + Math.random() * 0.5;
      x.beginPath(); x.arc(Math.random() * W, Math.random() * H, r, 0, 6.2832); x.fill();
    }
  });
}

function meteors() {
  clearTimeout(timer);
  if (!root || !skyAnimOn() || reducedMotion() || !BASE[ambient()]?.stars) return;
  timer = window.setTimeout(() => {
    if (root && !document.hidden && !document.body.classList.contains("sbb-anim")) {
      const deg = -(20 + Math.random() * 16), x0 = innerWidth * (0.4 + Math.random() * 0.6), y0 = Math.random() * innerHeight * 0.35;
      for (let i = 0, n = Math.random() < 0.25 ? 2 : 1; i < n; i++) {
        const m = h("i", { style: `width:${140 + Math.random() * 120}px;left:${x0 + i * 70}px;top:${y0 + i * 45}px` });
        root.append(m);
        const at = (d: number) => `rotate(${deg}deg) translate3d(${-d}px,0,0)`, far = 700 + Math.random() * 500;
        const a = m.animate([{ transform: at(0), opacity: 0 }, { transform: at(far * 0.15), opacity: 0.8, offset: 0.15 }, { transform: at(far), opacity: 0 }],
          { duration: 900 + Math.random() * 600, delay: i * 130 });
        a.onfinish = a.oncancel = () => m.remove();
      }
    }
    meteors();
  }, 3500 + Math.random() * 6000);
}

/** Color de acento legible a partir de un color de la portada: ni muy oscuro ni casi blanco. */
function accentFrom([r, g, b]: [number, number, number]): string {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  if (d < 0.08) return BASE.cover.accent;
  const hue = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const sat = d / (1 - Math.abs(2 * l - 1));
  return `hsl(${Math.round(hue * 60)} ${Math.round(Math.min(0.82, Math.max(0.45, sat)) * 100)}% 64%)`;
}

function followCover() {
  if (!root || document.hidden) return;
  const url = art(nowPlaying(), 160);
  if (url === shown) return;
  shown = url;
  const [a, b] = Array.from(root.querySelectorAll<HTMLCanvasElement>(".amb"));
  const next = a.classList.contains("on") ? b : a;
  blurInto(next, url, 16).then(() => { if (shown === url) { a.classList.toggle("on", a === next && !!url); b.classList.toggle("on", b === next && !!url); } });
  artColors(art(nowPlaying(), 100)).then((c) => { if (shown === url && ambient() === "cover") document.documentElement.style.setProperty("--sbb-acc", c ? accentFrom(c[0]) : BASE.cover.accent); });
}

export function setSkyAnim(on: boolean) { lsSet(ANIM_KEY, on ? "1" : "0"); root?.classList.toggle("anim", on); meteors(); }
export function setAmbient(a: Ambient) { lsSet(KEY, a); applyTheme(); }

export function applyTheme() {
  document.getElementById(CSS_ID)?.remove();
  document.getElementById("sbb-starfield")?.remove();
  document.documentElement.style.removeProperty("--sbb-acc");
  root?.remove();
  root = null; shown = null;
  clearTimeout(timer);
  clearInterval(coverTimer);
  const id = ambient(), m = BASE[id];
  if (!m) return;
  const s = h("style", { id: CSS_ID });
  s.textContent = css(m);
  document.head.append(s);
  const cv = (c = "") => h("canvas", { class: c, width: 96, height: 96 });
  root = h("div", { id: "sbb-sky", class: skyAnimOn() ? "anim" : "", "aria-hidden": "true" },
    ...(id === "cover" ? [cv("amb"), cv("amb"), h("div", { class: "dim" })] : []), m.stars ? h("div", { class: "st" }, cv(), cv(), cv()) : null);
  document.body.prepend(root);
  drawStars();
  meteors();
  if (id === "cover") { followCover(); coverTimer = window.setInterval(followCover, 1000); }
}

let rs = 0;
addEventListener("resize", () => { clearTimeout(rs); rs = window.setTimeout(drawStars, 250); });
