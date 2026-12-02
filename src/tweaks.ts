// Live design options. The panel writes here; the gallery reads the numbers
// every frame and CSS reads the custom properties.
export type Tweaks = {
  backdrop: "lilac" | "camera";
  tiltX: number; // deg, how far above the stacks we look
  tiltY: number; // deg, how far the stacks turn
  gap: number; // px between sheets in a stack
  split: number; // px from the floating sheet to each stack
  lift: number; // px the floating sheet rises
  sheet: string; // sheet colour
  staff: boolean; // staff lines on the sheets
  details: "full" | "title";
  feel: "snappy" | "default" | "floaty";
  hint: boolean;
  fisheye: boolean; // list bows out like a fish-eye lens
  fade: "off" | "soft" | "strong"; // list rows fade with distance
};

export const DEFAULTS: Tweaks = {
  backdrop: "camera",
  tiltX: -30,
  tiltY: -50,
  gap: 6.5,
  split: 230,
  lift: 46,
  sheet: "#e4d3fb",
  staff: true,
  details: "full",
  feel: "default",
  hint: true,
  fisheye: false,
  fade: "strong",
};

export const SHEET_COLOURS = [
  { name: "Sheet lilac", value: "#e4d3fb" },
  { name: "Logo lilac", value: "#c9b8ee" },
  { name: "Paper white", value: "#f7f4fb" },
  { name: "Panda black", value: "#26212c" },
];

export const SPRING: Record<Tweaks["feel"], { k: number; damping: number }> = {
  snappy: { k: 320, damping: 1 },
  default: { k: 170, damping: 0.86 },
  floaty: { k: 70, damping: 0.62 },
};

const KEY = "sens-tweaks-v3";
const load = (): Tweaks => {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return { ...DEFAULTS };
  }
};

export const tweaks: Tweaks = load();
const listeners = new Set<() => void>();

export function setTweaks(patch: Partial<Tweaks>) {
  Object.assign(tweaks, patch);
  try {
    localStorage.setItem(KEY, JSON.stringify(tweaks));
  } catch {
    /* preview sandboxes may block storage */
  }
  applyCss();
  listeners.forEach((l) => l());
}

export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

const isDark = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
};

export function applyCss() {
  const s = document.documentElement.style;
  s.setProperty("--tilt-x", `${tweaks.tiltX}deg`);
  s.setProperty("--tilt-y", `${tweaks.tiltY}deg`);
  s.setProperty("--sheet-face", tweaks.sheet);
  const dark = isDark(tweaks.sheet);
  s.setProperty("--sheet-title-face", dark ? "#352e3d" : `color-mix(in oklab, ${tweaks.sheet}, white 45%)`);
  s.setProperty("--sheet-ink", dark ? "#f3ecfb" : "var(--ink)");
  s.setProperty("--sheet-ink-soft", dark ? "rgba(243,236,251,0.78)" : "var(--ink-soft)");
  s.setProperty("--staff-on", tweaks.staff ? "1" : "0");
  document.documentElement.toggleAttribute("data-title-only", tweaks.details === "title");
  document.documentElement.toggleAttribute("data-no-staff", !tweaks.staff);
  document.documentElement.toggleAttribute("data-fisheye", tweaks.fisheye);
}

export const PREVIEW = import.meta.env.VITE_PREVIEW === "1";
export const showTweaks = () => PREVIEW || new URLSearchParams(location.search).has("tweaks");
