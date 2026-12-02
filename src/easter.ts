import type { TrackedHand } from "./vision/tracker";

// Easter egg: make a heart with both hands (index fingertips touching at the
// top, thumb tips touching at the bottom) and Sens pandas burst up from the
// bottom of the screen.

const d = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

export function heartWatcher(holdMs = 450, cooldownMs = 4000) {
  let since = 0;
  let quietUntil = 0;
  return (hands: TrackedHand[], t: number): boolean => {
    if (hands.length !== 2 || t < quietUntil) {
      since = 0;
      return false;
    }
    const [a, b] = hands.map((h) => h.pts);
    const palm = (d(a[0], a[9]) + d(b[0], b[9])) / 2 || 1;
    const indexTips = d(a[8], b[8]) / palm;
    const thumbTips = d(a[4], b[4]) / palm;
    // the heart's top (index tips) sits well above its point (thumb tips)
    const tall = ((a[4].y + b[4].y) / 2 - (a[8].y + b[8].y) / 2) / palm;
    const heart = indexTips < 0.45 && thumbTips < 0.45 && tall > 0.5;
    if (!heart) {
      since = 0;
      return false;
    }
    if (!since) since = t;
    if (t - since >= holdMs) {
      since = 0;
      quietUntil = t + cooldownMs;
      return true;
    }
    return false;
  };
}

/** A fountain of small round Sens logos from the bottom of the screen. */
export function burstPandas() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const layer = document.createElement("div");
  layer.className = "panda-burst";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);
  const W = innerWidth;
  const H = innerHeight;
  const n = reduced ? 10 : Math.round(Math.min(48, 22 + W / 60));
  let left = n;
  for (let i = 0; i < n; i++) {
    const el = document.createElement("img");
    el.src = `${import.meta.env.BASE_URL}brand/panda.jpg`;
    el.alt = "";
    const size = 22 + Math.random() * 26;
    el.style.width = el.style.height = `${size}px`;
    const x = W * (0.08 + Math.random() * 0.84);
    el.style.left = `${x - size / 2}px`;
    layer.appendChild(el);
    const rise = H * (0.45 + Math.random() * 0.45);
    const drift = (Math.random() - 0.5) * 180;
    const spin = (Math.random() - 0.5) * 540;
    const frames = reduced
      ? [{ opacity: 0, transform: `translate(0, ${-rise * 0.6}px)` }, { opacity: 1 }, { opacity: 0 }]
      : [
          { transform: "translate(0, 0) rotate(0deg) scale(0.6)", opacity: 1 },
          { transform: `translate(${drift * 0.7}px, ${-rise}px) rotate(${spin * 0.7}deg) scale(1)`, opacity: 1, offset: 0.55 },
          { transform: `translate(${drift}px, ${-rise * 0.82}px) rotate(${spin}deg) scale(0.95)`, opacity: 0 },
        ];
    el.animate(frames, {
      duration: reduced ? 1400 : 1700 + Math.random() * 900,
      delay: Math.random() * 280,
      easing: "cubic-bezier(0.2, 0.75, 0.3, 1)",
      fill: "forwards",
    }).finished.then(() => {
      if (--left === 0) layer.remove();
    });
  }
}
