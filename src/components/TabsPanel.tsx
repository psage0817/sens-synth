import { useEffect, useMemo, useRef, useState } from "react";
import chords from "../data/chords.json";
import { chartName, type Quality } from "../music";
import { loadLyrics } from "../lyrics";
import { Panel } from "./KeyPanels";
import { subscribe, tweaks } from "../tweaks";

type ChartChord = { beat: number; root: string; q: Quality };
type Chart = { source: "written" | "derived"; bpm: number; beats: number; unit: number; measures: ChartChord[][] };
const CHARTS = chords as unknown as Record<string, Chart>;

/** The chord in force at each bar, carrying the last one through empty bars. */
export function chordsInForce(chart: Chart): (ChartChord | null)[] {
  let last: ChartChord | null = null;
  return chart.measures.map((m) => {
    const first = m[0] ?? last;
    if (m.length) last = m[m.length - 1];
    return first;
  });
}

export const chartFor = (songId: string): Chart | null => CHARTS[songId] ?? null;

type Props = {
  songId: string;
  open: boolean;
  onToggle(): void;
  bar: number;
  playing: boolean;
  matched: Set<number>;
  onPlay(): void;
  onSeek(bar: number): void;
};

export function TabsPanel({ songId, open, onToggle, bar, playing, matched, onPlay, onSeek }: Props) {
  const chart = chartFor(songId)!;
  const [lyrics, setLyrics] = useState<string[] | null | undefined>(undefined);
  const body = useRef<HTMLOListElement>(null);
  const [style, setStyle] = useState(tweaks.tabsStyle);
  useEffect(() => subscribe(() => setStyle(tweaks.tabsStyle)), []);
  const centred = style === "prompter";

  useEffect(() => {
    let live = true;
    setLyrics(undefined);
    loadLyrics(songId).then((l) => live && setLyrics(l));
    return () => {
      live = false;
    };
  }, [songId]);

  // Keep the current bar in view while playing. The teleprompter keeps it
  // in the middle all the time.
  useEffect(() => {
    if ((!playing && !centred) || !body.current) return;
    const el = body.current.children[bar] as HTMLElement | undefined;
    if (!el) return;
    const box = body.current.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (centred) {
      body.current.scrollBy({ top: r.top + r.height / 2 - (box.top + box.height / 2), behavior: "smooth" });
    } else if (r.top < box.top + 40 || r.bottom > box.bottom - 40) {
      body.current.scrollBy({ top: r.top - box.top - box.height / 3, behavior: "smooth" });
    }
  }, [bar, playing, centred, open]);

  const rows = useMemo(() => chart.measures, [chart]);
  const done = matched.size;

  return (
    <Panel
      id="tabs"
      title="Tabs"
      open={open}
      onToggle={onToggle}
      className="panel--tabs"
      actions={
        <div className="tabs__controls">
          <button type="button" className="pill-btn" data-hand-target onClick={onPlay} aria-pressed={playing}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              {playing ? <path d="M5 3.5v9M11 3.5v9" /> : <path d="M5 3.2v9.6L12.6 8z" className="fill" />}
            </svg>
            {playing ? "Pause" : "Play along"}
          </button>
          <span className="tabs__meta">
            Bar {bar + 1}/{rows.length} · {chart.bpm} bpm
          </span>
        </div>
      }
    >
      <p className="tabs__note">
        {chart.source === "written"
          ? "Chords from the arrangement’s chord symbols."
          : "Chords worked out from the arrangement, simplified to the five hand shapes."}{" "}
        {done > 0 && <strong>{done} bars matched.</strong>}
      </p>
      <ol className="tabs__bars" ref={body}>
        {rows.map((m, i) => (
          <li
            key={i}
            // how far from the current bar: the teleprompter fades by it, up next shows 0–3
            data-off={Math.abs(i - bar) <= 6 ? i - bar : undefined}
            style={{ ["--d" as string]: Math.min(Math.abs(i - bar), 5) }}
          >
            <button
              type="button"
              className="bar"
              data-now={i === bar || undefined}
              data-matched={matched.has(i) || undefined}
              onClick={() => onSeek(i)}
              aria-label={`Bar ${i + 1}${m.length ? `, ${m.map((c) => chartName(c.root, c.q)).join(" then ")}` : ""}`}
            >
              <span className="bar__n">{i + 1}</span>
              <span className="bar__chords">
                {m.length ? m.map((c, k) => <span key={k}>{chartName(c.root, c.q)}</span>) : <span className="bar__hold">–</span>}
              </span>
              {lyrics?.[i] && <span className="bar__words">{lyrics[i]}</span>}
            </button>
          </li>
        ))}
      </ol>
      {lyrics === null && <p className="tabs__note">Lyrics show when the app runs from your project folder.</p>}
    </Panel>
  );
}
