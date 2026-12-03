// Chords the hand key can play: a root letter (left hand), an accidental
// (right-hand tilt) and one of six qualities (right-hand fingers).
export type Letter = "A" | "B" | "C" | "D" | "E" | "F" | "G";
export type Accidental = "flat" | "natural" | "sharp";
export type Quality = "maj" | "m" | "7" | "maj7" | "m7" | "sus4";

export type Chord = { letter: Letter; acc: Accidental; q: Quality };

export const LETTERS: Letter[] = ["A", "B", "C", "D", "E", "F", "G"];

export const QUALITIES: { q: Quality; name: string; symbol: string; fingers: string }[] = [
  { q: "maj", name: "Major", symbol: "", fingers: "Fist" },
  { q: "m", name: "Minor", symbol: "m", fingers: "1 finger" },
  { q: "7", name: "Dominant 7th", symbol: "7", fingers: "2 fingers" },
  { q: "maj7", name: "Major 7th", symbol: "maj7", fingers: "3 fingers" },
  { q: "m7", name: "Minor 7th", symbol: "m7", fingers: "Index and pinky" },
  { q: "sus4", name: "Suspended 4th", symbol: "sus4", fingers: "Open hand" },
];

const INTERVALS: Record<Quality, number[]> = {
  maj: [0, 4, 7],
  m: [0, 3, 7],
  "7": [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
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

// ---- Keys --------------------------------------------------------------------
// Pick a key and the letters you sign take its sharps or flats: in A, a C is a
// C♯, an F an F♯, a G a G♯. Tilting then lowers or raises the key's own note a
// half step (in A, a G tilted flat is a plain G). The chord type stays with the
// other hand.

export type Key = "C" | "Db" | "D" | "Eb" | "E" | "F" | "F#" | "G" | "Ab" | "A" | "Bb" | "B";
export const KEYS: Key[] = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

const SHARP_ORDER: Letter[] = ["F", "C", "G", "D", "A", "E", "B"];
const FLAT_ORDER: Letter[] = ["B", "E", "A", "D", "G", "C", "F"];
const SIGNATURE: Record<Key, number> = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, "F#": 6, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5 };

/** The key's own sharp or flat for a letter (natural if it has none). */
export function keyAcc(key: Key, l: Letter): Accidental {
  const n = SIGNATURE[key];
  if (n > 0 && SHARP_ORDER.slice(0, n).includes(l)) return "sharp";
  if (n < 0 && FLAT_ORDER.slice(0, -n).includes(l)) return "flat";
  return "natural";
}

export const keyName = (key: Key) => `${key[0]}${ACC_GLYPH[parseRoot(key).acc]}`;
export const accGlyph = (a: Accidental) => ACC_GLYPH[a];
const keyPc = (key: Key, l: Letter) => (LETTER_PC[l] + ACC_SHIFT[keyAcc(key, l)] + 12) % 12;
const flatKey = (key: Key) => SIGNATURE[key] < 0;

/** Spell a pitch class: a natural if there is one, else a sharp or a flat. */
function spell(pc: number, sharps: boolean): { letter: Letter; acc: Accidental } {
  const nat = LETTERS.find((l) => LETTER_PC[l] === pc);
  if (nat) return { letter: nat, acc: "natural" };
  if (sharps) return { letter: LETTERS.find((l) => LETTER_PC[l] === (pc + 11) % 12)!, acc: "sharp" };
  return { letter: LETTERS.find((l) => LETTER_PC[l] === (pc + 1) % 12)!, acc: "flat" };
}

/** What a signed letter plus a tilt sounds as, in a key. */
export function inKey(l: Letter, tilt: Accidental, key: Key): { letter: Letter; acc: Accidental } {
  const shift = ACC_SHIFT[keyAcc(key, l)] + ACC_SHIFT[tilt];
  if (shift === 0) return { letter: l, acc: "natural" };
  const pc = (LETTER_PC[l] + shift + 12) % 12;
  // a tilt that lands on a white key is just that key (in A♭, a C tilted down is a B, not C♭)
  if (tilt !== "natural" && LETTERS.some((n) => LETTER_PC[n] === pc)) return spell(pc, shift > 0);
  if (Math.abs(shift) === 1) return { letter: l, acc: shift > 0 ? "sharp" : "flat" };
  return spell(pc, shift > 0); // a double sharp/flat: say it plainly
}

/** How to sign a chart root in a key: which letter, and which way to tilt from the key's note. */
export function toSign(root: string, key: Key): { letter: Letter; tilt: Accidental } {
  const r = parseRoot(root);
  const pc = pitchClass(r);
  const own = LETTERS.find((l) => keyPc(key, l) === pc);
  if (own) return { letter: own, tilt: "natural" };
  // one tilt away from a key note: the chart's own letter if it works, else
  // whichever way the key leans
  const step = (l: Letter) => ((pc - keyPc(key, l) + 18) % 12) - 6; // -6..5
  const near = [r.letter, ...LETTERS.filter((l) => l !== r.letter)].filter((l) => Math.abs(step(l)) === 1);
  const pick = near.find((l) => l === r.letter) ?? near.find((l) => (flatKey(key) ? step(l) < 0 : step(l) > 0)) ?? near[0] ?? r.letter;
  return { letter: pick, tilt: step(pick) > 0 ? "sharp" : step(pick) < 0 ? "flat" : "natural" };
}

/** A chart chord spelled the way you'd sign it in a key. */
export const chartNameIn = (root: string, q: Quality, key: Key) => {
  const s = toSign(root, key);
  return chordName({ ...inKey(s.letter, s.tilt, key), q });
};

/** The key that leaves the fewest chords in a chart needing a tilt. */
export function guessKey(roots: string[]): Key {
  let best: Key = "C";
  let bestScore = -1;
  for (const key of KEYS) {
    const scale = new Set(LETTERS.map((l) => keyPc(key, l)));
    const tonic = keyPc(key, key[0] as Letter);
    let score = 0;
    for (const r of roots) {
      const pc = pitchClass(parseRoot(r));
      if (scale.has(pc)) score += 1;
      // and keep the chart's own spelling where we can (D♭ stays D♭, not C♯)
      if (toSign(r, key).letter !== r[0]) score -= 0.6;
      // a little extra for the key's home chord or its relative minor's, to break ties
      if (pc === tonic || pc === (tonic + 9) % 12) score += 0.1;
    }
    if (score > bestScore) [best, bestScore] = [key, score];
  }
  return best;
}
