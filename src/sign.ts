/* Personalización: frase o firma, tipografía, brillo y opciones de "Mi espacio". */
import { h, lsGet, lsSet } from "./util";
import { AMBIENTS, Ambient } from "./sky";

export type Sign = { text: string; font: string; glow: string; size: number; greet: boolean };

const FONTS = [
  { id: "app", label: "Cider", css: "inherit", weight: 700 },
  { id: "bold", label: "Gruesa", css: "'Segoe UI Black','Arial Black',system-ui,sans-serif", weight: 900 },
  { id: "elegant", label: "Elegante", css: "Georgia,'Times New Roman',serif", weight: 400 },
  { id: "script", label: "Firma", css: "'Segoe Script','Brush Script MT',cursive", weight: 400 },
  { id: "modern", label: "Moderna", css: "Bahnschrift,'Segoe UI',sans-serif", weight: 600 },
  { id: "mono", label: "Código", css: "'JetBrains Mono',Consolas,monospace", weight: 700 },
];
const GLOWS = [
  { id: "white", label: "Luz de luna", from: "#ffffff", to: "#c9d6ff" },
  { id: "nebula", label: "Nebulosa", from: "#c8a8ff", to: "#7fb2ff" },
  { id: "aurora", label: "Aurora", from: "#8ff5d2", to: "#7aa8ff" },
  { id: "sunset", label: "Atardecer", from: "#ffd08a", to: "#ff7eb3" },
  { id: "fire", label: "Fuego", from: "#ffb36b", to: "#ff5e5e" },
  { id: "ice", label: "Hielo", from: "#e6fbff", to: "#7ed6ff" },
];

const KEY = "mes-sign";
const DEF: Sign = { text: "", font: "app", glow: "white", size: 54, greet: true };
export function getSign(): Sign {
  try { return { ...DEF, ...JSON.parse(lsGet(KEY, "{}")) }; } catch { return { ...DEF }; }
}

export function applySign(title: HTMLElement, sub: HTMLElement, greeting: string) {
  const s = getSign();
  const f = FONTS.find((x) => x.id === s.font) ?? FONTS[0];
  const g = GLOWS.find((x) => x.id === s.glow) ?? GLOWS[0];
  const text = s.text.trim();
  title.textContent = text || greeting;
  title.style.cssText = `font-family:${f.css};font-weight:${f.weight};font-size:${s.size}px;--g1:${g.from};--g2:${g.to}`;
  sub.textContent = text && s.greet ? greeting : "";
  sub.style.display = sub.textContent ? "" : "none";
}

export type Toggle = { label: string; get: () => boolean; set: (on: boolean) => void };

function check(label: string, on: boolean, set: (v: boolean) => void) {
  const i = h("input", { type: "checkbox" }) as HTMLInputElement;
  i.checked = on;
  i.addEventListener("change", () => set(i.checked));
  return h("label", { class: "mes-check" }, i, h("span", {}, label));
}

export function signEditor(onChange: () => void, onClose: () => void, toggles: Toggle[],
  amb: { current: Ambient; cover: string | null; pick: (a: Ambient) => void }): HTMLElement {
  const s = getSign();
  const upd = (patch: Partial<Sign>) => { Object.assign(s, patch); lsSet(KEY, JSON.stringify(s)); onChange(); };
  const txt = h("input", { type: "text", maxlength: "48", value: s.text, placeholder: "Ej.: noches de lo-fi" }) as HTMLInputElement;
  txt.addEventListener("input", () => upd({ text: txt.value }));
  const group = <T extends { id: string; label: string }>(label: string, list: T[], cur: string, style: (x: T) => string, sw: boolean, pick: (id: string) => void) => {
    const g = h("div", { class: "mes-chips", role: "radiogroup", "aria-label": label });
    for (const x of list) {
      const on = x.id === cur;
      const b = h("button", { type: "button", role: "radio", "aria-checked": String(on), class: `${sw ? "sw " : ""}${on ? "on" : ""}`, title: x.label, "aria-label": x.label, style: style(x) }, sw ? null : x.label);
      b.addEventListener("click", () => {
        g.querySelectorAll("button").forEach((o) => { o.classList.toggle("on", o === b); o.setAttribute("aria-checked", String(o === b)); });
        pick(x.id);
      });
      g.append(b);
    }
    return h("div", { class: "mes-field" }, h("span", {}, label), g);
  };
  const size = h("input", { type: "range", min: "34", max: "84", step: "2", value: String(s.size) }) as HTMLInputElement;
  size.addEventListener("input", () => upd({ size: +size.value }));
  const grid = h("div", { class: "mes-amb", role: "radiogroup", "aria-label": "Ambiente" });
  for (const a of AMBIENTS) {
    const on = a.id === amb.current;
    const bg = a.id === "cover" && amb.cover ? `linear-gradient(rgba(10,10,12,.35),rgba(10,10,12,.35)),url("${amb.cover}") center/cover` : a.swatch;
    const b = h("button", { type: "button", role: "radio", "aria-checked": String(on), class: on ? "on" : "", title: a.hint, onClick: () => {
      grid.querySelectorAll("button").forEach((o) => { o.classList.toggle("on", o === b); o.setAttribute("aria-checked", String(o === b)); });
      amb.pick(a.id);
    } }, h("i", { style: `background:${bg}` }), a.label);
    grid.append(b);
  }
  const panel = h("div", { class: "mes-pop", role: "dialog", "aria-label": "Personalizar tu espacio" },
    h("div", { class: "mes-pop-head" }, h("b", {}, "Personalizar"), h("button", { type: "button", class: "mes-x", "aria-label": "Cerrar", onClick: onClose }, "✕")),
    h("div", { class: "mes-field" }, h("span", {}, "Ambiente de toda la app"), grid),
    h("label", { class: "mes-field" }, h("span", {}, "Tu frase (vacío = saludo según la hora)"), txt),
    group("Tipografía", FONTS, s.font, (f) => `font-family:${f.css};font-weight:${f.weight}`, false, (font) => upd({ font })),
    group("Brillo", GLOWS, s.glow, (g) => `background:linear-gradient(135deg,${g.from},${g.to})`, true, (glow) => upd({ glow })),
    h("label", { class: "mes-field" }, h("span", {}, "Tamaño"), size),
    check("Mostrar también el saludo", s.greet, (greet) => upd({ greet })),
    ...toggles.map((t) => check(t.label, t.get(), t.set)));
  panel.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Escape") onClose(); });
  return panel;
}
