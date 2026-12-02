// The group's songs by season. Facts come from the group's MuseScore files
// (Drive › 2026-2027 and 2025-2026); `event` is only set where the score names it.
export type Season = "2026–27" | "2025–26";

export type Song = {
  id: string;
  title: string;
  original: string;
  arranger: string;
  bpm: number;
  bars: number;
  season: Season;
  event?: string;
};

export const SEASONS: Record<Season, { term: string; name: string; short: string }> = {
  "2026–27": { term: "Fall 2026", name: "Sensasians & Reverb Fall Concert", short: "Sensasians F26" },
  "2025–26": { term: "2025–26", name: "Fall 2025 & Spring 2026", short: "Sensasians 2025–26" },
};

/** The current concert, for places that show one label. */
export const CONCERT = SEASONS["2026–27"];

export const SONGS: Song[] = [
  // 2026–27: Fall 2026 concert, in the order of the creator's mockup
  { id: "put-your-records-on", title: "Put Your Records On x Libai", original: "Corinne Bailey Rae, 李荣浩", arranger: "Alexander Yang", bpm: 100, bars: 88, season: "2026–27" },
  { id: "ano-yume-wo-nazotte", title: "Ano Yume wo Nazotte", original: "YOASOBI", arranger: "Sophia Lu & Hanrui Xu", bpm: 165, bars: 136, season: "2026–27" },
  { id: "the-cure", title: "The Cure", original: "Olivia Rodrigo", arranger: "Travis Kuo & Josh Cheng", bpm: 150, bars: 120, season: "2026–27" },
  { id: "one-of-these-nights", title: "One of These Nights", original: "Red Velvet", arranger: "Travis Kuo", bpm: 60, bars: 59, season: "2026–27" },

  // 2025–26
  { id: "vodka-cranberry", title: "Vodka Cranberry", original: "Conan Gray", arranger: "Sophia Lu", bpm: 93, bars: 94, season: "2025–26", event: "Fall Concert 2025" },
  { id: "drag-path-x-let-down", title: "Drag Path x Let Down", original: "Twenty One Pilots, Radiohead", arranger: "Sophia Lu", bpm: 112, bars: 113, season: "2025–26", event: "ICCA 2026" },
  { id: "is-this-what-love-is", title: "Is This What Love Is?", original: "Wasia Project", arranger: "Josh Cheng & Travis Kuo", bpm: 86, bars: 83, season: "2025–26", event: "ICCA 2026" },
  { id: "cruel-angels-thesis", title: "Cruel Angel's Thesis", original: "Yoko Takahashi", arranger: "Sage Park & Travis Kuo", bpm: 80, bars: 70, season: "2025–26", event: "Spring Concert 2026" },
  { id: "leave-the-door-open", title: "Leave the Door Open", original: "Silk Sonic", arranger: "Alexander Yang, Travis Kuo & Rena Wang", bpm: 75, bars: 72, season: "2025–26", event: "Spring Concert 2026" },
  { id: "perfect-man", title: "Perfect Man", original: "Shinhwa", arranger: "Sophia Lu", bpm: 105, bars: 88, season: "2025–26", event: "Spring Concert 2026" },
  { id: "everytime", title: "Everytime x All the Things You Never Knew", original: "Britney Spears, Leehom Wang", arranger: "Josh Cheng", bpm: 95, bars: 87, season: "2025–26" },
  { id: "for-good", title: "For Good", original: "Stephen Schwartz", arranger: "Travis Kuo", bpm: 72, bars: 50, season: "2025–26", event: "Senior song" },
  { id: "free", title: "Free", original: "KPop Demon Hunters", arranger: "Travis Kuo & Ritvick", bpm: 68, bars: 53, season: "2025–26" },
  { id: "ishas-song", title: "Isha's Song", original: "Eason Chan", arranger: "Josh Cheng", bpm: 75, bars: 85, season: "2025–26" },
  { id: "lover-girl", title: "Lover Girl", original: "Laufey", arranger: "Travis Kuo", bpm: 168, bars: 118, season: "2025–26" },
  { id: "michi-teyu-ku", title: "Michi Teyu Ku", original: "Fujii Kaze", arranger: "Travis Kuo & Kiki Sakano", bpm: 75, bars: 89, season: "2025–26" },
  { id: "nightingale-lane", title: "Nightingale Lane", original: "RAYE", arranger: "Josh Cheng, Travis Kuo & Kiki Sakano", bpm: 126, bars: 185, season: "2025–26" },
  { id: "your-idol", title: "Your Idol", original: "Saja Boys (KPop Demon Hunters)", arranger: "Travis Kuo", bpm: 90, bars: 61, season: "2025–26" },
];
