import type { Pt } from "./tracker";

// The finger heart: the thumb laid across the bent index right at its tip,
// the other three fingers curled, often with the hand turned side-on.
// A pinch also brings the two tips together, so the difference is which way
// the fingertips point: in a pinch thumb and index point at each other (the
// index curls down to meet the thumb); in a finger heart both point up the
// same way, crossing at a slight angle.

const d = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const dir = (a: Pt, b: Pt) => {
  const l = d(a, b) || 1;
  return { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
};

export function isFingerHeart(h: Pt[]): boolean {
  const palm = d(h[0], h[9]) || 1;
  const folded = (pip: number, tip: number) => d(h[tip], h[0]) < d(h[pip], h[0]) * 1.02;
  if (!folded(10, 12) || !folded(14, 16) || !folded(18, 20)) return false;
  // thumb tip at the index tip or its last joint
  const touch = Math.min(d(h[4], h[8]), d(h[4], h[7])) / palm;
  if (touch > 0.36) return false;
  // the index's last segment and the thumb tip head the same way; in a pinch
  // the index tip curls down to meet the thumb, so they're opposed
  const thumb = dir(h[3], h[4]);
  const index = dir(h[7], h[8]);
  return thumb.x * index.x + thumb.y * index.y > 0.35;
}
