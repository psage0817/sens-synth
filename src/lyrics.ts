// Reads the sung words per bar from the group's own score file at runtime.
// Nothing is copied into the code; if the file isn't there (the online
// preview), the tabs show chords only.

const cache = new Map<string, Promise<string[] | null>>();

export function loadLyrics(songId: string): Promise<string[] | null> {
  if (!cache.has(songId)) cache.set(songId, fetchLyrics(songId));
  return cache.get(songId)!;
}

async function fetchLyrics(songId: string): Promise<string[] | null> {
  try {
    const res = await fetch(`scores/${songId}.mscx`);
    if (!res.ok) return null;
    const doc = new DOMParser().parseFromString(await res.text(), "application/xml");
    const staves = [...doc.querySelectorAll("Score > Staff")];
    // The staff that carries the most words is the melody line.
    const withWords = staves
      .map((s) => ({ s, n: s.querySelectorAll("Lyrics").length }))
      .sort((a, b) => b.n - a.n)[0];
    if (!withWords || withWords.n === 0) return null;
    return [...withWords.s.querySelectorAll(":scope > Measure")].map((m) => {
      let line = "";
      // first voice only, verse 1 only
      const voice = m.querySelector(":scope > voice") ?? m;
      for (const el of voice.children) {
        if (el.tagName !== "Chord") continue;
        const ly = [...el.querySelectorAll(":scope > Lyrics")].find((l) => !l.querySelector("no") || l.querySelector("no")!.textContent === "0");
        if (!ly) continue;
        const text = ly.querySelector("text")?.textContent ?? "";
        const syl = ly.querySelector("syllabic")?.textContent ?? "single";
        line += text + (syl === "begin" || syl === "middle" ? "" : " ");
      }
      return line.trim();
    });
  } catch {
    return null;
  }
}
