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
  /** smoothed, per screen refresh: the point between thumb tip and index tip */
  x: number;
  y: number;
  /** index finger up, middle down */
  pointing: boolean;
  /** 0–1: how closed the pinch is (ring feedback) */
  dwell: number;
  /** thumb and index are touching */
  pressing: boolean;
  /** a pinch just closed: click whatever is at pressAt (consume, then clear) */
  pressed: boolean;
  pressAt: Pt;
  /** kept for the cursor style: the hand is in view and ready to pinch */
  ready: boolean;
  /** index and middle up, ring and pinky down: the scroll gesture */
  twoUp: boolean;
  /** ms since this hand came into view */
  age: number;
  /** a two-finger swipe just happened: +1 up (next), -1 down (previous); consume, then set 0 */
  swipe: number;
  /** two fingers seen recently: swiping, so pinches don't count */
  swiping: boolean;
};

const d = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const isUp = (h: Pt[], pip: number, tip: number) => d(h[tip], h[0]) > d(h[pip], h[0]) * 1.12;

// Pinch to click. The cursor sits between the thumb tip and the index tip;
// touching them together clicks. Fingertips touching is easy for a webcam to
// see (unlike moving toward the screen), and the point between them barely
// moves as they close, so the click lands where you aimed.
const CLOSE = 0.2; // thumb–index gap / palm length that counts as touching
const OPEN = 0.42; // gap they must open past before the next click
const START = 0.55; // the ring starts filling below this gap

export function createHandPointer() {
  const fx = new OneEuro();
  const fy = new OneEuro();
  let target: Pt | null = null;
  let lost = 0;
  let pointingVotes = 0;
  let twoVotes = 0;
  let closeVotes = 0;
  let lastTwoUp = -1e9;
  let seenAt = 0;
  const history: { t: number; x: number; y: number }[] = [];
  const state: HandPointer = {
    present: false, x: 0, y: 0, pointing: false, dwell: 0, pressing: false, pressed: false,
    pressAt: { x: 0, y: 0 }, ready: false, twoUp: false, age: 0, swipe: 0, swiping: false,
  };
  // Two-finger swipes, measured on the middle of the hand (it blurs far less
  // than fingertips) from raw camera frames, in palm lengths so distance from
  // the camera doesn't matter. Two fingers keep swipe mode on for a moment,
  // so a blurry frame mid-swipe doesn't cancel it.
  //
  // One swipe per raise: like lifting a finger off a phone, the fingers have
  // to curl (or the hand drop out of view) before the next swipe counts, so
  // bringing the hand back can never read as a swipe the other way.
  let swipeModeUntil = 0;
  const swipeBuf: { t: number; y: number }[] = [];
  let armed = false; // this raise of two fingers can still swipe
  let canArm = true; // fingers have been down long enough to arm again
  let downSince: number | null = null;
  let lastSwipeAt = -1e9;

  return {
    state,
    /** Feed a new camera frame (or null when no hand is seen). */
    frame(hand: Pt[] | null, t: number) {
      if (!hand) {
        if (++lost > 6) {
          Object.assign(state, { present: false, pointing: false, pressing: false, twoUp: false, ready: false, dwell: 0, swiping: false });
          swipeBuf.length = 0;
          canArm = true; // hand left the view: that counts as lifting
          armed = false;
          pointingVotes = twoVotes = closeVotes = 0;
          target = null;
          fx.reset();
          fy.reset();
        }
        return;
      }
      lost = 0;
      const mid = { x: (hand[4].x + hand[8].x) / 2, y: (hand[4].y + hand[8].y) / 2 };
      const raw = { x: fx.filter(mid.x, t), y: fy.filter(mid.y, t) };
      history.push({ t, ...raw });
      while (history.length > 2 && t - history[0].t > 300) history.shift();

      const palm = d(hand[0], hand[9]) || 1;
      const gap = d(hand[4], hand[8]) / palm;
      state.dwell = state.pressing ? 1 : state.swiping ? 0 : Math.max(0, Math.min(1, (START - gap) / (START - CLOSE)));

      if (!state.pressing) {
        // Not a click: while scrolling with two fingers (or just after), or
        // while the hand is moving fast. A real pinch is made on a hand
        // that's nearly still.
        const recent = history.find((h) => t - h.t <= 120) ?? history[0];
        const speed = Math.hypot(raw.x - recent.x, raw.y - recent.y) / Math.max((t - recent.t) / 1000, 1 / 60);
        const scrolling = state.swiping || t - lastTwoUp < 400;
        const blocked = scrolling || speed > 700;
        // three frames in a row closed (~0.1 s), so a brush or a tracker
        // flicker can't click
        closeVotes = gap < CLOSE && !blocked ? closeVotes + 1 : 0;
        if (closeVotes >= 3) {
          state.pressing = true;
          state.pressed = true;
          // where the cursor was just before the fingers met
          const before = history.find((h) => t - h.t <= 120) ?? history[0];
          state.pressAt = { x: before.x, y: before.y };
        }
      } else if (gap > OPEN) {
        state.pressing = false;
        closeVotes = 0;
      }

      target = state.pressing ? state.pressAt : raw;
      if (!state.present) {
        seenAt = t;
        state.x = target.x;
        state.y = target.y;
      }
      state.present = true;
      state.ready = true;
      state.age = t - seenAt;
      const twoNow = isUp(hand, 6, 8) && isUp(hand, 10, 12) && !isUp(hand, 14, 16) && !isUp(hand, 18, 20);
      twoVotes = Math.max(-2, Math.min(2, twoVotes + (twoNow ? 1 : -1)));
      if (twoVotes >= 2) state.twoUp = true;
      if (twoVotes <= -2) state.twoUp = false;
      if (state.twoUp || twoNow) lastTwoUp = t;

      if (twoNow) {
        swipeModeUntil = t + 450;
        downSince = null;
        if (canArm) {
          armed = true;
          canArm = false;
          swipeBuf.length = 0;
        }
      } else {
        downSince ??= t;
        // fingers curled for a moment (longer than a blurry frame): ready again
        if (t - downSince > 250) canArm = true;
      }
      state.swiping = t < swipeModeUntil && state.age > 400;
      if (state.swiping && armed) {
        const y = hand[9].y / palm; // middle knuckle, in palm lengths
        swipeBuf.push({ t, y });
        while (swipeBuf.length > 2 && t - swipeBuf[0].t > 320) swipeBuf.shift();
        const moved = swipeBuf[0].y - y; // positive = hand moved up
        const secs = Math.max((t - swipeBuf[0].t) / 1000, 1 / 60);
        const speed = Math.abs(moved) / secs;
        if (Math.abs(moved) > 0.5 && speed > 2.2 && t - lastSwipeAt > 300) {
          state.swipe = Math.sign(moved);
          lastSwipeAt = t;
          armed = false; // curl the fingers before the next one
          swipeBuf.length = 0;
        }
      } else swipeBuf.length = 0;
      const pointingNow = isUp(hand, 6, 8) && !isUp(hand, 10, 12);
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
