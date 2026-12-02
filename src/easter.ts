import type { TrackedHand } from "./vision/tracker";

// Easter egg: make a heart with both hands (index tips touching above, thumb
// tips touching below). Sens pandas rain down and pile up while you hold it;
// break it and they go.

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
 * Sens logos rain down from the top while the heart is held, faster and
 * faster, bouncing off the sides, the floor and each other and piling up
 * until they fill the screen. stop() (the heart broken) fades them all out.
 */
export function rainPandas(): { stop(): void } {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const layer = document.createElement("div");
  layer.className = "panda-burst";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);

  const W = innerWidth;
  const H = innerHeight;
  const GRAVITY = 640; // px/s²: brisk, but you can still follow a panda down
  const MAX = reduced ? 40 : 420;
  type Disc = { el: HTMLImageElement; x: number; y: number; vx: number; vy: number; r: number; a: number; age: number };
  const discs: Disc[] = [];
  let area = 0;
  let spawnDebt = 0;
  let t = 0;
  let stopAt = Infinity;
  let last = performance.now();

  const spawn = () => {
    const el = document.createElement("img");
    el.src = `${import.meta.env.BASE_URL}brand/panda.jpg`;
    el.alt = "";
    const r = 24 + Math.random() * 18; // 48–84 px across
    el.style.width = el.style.height = `${r * 2}px`;
    el.style.opacity = "0";
    layer.appendChild(el);
    discs.push({ el, r, x: r + Math.random() * (W - 2 * r), y: -r - Math.random() * 60, vx: (Math.random() - 0.5) * 220, vy: 90 + Math.random() * 110, a: Math.random() * 360, age: 0 });
    area += Math.PI * r * r;
  };

  const step = (now: number) => {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    t += dt;
    // pour faster the longer the heart is held; stop once the screen is full
    const full = area > W * H * 0.82 || discs.length >= MAX;
    if (t < stopAt && !full) {
      const rate = reduced ? 3 : Math.min(22, 8 + t * 1.6); // pandas per second
      spawnDebt += rate * dt;
      while (spawnDebt >= 1) (spawn(), spawnDebt--);
    }

    for (const d of discs) {
      d.age += dt;
      d.vy += GRAVITY * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
    }
    // a few passes so piles settle instead of sinking into each other
    for (let pass = 0; pass < 3; pass++) {
      for (const d of discs) {
        if (d.x < d.r) (d.x = d.r), (d.vx = Math.abs(d.vx) * 0.7);
        if (d.x > W - d.r) (d.x = W - d.r), (d.vx = -Math.abs(d.vx) * 0.7);
        if (d.y > H - d.r) {
          d.y = H - d.r;
          d.vy = d.vy > 60 ? -d.vy * 0.5 : 0;
          d.vx *= 0.94;
        }
      }
      // only check pandas that share or neighbour a grid cell
      const CELL = 90;
      const grid = new Map<number, number[]>();
      discs.forEach((dd, i) => {
        const key = Math.floor(dd.x / CELL) * 4096 + Math.floor(dd.y / CELL + 64);
        (grid.get(key) ?? grid.set(key, []).get(key)!).push(i);
      });
      for (let i = 0; i < discs.length; i++) {
        const p = discs[i];
        const cx = Math.floor(p.x / CELL);
        const cy = Math.floor(p.y / CELL + 64);
        for (let ox = -1; ox <= 1; ox++)
          for (let oy = -1; oy <= 1; oy++) {
            const cell = grid.get((cx + ox) * 4096 + cy + oy);
            if (!cell) continue;
            for (const j of cell) {
              if (j <= i) continue;
              const q = discs[j];
              const dx = q.x - p.x;
              const dy = q.y - p.y;
              const min = p.r + q.r;
              const dist = Math.hypot(dx, dy);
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
                const imp = -(1 + 0.35) * rel * 0.5;
                p.vx -= imp * nx;
                p.vy -= imp * ny;
                q.vx += imp * nx;
                q.vy += imp * ny;
              }
            }
          }
      }
    }

    const fade = t > stopAt ? Math.max(0, 1 - (t - stopAt) / 0.9) : 1;
    for (const d of discs) {
      d.vx *= 0.995; // a little air, so piles come to rest
      d.a += (d.vx * dt * 180) / (Math.PI * d.r);
      d.el.style.opacity = String(Math.min(1, d.age / 0.25) * fade);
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
