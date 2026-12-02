import type { Pt } from "./tracker";

// Hand-as-pointer for the camera: the index fingertip is the cursor.
// Pointing (index up, other fingers down) scrolls; tapping the fingertip
// toward the screen, like pressing a button, presses what it points at. Camera frames arrive at 15–30 fps, so the cursor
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
  /** 0–1: how far the fingertip has been tapped in (ring feedback) */
  dwell: number;
  /** mid-tap: the cursor is frozen where you pointed, so don't scroll */
  pressing: boolean;
  /** a completed tap: press whatever is at pressAt (consume, then clear) */
  pressed: boolean;
  pressAt: Pt;
};

const d = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const isUp = (h: Pt[], pip: number, tip: number) => d(h[tip], h[0]) > d(h[pip], h[0]) * 1.12;

export function createHandPointer() {
  const fx = new OneEuro();
  const fy = new OneEuro();
  let target: Pt | null = null;
  let lost = 0;
  let pointingVotes = 0;
  const state: HandPointer = { present: false, x: 0, y: 0, pointing: false, dwell: 0, pressing: false, pressed: false, pressAt: { x: 0, y: 0 } };
  // Tap detection: a pointing finger tapped toward the screen looks shorter
  // to the camera for a moment. Compare its length with its recent straight length.
  let reach = 0; // recent straight index length / palm
  let pressStart = 0;
  let frozen: Pt | null = null;
  const history: { t: number; x: number; y: number }[] = [];

  return {
    state,
    /** Feed a new camera frame (or null when no hand is seen). */
    frame(hand: Pt[] | null, t: number) {
      if (!hand) {
        if (++lost > 6) {
          state.present = false;
          state.pressing = false;
          frozen = null;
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
      const raw = { x: fx.filter(tip.x, t), y: fy.filter(tip.y, t) };
      history.push({ t, ...raw });
      while (history.length > 2 && t - history[0].t > 300) history.shift();

      const palm = d(hand[0], hand[9]) || 1;
      const len = d(hand[5], hand[8]) / palm;
      const others = !isUp(hand, 10, 12) && !isUp(hand, 14, 16) && !isUp(hand, 18, 20);
      if (!state.pressing) {
        if (state.pointing && others) reach = Math.max(len, reach * 0.985 + len * 0.015);
        // tap begins: the finger drops below 72% of its straight length
        if (state.pointing && reach > 0.5 && len < reach * 0.72) {
          state.pressing = true;
          pressStart = t;
          // where you were pointing just before the finger started to dip
          const before = history.find((h) => t - h.t <= 160) ?? history[0];
          frozen = { x: before.x, y: before.y };
        }
      } else {
        state.dwell = Math.min(1, (reach - len) / (reach * 0.28));
        if (len > reach * 0.86) {
          // finger came back up: that was a tap
          state.pressing = false;
          state.pressed = t - pressStart < 700;
          if (frozen) state.pressAt = frozen;
          frozen = null;
        } else if (t - pressStart > 900) {
          // held down too long: it's a fist or another sign, not a tap
          state.pressing = false;
          frozen = null;
        }
      }
      if (!state.pressing) state.dwell = 0;
      target = frozen ?? raw;
      if (!state.present) {
        state.x = target.x;
        state.y = target.y;
      }
      state.present = true;
      const pointingNow = isUp(hand, 6, 8) && others;
      // a couple of frames of agreement so a flicker doesn't drop the grab;
      // a tap bends the finger, so pointing holds while one is under way
      if (!state.pressing) pointingVotes = Math.max(-2, Math.min(2, pointingVotes + (pointingNow ? 1 : -1)));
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
