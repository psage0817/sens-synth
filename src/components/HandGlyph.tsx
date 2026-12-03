import type { Accidental, Letter, Quality } from "../music";

// Hand drawings: public-domain ASL line drawings from Wikimedia Commons
// (see public/hands/README.md). Each sits on a small light tile.
// The drawings show a right hand facing you, which is also how your left
// hand looks in the mirrored camera view; `mirror` flips one for the other hand.

const src = (name: string) => `${import.meta.env.BASE_URL}hands/${name}.svg`;

const QUALITY_HAND: Record<Quality, string> = {
  maj: "S", // fist
  m: "D", // one finger up
  "7": "V", // two
  maj7: "W", // three
  m7: "thumbsup", // fist, thumb up
  sus4: "B", // four
};

function Tile({ name, label, mirror, turn = 0 }: { name: string; label: string; mirror?: boolean; turn?: number }) {
  const t = [mirror ? "scaleX(-1)" : "", turn ? `rotate(${mirror ? -turn : turn}deg)` : ""].join(" ").trim();
  return (
    <span className="glyph" role="img" aria-label={label}>
      <img src={src(name)} alt="" draggable={false} style={t ? { transform: t } : undefined} />
    </span>
  );
}

export const LetterGlyph = ({ letter, mirror }: { letter: Letter; mirror?: boolean }) => (
  <Tile name={letter} label={`ASL letter ${letter}`} mirror={mirror} />
);

export const QualityGlyph = ({ q, label, mirror }: { q: Quality; label: string; mirror?: boolean }) => (
  <Tile name={QUALITY_HAND[q]} label={label} mirror={mirror} />
);

/** The current chord shape, tilted: flat and sharp add to whatever shape you hold. */
export const TiltGlyph = ({ acc, q = "maj", mirror }: { acc: Accidental; q?: Quality; mirror?: boolean }) => {
  const turn = acc === "flat" ? -22 : acc === "sharp" ? 22 : 0;
  return (
    <span className="glyph glyph--tilt" role="img" aria-label={`Your chord-type hand tilted for ${acc}`}>
      <img
        src={src(QUALITY_HAND[q])}
        alt=""
        draggable={false}
        style={{ transform: `${mirror ? "scaleX(-1) " : ""}rotate(${mirror ? -turn : turn}deg) scale(0.8)` }}
      />
      {acc !== "natural" && (
        <svg className="glyph__arrow" viewBox="0 0 40 12" aria-hidden="true">
          <path d={acc === "flat" ? "M30 7 C23 2 15 2 9 7 M9 7 L9.6 2.6 M9 7 L13.4 7.4" : "M10 7 C17 2 25 2 31 7 M31 7 L30.4 2.6 M31 7 L26.6 7.4"} />
        </svg>
      )}
    </span>
  );
};
