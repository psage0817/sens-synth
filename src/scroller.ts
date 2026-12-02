import { SPRING, tweaks } from "./tweaks";

/**
 * One position value for the whole picker, in song units (0 … n-1).
 * Track phase: the hand sets it 1:1. Release phase: a spring seeded with the
 * release velocity settles it on the nearest song. Interruptible at any time.
 */
export function createScroller(count: number, reducedMotion: () => boolean) {
  const max = count - 1;
  let p = 0;
  let v = 0;
  let target: number | null = 0;
  let dragging = false;
  let dragFrom = 0;
  let samples: { t: number; p: number }[] = [];
  let wheelTimer = 0;

  const rubber = (raw: number) => {
    if (raw < 0) return raw * 0.25;
    if (raw > max) return max + (raw - max) * 0.25;
    return raw;
  };
  const clampIdx = (n: number) => Math.min(max, Math.max(0, Math.round(n)));

  return {
    get position() {
      return p;
    },
    get dragging() {
      return dragging;
    },
    get index() {
      return clampIdx(p);
    },
    get settling() {
      return target !== null && (Math.abs(target - p) > 0.001 || Math.abs(v) > 0.01);
    },
    grab() {
      dragging = true;
      target = null;
      dragFrom = p;
      samples = [{ t: performance.now(), p }];
    },
    /** offset is in song units since grab(); rubber-banded past the ends */
    drag(offset: number) {
      if (!dragging) return;
      p = rubber(dragFrom + offset);
      const t = performance.now();
      samples.push({ t, p });
      while (samples.length > 2 && t - samples[0].t > 100) samples.shift();
    },
    release() {
      if (!dragging) return;
      dragging = false;
      const a = samples[0];
      const b = samples[samples.length - 1];
      const dt = (b.t - a.t) / 1000;
      v = dt > 0.016 ? (b.p - a.p) / dt : 0;
      // Project the fling, then pick the song it would coast to.
      target = clampIdx(p + v * 0.22);
      if (reducedMotion()) v = 0;
    },
    /** Let go mid-flick with a velocity (songs per second): coast, then settle. */
    fling(velocity: number) {
      dragging = false;
      v = reducedMotion() ? 0 : velocity;
      // coast distance grows with the flick, like a phone list
      target = clampIdx(p + velocity * 0.25);
    },
    go(index: number) {
      dragging = false;
      target = clampIdx(index);
      if (reducedMotion()) {
        p = target;
        v = 0;
      }
    },
    step(delta: number) {
      this.go((target ?? Math.round(p)) + delta);
    },
    wheel(deltaSongs: number) {
      dragging = false;
      target = null;
      v = 0;
      p = rubber(p + deltaSongs);
      clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => (target = clampIdx(p)), 140);
    },
    tick(dt: number) {
      if (dragging || target === null) return p;
      // Critically-damped-ish spring, slight bounce only after a fling.
      const { k, damping } = SPRING[tweaks.feel];
      const c = 2 * Math.sqrt(k) * damping;
      // Fixed substeps keep the spring frame-rate independent.
      let left = Math.min(dt, 0.25);
      while (left > 0) {
        const h = Math.min(left, 1 / 240);
        v += (k * (target - p) - c * v) * h;
        p += v * h;
        left -= h;
      }
      if (Math.abs(target - p) < 0.0005 && Math.abs(v) < 0.005) {
        p = target;
        v = 0;
      }
      return p;
    },
  };
}

export type Scroller = ReturnType<typeof createScroller>;
