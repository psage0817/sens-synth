import type { TrackedHand } from "./vision/tracker";

// Easter eggs.
//  - Two-hand heart (index tips touching above, thumb tips touching below):
//    Sens pandas rain down and stay while you hold it; break it and they go.
//  - Finger heart (thumb crossed over a bent index): little Sens bubbles
//    float up from the top of it while you hold it.

const d = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

function isHeart(hands: TrackedHand[]) {
  if (hands.length !== 2) return false;
  const [a, b] = hands.map((h) => h.pts);
  const palm = (d(a[0], a[9]) + d(b[0], b[9])) / 2 || 1;
  const indexTips = d(a[8], b[8]) / palm;
  const thumbTips = d(a[4], b[4]) / palm;
  // the heart's top (index tips) sits well above its point (thumb tips)
  const tall = ((a[4].y + b[4].y) / 2 - (a[8].y + b[8].y) / 2) / palm;
  return indexTips < 0.45 && thumbTips < 0.45 && tall > 0.5;
}

/**
 * Watches for the two-hand heart. Returns "start" once it has been held for
 * a moment, "end" once it has been broken for a moment, otherwise null.
 */
export function heartWatcher(holdMs = 450, breakMs = 500) {
  let seenSince = 0;
  let goneSince = 0;
  let on = false;
  return (hands: TrackedHand[], t: number): "start" | "end" | null => {
    const heart = isHeart(hands);
    if (heart) {
      goneSince = 0;
      seenSince ||= t;
      if (!on && t - seenSince >= holdMs) {
        on = true;
        return "start";
      }
    } else {
      seenSince = 0;
      goneSince ||= t;
      if (on && t - goneSince >= breakMs) {
        on = false;
        return "end";
      }
    }
    return null;
  };
}

/**
 * The finger heart: thumb tip crossed over the bent index finger, the other
 * three fingers curled. Returns where the top of the heart is, or null.
 * The thumb meets the index below its tip, so it never reads as a pinch.
 */
export function fingerHeartAt(h: { x: number; y: number }[]): { x: number; y: number } | null {
  const palm = d(h[0], h[9]) || 1;
  const folded = (pip: number, tip: number) => d(h[tip], h[0]) < d(h[pip], h[0]);
  if (!folded(10, 12) || !folded(14, 16) || !folded(18, 20)) return null;
  // index bent but reaching forward, not curled into the palm (that's a fist)
  if (d(h[8], h[0]) < d(h[6], h[0]) * 0.95) return null;
  const crossing = Math.min(d(h[4], h[6]), d(h[4], h[7])) / palm;
  // the thumb crosses the index below its tip (in a pinch it meets the tip)
  if (crossing > 0.32 || d(h[4], h[7]) >= d(h[4], h[8])) return null;
  // the top of the heart: just above where thumb and index cross
  const cx = (h[4].x + h[7].x) / 2;
  const cy = Math.min(h[4].y, h[7].y, h[8].y);
  return { x: cx, y: cy - palm * 0.25 };
}

/** Watches one hand for a held finger heart and floats a bubble every so often. */
export function fingerHeartWatcher(holdMs = 300, everyMs = 700) {
  let since = 0;
  let lastAt = 0;
  return (hands: TrackedHand[], t: number) => {
    let at: { x: number; y: number } | null = null;
    for (const h of hands) at ??= fingerHeartAt(h.pts);
    if (!at) {
      since = 0;
      return;
    }
    since ||= t;
    if (t - since >= holdMs && t - lastAt >= everyMs) {
      lastAt = t;
      floatBubble(at.x, at.y);
    }
  };
}

/** One Sens bubble that pops in and floats up from a point, then fades. */
export function floatBubble(x: number, y: number) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = document.createElement("img");
  el.src = `${import.meta.env.BASE_URL}brand/panda.jpg`;
  el.alt = "";
  el.className = "sens-bubble";
  const size = 52 + Math.random() * 16;
  el.style.width = el.style.height = `${size}px`;
  el.style.left = `${x - size / 2}px`;
  el.style.top = `${y - size / 2}px`;
  document.body.appendChild(el);
  const drift = (Math.random() - 0.5) * 50;
  el.animate(
    reduced
      ? [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }]
      : [
          { transform: "translate(0, 0) scale(0.2)", opacity: 0 },
          { transform: "translate(0, -14px) scale(1.08)", opacity: 1, offset: 0.18 },
          { transform: `translate(${drift * 0.6}px, -90px) scale(1)`, opacity: 1, offset: 0.6 },
          { transform: `translate(${drift}px, -170px) scale(0.92)`, opacity: 0 },
        ],
    { duration: reduced ? 1200 : 2200, easing: "cubic-bezier(0.22, 0.8, 0.3, 1)", fill: "forwards" },
  ).finished.then(() => el.remove());
}

/**
 * Sens logos rain down from the top, bounce off the sides, the floor and
 * each other and roll to a stop. They stay until stop() is called, then
 * fade. Plain physics on a few dozen discs.
 */
export function rainPandas(): { stop(): void } {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const layer = document.createElement("div");
  layer.className = "panda-burst";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);

  const W = innerWidth;
  const H = innerHeight;
  const n = reduced ? 12 : Math.round(Math.min(34, 16 + W / 90));
  const GRAVITY = reduced ? 0 : 450; // px/s², gentle so the fall reads (~2 s top to bottom)
  // they stay until stop() (the heart is broken); a minute at most
  let stopAt = 60;
  type Disc = { el: HTMLImageElement; x: number; y: number; vx: number; vy: number; r: number; a: number; born: number };
  const discs: Disc[] = [];
  for (let i = 0; i < n; i++) {
    const el = document.createElement("img");
    el.src = `${import.meta.env.BASE_URL}brand/panda.jpg`;
    el.alt = "";
    const r = 24 + Math.random() * 18; // 48–84 px across
    el.style.width = el.style.height = `${r * 2}px`;
    el.style.opacity = "0";
    layer.appendChild(el);
    discs.push({
      el,
      r,
      x: r + Math.random() * (W - 2 * r),
      y: -r - Math.random() * 120,
      vx: (Math.random() - 0.5) * 260,
      vy: reduced ? 70 + Math.random() * 40 : 40 + Math.random() * 90,
      a: Math.random() * 360,
      born: Math.random() * 1.5, // they arrive over a second and a half
    });
  }

  let t = 0;
  let last = performance.now();
  const step = (now: number) => {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    t += dt;
    const live = discs.filter((d) => t >= d.born);
    for (const d of live) {
      d.vy += GRAVITY * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (!reduced) {
        // walls and floor: bounce, losing a little each time
        if (d.x < d.r) (d.x = d.r), (d.vx = Math.abs(d.vx) * 0.78);
        if (d.x > W - d.r) (d.x = W - d.r), (d.vx = -Math.abs(d.vx) * 0.78);
        if (d.y > H - d.r) {
          d.y = H - d.r;
          d.vy = -Math.abs(d.vy) * 0.62;
          d.vx *= 0.92; // floor friction
          if (Math.abs(d.vy) < 40) d.vy = 0;
        }
      }
      d.a += (d.vx * dt * 180) / (Math.PI * d.r); // roll with the sideways motion
    }
    if (!reduced) {
      // discs knock into each other
      for (let i = 0; i < live.length; i++)
        for (let j = i + 1; j < live.length; j++) {
          const p = live[i];
          const q = live[j];
          const dx = q.x - p.x;
          const dy = q.y - p.y;
          const dist = Math.hypot(dx, dy);
          const min = p.r + q.r;
          if (dist === 0 || dist >= min) continue;
          const nx = dx / dist;
          const ny = dy / dist;
          const push = (min - dist) / 2;
          p.x -= nx * push;
          p.y -= ny * push;
          q.x += nx * push;
          q.y += ny * push;
          const rel = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
          if (rel < 0) {
            const imp = -(1 + 0.55) * rel * 0.5;
            p.vx -= imp * nx;
            p.vy -= imp * ny;
            q.vx += imp * nx;
            q.vy += imp * ny;
          }
        }
    }
    const fade = t > stopAt ? Math.max(0, 1 - (t - stopAt) / 0.9) : 1;
    for (const d of discs) {
      if (t < d.born) continue;
      d.el.style.opacity = String(Math.min(1, (t - d.born) / 0.25) * fade);
      d.el.style.transform = `translate3d(${(d.x - d.r).toFixed(1)}px, ${(d.y - d.r).toFixed(1)}px, 0) rotate(${d.a.toFixed(1)}deg)`;
    }
    if (fade > 0) requestAnimationFrame(step);
    else layer.remove();
  };
  requestAnimationFrame(step);
  return {
    stop() {
      stopAt = Math.min(stopAt, t);
    },
  };
}
