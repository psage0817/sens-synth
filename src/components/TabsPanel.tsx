import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import chords from "../data/chords.json";
import { chartNameIn, type Key, type Quality } from "../music";
import { loadLyrics } from "../lyrics";
import { Panel } from "./KeyPanels";
import { subscribe, tweaks } from "../tweaks";

type ChartChord = { beat: number; root: string; q: Quality };
type Chart = { source: "written" | "derived"; bpm: number; beats: number; unit: number; measures: ChartChord[][] };
const CHARTS = chords as unknown as Record<string, Chart>;

export const chartFor = (songId: string): Chart | null => CHARTS[songId] ?? null;

/** Which chord in a bar is sounding at a beat: its index, or -1 before the first (or in an empty bar). */
export function slotAt(chart: Chart, bar: number, beat: number): number {
  const m = chart.measures[bar] ?? [];
  let slot = -1;
  m.forEach((c, k) => {
    if (c.beat <= beat + 1e-6) slot = k;
  });
  return slot;
}

/** The chord you should be playing at a bar and slot, carrying the last one through gaps. */
export function chordAt(chart: Chart, bar: number, slot: number): ChartChord | null {
  if (slot >= 0) return chart.measures[bar]?.[slot] ?? null;
  for (let b = bar - 1; b >= 0; b--) {
    const m = chart.measures[b];
    if (m.length) return m[m.length - 1];
  }
  return null;
}

/** The next chord that differs from the one at bar/slot, so hands can get ready. */
export function nextChord(chart: Chart, bar: number, slot: number): ChartChord | null {
  const now = chordAt(chart, bar, slot);
  for (let b = bar; b < chart.measures.length; b++) {
    const m = chart.measures[b];
    for (let k = b === bar ? slot + 1 : 0; k < m.length; k++) {
      if (!now || m[k].root !== now.root || m[k].q !== now.q) return m[k];
    }
  }
  return null;
}

// Chart rows sizing. Each column is as wide as the widest bar in the song, so
// a bar's chords never stack; the panel fits four of them. Drag its left edge
// to set the width yourself (double-click the edge to go back to fitting).
const WIDTH_KEY = "sens-tabs-width";
const GUTTER = 30; // the bar-number margin
const GAP = 2; // between bars
const MIN_W = 260; // room for the play-along controls
const maxW = () => Math.min(640, innerWidth * 0.48);
const clampW = (w: number) => Math.round(Math.max(MIN_W, Math.min(maxW(), w)));

function loadWidth(): number | null {
  try {
    const v = Number(localStorage.getItem(WIDTH_KEY));
    return v > 0 ? v : null;
  } catch {
    return null;
  }
}

function saveWidth(w: number | null) {
  try {
    localStorage.setItem(WIDTH_KEY, w ? String(w) : "");
  } catch {
    /* storage can be blocked; the width just won't be remembered */
  }
}

type Props = {
  songId: string;
  open: boolean;
  onToggle(): void;
  bar: number;
  /** which chord in the current bar is sounding (-1: none, the last one carries on) */
  slot: number;
  /** chords are spelled the way you'd sign them in this key */
  musicKey: Key;
  playing: boolean;
  matched: Set<number>;
  onPlay(): void;
  onSeek(bar: number): void;
};

export function TabsPanel({ songId, open, onToggle, bar, slot, musicKey, playing, matched, onPlay, onSeek }: Props) {
  const chart = chartFor(songId)!;
  const [lyrics, setLyrics] = useState<string[] | null | undefined>(undefined);
  const body = useRef<HTMLOListElement>(null);
  const [style, setStyle] = useState(tweaks.tabsStyle);
  useEffect(() => subscribe(() => setStyle(tweaks.tabsStyle)), []);
  const centred = style === "prompter";
  const rowsStyle = style === "rows";

  // widest bar in this song (chords on one line) and the panel's own padding
  const [fit, setFit] = useState<{ barW: number; chrome: number } | null>(null);
  const [manual, setManual] = useState<number | null>(loadWidth);
  const [cols, setCols] = useState(4);
  const drag = useRef<{ x: number; w: number } | null>(null);

  useLayoutEffect(() => {
    const list = body.current;
    if (!open || !rowsStyle || !list) return;
    const measure = () => {
      const panel = list.closest(".panel") as HTMLElement | null;
      if (!panel) return;
      let widest = 0;
      list.querySelectorAll<HTMLElement>(".bar__chords").forEach((el) => (widest = Math.max(widest, el.scrollWidth)));
      setFit({ barW: Math.ceil(widest) + 12, chrome: panel.offsetWidth - list.clientWidth });
    };
    measure();
    document.fonts?.ready.then(measure);
  }, [songId, open, rowsStyle, musicKey]);

  // as many bars to a line as fit (up to four), so a narrow panel drops to
  // three or two rather than stacking chords
  useLayoutEffect(() => {
    const list = body.current;
    if (!open || !rowsStyle || !list || !fit) return;
    const update = () => {
      const avail = list.clientWidth - GUTTER - 2;
      setCols(Math.max(1, Math.min(4, Math.floor((avail + GAP) / (fit.barW + GAP)))));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(list);
    return () => ro.disconnect();
  }, [fit, open, rowsStyle]);

  const autoW = fit ? clampW(fit.chrome + GUTTER + 2 + 4 * fit.barW + 3 * GAP) : null;
  const width = rowsStyle ? manual ?? autoW : manual;

  const resizeStart = (e: PointerEvent<HTMLDivElement>) => {
    const panel = e.currentTarget.parentElement as HTMLElement;
    drag.current = { x: e.clientX, w: panel.offsetWidth };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const resizeMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    // the panel sits on the right, so dragging left makes it wider
    setManual(clampW(drag.current.w + drag.current.x - e.clientX));
  };
  const resizeEnd = () => {
    if (!drag.current) return;
    drag.current = null;
    setManual((w) => (saveWidth(w), w));
  };
  const resetWidth = () => {
    setManual(null);
    saveWidth(null);
  };
  const resizeKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowLeft" ? 20 : e.key === "ArrowRight" ? -20 : 0;
    if (step) {
      e.preventDefault();
      const w = clampW((width ?? 300) + step);
      setManual(w);
      saveWidth(w);
    } else if (e.key === "Enter" || e.key === "Escape") resetWidth();
  };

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
      style={width ? ({ "--tabs-w": `${width}px` } as CSSProperties) : undefined}
      edge={
        open && (
          <div
            className="tabs__resize"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize the tabs. Arrow keys change the width; Enter fits it to the song."
            aria-valuenow={width ?? undefined}
            aria-valuemin={MIN_W}
            tabIndex={0}
            title="Drag to resize · double-click to fit the song"
            data-dragging={drag.current ? "" : undefined}
            onPointerDown={resizeStart}
            onPointerMove={resizeMove}
            onPointerUp={resizeEnd}
            onPointerCancel={resizeEnd}
            onDoubleClick={resetWidth}
            onKeyDown={resizeKey}
          />
        )
      }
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
      <ol
        className="tabs__bars"
        ref={body}
        style={rowsStyle && fit ? ({ "--cols": cols, "--bar-w": `${fit.barW}px` } as CSSProperties) : undefined}
      >
        {rows.map((m, i) => (
          <li
            key={i}
            // how far from the current bar: the teleprompter fades by it, up next shows 0–3
            data-off={Math.abs(i - bar) <= 6 ? i - bar : undefined}
            data-rowstart={i % cols === 0 || undefined}
            style={{ ["--d" as string]: Math.min(Math.abs(i - bar), 5) }}
          >
            <button
              type="button"
              className="bar"
              data-now={i === bar || undefined}
              data-matched={matched.has(i) || undefined}
              onClick={() => onSeek(i)}
              aria-label={`Bar ${i + 1}${m.length ? `, ${m.map((c) => chartNameIn(c.root, c.q, musicKey)).join(" then ")}` : ""}`}
            >
              <span className="bar__n">{i + 1}</span>
              <span className="bar__chords">
                {m.length ? (
                  m.map((c, k) => (
                    // the chord that's sounding right now, not the whole bar
                    <span key={k} className="bar__chord" data-now={(i === bar && k === slot) || undefined}>
                      {chartNameIn(c.root, c.q, musicKey)}
                    </span>
                  ))
                ) : (
                  <span className="bar__hold" data-now={i === bar || undefined}>
                    –
                  </span>
                )}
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
