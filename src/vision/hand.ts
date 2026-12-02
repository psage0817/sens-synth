import type { Pt } from "./tracker";

/** One Euro filter: smooth when slow, responsive when fast. */
class OneEuro {
  private x: number | null = null;
  private dx = 0;
  private t = 0;
  constructor(private minCutoff = 1.4, private beta = 0.02, private dCutoff = 1) {}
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
    const cutoff = this.minCutoff + this.beta * Math.abs(this.dx);
    this.x += this.alpha(cutoff, dt) * (v - this.x);
    return this.x;
  }
  reset() {
    this.x = null;
    this.dx = 0;
  }
}

export type HandPointer = {
  present: boolean;
  x: number;
  y: number;
  down: boolean;
  pressed: boolean; // went down this frame
  released: boolean; // went up this frame
  tap: boolean; // short, still pinch: a click
  t: number;
};

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

/** Turns raw landmarks into a pinch-driven pointer (pinch = press). */
export function createHandPointer() {
  const fx = new OneEuro();
  const fy = new OneEuro();
  let down = false;
  let downAt = 0;
  let downX = 0;
  let downY = 0;
  let travel = 0;
  let lostFrames = 0;
  const state: HandPointer = {
    present: false, x: 0, y: 0, down: false, pressed: false, released: false, tap: false, t: 0,
  };

  const update = (hand: Pt[] | null, t: number): HandPointer => {
    state.pressed = state.released = state.tap = false;
    state.t = t;
    if (!hand) {
      // Brief dropouts are common; hold the pinch for a few frames.
      if (++lostFrames > 6) {
        if (down) {
          down = false;
          state.released = true;
        }
        state.present = false;
        state.down = false;
        fx.reset();
        fy.reset();
      }
      return state;
    }
    lostFrames = 0;
    const thumb = hand[4];
    const index = hand[8];
    const palm = dist(hand[0], hand[9]) || 1;
    const ratio = dist(thumb, index) / palm;
    const mx = (thumb.x + index.x) / 2;
    const my = (thumb.y + index.y) / 2;
    const x = fx.filter(mx, t);
    const y = fy.filter(my, t);

    // Hysteresis keeps a held pinch from flickering open.
    if (!down && ratio < 0.3) {
      down = true;
      state.pressed = true;
      downAt = t;
      downX = x;
      downY = y;
      travel = 0;
    } else if (down && ratio > 0.45) {
      down = false;
      state.released = true;
      state.tap = t - downAt < 450 && travel < 28;
    }
    if (down) travel = Math.max(travel, Math.hypot(x - downX, y - downY));
    state.present = true;
    state.x = x;
    state.y = y;
    state.down = down;
    return state;
  };
  /** Same pointer, transient flags cleared: for frames with no new video. */
  update.idle = (): HandPointer => {
    state.pressed = state.released = state.tap = false;
    return state;
  };
  return update;
}
