import { useEffect, useRef, useState } from "react";
import { SONGS, concertOf } from "../songs";
import { createScroller } from "../scroller";
import { ListGallery, LIST_ITEM_H, type GalleryHandle } from "../components/ListGallery";
import { Overlay, type OverlayHandle } from "../components/Overlay";
import { createHandPointer } from "../vision/hand";
import { track, type Frame } from "../vision/tracker";
import { heartWatcher, rainPandas } from "../easter";
import { subscribe, tweaks } from "../tweaks";

type Props = {
  video: HTMLVideoElement | null;
  onPick(songIndex: number | null): void;
};

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Picker({ video, onPick }: Props) {
  const scroller = useRef(createScroller(SONGS.length, reduced)).current;
  const galleryRef = useRef<GalleryHandle>(null);
  const overlay = useRef<OverlayHandle>(null);
  const [active, setActive] = useState(0);
  const [handSeen, setHandSeen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [showHint, setShowHint] = useState(tweaks.hint);
  const [scratch, setScratch] = useState(tweaks.scratch);
  useEffect(() => subscribe(() => (setShowHint(tweaks.hint), setScratch(tweaks.scratch))), []);
  const leavingRef = useRef(false);

  const pick = (i: number | null) => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setLeaving(true);
    const shape = i === null ? null : galleryRef.current?.activeShape();
    const wash = document.createElement("div");
    wash.className = "pick-wash";
    document.body.appendChild(wash);
    // Grow from the picked song's cover to the full screen.
    const cx = innerWidth / 2;
    const cy = innerHeight / 2;
    const pts = shape ?? [
      { x: cx, y: cy },
      { x: cx, y: cy },
      { x: cx, y: cy },
      { x: cx, y: cy },
    ];
    const poly = (q: { x: number; y: number }[]) =>
      `polygon(${q.map((p) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(", ")})`;
    const full = [
      { x: 0, y: 0 },
      { x: innerWidth, y: 0 },
      { x: innerWidth, y: innerHeight },
      { x: 0, y: innerHeight },
    ];
    const anim = wash.animate([{ clipPath: poly(pts) }, { clipPath: poly(full) }], {
      duration: reduced() ? 1 : 560,
      easing: "cubic-bezier(0.16, 1, 0.3, 1)",
      fill: "forwards",
    });
    anim.finished.then(() => {
      onPick(i);
      wash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 360, easing: "ease-out", fill: "forwards" })
        .finished.then(() => wash.remove());
    });
  };

  // Keyboard + wheel
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest(".tweaks")) return;
      if (e.target instanceof HTMLElement && e.target.closest(".scratch, .song-nav, .list-item__button")) {
        if (e.key === "Enter" || e.key === " ") return;
      }
      if (e.key === "ArrowRight" || e.key === "ArrowDown") (scroller.step(1), e.preventDefault());
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") (scroller.step(-1), e.preventDefault());
      else if (e.key === "Enter") pick(scroller.index);
    };
    const wheel = (e: WheelEvent) => {
      if (e.target instanceof Element && e.target.closest(".tweaks")) return;
      const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      scroller.wheel(d / 320);
    };
    addEventListener("keydown", key);
    addEventListener("wheel", wheel, { passive: true });
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("wheel", wheel);
    };
  }, []);

  // Frame loop: hand pointer → scroller → list transforms.
  useEffect(() => {
    const pointer = createHandPointer();
    let latest: Frame | null = null;
    let consumed: Frame | null = null;
    const stop = video ? track(video, (f) => (latest = f)) : () => {};

    let grab: { y: number } | null = null;
    let hovered: Element | null = null;
    let last = performance.now();
    let raf = 0;
    let shownIndex = -1;
    let seen = false;

    // Mouse / touch drag shares the hand's grab model.
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest("button, a, input, .tweaks")) return;
      grab = { y: e.clientY };
      scroller.grab();
    };
    const move = (e: PointerEvent) => {
      if (grab) scroller.drag(-(e.clientY - grab.y) / LIST_ITEM_H);
    };
    const up = () => {
      if (grab) (scroller.release(), (grab = null));
    };
    addEventListener("pointerdown", down);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);

    const heart = heartWatcher();
    let rain: { stop(): void } | null = null;
    const onHeart = (e: "start" | "end" | null) => {
      if (e === "start") rain ??= rainPandas();
      if (e === "end") (rain?.stop(), (rain = null));
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.25);
      last = now;
      const frame: Frame | null = latest;
      if (frame && frame !== consumed) {
        onHeart(heart(frame.hands, frame.t));
      }
      if (frame !== consumed || !frame) pointer.frame(frame?.hand ?? null, frame?.t ?? now);
      consumed = frame;
      const ptr = pointer.tick(dt);

      if (ptr.present && !seen) ((seen = true), setHandSeen(true));
      if (ptr.present && !leavingRef.current) {
        const under = document.elementFromPoint(ptr.x, ptr.y);
        const target = under?.closest("[data-hand-target]") ?? null;
        if (target !== hovered) {
          hovered?.removeAttribute("data-hover");
          target?.setAttribute("data-hover", "");
          hovered = target;
        }
        // Pinky up / down (read by the hand tracker) moves one song.
        if (ptr.swipe) {
          scroller.step(ptr.swipe);
          ptr.swipe = 0;
        }
        // Pinch thumb and index together to click what the cursor is on.
        if (ptr.pressed) {
          ptr.pressed = false;
          const hit = document.elementFromPoint(ptr.pressAt.x, ptr.pressAt.y)?.closest("[data-hand-target]");
          if (hit instanceof HTMLElement) {
            const song = hit.dataset.song;
            if (song !== undefined) pick(Number(song));
            else hit.click();
          }
        }
      } else {
        if (hovered) {
          hovered.removeAttribute("data-hover");
          hovered = null;
        }
      }

      const p = scroller.tick(dt);
      galleryRef.current?.render(p);
      const idx = scroller.index;
      if (idx !== shownIndex) ((shownIndex = idx), setActive(idx));
      overlay.current?.draw(frame?.face ?? null, ptr, dt);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      stop();
      rain?.stop();
      cancelAnimationFrame(raf);
      removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, [video]);

  // the concert label follows the song you're on
  const season = concertOf(SONGS[active]);

  const [hintLong, hintShort] = !video
    ? ["Drag, scroll or use the arrow keys to browse · Click a song to pick it", "Drag to browse, tap to pick"]
    : handSeen
      ? ["Pinch a song to pick it · Pinky up or down to move (hold to keep going)", "Pinch to pick · pinky up or down to move"]
      : ["Raise a hand and point to browse", "Raise a hand to browse"];

  return (
    <main className="picker picker--list" data-leaving={leaving || undefined}>
      <header className="picker__head">
        <h1>Pick a Sensasians song!</h1>
        <button type="button" className="scratch" data-hand-target onClick={() => pick(null)}>
          {scratch === "underline" ? "(or, start from scratch)" : "Or start from scratch"}
        </button>
        <p className="picker__concert">
          {season.term} · {season.name}
        </p>
      </header>

      <section className="concert" aria-label="Concert">
        <p className="concert__term">{season.term}</p>
        <p className="concert__name">{season.name}</p>
      </section>

      <ListGallery ref={galleryRef} songs={SONGS} onPick={pick} onGo={(i) => scroller.go(i)} />

      {showHint && (
        <p className="hint" aria-live="polite">
          <span className="hint__long">{hintLong}</span>
          <span className="hint__short">{hintShort}</span>
        </p>
      )}

      <div className="song-nav song-nav--list" role="group" aria-label="Move through the songs">
        <button type="button" data-hand-target aria-label="Previous song" disabled={active === 0} onClick={() => scroller.step(-1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 15l6-6 6 6" />
          </svg>
        </button>
        <button type="button" data-hand-target aria-label="Next song" disabled={active === SONGS.length - 1} onClick={() => scroller.step(1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </div>

      <p className="sr-only" aria-live="polite">
        {SONGS[active].title}, {active + 1} of {SONGS.length}
      </p>
      <Overlay ref={overlay} />
    </main>
  );
}
