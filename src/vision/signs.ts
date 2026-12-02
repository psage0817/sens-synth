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

function fingerState(h: Pt[], [mcp, pip, dip, tip]: readonly number[]): FingerState {
  const len = d(h[mcp], h[pip]) + d(h[pip], h[dip]) + d(h[dip], h[tip]);
  const straight = d(h[mcp], h[tip]) / len; // 1 = straight
  const out = d(h[tip], h[0]) / d(h[pip], h[0]); // >1 = tip beyond the knuckle
  if (straight > 0.82 && out > 1.12) return "up";
  if (out < 1.0) return "folded";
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

/** Left hand: an ASL letter A–G, or null. */
export function readLetter(h: Pt[]): Letter | null {
  const r = readHand(h);
  const [i, m, rg, p] = r.fingers;
  const up = r.fingers.filter((f) => f === "up").length;
  const thumbToIndexTip = d(h[4], h[8]) / r.palm;

  // B: four fingers straight up, thumb folded across the palm
  if (up === 4 && !r.thumbOut) return "B";
  // F: index and thumb pinch a circle, the other three stand up
  if (i !== "up" && m === "up" && rg === "up" && p === "up" && thumbToIndexTip < 0.4) return "F";
  // D and G: the index alone is extended
  if (i === "up" && m !== "up" && rg !== "up" && p !== "up") {
    const dir = norm(sub(h[8], h[5]));
    return Math.abs(dir.x) > Math.abs(dir.y) * 1.15 ? "G" : "D";
  }
  // C: every finger half-curled, thumb opposite with a gap
  const bent = r.fingers.filter((f) => f === "bent").length;
  if (bent >= 3 && up === 0 && thumbToIndexTip > 0.35 && thumbToIndexTip < 1.3) return "C";
  // A and E: a closed hand. A keeps the thumb up beside the index;
  // E tucks it under the curled fingertips.
  if (up === 0 && r.fingers.every((f) => f !== "up")) {
    const height = (pt: Pt) => dot(sub(pt, h[0]), r.up) / r.palm;
    const tips = (height(h[8]) + height(h[12]) + height(h[16])) / 3;
    return height(h[4]) >= tips - 0.04 ? "A" : "E";
  }
  return null;
}

/** Right hand: chord quality from the fingers held up. */
export function readQuality(h: Pt[]): Quality | null {
  const r = readHand(h);
  const [i, m, rg, p] = r.fingers.map((f) => f === "up");
  if (!i && !m && !rg && !p) return "maj";
  if (i && !m && !rg && !p) return "m";
  if (i && m && !rg && !p) return "7";
  if (i && m && rg && !p) return "maj7";
  if (i && m && rg && p) return "sus4";
  return null;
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

/** Holds a reading until it has been the same for a few frames. */
export function steady<T>(frames = 3) {
  let shown: T | null = null;
  let candidate: T | null = null;
  let count = 0;
  return (v: T | null): T | null => {
    if (v === candidate) count++;
    else {
      candidate = v;
      count = 1;
    }
    if (count >= frames) shown = candidate;
    return shown;
  };
}
