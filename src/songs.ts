// Fall 2026 concert set. Facts come from the group's MuseScore files
// (Drive › 2026-2027). Order and titles follow the creator's mockup.
export type Song = {
  id: string;
  title: string;
  original: string;
  arranger: string;
  bpm: number;
  bars: number;
};

export const CONCERT = {
  term: "Fall 2026",
  name: "Sensasians & Reverb Fall Concert",
};

export const SONGS: Song[] = [
  {
    id: "put-your-records-on",
    title: "Put Your Records On x Libai",
    original: "Corinne Bailey Rae, 李荣浩",
    arranger: "Alexander Yang",
    bpm: 100,
    bars: 88,
  },
  {
    id: "ano-yume-wo-nazotte",
    title: "Ano Yume wo Nazotte",
    original: "YOASOBI",
    arranger: "Sophia Lu & Hanrui Xu",
    bpm: 165,
    bars: 136,
  },
  {
    id: "the-cure",
    title: "The Cure",
    original: "Olivia Rodrigo",
    arranger: "Travis Kuo & Josh Cheng",
    bpm: 150,
    bars: 120,
  },
  {
    id: "one-of-these-nights",
    title: "One of These Nights",
    original: "Red Velvet",
    arranger: "Travis Kuo",
    bpm: 60,
    bars: 59,
  },
];
