// The group's songs by season. Facts come from the group's MuseScore files
// (Drive › 2026-2027 and 2025-2026). `concert` is set where we know it.
export type Season = "2026–27" | "2025–26";

export type ConcertId = "fall-2026" | "fall-2025" | "spring-2026" | "icca-2026" | "season-2025-26";

export type Song = {
  id: string;
  title: string;
  original: string;
  arranger: string;
  bpm: number;
  bars: number;
  season: Season;
  /** set where we know which concert the song was in */
  concert?: ConcertId;
  /** an extra note from the score, e.g. "Senior song" */
  note?: string;
};

export type Concert = {
  /** big line on the concert label */
  term: string;
  /** smaller line under it */
  name: string;
  /** one line, for the synth header */
  short: string;
  /** a few words, at the front of each song row */
  tag: string;
};

export const CONCERTS: Record<ConcertId, Concert> = {
  "fall-2026": { term: "Fall 2026", name: "Sensasians & Reverb Fall Concert", short: "Sensasians F26", tag: "Fall 2026" },
  "fall-2025": { term: "Fall 2025", name: "Sensasians & Amateurs Joint Concert", short: "Sensasians & Amateurs · Fall 2025", tag: "Fall 2025" },
  "spring-2026": { term: "Spring 2026", name: "Cyber A-Sens-cion", short: "Cyber A-Sens-cion · Spring 2026", tag: "Cyber A-Sens-cion" },
  "icca-2026": { term: "ICCA 2026", name: "Sensasians ICCA set", short: "ICCA 2026", tag: "ICCA 2026" },
  // songs from the year whose concert isn't recorded
  "season-2025-26": { term: "2025–26", name: "Fall 2025 & Spring 2026", short: "Sensasians 2025–26", tag: "2025–26" },
};

export const concertOf = (song: Song): Concert =>
  CONCERTS[song.concert ?? (song.season === "2026–27" ? "fall-2026" : "season-2025-26")];

/** The current concert. */
export const CONCERT = CONCERTS["fall-2026"];

export const SONGS: Song[] = [
  // 2026–27: Fall 2026 concert, in the order of the creator's mockup
  { id: "put-your-records-on", title: "Put Your Records On x Libai", original: "Corinne Bailey Rae, 李荣浩", arranger: "Alexander Yang", bpm: 100, bars: 88, season: "2026–27", concert: "fall-2026" },
  { id: "ano-yume-wo-nazotte", title: "Ano Yume wo Nazotte", original: "YOASOBI", arranger: "Sophia Lu & Hanrui Xu", bpm: 165, bars: 136, season: "2026–27", concert: "fall-2026" },
  { id: "the-cure", title: "The Cure", original: "Olivia Rodrigo", arranger: "Travis Kuo & Josh Cheng", bpm: 150, bars: 120, season: "2026–27", concert: "fall-2026" },
  { id: "one-of-these-nights", title: "One of These Nights", original: "Red Velvet", arranger: "Travis Kuo", bpm: 60, bars: 59, season: "2026–27", concert: "fall-2026" },

  // 2025–26, newest concert first
  // Spring 2026: Cyber A-Sens-cion
  { id: "cruel-angels-thesis", title: "Cruel Angel's Thesis", original: "Yoko Takahashi", arranger: "Sage Park & Travis Kuo", bpm: 80, bars: 70, season: "2025–26", concert: "spring-2026" },
  { id: "leave-the-door-open", title: "Leave the Door Open", original: "Silk Sonic", arranger: "Alexander Yang, Travis Kuo & Rena Wang", bpm: 75, bars: 72, season: "2025–26", concert: "spring-2026" },
  { id: "perfect-man", title: "Perfect Man", original: "Shinhwa", arranger: "Sophia Lu", bpm: 105, bars: 88, season: "2025–26", concert: "spring-2026" },
  { id: "ishas-song", title: "Isha's Song", original: "Eason Chan", arranger: "Josh Cheng", bpm: 75, bars: 85, season: "2025–26", concert: "spring-2026" },
  { id: "michi-teyu-ku", title: "Michi Teyu Ku", original: "Fujii Kaze", arranger: "Travis Kuo & Kiki Sakano", bpm: 75, bars: 89, season: "2025–26", concert: "spring-2026" },
  { id: "for-good", title: "For Good", original: "Stephen Schwartz", arranger: "Travis Kuo", bpm: 72, bars: 50, season: "2025–26", concert: "spring-2026", note: "Senior song" },
  { id: "nightingale-lane", title: "Nightingale Lane", original: "RAYE", arranger: "Josh Cheng, Travis Kuo & Kiki Sakano", bpm: 126, bars: 185, season: "2025–26", concert: "spring-2026" },
  // ICCA 2026
  { id: "drag-path-x-let-down", title: "Drag Path x Let Down", original: "Twenty One Pilots, Radiohead", arranger: "Sophia Lu", bpm: 112, bars: 113, season: "2025–26", concert: "icca-2026" },
  { id: "is-this-what-love-is", title: "Is This What Love Is?", original: "Wasia Project", arranger: "Josh Cheng & Travis Kuo", bpm: 86, bars: 83, season: "2025–26", concert: "icca-2026" },
  // Fall 2025: Sensasians & Amateurs Joint Concert
  { id: "vodka-cranberry", title: "Vodka Cranberry", original: "Conan Gray", arranger: "Sophia Lu", bpm: 93, bars: 94, season: "2025–26", concert: "fall-2025" },
  { id: "everytime", title: "Everytime x All the Things You Never Knew", original: "Britney Spears, Leehom Wang", arranger: "Josh Cheng", bpm: 95, bars: 87, season: "2025–26", concert: "fall-2025" },
  { id: "free", title: "Free", original: "KPop Demon Hunters", arranger: "Travis Kuo & Ritvick", bpm: 68, bars: 53, season: "2025–26", concert: "fall-2025" },
  { id: "lover-girl", title: "Lover Girl", original: "Laufey", arranger: "Travis Kuo", bpm: 168, bars: 118, season: "2025–26", concert: "fall-2025" },
  { id: "your-idol", title: "Your Idol", original: "Saja Boys (KPop Demon Hunters)", arranger: "Travis Kuo", bpm: 90, bars: 61, season: "2025–26", concert: "fall-2025" },
];
