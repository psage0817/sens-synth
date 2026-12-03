import type { Pt } from "./tracker";
import type { Accidental, Letter, Quality } from "../music";

// Reads handshapes from MediaPipe's 21 hand landmarks.
// Left hand: ASL letters A–G. Right hand: finger count for chord quality,
// wrist tilt for flat / sharp.

const d = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const sub = (a: Pt, b: Pt) => ({ x: a.x - b.x, y: a.y - b.y });
const dot = (a: Pt, b: Pt) => a.x * b.x + a.y * b.y;
const norm = (a: Pt) => {
  const l = Math.hypot(a.x, a.y) || 1;
  return { x: a.x / l, y: a.y / l };
};

type FingerState = "up" | "folded" | "bent";
const FINGERS = [
  [5, 6, 7, 8], // index
  [9, 10, 11, 12], // middle
  [13, 14, 15, 16], // ring
  [17, 18, 19, 20], // pinky
] as const;

// How far a fingertip reaches past its knuckle along the hand's own
// wrist-to-knuckles direction, in palm lengths. Measured in the hand's frame,
// so tilting or turning the hand doesn't change it.
function reachOf(h: Pt[], mcp: number, tip: number) {
  const up = norm(sub(h[9], h[0]));
  return dot(sub(h[tip], h[mcp]), up) / (d(h[0], h[9]) || 1);
}

function fingerState(h: Pt[], [mcp, pip, dip, tip]: readonly number[]): FingerState {
  const r = reachOf(h, mcp, tip);
  if (r > 0.45) return "up";
  if (r < 0.12 || d(h[tip], h[0]) < d(h[pip], h[0])) return "folded";
  // a straight finger pointing sideways (G) also counts as up
  const len = d(h[mcp], h[pip]) + d(h[pip], h[dip]) + d(h[dip], h[tip]);
  if (d(h[mcp], h[tip]) / len > 0.9 && d(h[tip], h[0]) > d(h[pip], h[0]) * 1.15) return "up";
  return "bent";
}

export type HandRead = {
  fingers: FingerState[];
  thumbOut: boolean;
  palm: number;
  up: Pt; // wrist → middle knuckle, unit
};

export function readHand(h: Pt[]): HandRead {
  const palm = d(h[0], h[9]) || 1;
  return {
    fingers: FINGERS.map((f) => fingerState(h, f)),
    thumbOut: d(h[4], h[5]) / palm > 0.62 && d(h[4], h[9]) / palm > 0.7,
    palm,
    up: norm(sub(h[9], h[0])),
  };
}

/**
 * Left hand: an ASL letter A–G, or null.
 *
 * Tuned on ~11,000 real MediaPipe hands from the Kaggle ASL Alphabet photos
 * (letters A–G). The camera only sees the hand flat, so the rules lean on
 * what survives that: which fingers reach out, where the thumb tip is, and
 * what it touches.
 */
export function readLetter(h: Pt[]): Letter | null {
  const r = readHand(h);
  const [i, m, rg, p] = r.fingers;
  const up = r.fingers.filter((f) => f === "up").length;
  const folded = r.fingers.filter((f) => f === "folded").length;
  const gapIndex = d(h[4], h[8]) / r.palm; // thumb tip to index tip
  const gapMiddle = d(h[4], h[12]) / r.palm; // thumb tip to middle tip

  // F: thumb and index tips pinch, the other three stand up. (The pinching
  // index often still reads as up, so only the pinch is checked.)
  if (m === "up" && rg === "up" && p === "up" && gapIndex < 0.32) return "F";
  // B: four fingers up, thumb folded across the palm
  if (up === 4 && !r.thumbOut) return "B";
  // D and G are told apart by the thumb, not by which way the hand points,
  // so a tilted D or an upward G still reads right.
  // D: the index is up and the thumb tip touches the middle finger
  // (whatever the other fingers are doing; they don't always curl tight).
  if (i === "up" && rg !== "up" && gapMiddle < 0.5) return "D";
  // C: the fingers reach out together and the thumb sits opposite with a
  // gap. Seen side-on (the usual way to sign it) a C looks like straight
  // fingers plus an open thumb; seen face-on its fingers look bent. The
  // fingers stay together, which is what tells it from a relaxed open hand.
  const together = (d(h[8], h[12]) + d(h[12], h[16]) + d(h[16], h[20])) / 3 / r.palm < 0.4;
  if (r.thumbOut && folded === 0 && together && gapIndex > 0.4 && gapIndex < 1.25) return "C";
  const bent = r.fingers.filter((f) => f === "bent").length;
  if (bent >= 3 && up === 0 && gapIndex > 0.5 && gapIndex < 1.3) return "C";
  // G: the index alone is out and the thumb lies along it, pointing the
  // same way. If the thumb is doing neither (a loose D), fall back to which
  // way the index points.
  if (i === "up" && m !== "up" && rg !== "up" && p !== "up") {
    const dir = norm(sub(h[8], h[5]));
    const thumbAlong = dot(dir, norm(sub(h[4], h[2]))) > 0.9;
    return thumbAlong || Math.abs(dir.x) > Math.abs(dir.y) * 1.15 ? "G" : "D";
  }
  // A and E: a closed hand. A keeps the thumb up beside the index;
  // E tucks it under the curled fingertips.
  if (up === 0) {
    const height = (pt: Pt) => dot(sub(pt, h[0]), r.up) / r.palm;
    const tips = (height(h[8]) + height(h[12]) + height(h[16])) / 3;
    return height(h[4]) >= tips - 0.04 ? "A" : "E";
  }
  return null;
}

/**
 * Chord type from how many fingers are raised (thumb ignored): none = major,
 * one = minor, two = 7th, three = major 7th, four = sus4. Counting, rather
 * than demanding exact fingers, forgives a slightly bent ring finger or
 * fingers spread apart. A fist with the thumb sticking out (👍) is minor 7th.
 */
export function readQuality(h: Pt[]): Quality | undefined {
  const reach = FINGERS.map(([mcp, , , tip]) => reachOf(h, mcp, tip));
  const raised = reach.filter((r) => r > 0.38).length;
  const unsure = reach.some((r) => r > 0.24 && r <= 0.38);
  // a finger halfway up is ambiguous: keep the last reading until it settles
  // a thumbs-up first: its fist is on its side, which can leave a curled
  // finger looking halfway up, so that doesn't count against it
  if (raised === 0 && thumbsUp(h)) return "m7";
  if (unsure && raised < 4) return undefined;
  return (["maj", "m", "7", "maj7", "sus4"] as const)[raised];
}

/**
 * The thumb sticking out clear of the fist: its tip well away from every
 * finger joint. A thumb resting along the fist (ASL A), wrapped over it (S)
 * or tucked under the fingers doesn't count.
 */
function thumbsUp(h: Pt[]) {
  const palm = d(h[0], h[9]) || 1;
  let near = Infinity;
  for (let i = 5; i <= 20; i++) near = Math.min(near, d(h[4], h[i]));
  return near / palm > 0.5;
}

/** Right hand: lean the hand left for flat, right for sharp (as seen on screen). */
export function readTilt(h: Pt[], prev: Accidental): Accidental {
  const up = norm(sub(h[9], h[0]));
  const deg = (Math.atan2(up.x, -up.y) * 180) / Math.PI;
  const enter = 24;
  const leave = 14;
  if (prev === "sharp" && deg > leave) return "sharp";
  if (prev === "flat" && deg < -leave) return "flat";
  if (deg > enter) return "sharp";
  if (deg < -enter) return "flat";
  return "natural";
}

// ---- Changing chords cleanly ------------------------------------------------
// Going from one shape to another (C to G, say) the fingers pass through other
// letters on the way. Those in-between shapes read as real letters for a frame
// or three, which used to be enough to sound them. So: watch how fast the
// fingers are moving relative to the palm, hold the current chord while they
// are, and take a new reading only once the hand has settled on it.

const TIPS = [4, 8, 12, 16, 20];

/** Fingertips in the hand's own frame (wrist at 0, palm length 1), so moving or turning the whole hand doesn't count. */
function shapeOf(h: Pt[]): Pt[] {
  const palm = d(h[0], h[9]) || 1;
  const up = norm(sub(h[9], h[0]));
  const side = { x: -up.y, y: up.x };
  return TIPS.map((i) => {
    const v = sub(h[i], h[0]);
    return { x: dot(v, side) / palm, y: dot(v, up) / palm };
  });
}

/**
 * How fast the hand is changing shape, in palm lengths per second (mean over
 * the five fingertips). Measured across ~100 ms rather than frame to frame, so
 * landmark jitter on a still hand stays well under the threshold.
 */
export function shapeMotion(windowMs = 100) {
  let hist: { t: number; s: Pt[] }[] = [];
  return (h: Pt[] | null, t: number): number => {
    if (!h) {
      hist = [];
      return 0;
    }
    const s = shapeOf(h);
    hist.push({ t, s });
    while (hist.length > 2 && t - hist[1].t >= windowMs) hist.shift();
    const old = hist[0];
    const dt = (t - old.t) / 1000;
    if (dt <= 0) return 0;
    const moved = s.reduce((sum, p, k) => sum + d(p, old.s[k]), 0) / s.length;
    return moved / dt;
  };
}

/** Above this the fingers are on their way somewhere: don't believe the reading. */
export const MOVING = 1.6;

/**
 * Holds a reading until the hand has settled on it. A new
 * reading has to hold for `ms` with the fingers still before it replaces the
 * current one; the very first one (nothing sounding yet) needs only `firstMs`.
 * While the fingers move the current reading holds, for up to `maxHoldMs` so a
 * hand that never settles doesn't keep a chord going forever.
 */
export function settle<T>({ ms = 80, firstMs = 60, maxHoldMs = 700, moving = MOVING } = {}) {
  let shown: T | null = null;
  let cand: T | null = null;
  let since = 0;
  let movingSince: number | null = null;
  return (v: T | null, t: number, speed: number): T | null => {
    if (v !== cand) {
      cand = v;
      since = t;
    }
    if (speed > moving) {
      movingSince ??= t;
      if (t - movingSince < maxHoldMs) {
        since = t; // the clock starts once the hand stops
        return shown;
      }
    } else movingSince = null;
    if (cand !== shown && t - since >= (shown === null ? firstMs : ms)) shown = cand;
    return shown;
  };
}

/**
 * How fast the whole hand is turning, in degrees per second, over ~100 ms.
 * Turning your fist on its side for a thumbs-up would otherwise read as a
 * flat or sharp on the way.
 */
export function turnMotion(windowMs = 100) {
  let hist: { t: number; a: number }[] = [];
  return (h: Pt[] | null, t: number): number => {
    if (!h) {
      hist = [];
      return 0;
    }
    const a = (Math.atan2(h[9].x - h[0].x, -(h[9].y - h[0].y)) * 180) / Math.PI;
    hist.push({ t, a });
    while (hist.length > 2 && t - hist[1].t >= windowMs) hist.shift();
    const old = hist[0];
    const dt = (t - old.t) / 1000;
    if (dt <= 0) return 0;
    const da = Math.abs(((a - old.a + 540) % 360) - 180);
    return da / dt;
  };
}

/** Above this the hand is turning on its way somewhere, not leaning for a flat or sharp. */
export const TURNING = 140;

/**
 * Flat or sharp for a thumbs-up, by leaning the thumb. People's "straight"
 * thumbs-up points anywhere from 45° left to 15° right, so there's no fixed
 * upright: wherever your thumb settles is natural, and leaning it ~30° left
 * or right from there is flat or sharp. Call reset() when the thumbs-up ends.
 */
export function thumbTilt() {
  let ref: number | null = null;
  const enter = 30;
  const leave = 18;
  const lean = (h: Pt[], prev: Accidental, still: boolean): Accidental => {
    const a = (Math.atan2(h[4].x - h[2].x, -(h[4].y - h[2].y)) * 180) / Math.PI;
    if (ref === null) {
      if (!still) return "natural";
      ref = a;
    }
    const deg = ((a - ref + 540) % 360) - 180;
    if (prev === "sharp" && deg > leave) return "sharp";
    if (prev === "flat" && deg < -leave) return "flat";
    if (deg > enter) return "sharp";
    if (deg < -enter) return "flat";
    return "natural";
  };
  return Object.assign(lean, { reset: () => void (ref = null) });
}
