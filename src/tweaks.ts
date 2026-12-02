// Live design options. The panel writes here; the list and scroller read
// them every frame.
export type Tweaks = {
  backdrop: "lilac" | "camera";
  feel: "snappy" | "default" | "floaty";
  hint: boolean;
  fisheye: boolean; // list bows out like a fish-eye lens
  fade: "off" | "soft" | "strong"; // list rows fade with distance
};

export const DEFAULTS: Tweaks = {
  backdrop: "camera",
  feel: "default",
  hint: true,
  fisheye: false,
  fade: "strong",
};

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

export function applyCss() {
  document.documentElement.toggleAttribute("data-fisheye", tweaks.fisheye);
}

export const PREVIEW = import.meta.env.VITE_PREVIEW === "1";
export const showTweaks = () => PREVIEW || new URLSearchParams(location.search).has("tweaks");
