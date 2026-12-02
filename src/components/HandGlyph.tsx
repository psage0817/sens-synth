import type { Accidental, Letter, Quality } from "../music";

// Line drawings of each handshape, palm facing the viewer, in one stroke.
// Fingers sit edge to edge on a palm whose top edge they form.

type F = "up" | "fold" | "hook" | "none";
type Thumb = "side" | "across" | "out" | "tuck" | "touchMiddle" | "none";

const X = [12, 18, 24.5, 30.5, 36]; // finger edges: index | middle | ring | pinky
const TOP = [9, 6, 8, 13]; // fingertip heights when straight

function finger(i: number, s: F) {
  const a = X[i];
  const b = X[i + 1];
  const r = (b - a) / 2;
  if (s === "up") return `M${a} 30 V${TOP[i] + r} A${r} ${r} 0 0 1 ${b} ${TOP[i] + r} V30`;
  if (s === "fold") return `M${a} 30 V${25 + r * 0.2} A${r} ${r} 0 0 1 ${b} ${25 + r * 0.2} V30`;
  if (s === "hook") return `M${a} 30 V${22 + r} A${r} ${r} 0 0 1 ${b} ${22 + r} V31.5 M${a + 0.8} 31.5 H${b - 0.8}`;
  return "";
}

const THUMB: Record<Thumb, string> = {
  side: "M12 45 C7.6 43 4.6 39 4.6 33 V22.6 A2.7 2.7 0 0 1 10 22.6 V31.4 C10 33 11 34 12 34.4",
  across: "M12 45 C16 42 21 40 26.5 38.6 A2.4 2.4 0 0 1 28 43 C22.5 44.6 17.5 46.5 13 49",
  out: "M12 44 L4.2 34.4 A2.6 2.6 0 0 1 8 30.8 L13 36.5",
  tuck: "M12 40 C17 37 22.5 35.5 29.5 34.6 A2.3 2.3 0 0 1 30 39.1 C24 39.6 18 41.4 12.6 44.5",
  touchMiddle: "M12 44 C15 38.5 18.5 34.5 22.6 31.6 A2.4 2.4 0 0 1 25.4 35.4 C21.5 38.5 17.5 42.5 13.4 47.5",
  none: "",
};

const PALM = "M12 30 V44 C12 47 13 48.5 15 50 V55 M36 30 V44 C36 47 35 48.5 33 50 V55";

function Hand({ f, thumb }: { f: [F, F, F, F]; thumb: Thumb }) {
  return (
    <>
      <path d={PALM} />
      {f.map((s, i) => (
        <path key={i} d={finger(i, s)} />
      ))}
      <path d={THUMB[thumb]} />
    </>
  );
}

const LETTER_SHAPES: Record<Letter, JSX.Element> = {
  // A: closed fist, thumb straight up beside the index
  A: <Hand f={["fold", "fold", "fold", "fold"]} thumb="side" />,
  // B: four fingers up together, thumb folded across the palm
  B: <Hand f={["up", "up", "up", "up"]} thumb="across" />,
  // C: the hand curved into a C, seen from the side
  C: (
    <>
      <path d="M35 13.5 C24 8.5 10 13 10 27 C10 36 13 42 17 46 V55" />
      <path d="M35 13.5 A2.9 2.9 0 0 1 34.4 19.2 C26 16.2 17 19.5 17 27.5 C17 31 18 34 20 36" />
      <path d="M20 36 C24 38.2 29 37.6 33 35.6 A2.5 2.5 0 0 1 35 40 C30.5 43.2 26 44.6 22 45 C20 45.2 18.5 45.8 17 46" />
      <path d="M26 46 V55" />
    </>
  ),
  // D: index up, the other fingertips meet the thumb
  D: <Hand f={["up", "fold", "fold", "fold"]} thumb="touchMiddle" />,
  // E: fingertips curled down onto the thumb tucked across the palm
  E: <Hand f={["hook", "hook", "hook", "hook"]} thumb="tuck" />,
  // F: index and thumb touch in a circle, three fingers up
  F: (
    <>
      <path d={PALM} />
      <path d={finger(1, "up")} />
      <path d={finger(2, "up")} />
      <path d={finger(3, "up")} />
      <path d="M12 30 V27.5 M18 30 V28" />
      <path d="M12 44 C8.5 40 7.5 34.5 9 30.5 C10.6 26.2 15.6 24.6 18.2 27.6 C20 29.8 18.6 33.4 15.6 33.6 C13.8 33.8 12.6 33 12 32" />
    </>
  ),
  // G: hand turned sideways, index and thumb point across, parallel
  G: (
    <>
      <path d="M2 24 H9 M2 40 H9" />
      <path d="M9 24 C9 21 11 20 14 20 H22 C24 20 25 21 26 22" />
      <path d="M26 22 H40.6 A2.6 2.6 0 0 1 40.6 27.2 H28" />
      <path d="M22 20 C22 17.5 23 16.5 25 16.5 H35.4 A2.3 2.3 0 0 1 35.4 21.1 H26" />
      <path d="M28 27.2 H31 A2.6 2.6 0 0 1 31 32.4 H28 M28 32.4 H30 A2.5 2.5 0 0 1 30 37.4 H27" />
      <path d="M9 40 C9 42 10.5 43 13 43 H22 C25 43 27 40.5 27 37.4" />
    </>
  ),
};

const QUALITY_SHAPES: Record<Quality, JSX.Element> = {
  maj: <Hand f={["fold", "fold", "fold", "fold"]} thumb="across" />,
  m: <Hand f={["up", "fold", "fold", "fold"]} thumb="across" />,
  "7": <Hand f={["up", "up", "fold", "fold"]} thumb="across" />,
  maj7: <Hand f={["up", "up", "up", "fold"]} thumb="across" />,
  sus4: <Hand f={["up", "up", "up", "up"]} thumb="out" />,
};

function Glyph({ children, label, turn = 0 }: { children: JSX.Element; label: string; turn?: number }) {
  return (
    <svg className="glyph" viewBox="0 0 48 58" role="img" aria-label={label}>
      <g transform={turn ? `rotate(${turn} 24 44)` : undefined}>{children}</g>
    </svg>
  );
}

export const LetterGlyph = ({ letter }: { letter: Letter }) => (
  <Glyph label={`ASL letter ${letter}`}>{LETTER_SHAPES[letter]}</Glyph>
);

export const QualityGlyph = ({ q, label }: { q: Quality; label: string }) => (
  <Glyph label={label}>{QUALITY_SHAPES[q]}</Glyph>
);

export const TiltGlyph = ({ acc }: { acc: Accidental }) => {
  const turn = acc === "flat" ? -24 : acc === "sharp" ? 24 : 0;
  return (
    <svg className="glyph" viewBox="0 0 48 58" role="img" aria-label={`Hand tilted for ${acc}`}>
      <g transform={`translate(24 36) rotate(${turn}) scale(0.8) translate(-24 -32)`}>
        <Hand f={["up", "up", "up", "up"]} thumb="across" />
      </g>
      {acc !== "natural" && (
        <path
          className="glyph__arrow"
          d={acc === "flat" ? "M30 4 C22 1 14 3 9 8 M9 8 L9.6 3.4 M9 8 L13.6 8.2" : "M18 4 C26 1 34 3 39 8 M39 8 L38.4 3.4 M39 8 L34.4 8.2"}
        />
      )}
    </svg>
  );
};
