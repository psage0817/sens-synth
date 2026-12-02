// Chords the hand key can play: a root letter (left hand), an accidental
// (right-hand tilt) and one of five qualities (right-hand fingers).
export type Letter = "A" | "B" | "C" | "D" | "E" | "F" | "G";
export type Accidental = "flat" | "natural" | "sharp";
export type Quality = "maj" | "m" | "7" | "maj7" | "sus4";

export type Chord = { letter: Letter; acc: Accidental; q: Quality };

export const LETTERS: Letter[] = ["A", "B", "C", "D", "E", "F", "G"];

export const QUALITIES: { q: Quality; name: string; symbol: string; fingers: string }[] = [
  { q: "maj", name: "Major", symbol: "", fingers: "Fist" },
  { q: "m", name: "Minor", symbol: "m", fingers: "1 finger" },
  { q: "7", name: "Dominant 7th", symbol: "7", fingers: "2 fingers" },
  { q: "maj7", name: "Major 7th", symbol: "maj7", fingers: "3 fingers" },
  { q: "sus4", name: "Suspended 4th", symbol: "sus4", fingers: "Open hand" },
];

const INTERVALS: Record<Quality, number[]> = {
  maj: [0, 4, 7],
  m: [0, 3, 7],
  "7": [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  sus4: [0, 5, 7],
};

const LETTER_PC: Record<Letter, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACC_SHIFT: Record<Accidental, number> = { flat: -1, natural: 0, sharp: 1 };
const ACC_GLYPH: Record<Accidental, string> = { flat: "♭", natural: "", sharp: "♯" };

export const pitchClass = (c: Pick<Chord, "letter" | "acc">) => (LETTER_PC[c.letter] + ACC_SHIFT[c.acc] + 12) % 12;

export const chordName = (c: Chord) =>
  `${c.letter}${ACC_GLYPH[c.acc]}${QUALITIES.find((x) => x.q === c.q)!.symbol}`;

/** Parse a chart root like "Bb", "F#", "C". */
export function parseRoot(root: string): { letter: Letter; acc: Accidental } {
  const letter = root[0] as Letter;
  const acc: Accidental = root[1] === "b" ? "flat" : root[1] === "#" ? "sharp" : "natural";
  return { letter, acc };
}

export const chartName = (root: string, q: Quality) => {
  const r = parseRoot(root);
  return chordName({ ...r, q });
};

/** Same sound, regardless of spelling (A♯ = B♭). */
export const sameChord = (a: Chord, root: string, q: Quality) => pitchClass(a) === pitchClass(parseRoot(root)) && a.q === q;

/** MIDI notes: a low root for weight, then a close voicing around middle C. */
export function voicing(c: Chord): number[] {
  const pc = pitchClass(c);
  const root = 48 + pc; // C3..B3
  const bass = root - 12;
  return [bass, ...INTERVALS[c.q].map((i) => root + i)];
}

export const midiToHz = (m: number) => 440 * 2 ** ((m - 69) / 12);
