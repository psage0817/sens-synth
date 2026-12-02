import { useEffect, useRef, useState } from "react";
import { SEASONS, SONGS } from "../songs";
import { createScroller } from "../scroller";
import { StackGallery, type GalleryHandle } from "../components/StackGallery";
import { ListGallery, LIST_ITEM_H } from "../components/ListGallery";
import { Overlay, type OverlayHandle } from "../components/Overlay";
import { createHandPointer } from "../vision/hand";
import { track, type Frame } from "../vision/tracker";
import { rainPandas, heartWatcher } from "../easter";
import { subscribe, tweaks } from "../tweaks";

export type GalleryKind = "stacks" | "list";

type Props = {
  video: HTMLVideoElement | null;
  gallery: GalleryKind;
  onGallery(g: GalleryKind): void;
  onPick(songIndex: number | null): void;
};

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
// Screen direction the stacks run along (toward the far, upcoming stack).
const STACK_AXIS = { x: Math.cos(-0.52), y: Math.sin(-0.52) };
const PX_PER_SONG = 190;
const SIDEBAR_ITEM_H = 56;
// Hand movement covers more distance than a fingertip on glass; scale it so
// a comfortable movement moves a song or two, not the whole set.
const SCROLL_GAIN = 0.75;

export function Picker({ video, gallery, onGallery, onPick }: Props) {
  const scroller = useRef(createScroller(SONGS.length, reduced)).current;
  const galleryRef = useRef<GalleryHandle>(null);
  const overlay = useRef<OverlayHandle>(null);
  const [active, setActive] = useState(0);
  const [handSeen, setHandSeen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [showHint, setShowHint] = useState(tweaks.hint);
  useEffect(() => subscribe(() => setShowHint(tweaks.hint)), []);
  const leavingRef = useRef(false);

  const pick = (i: number | null) => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setLeaving(true);
    const shape = i === null ? null : galleryRef.current?.activeShape();
    const wash = document.createElement("div");
    wash.className = "pick-wash";
    document.body.appendChild(wash);
    // Grow from the sheet's own slanted outline to the full screen.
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

  // Keep the active title in view where the list scrolls sideways (phones).
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".sidebar [aria-current]");
    const row = el?.closest("ol");
    if (el && row && row.scrollWidth > row.clientWidth) {
      row.scrollTo({ left: el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2, behavior: reduced() ? "auto" : "smooth" });
    } else if (el && row && row.scrollHeight > row.clientHeight) {
      row.scrollTo({ top: el.offsetTop - (row.clientHeight - el.offsetHeight) / 2, behavior: reduced() ? "auto" : "smooth" });
    }
  }, [active]);

  // Keyboard + wheel
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest(".tweaks")) return;
      if (e.target instanceof HTMLElement && e.target.closest(".sidebar, .gallery-switch, .scratch")) {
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

  // Frame loop: hand pointer → scroller → gallery transforms.
  useEffect(() => {
    const pointer = createHandPointer();
    let latest: Frame | null = null;
    let consumed: Frame | null = null;
    const stop = video ? track(video, (f) => (latest = f)) : () => {};

    let grab: { x: number; y: number; axis: "stack" | "column" | "sidebar" } | null = null;
    let hovered: Element | null = null;
    let last = performance.now();
    let raf = 0;
    let shownIndex = -1;
    let seen = false;

    const axisFor = (el: Element | null): "stack" | "column" | "sidebar" =>
      el?.closest(".sidebar") ? "sidebar" : document.querySelector(".list-stage") ? "column" : "stack";
    const offsetFor = (dx: number, dy: number, axis: string) =>
      axis === "stack"
        ? -(dx * STACK_AXIS.x + dy * STACK_AXIS.y) / PX_PER_SONG
        : -dy / (axis === "sidebar" ? SIDEBAR_ITEM_H : LIST_ITEM_H);

    // Mouse / touch drag shares the hand's grab model.
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest("button, a, input, .sheet--title, .tweaks")) return;
      grab = { x: e.clientX, y: e.clientY, axis: axisFor(e.target as Element) };
      scroller.grab();
    };
    const move = (e: PointerEvent) => {
      if (grab && e.pointerType !== "hand") scroller.drag(offsetFor(e.clientX - grab.x, e.clientY - grab.y, grab.axis));
    };
    const up = () => {
      if (grab) (scroller.release(), (grab = null));
    };
    addEventListener("pointerdown", down);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);

    const heart = heartWatcher();
    let lastPt = { x: 0, y: 0 };
    let vel = { x: 0, y: 0 };
    let tracking = false;
    let swipe: { x: number; y: number; axis: "stack" | "column" | "sidebar" } | null = null;
    // Where pointing scrolls: the song list column, the sidebar, or (stacks) open space.
    const scrollAxis = (under: Element | null, x: number): "stack" | "column" | "sidebar" | null => {
      if (under?.closest(".sidebar")) return "sidebar";
      const list = document.querySelector(".list-stage");
      if (list) return x < list.getBoundingClientRect().right + 140 ? "column" : null;
      if (under?.closest("[data-hand-target]:not(.sheet--title), .tweaks, .concert")) return null;
      return "stack";
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.25);
      last = now;
      const frame: Frame | null = latest;
      if (frame && frame !== consumed && heart(frame.hands, frame.t)) rainPandas();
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
        // Two fingers up scrolls, like two-finger scrolling on a trackpad:
        // the list moves with the fingers, and glides on when they come down.
        // One finger only aims and taps; it never moves the list.
        if (!tracking) {
          lastPt = { x: ptr.x, y: ptr.y };
          tracking = true;
        }
        const k = 1 - Math.exp(-dt * 16);
        vel.x += ((ptr.x - lastPt.x) / Math.max(dt, 1 / 240) - vel.x) * k;
        vel.y += ((ptr.y - lastPt.y) / Math.max(dt, 1 / 240) - vel.y) * k;
        lastPt = { x: ptr.x, y: ptr.y };
        const canScroll = ptr.twoUp && !ptr.pressing && ptr.age > 500;
        const axis = swipe?.axis ?? (canScroll ? scrollAxis(under, ptr.x) : null);
        const songsPerSec = !axis
          ? 0
          : axis === "stack"
            ? -(vel.x * STACK_AXIS.x + vel.y * STACK_AXIS.y) / PX_PER_SONG
            : -vel.y / (axis === "sidebar" ? SIDEBAR_ITEM_H : LIST_ITEM_H);
        if (canScroll && axis) {
          if (!swipe) {
            swipe = { x: ptr.x, y: ptr.y, axis };
            scroller.grab();
          } else {
            scroller.drag(offsetFor(ptr.x - swipe.x, ptr.y - swipe.y, swipe.axis) * SCROLL_GAIN);
          }
        } else if (swipe) {
          // fingers came down: keep the motion going, then settle on a song
          scroller.fling(songsPerSec * SCROLL_GAIN);
          swipe = null;
        }
        // Pinch thumb and index together to click what the cursor is on.
        if (ptr.pressed) {
          ptr.pressed = false;
          if (swipe) (scroller.release(), (swipe = null));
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
        if (swipe && !ptr.present) (scroller.release(), (swipe = null));
        vel = { x: 0, y: 0 };
        tracking = false;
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
      cancelAnimationFrame(raf);
      removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, [video, gallery]);

  // the concert label follows the song you're on
  const season = SEASONS[SONGS[active].season];

  const [hintLong, hintShort] = !video
    ? ["Drag, scroll or use the arrow keys to browse · Click a song to pick it", "Drag to browse, tap to pick"]
    : handSeen
      ? ["Pinch thumb and finger on a song to pick it · Two fingers up to scroll", "Pinch to pick · two fingers to scroll"]
      : ["Raise a hand and point to browse", "Raise a hand to browse"];

  return (
    <main className={`picker picker--${gallery}`} data-leaving={leaving || undefined}>
      <header className="picker__head">
        <h1>Pick a Sensasians song!</h1>
        <button type="button" className="scratch" data-hand-target onClick={() => pick(null)}>
          (or, start from scratch)
        </button>
        <p className="picker__concert">
          {season.term} · {season.name}
        </p>
      </header>

      <section className="concert" aria-label="Concert">
        <p className="concert__term">{season.term}</p>
        <p className="concert__name">{season.name}</p>
      </section>

      {gallery === "stacks" ? (
        <>
          <nav className="sidebar" aria-label="Songs">
            <ol>
              {SONGS.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    data-hand-target
                    data-song={i}
                    aria-current={i === active ? "true" : undefined}
                    onClick={() => (i === active ? pick(i) : scroller.go(i))}
                  >
                    {s.title}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <StackGallery ref={galleryRef} songs={SONGS} onPick={pick} onGo={(i) => scroller.go(i)} />
        </>
      ) : (
        <ListGallery ref={galleryRef} songs={SONGS} onPick={pick} onGo={(i) => scroller.go(i)} />
      )}

      {showHint && (
        <p className="hint" aria-live="polite">
          <span className="hint__long">{hintLong}</span>
          <span className="hint__short">{hintShort}</span>
        </p>
      )}

      <div className="gallery-switch" role="group" aria-label="Gallery style">
        {(["stacks", "list"] as const).map((g) => (
          <button
            key={g}
            type="button"
            data-hand-target
            aria-pressed={gallery === g}
            onClick={() => onGallery(g)}
          >
            {g === "stacks" ? "Stacks" : "List"}
          </button>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">
        {SONGS[active].title}, {active + 1} of {SONGS.length}
      </p>
      <Overlay ref={overlay} />
    </main>
  );
}
