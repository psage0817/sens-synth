// Live design options. The panel writes here; the list and scroller read
// them every frame.
export type Tweaks = {
  backdrop: "lilac" | "camera";
  feel: "snappy" | "default" | "floaty";
  hint: boolean;
  fisheye: boolean; // list bows out like a fish-eye lens
  fade: "off" | "soft" | "strong"; // list rows fade with distance
  align: "center" | "left"; // camera screen + how-to layout
  weight: "400" | "500" | "600" | "700"; // big headline weight
  gateKey: "outline" | "tiles"; // the A–G hands on the camera screen
  scratch: "underline" | "outline"; // "start from scratch" link style
  tabsStyle: "numbered" | "rows" | "prompter" | "next"; // how the tabs are laid out
  tabsCols: "1" | "2"; // bars per line in the tabs (numbered style)
  tabsWidth: "s" | "m" | "l";
  tabsHeight: "tall" | "short";
  tabsNow: "number" | "row"; // how the current bar is marked
};

export const DEFAULTS: Tweaks = {
  backdrop: "camera",
  feel: "default",
  hint: true,
  fisheye: false,
  fade: "strong",
  align: "center",
  weight: "500",
  gateKey: "outline",
  scratch: "underline",
  tabsStyle: "numbered",
  tabsCols: "2",
  tabsWidth: "m",
  tabsHeight: "tall",
  tabsNow: "number",
};

export const SPRING: Record<Tweaks["feel"], { k: number; damping: number }> = {
  snappy: { k: 320, damping: 1 },
  default: { k: 170, damping: 0.86 },
  floaty: { k: 70, damping: 0.62 },
};

const KEY = "sens-tweaks-v4";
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
  const root = document.documentElement;
  root.toggleAttribute("data-fisheye", tweaks.fisheye);
  root.dataset.align = tweaks.align;
  root.dataset.gateKey = tweaks.gateKey;
  root.dataset.scratch = tweaks.scratch;
  root.dataset.tabsStyle = tweaks.tabsStyle;
  root.dataset.tabsCols = tweaks.tabsCols;
  root.dataset.tabsWidth = tweaks.tabsWidth;
  root.dataset.tabsHeight = tweaks.tabsHeight;
  root.dataset.tabsNow = tweaks.tabsNow;
  root.style.setProperty("--title-w", tweaks.weight);
}

export const PREVIEW = import.meta.env.VITE_PREVIEW === "1";
export const showTweaks = () => PREVIEW || new URLSearchParams(location.search).has("tweaks");
