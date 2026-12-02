import { forwardRef, useImperativeHandle, useRef } from "react";
import { concertOf, type Song } from "../songs";
export type GalleryHandle = {
  /** Write the current position (song units). Called every frame. */
  render(p: number): void;
  /** Screen-space outline of the selected song's cover, for the pick transition. */
  activeShape(): { x: number; y: number }[] | null;
};
import { tweaks } from "../tweaks";

export const LIST_ITEM_H = 92;

type Props = {
  songs: Song[];
  onPick(index: number): void;
  onGo(index: number): void;
};

/** The Spotify-style list: a column that slides under a fixed reading line. */
export const ListGallery = forwardRef<GalleryHandle, Props>(function ListGallery(
  { songs, onPick, onGo },
  ref,
) {
  const track = useRef<HTMLOListElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const active = useRef(-1);

  useImperativeHandle(ref, () => ({
    render(p) {
      const fish = tweaks.fisheye;
      const fade = { off: 0, soft: 0.2, strong: 0.42 }[tweaks.fade];
      items.current.forEach((el, i) => {
        if (!el) return;
        const d = i - p;
        const ad = Math.abs(d);
        let x = 0;
        let y = d * LIST_ITEM_H;
        let rot = 0;
        let scale = 1 - Math.min(ad, 1.5) * 0.06;
        if (fish) {
          // Rows ride a circle bowing toward the viewer: the middle row sits
          // furthest out and largest, outer rows curl back and compress.
          const theta = Math.max(-1.25, Math.min(1.25, d * 0.42));
          const R = LIST_ITEM_H / 0.42;
          y = R * Math.sin(theta);
          x = 0.55 * R * (Math.cos(theta) - 1) + 36 * (1 - Math.min(ad, 1)) + 18;
          rot = theta * 0.13;
          scale = 0.8 + 0.24 * Math.cos(theta);
        }
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(3)}rad) scale(${scale.toFixed(3)})`;
        el.style.opacity = String(Math.max(fade ? 0.14 : 1, 1 - ad * fade).toFixed(3));
      });
      const n = Math.min(songs.length - 1, Math.max(0, Math.round(p)));
      if (n !== active.current) {
        items.current[active.current]?.removeAttribute("data-active");
        items.current[n]?.setAttribute("data-active", "");
        active.current = n;
      }
    },
    activeShape() {
      const el = items.current[active.current]?.querySelector(".list-item__cover");
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return [
        { x: r.left, y: r.top },
        { x: r.right, y: r.top },
        { x: r.right, y: r.bottom },
        { x: r.left, y: r.bottom },
      ];
    },
  }));

  return (
    <div className="list-stage">
      <ol className="list-track" ref={track} aria-label="Songs">
        {songs.map((s, i) => (
          <li key={s.id} ref={(el) => (items.current[i] = el)} className="list-item">
            <button
              type="button"
              data-hand-target
              data-song={i}
              className="list-item__button"
              onClick={() => (active.current === i ? onPick(i) : onGo(i))}
            >
              <span className="list-item__cover" aria-hidden="true">
                <img src="brand/panda.jpg" alt="" width={72} height={72} />
              </span>
              <span className="list-item__text">
                <span className="list-item__title">{s.title}</span>
                <span className="list-item__sub">
                  {s.note ? `${s.note} · ` : ""}
                  {concertOf(s).tag} · {s.original} · arr. {s.arranger}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
});
