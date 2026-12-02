import { forwardRef, useImperativeHandle, useMemo, useRef } from "react";
import type { Song } from "../songs";
import { tweaks } from "../tweaks";

type Sheet = { kind: "title"; song: number } | { kind: "page" };

export type GalleryHandle = {
  /** Write the current position (song units). Called every frame. */
  render(p: number): void;
  /** Screen-space outline of the active title, for the pick transition. */
  activeShape(): { x: number; y: number }[] | null;
};

const PAD_BEFORE = 44; // plain sheets so neither stack ever runs empty
const PAD_AFTER = 24;

/** Quarter-note tempo mark, drawn so it never falls back to another font. */
function QuarterNote() {
  return (
    <svg className="note" viewBox="0 0 10 22" aria-label="quarter note" role="img">
      <ellipse cx="4.2" cy="18.2" rx="4" ry="2.9" transform="rotate(-22 4.2 18.2)" />
      <rect x="7.1" y="1" width="1.4" height="17" rx="0.6" />
    </svg>
  );
}

type Props = {
  songs: Song[];
  onPick(index: number): void;
  onGo(index: number): void;
};

export const StackGallery = forwardRef<GalleryHandle, Props>(function StackGallery(
  { songs, onPick, onGo },
  ref,
) {
  const { sheets, starts } = useMemo(() => {
    const sheets: Sheet[] = [];
    const starts: number[] = [];
    for (let i = 0; i < PAD_BEFORE; i++) sheets.push({ kind: "page" });
    songs.forEach((s, i) => {
      starts.push(sheets.length);
      sheets.push({ kind: "title", song: i });
      // Sheets in proportion to the song's length (one per ~six bars keeps
      // the stacks light now that there are many songs).
      for (let k = 0; k < Math.round(s.bars / 6); k++) sheets.push({ kind: "page" });
    });
    for (let i = 0; i < PAD_AFTER; i++) sheets.push({ kind: "page" });
    return { sheets, starts };
  }, [songs]);

  const els = useRef<(HTMLDivElement | null)[]>([]);
  const activeTitle = useRef(-1);

  useImperativeHandle(ref, () => ({
    render(p) {
      const n = starts.length;
      const i = Math.min(n - 2, Math.max(0, Math.floor(p)));
      const span = starts[i + 1] - starts[i];
      const s = starts[i] + (p - i) * span;
      const nearest = Math.min(n - 1, Math.max(0, Math.round(p)));
      const { gap: GAP, split: SPLIT, lift: LIFT } = tweaks;
      for (let k = 0; k < sheets.length; k++) {
        const el = els.current[k];
        if (!el) continue;
        const rel = k - s;
        const c = Math.max(-1, Math.min(1, rel));
        const z = -(rel * GAP + SPLIT * c);
        const y = -LIFT * (1 - Math.abs(c)) ** 2;
        el.style.transform = `translate3d(0, ${y.toFixed(2)}px, ${z.toFixed(2)}px)`;
      }
      if (activeTitle.current !== nearest) {
        const prev = els.current[starts[activeTitle.current]];
        prev?.removeAttribute("data-active");
        els.current[starts[nearest]]?.setAttribute("data-active", "");
        activeTitle.current = nearest;
      }
    },
    activeShape() {
      const el = els.current[starts[activeTitle.current]];
      if (!el) return null;
      return [...el.querySelectorAll(".corner")].map((c) => {
        const r = c.getBoundingClientRect();
        return { x: r.left, y: r.top };
      });
    },
  }));

  return (
    <div className="stack-stage" aria-hidden="false">
      <div className="stack-scene">
        {sheets.map((sh, k) =>
          sh.kind === "title" ? (
            <div
              key={k}
              ref={(el) => (els.current[k] = el)}
              className="sheet sheet--title"
              data-hand-target
              data-song={sh.song}
              role="button"
              tabIndex={-1}
              aria-label={`Learn ${songs[sh.song].title}`}
              onClick={() =>
                activeTitle.current === sh.song ? onPick(sh.song) : onGo(sh.song)
              }
            >
              <span className="sheet__title">{songs[sh.song].title}</span>
              <span className="sheet__credits">
                <span>OPB. {songs[sh.song].original}</span>
                <span>Arr. {songs[sh.song].arranger}</span>
              </span>
              <span className="sheet__tempo">
                <QuarterNote /> = {songs[sh.song].bpm}
              </span>
              <span className="sheet__staff" aria-hidden="true" />
              <span className="sheet__foot">{songs[sh.song].bars} bars</span>
              {/* corner markers: their screen positions trace the slanted sheet */}
              <i className="corner corner--tl" />
              <i className="corner corner--tr" />
              <i className="corner corner--br" />
              <i className="corner corner--bl" />
            </div>
          ) : (
            <div key={k} ref={(el) => (els.current[k] = el)} className="sheet" />
          ),
        )}
      </div>
    </div>
  );
});
