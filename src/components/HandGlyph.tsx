import type { Accidental, Letter, Quality } from "../music";

// Minimal line drawings of each handshape: slim separate fingers, a palm that
// runs into two long wrist lines, open strokes rather than boxes. Drawn on a
// 64×72 grid. Shapes marked .fill are painted with the tile colour so they
// sit in front of what they overlap (a thumb across curled fingers).

const BASE = 31; // where the fingers leave the palm
const X = [23.6, 28.2, 32.8, 37.2, 41]; // finger edges: index | middle | ring | pinky
const TOP = [10, 6.5, 9, 15];

/** One straight finger as an open outline, optionally leaning from its base. */
function finger(i: number, lean = 0, length = 1) {
  const a = X[i];
  const b = X[i + 1];
  const r = (b - a) / 2 - 0.15;
  const top = BASE - (BASE - TOP[i]) * length;
  const crease = top + (BASE - top) * 0.5;
  return (
    <g key={`f${i}`} transform={lean ? `rotate(${lean} ${(a + b) / 2} ${BASE})` : undefined}>
      <path className="fill" stroke="none" d={`M${a} ${BASE + 1} V${top + r} A${r} ${r} 0 0 1 ${b} ${top + r} V${BASE + 1} Z`} />
      <path d={`M${a} ${BASE} V${top + r} A${r} ${r} 0 0 1 ${b} ${top + r} V${BASE}`} />
      <path className="thin" d={`M${a + 1.1} ${crease} H${b - 1.1}`} />
    </g>
  );
}

/** A finger curled into the palm, seen from the front: knuckle on top, fingertip tucked below. */
function curled(i: number, depth = 0) {
  const a = X[i];
  const b = X[i + 1];
  const m = (a + b) / 2;
  const y = 29 + depth;
  return (
    <g key={`c${i}`}>
      <path d={`M${a} ${y + 2.4} C${a} ${y - 3.4} ${b} ${y - 3.4} ${b} ${y + 2.4}`} />
      <path className="thin" d={`M${a + 1} ${y + 9} Q${m} ${y + 7.4} ${b - 1} ${y + 9}`} />
    </g>
  );
}

// Sides of the palm and the wrist: the heel curves in, then two long wrist
// lines run off the bottom.
const PALM_RIGHT = <path d="M41 31 C41.4 38 41.6 44 40.6 49.4 L41.8 72" />;
const PALM_LEFT = <path d="M23.6 31 C23 38 22.8 44.6 24.4 49.6 L23.4 72" />;
const PALM_FILL = <path className="fill" stroke="none" d="M23.6 30 C23 38 22.8 44.6 24.4 49.6 L23.4 72 H41.8 L40.6 49.4 C41.6 44 41.4 38 41 30 Z" />;

/** Thumb folded across the front of the palm (fists and the number shapes). */
const THUMB_ACROSS = (
  <>
    <path className="fill" d="M23.4 47 C25.6 42.4 29.4 39.4 34.4 38.6 C36.8 38.2 37.6 41.2 35.6 42.2 C32.6 43.6 30.2 45.6 28.8 48.6" />
    <path className="thin" d="M31.4 40 C31.8 41.4 31.8 42.6 31.4 43.8" />
  </>
);

/** Fist: four curled fingers with a thumb in front. */
function fist(thumb: JSX.Element) {
  return (
    <>
      {PALM_FILL}
      {[0, 1, 2, 3].map((i) => curled(i))}
      {PALM_RIGHT}
      {PALM_LEFT}
      {thumb}
    </>
  );
}

/** fingers[i]: lean in degrees for a raised finger, or null when curled. */
function hand(fingers: (number | null)[], thumb: JSX.Element) {
  return (
    <>
      {PALM_FILL}
      {fingers.map((lean, i) => (lean === null ? curled(i) : null))}
      {fingers.map((lean, i) => (lean === null ? null : finger(i, lean)))}
      {PALM_RIGHT}
      {PALM_LEFT}
      {thumb}
    </>
  );
}

const LETTERS: Record<Letter, JSX.Element> = {
  // A: fist, thumb straight up against the side of the index
  A: fist(
    <>
      <path className="fill" d="M24.4 49.6 C21.4 46 19.8 40.6 19.8 34.6 L20 27.8 C20.2 24.4 24.4 24.2 24.8 27.6 L25.2 36" />
      <path className="thin" d="M20.2 33.4 C21.6 34 23.2 34 24.6 33.4" />
    </>,
  ),
  // B: fingers straight up together, thumb folded across the palm
  B: hand(
    [0, 0, 0, 0],
    <>
      <path className="fill" d="M23.6 45.6 C26.2 41.8 30.2 39.4 35 39.2 C37.2 39.2 37.4 42 35.4 42.6 C32.4 43.4 29.8 45.2 28.2 48" />
      <path className="thin" d="M31.6 40.2 C31.9 41.4 31.9 42.6 31.6 43.6" />
    </>,
  ),
  // C: the whole hand curved into a C, seen from the thumb side
  C: (
    <>
      <path d="M24 72 L24.6 50 C20.6 45 19.6 37 21.6 29.4 C24.4 19 33.4 13 42.4 14.4 C45 14.8 45.4 18.4 42.8 18.8 C36.2 19.6 30.6 23.6 29 30" />
      <path className="thin" d="M24.4 24.6 C28.2 18.8 34 15.8 40.4 15.6 M22.4 30 C25 22.6 31.4 18.2 38.4 17.4" />
      <path d="M29 30 C28.4 34.6 30.4 38.2 34.4 39.2 C37.8 40 40.4 39.6 42.4 38.6 C44.6 37.6 46.2 40.6 44.2 42 C40.8 44.6 35.6 45.6 31.6 45.2 C30.2 47.4 30.2 50 30.8 52 L31.6 72" />
      <path className="thin" d="M36.4 41.6 C36.8 42.6 36.8 43.6 36.4 44.6" />
    </>
  ),
  // D: index up; the other fingertips curl round to touch the thumb tip
  D: (
    <>
      {PALM_FILL}
      {finger(0)}
      <path d="M28.2 31 C28.4 27.6 41.2 27.4 41 33 C40.8 38 37.6 41.2 33 41.4 C30.4 41.6 28.8 40.6 28.2 39.4" />
      <path className="thin" d="M32.8 28.8 V33 M37.2 29.4 V33.4" />
      <path className="fill" d="M23.6 46 C25 41.6 27.6 38.6 31.2 38 C33.6 37.6 34.8 40 33.2 41.6 C31.4 43.4 29.6 45.4 28.6 48.4" />
      {PALM_RIGHT}
      {PALM_LEFT}
    </>
  ),
  // E: fingertips folded down to rest on the thumb, which lies across the palm
  E: (
    <>
      {PALM_FILL}
      {[0, 1, 2, 3].map((i) => curled(i, 2))}
      <path className="fill" d="M23.4 44.6 C28.6 42.8 34.6 42.6 39.4 43.4 C41.8 43.8 41.6 47 39.2 47.2 C34 47.6 28.8 48 24 49.4" />
      {PALM_RIGHT}
      {PALM_LEFT}
    </>
  ),
  // F: index and thumb pinch into a circle; middle, ring and pinky stand up
  F: (
    <>
      {PALM_FILL}
      {finger(1, 2)}
      {finger(2, 4)}
      {finger(3, 7)}
      <path className="fill" d="M23.8 46 C20.2 43.4 19 38 20.6 33.4 C22.2 28.6 27.4 26.4 29.4 29.8 C30.8 32.2 29.4 35.6 26.6 36.2 C25 36.6 23.8 35.8 23.4 34.6" />
      <circle className="thin" cx={25.6} cy={32.4} r={2.4} />
      {PALM_RIGHT}
      {PALM_LEFT}
    </>
  ),
  // G: hand turned sideways; index points across, thumb parallel above it
  G: (
    <>
      <path d="M4 33.6 H17 C19 31.6 21.6 30.4 24.6 30.4 H47.6 C50.2 30.4 50.2 34.6 47.6 34.6 H32" />
      <path d="M22.6 30.6 C24 27.8 26.8 26.4 29.6 26.4 H40.6 C43 26.4 43 30 40.6 30.2" />
      <path d="M32 34.6 C33.8 35.4 34 38.4 32 38.8 H29.6 C31.4 39.6 31.4 42.6 29.4 43 H26.8 C28.4 43.8 28.2 46.6 26.2 46.8 C23 47.2 20.2 47.4 17.4 46.8 H4" />
      <path className="thin" d="M27.2 34.8 H32 M25 39 H29.6 M23 43.2 H27" />
    </>
  ),
};

const QUALITIES: Record<Quality, JSX.Element> = {
  maj: fist(THUMB_ACROSS),
  m: hand([0, null, null, null], THUMB_ACROSS),
  "7": hand([-7, 7, null, null], THUMB_ACROSS),
  maj7: hand([-9, 0, 9, null], THUMB_ACROSS),
  sus4: hand(
    [-9, -3, 3, 10],
    <path className="fill" d="M23.4 47.8 C20 45.6 16.4 41.8 13.2 36.4 C11.6 33.6 14.8 31.4 16.8 33.4 C19 35.6 21.2 38.6 23.4 40.4" />,
  ),
};

// Drawn slim, shown a little fuller: widen around the hand's centre line.
// Strokes keep their width (vector-effect in CSS), so nothing distorts.
const WIDEN = "translate(32.3 0) scale(1.2 1) translate(-32.3 0)";

function Glyph({ label, children, view = "9 4 47 66" }: { label: string; children: JSX.Element; view?: string }) {
  return (
    <svg className="glyph" viewBox={view} role="img" aria-label={label}>
      <g transform={WIDEN}>{children}</g>
    </svg>
  );
}

export const LetterGlyph = ({ letter }: { letter: Letter }) => (
  <Glyph label={`ASL letter ${letter}`} view={letter === "G" ? "1 4 54 66" : undefined}>
    {LETTERS[letter]}
  </Glyph>
);

export const QualityGlyph = ({ q, label }: { q: Quality; label: string }) => <Glyph label={label}>{QUALITIES[q]}</Glyph>;

export const TiltGlyph = ({ acc }: { acc: Accidental }) => {
  const turn = acc === "flat" ? -20 : acc === "sharp" ? 20 : 0;
  return (
    <Glyph label={`Hand tilted for ${acc}`} view="4 -4 56 74">
      <>
        <g transform={`rotate(${turn} 32.4 64)`}>{LETTERS.B}</g>
        {acc !== "natural" && (
          <path
            className="arrow"
            d={acc === "flat" ? "M40 0 C31 -2.6 22 -1 15.4 4 M15.4 4 L16 -0.8 M15.4 4 L20.2 4.4" : "M24 0 C33 -2.6 42 -1 48.6 4 M48.6 4 L48 -0.8 M48.6 4 L43.8 4.4"}
          />
        )}
      </>
    </Glyph>
  );
};
