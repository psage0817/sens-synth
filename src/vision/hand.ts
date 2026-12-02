import type { Pt } from "./tracker";

// Hand-as-pointer for the camera: the index fingertip is the cursor.
// Pointing (index up, other fingers down) scrolls; holding the cursor still
// on a button presses it. Camera frames arrive at 15–30 fps, so the cursor
// is filtered on each frame and then eased toward that on every screen
// refresh to move smoothly.

/** One Euro filter: smooth when slow, responsive when fast. */
class OneEuro {
  private x: number | null = null;
  private dx = 0;
  private t = 0;
  constructor(private minCutoff = 1.6, private beta = 0.03, private dCutoff = 1) {}
  private alpha(cutoff: number, dt: number) {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }
  filter(v: number, t: number) {
    if (this.x === null) {
      this.x = v;
      this.t = t;
      return v;
    }
    const dt = Math.max((t - this.t) / 1000, 1 / 120);
    this.t = t;
    const d = (v - this.x) / dt;
    this.dx += this.alpha(this.dCutoff, dt) * (d - this.dx);
    this.x += this.alpha(this.minCutoff + this.beta * Math.abs(this.dx), dt) * (v - this.x);
    return this.x;
  }
  reset() {
    this.x = null;
    this.dx = 0;
  }
}

export type HandPointer = {
  present: boolean;
  /** smoothed, per screen refresh */
  x: number;
  y: number;
  /** index finger up, the others down */
  pointing: boolean;
  /** 0–1 while holding still on a button */
  dwell: number;
};

const d = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const isUp = (h: Pt[], pip: number, tip: number) => d(h[tip], h[0]) > d(h[pip], h[0]) * 1.12;

export function createHandPointer() {
  const fx = new OneEuro();
  const fy = new OneEuro();
  let target: Pt | null = null;
  let lost = 0;
  let pointingVotes = 0;
  const state: HandPointer = { present: false, x: 0, y: 0, pointing: false, dwell: 0 };

  return {
    state,
    /** Feed a new camera frame (or null when no hand is seen). */
    frame(hand: Pt[] | null, t: number) {
      if (!hand) {
        if (++lost > 6) {
          state.present = false;
          state.pointing = false;
          pointingVotes = 0;
          target = null;
          fx.reset();
          fy.reset();
        }
        return;
      }
      lost = 0;
      const tip = hand[8];
      target = { x: fx.filter(tip.x, t), y: fy.filter(tip.y, t) };
      if (!state.present) {
        state.x = target.x;
        state.y = target.y;
      }
      state.present = true;
      const pointingNow = isUp(hand, 6, 8) && !isUp(hand, 10, 12) && !isUp(hand, 14, 16) && !isUp(hand, 18, 20);
      // a couple of frames of agreement so a flicker doesn't drop the grab
      pointingVotes = Math.max(-2, Math.min(2, pointingVotes + (pointingNow ? 1 : -1)));
      if (pointingVotes >= 2) state.pointing = true;
      if (pointingVotes <= -2) state.pointing = false;
    },
    /** Ease the cursor toward the latest reading; call every screen refresh. */
    tick(dt: number) {
      if (!target) return state;
      const k = 1 - Math.exp(-dt * 24);
      state.x += (target.x - state.x) * k;
      state.y += (target.y - state.y) * k;
      return state;
    },
  };
}

export type HandPointerHandle = ReturnType<typeof createHandPointer>;

/**
 * Hold-still-to-press. Progress builds while the cursor rests on the same
 * button and drains when it moves; a full ring presses the button once.
 */
export function createDwell(seconds = 0.9) {
  let el: Element | null = null;
  let progress = 0;
  let last: Pt | null = null;
  let fired = false;
  return function update(target: Element | null, at: Pt, dt: number): { progress: number; fire: Element | null } {
    const speed = last ? Math.hypot(at.x - last.x, at.y - last.y) / Math.max(dt, 1 / 240) : 0;
    last = { ...at };
    if (target !== el) {
      el = target;
      progress = 0;
      fired = false;
    }
    if (!el || fired) return { progress: fired ? 1 : 0, fire: null };
    if (speed < 160) progress += dt / seconds;
    else progress = Math.max(0, progress - dt * 3);
    if (progress >= 1) {
      fired = true;
      return { progress: 1, fire: el };
    }
    return { progress, fire: null };
  };
}
