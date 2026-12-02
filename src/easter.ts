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

/**
 * Sens logos rain down from the top, bounce off the sides, the floor and
 * each other, roll to a stop, then fade. Plain physics on a few dozen discs.
 */
export function rainPandas() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const layer = document.createElement("div");
  layer.className = "panda-burst";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);

  const W = innerWidth;
  const H = innerHeight;
  const n = reduced ? 12 : Math.round(Math.min(34, 16 + W / 90));
  const GRAVITY = reduced ? 0 : 450; // px/s², gentle so the fall reads (~2 s top to bottom)
  const LIFE = reduced ? 4.5 : 7; // seconds before fading out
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
    const fade = t > LIFE ? Math.max(0, 1 - (t - LIFE) / 0.9) : 1;
    for (const d of discs) {
      if (t < d.born) continue;
      d.el.style.opacity = String(Math.min(1, (t - d.born) / 0.25) * fade);
      d.el.style.transform = `translate3d(${(d.x - d.r).toFixed(1)}px, ${(d.y - d.r).toFixed(1)}px, 0) rotate(${d.a.toFixed(1)}deg)`;
    }
    if (fade > 0) requestAnimationFrame(step);
    else layer.remove();
  };
  requestAnimationFrame(step);
}
