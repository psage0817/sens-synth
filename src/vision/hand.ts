import type { Pt } from "./tracker";

// Hand-as-pointer for the camera: the cursor sits between the thumb tip and
// the index tip, pinching them together clicks, and pinky up / down moves
// through lists. Camera frames arrive at 15–30 fps, so the cursor is filtered
// on each frame and then eased toward that on every screen refresh.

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
  /** pinky up / down: -1 previous song, +1 next song; consume, then set 0 */
  swipe: number;
  /** a pinky up / down is held */
  swiping: boolean;
};

const d = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const isUp = (h: Pt[], pip: number, tip: number) => d(h[tip], h[0]) > d(h[pip], h[0]) * 1.12;

// Pinch to click. The cursor sits between the thumb tip and the index tip;
// touching them together clicks. Fingertips touching is easy for a webcam to
// see (unlike moving toward the screen), and the point between them barely
// moves as they close, so the click lands where you aimed.
const CLOSE = 0.23; // thumb–index gap / palm length that counts as touching
const OPEN = 0.31; // gap they must open past before the next click: a relaxed hand, not a wide one
const PIN_MS = 220; // the cursor holds still this long after a click, then follows the hand again
const START = 0.55; // the ring starts filling below this gap

export function createHandPointer() {
  const fx = new OneEuro();
  const fy = new OneEuro();
  let target: Pt | null = null;
  let lost = 0;
  let pointingVotes = 0;
  let twoVotes = 0;
  let closeVotes = 0;
  let lastPinkyAt = -1e9;
  let seenAt = 0;
  let pressedAt = 0;
  const history: { t: number; x: number; y: number }[] = [];
  const state: HandPointer = {
    present: false, x: 0, y: 0, pointing: false, dwell: 0, pressing: false, pressed: false,
    pressAt: { x: 0, y: 0 }, ready: false, twoUp: false, age: 0, swipe: 0, swiping: false,
  };
  // Pinky up / pinky down moves through the list: the pinky out, the other
  // fingers curled, pointing up or down. It's a still pose, so there's no
  // stroke to undo (in the air, a swipe and the hand coming back look the
  // same). Hold it and it repeats.
  let thumbVotes = 0; // + up, - down
  let thumbDir = 0;
  let nextStepAt = 0;

  return {
    state,
    /** Feed a new camera frame (or null when no hand is seen). */
    frame(hand: Pt[] | null, t: number) {
      if (!hand) {
        if (++lost > 6) {
          Object.assign(state, { present: false, pointing: false, pressing: false, twoUp: false, ready: false, dwell: 0, swiping: false });
          thumbVotes = thumbDir = 0;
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
        // Not a click: while moving through the list with the pinky, or while
        // the hand is moving fast. A real pinch is made on a nearly still hand.
        const recent = history.find((h) => t - h.t <= 120) ?? history[0];
        const speed = Math.hypot(raw.x - recent.x, raw.y - recent.y) / Math.max((t - recent.t) / 1000, 1 / 60);
        const blocked = state.swiping || speed > 900;
        // three frames in a row closed (~0.1 s), so a brush or a tracker
        // flicker can't click
        // Not a pinch, even with the fingertips close:
        //  - the index curled tight into the palm (a fist), or
        //  - the pinky pose, or the moments going into and out of it: as the
        //    fingers curl around a raised pinky the thumb often slides over
        //    the index tip, which looks just like a pinch.
        const indexCurled = d(hand[8], hand[0]) < d(hand[6], hand[0]) * 0.72;
        const pinkyish = d(hand[20], hand[0]) > d(hand[18], hand[0]) && !isUp(hand, 10, 12) && !isUp(hand, 14, 16);
        if (pinkyish || state.swiping) lastPinkyAt = t;
        const nearPinky = t - lastPinkyAt < 600;
        closeVotes = gap < CLOSE && !blocked && !indexCurled && !nearPinky ? closeVotes + 1 : 0;
        if (closeVotes >= 3) {
          state.pressing = true;
          state.pressed = true;
          pressedAt = t;
          // where the cursor was just before the fingers met
          const before = history.find((h) => t - h.t <= 120) ?? history[0];
          state.pressAt = { x: before.x, y: before.y };
        }
      } else if (gap > OPEN) {
        state.pressing = false;
        closeVotes = 0;
      }

      // Hold the cursor on the click point only for a moment, so the click
      // lands where you aimed but the ring never gets stuck there.
      target = state.pressing && t - pressedAt < PIN_MS ? state.pressAt : raw;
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

      // pinky up / down: pinky out, index, middle and ring curled (thumb can do
      // anything); the pinky points up or down
      const others = !isUp(hand, 6, 8) && !isUp(hand, 10, 12) && !isUp(hand, 14, 16);
      const pinkyOut = isUp(hand, 18, 20);
      const px = hand[20].x - hand[17].x;
      const py = hand[20].y - hand[17].y;
      const pl = Math.hypot(px, py) || 1;
      const pose = others && pinkyOut ? (py / pl < -0.6 ? 1 : py / pl > 0.6 ? -1 : 0) : 0;
      thumbVotes = pose === 0 ? 0 : Math.sign(thumbVotes) === pose ? thumbVotes + pose : pose;
      const held = Math.abs(thumbVotes) >= 3 && state.age > 400 ? Math.sign(thumbVotes) : 0;
      if (held && held !== thumbDir) {
        // up the list = previous song
        state.swipe = held > 0 ? -1 : 1;
        nextStepAt = t + 750;
      } else if (held && t >= nextStepAt) {
        state.swipe = held > 0 ? -1 : 1;
        nextStepAt = t + 650;
      }
      thumbDir = held;
      state.swiping = held !== 0;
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
