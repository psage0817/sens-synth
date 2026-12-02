import type { Accidental, Letter, Quality } from "../music";

// Line drawings of each handshape on a 64×64 grid, palm toward the viewer.
// Shapes are closed outlines; a shape drawn later is filled with the tile
// colour (--glyph-bg) so it sits in front of what it overlaps, like a thumb
// crossing curled fingers.

type Finger = "up" | "fold" | "hook";

// index, middle, ring, pinky: left edge, right edge, fingertip height
const F = [
  { a: 19, b: 26.5, top: 9 },
  { a: 26.5, b: 34, top: 6 },
  { a: 34, b: 41.5, top: 9 },
  { a: 41.5, b: 48, top: 15 },
];

const BASE = 33; // where fingers meet the palm

/** A straight finger, optionally leaning (degrees) from its base. */
function up(i: number, lean = 0) {
  const { a, b, top } = F[i];
  const r = (b - a) / 2;
  const d = `M${a} ${BASE + 2} V${top + r} A${r} ${r} 0 0 1 ${b} ${top + r} V${BASE + 2}`;
  const knuckle = `M${a + 1.6} ${top + (BASE - top) * 0.55} H${b - 1.6}`;
  return (
    <g transform={lean ? `rotate(${lean} ${(a + b) / 2} ${BASE + 2})` : undefined}>
      <path className="fill" d={`${d} Z`} stroke="none" />
      <path d={d} />
      <path d={knuckle} className="thin" />
    </g>
  );
}

/** A finger curled into the palm, seen from the front: a rounded knuckle block. */
function fold(i: number, low = 0) {
  const { a, b } = F[i];
  const y0 = 23 + low;
  return <rect className="fill" x={a} y={y0} width={b - a} height={15 - low * 0.4} rx={3.6} />;
}

/** E-style curl: fingertips folded down over the thumb. */
function hook(i: number) {
  const { a, b } = F[i];
  return (
    <g>
      <rect className="fill" x={a} y={24} width={b - a} height={17} rx={3.6} />
      <path className="thin" d={`M${a + 1.4} 33 H${b - 1.4}`} />
    </g>
  );
}

const PALM = (
  <>
    <path className="fill" d="M19 30 V47 C19 52 21 54.5 24 55.5 H43 C46 54.5 48 52 48 47 V30 Z" />
    <rect className="fill" x={22.5} y={55.5} width={22} height={6} rx={1.5} />
  </>
);

function Hand({ fingers, thumb, lean = [0, 0, 0, 0] }: { fingers: Finger[]; thumb?: JSX.Element; lean?: number[] }) {
  return (
    <>
      {PALM}
      {fingers.map((s, i) => (
        <g key={i}>{s === "up" ? up(i, lean[i]) : s === "fold" ? fold(i) : hook(i)}</g>
      ))}
      {thumb}
    </>
  );
}

// Thumb shapes
const THUMB_ACROSS = (
  // folded across the palm in front of curled fingers (fist, B, counts)
  <path className="fill" d="M19.5 39 C24 38 31 38.4 37.6 39.6 C40.6 40.2 40.8 44.6 37.6 45.2 C31 46.2 24 46.6 19.5 47 Z" />
);
const THUMB_SIDE = (
  // A: straight up alongside the index
  <path className="fill" d="M19.5 47 C15 45.6 13.2 41 13.2 36 V25.5 A3.6 3.6 0 0 1 20.4 25.5 V38 Z" />
);
const THUMB_OUT = (
  // open hand: thumb spread out to the side
  <path className="fill" d="M19.5 47.5 C15.5 45 12 41.5 8.6 36 C6.8 33 9.8 30.2 12.4 32.4 C15 34.8 17.6 37.8 19.5 39 Z" />
);
const THUMB_UNDER = (
  // E: tucked across under the curled fingertips
  <path className="fill" d="M19.5 40 C25 40 33 40.4 40.6 41.2 C43.6 41.6 43.6 46 40.6 46.2 C33 46.8 25 47 19.5 47.4 Z" />
);

const LETTERS: Record<Letter, JSX.Element> = {
  A: <Hand fingers={["fold", "fold", "fold", "fold"]} thumb={THUMB_SIDE} />,
  B: <Hand fingers={["up", "up", "up", "up"]} thumb={THUMB_ACROSS} />,
  // C: the whole hand curved into a C, seen from the side
  C: (
    <>
      <path
        className="fill"
        d="M22 61 V40 C20 24 28 11 41 10 C47 9.6 52 12 53.6 15.6 C55 18.6 52.6 21.6 49.4 20.8 C46.6 20 43.6 19.4 40.6 19.8 C33.6 20.8 30.4 26.6 31.4 33.6 C31.8 36.4 33 38.6 35 39.8 C38 41.4 42.6 41 46.6 39.6 C49.8 38.6 52.4 41.6 50.6 44.4 C48 48.6 41.6 51 35.8 50.4 C33.4 52.6 33 56.6 33.6 61 Z"
      />
      <path className="thin" d="M30.4 17.8 C34 14.8 38.6 13.8 43 14.2 M28.6 22.8 C31.6 19.4 35.4 17.8 39.4 17.6" />
    </>
  ),
  // D: index up; the other fingertips curl round to meet the thumb
  D: (
    <>
      {PALM}
      {up(0)}
      <path className="fill" d="M26.5 28 C31 24.6 44 24 47.6 29.6 C50.6 34.6 47.6 41.4 41 42.6 C34 43.8 27.4 41.6 26.5 37 Z" />
      <path className="thin" d="M34 26 V33.6 M41.4 26.4 V33.2" />
      <path className="fill" d="M19.5 46.6 C18.6 41.6 21 37.6 26 36.2 C29.6 35.2 33.6 36.4 34.6 38.8 C35.6 41.4 33.6 43.4 30.6 43 C26.6 42.6 23.4 44.4 22.4 47.4 Z" />
    </>
  ),
  E: <Hand fingers={["hook", "hook", "hook", "hook"]} thumb={THUMB_UNDER} />,
  // F: index and thumb touch in a circle; the other three stand up
  F: (
    <>
      {PALM}
      {up(1)}
      {up(2)}
      {up(3)}
      <path
        className="fill"
        d="M19.6 46 C13.6 44.6 11.2 38.6 12.6 33 C14 27.4 19.6 23.6 24.6 25.4 C29.4 27.2 29.4 33.4 26 35.4 C23.6 36.8 20.6 36 19.6 34 Z"
      />
      <circle className="thin" cx={20.2} cy={30.8} r={3} />
    </>
  ),
  // G: hand turned sideways; index points across with the thumb parallel above
  G: (
    <>
      <rect className="fill" x={4} y={26} width={8} height={20} rx={1.5} />
      <path className="fill" d="M12 25 H34 C38 25 40 27.6 40 31 V40 C40 44.4 37 47 33 47 H12 Z" />
      <path className="thin" d="M40 36 H33.6 M40 41.6 H32.6" />
      <path className="fill" d="M33 27.6 H56.6 A3.6 3.6 0 0 1 56.6 34.8 H33 Z" />
      <path className="fill" d="M24 25.4 C24 21.6 26.4 19.6 30 19.6 H47.4 A3.2 3.2 0 0 1 47.4 26 H31 C28 26 26 26.8 24 28.6 Z" />
    </>
  ),
};

const QUALITIES: Record<Quality, JSX.Element> = {
  maj: <Hand fingers={["fold", "fold", "fold", "fold"]} thumb={THUMB_ACROSS} />,
  m: <Hand fingers={["up", "fold", "fold", "fold"]} thumb={THUMB_ACROSS} />,
  "7": <Hand fingers={["up", "up", "fold", "fold"]} thumb={THUMB_ACROSS} lean={[-7, 7, 0, 0]} />,
  maj7: <Hand fingers={["up", "up", "up", "fold"]} thumb={THUMB_ACROSS} lean={[-8, 0, 8, 0]} />,
  sus4: <Hand fingers={["up", "up", "up", "up"]} thumb={THUMB_OUT} lean={[-6, -2, 3, 9]} />,
};

function Glyph({ label, children, view = "0 0 64 64" }: { label: string; children: JSX.Element; view?: string }) {
  return (
    <svg className="glyph" viewBox={view} role="img" aria-label={label}>
      {children}
    </svg>
  );
}

export const LetterGlyph = ({ letter }: { letter: Letter }) => (
  <Glyph label={`ASL letter ${letter}`}>{LETTERS[letter]}</Glyph>
);

export const QualityGlyph = ({ q, label }: { q: Quality; label: string }) => <Glyph label={label}>{QUALITIES[q]}</Glyph>;

export const TiltGlyph = ({ acc }: { acc: Accidental }) => {
  const turn = acc === "flat" ? -22 : acc === "sharp" ? 22 : 0;
  return (
    <Glyph label={`Hand tilted for ${acc}`} view="-4 -6 72 72">
      <>
        <g transform={`rotate(${turn} 33.5 58)`}>
          <Hand fingers={["up", "up", "up", "up"]} thumb={THUMB_ACROSS} />
        </g>
        {acc !== "natural" && (
          <path
            className="arrow"
            d={
              acc === "flat"
                ? "M42 -1 C32 -4.4 21 -2.6 13 3.6 M13 3.6 L13.8 -1.8 M13 3.6 L18.6 4"
                : "M22 -1 C32 -4.4 43 -2.6 51 3.6 M51 3.6 L50.2 -1.8 M51 3.6 L45.4 4"
            }
          />
        )}
      </>
    </Glyph>
  );
};
