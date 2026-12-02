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
  /** the hand has been still long enough that a tap would count */
  ready: boolean;
  /** index and middle up, ring and pinky down: the scroll gesture */
  twoUp: boolean;
  /** ms since this hand came into view */
  age: number;
};

const d = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const isUp = (h: Pt[], pip: number, tip: number) => d(h[tip], h[0]) > d(h[pip], h[0]) * 1.12;

export function createHandPointer() {
  const fx = new OneEuro();
  const fy = new OneEuro();
  let target: Pt | null = null;
  let lost = 0;
  let pointingVotes = 0;
  const state: HandPointer = { present: false, x: 0, y: 0, pointing: false, dwell: 0, pressing: false, pressed: false, pressAt: { x: 0, y: 0 }, ready: false, twoUp: false, age: 0 };
  let twoVotes = 0;
  let seenAt = 0;
  // Tap detection. Two ways people press toward the screen, either counts:
  //  - push: the whole hand moves toward the camera, so it looks ~10% bigger
  //    (knuckle span), then comes back or keeps going firmly;
  //  - dip: the fingertip bends forward, so the finger looks shorter while
  //    the knuckles stay put, then comes back up.
  // Both only start from a settled hand (still for ~0.3 s), so moving or
  // scrolling never presses anything.
  let reach = 0; // recent straight index length / palm
  let pressStart = 0;
  let knuckleAtPress: Pt | null = null;
  let frozen: Pt | null = null;
  const history: { t: number; x: number; y: number }[] = [];
  const knuckles: { t: number; p: Pt; span: number }[] = [];
  let pressKind: "dip" | "push" = "dip";
  let spanAtPress = 1;
  let peakSpan = 1;
  const SETTLE_MS = 300;

  return {
    state,
    /** Feed a new camera frame (or null when no hand is seen). */
    frame(hand: Pt[] | null, t: number) {
      if (!hand) {
        knuckles.length = 0;
        state.ready = false;
        if (++lost > 6) {
          state.present = false;
          state.twoUp = false;
          twoVotes = 0;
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
      // knuckle span: grows when the hand moves toward the camera, whatever the fingers do
      const span = d(hand[5], hand[17]);
      const others = !isUp(hand, 10, 12);

      // Is the hand settled? Track the index knuckle (and hand size) over the last moment.
      knuckles.push({ t, p: { ...hand[5] }, span });
      while (knuckles.length > 2 && t - knuckles[0].t > SETTLE_MS) knuckles.shift();
      const spread = knuckles.reduce((m, k) => Math.max(m, d(k.p, hand[5])), 0) / palm;
      const settled = t - knuckles[0].t >= SETTLE_MS * 0.8 && spread < 0.16;
      // the hand's size just before now (not counting the last 120 ms, where a push would be)
      const earlier = knuckles.filter((k) => t - k.t >= 120);
      const baseSpan = earlier.length ? earlier.reduce((m, k) => m + k.span, 0) / earlier.length : span;
      state.ready = state.pointing && settled && !state.pressing;

      const begin = (kind: "dip" | "push") => {
        state.pressing = true;
        pressKind = kind;
        pressStart = t;
        knuckleAtPress = { ...hand[5] };
        spanAtPress = baseSpan;
        peakSpan = span;
        // where you were pointing just before the press began
        const before = history.find((h) => t - h.t <= 160) ?? history[0];
        frozen = { x: before.x, y: before.y };
      };
      const finish = (pressed: boolean) => {
        state.pressing = false;
        state.pressed = pressed;
        if (pressed && frozen) state.pressAt = frozen;
        frozen = null;
        knuckles.length = 0; // settle again before another press
      };

      if (!state.pressing) {
        if (state.pointing && settled) reach = Math.max(len, reach * 0.985 + len * 0.015);
        if (state.pointing && settled) {
          // push: the whole hand moves toward the screen, so it looks bigger
          if (span > baseSpan * 1.09) begin("push");
          // dip: the fingertip bends toward the screen, so the finger looks shorter
          else if (reach > 0.5 && len < reach * 0.7) begin("dip");
        }
      } else if (pressKind === "push") {
        peakSpan = Math.max(peakSpan, span);
        state.dwell = Math.min(1, (peakSpan / spanAtPress - 1) / 0.14);
        const drift = knuckleAtPress ? d(knuckleAtPress, hand[5]) / palm : 0;
        if (t - pressStart > 700 || drift > 0.6) finish(false);
        // a firm push counts straight away; a gentle one counts as it comes back
        else if (peakSpan > spanAtPress * 1.18 || (peakSpan > spanAtPress * 1.1 && span < peakSpan * 0.97)) finish(true);
      } else {
        state.dwell = Math.min(1, (reach - len) / (reach * 0.3));
        const handMoved = knuckleAtPress ? d(knuckleAtPress, hand[5]) / palm > 0.25 : false;
        if (handMoved || t - pressStart > 700) finish(false);
        else if (len > reach * 0.85) finish(t - pressStart >= 70);
      }
      if (!state.pressing) state.dwell = 0;
      target = frozen ?? raw;
      if (!state.present) {
        seenAt = t;
        state.x = target.x;
        state.y = target.y;
      }
      state.present = true;
      state.age = t - seenAt;
      const twoNow = isUp(hand, 6, 8) && isUp(hand, 10, 12) && !isUp(hand, 14, 16) && !isUp(hand, 18, 20);
      twoVotes = Math.max(-2, Math.min(2, twoVotes + (twoNow ? 1 : -1)));
      if (twoVotes >= 2) state.twoUp = true;
      if (twoVotes <= -2) state.twoUp = false;
      // pointing: index up, middle down (ring and pinky can relax)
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
