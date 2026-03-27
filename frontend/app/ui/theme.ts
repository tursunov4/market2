export type Theme = "dark" | "light";
export type Lang = "uz" | "ru" | "en";

const THEME_KEY = "mm_theme";
const LANG_KEY = "mm_lang";
const ACCENT_KEY = "mm_accent_rgb"; 

export function getSavedTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  const v = window.localStorage.getItem(THEME_KEY);
  return v === "light" ? "light" : "dark";
}

export function setTheme(theme: Theme) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(THEME_KEY, theme);
  document.documentElement.setAttribute("data-theme", theme);
}

export function initTheme() {
  if (typeof window === "undefined") return;
  setTheme(getSavedTheme());
  applyAccent(getSavedAccent());
}

export function getSavedLang(): Lang {
  if (typeof window === "undefined") return "uz";
  const v = window.localStorage.getItem(LANG_KEY);
  return v === "ru" ? "ru" : v === "en" ? "en" : "uz";
}

export function setLang(lang: Lang) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LANG_KEY, lang);
}

export function getSavedAccent(): { r: number; g: number; b: number } {
  if (typeof window === "undefined") return { r: 124, g: 92, b: 255 };
  const v = window.localStorage.getItem(ACCENT_KEY);
  if (!v) return { r: 124, g: 92, b: 255 };
  const [r, g, b] = v.split(",").map((x) => Number(x));
  if ([r, g, b].some((n) => !Number.isFinite(n))) return { r: 124, g: 92, b: 255 };
  return { r, g, b };
}

export function saveAccent(rgb: { r: number; g: number; b: number }) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACCENT_KEY, `${rgb.r},${rgb.g},${rgb.b}`);
  applyAccent(rgb);
}

export function applyAccent(rgb: { r: number; g: number; b: number }) {
  if (typeof window === "undefined") return;
  const el = document.documentElement;
  el.style.setProperty("--accent-r", String(rgb.r));
  el.style.setProperty("--accent-g", String(rgb.g));
  el.style.setProperty("--accent-b", String(rgb.b));
}

export function hexToRgb(hex: string) {
  const h = hex.replace("#", "").trim();
  if (h.length !== 6) return { r: 124, g: 92, b: 255 };
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return { r, g, b };
}

export function rgbToHex(rgb: { r: number; g: number; b: number }) {
  const c = (n: number) => n.toString(16).padStart(2, "0");
  return `#${c(rgb.r)}${c(rgb.g)}${c(rgb.b)}`;
}
