import { useEffect, useRef, useState } from "react";
import { Overlay, type OverlayHandle } from "../components/Overlay";
import { createHandPointer } from "../vision/hand";
import { track, type Frame } from "../vision/tracker";

type Props = {
  video: HTMLVideoElement | null;
  onDone(): void;
};

const src = (name: string) => `${import.meta.env.BASE_URL}hands/${name}.svg`;

const STEPS = [
  { hand: "D", title: "Move", body: "Your hand moves the ring on screen." },
  { hand: "F", title: "Pinch to click", body: "Touch your thumb and index finger together over a song or button." },
  { hand: "I", title: "Pinky up or down", body: "Pinky up moves up the list, pinky down moves down. Hold it to keep going, or pinch the arrows." },
];

/** What to try next. The pinky step is the one people miss: it isn't a pinch. */
function status(done: boolean[]) {
  if (!done[0]) return "Got your hand. Move it around to move the ring.";
  if (!done[1]) return "Now pinch: touch your thumb and index finger together.";
  if (!done[2]) return "Last one: curl your fingers and point your pinky up or down.";
  return "All done! Move the ring onto the button and pinch to start.";
}

/**
 * Shown once the camera is on: how to get around with your hands. You
 * continue by pinching the button, so everyone tries the click once.
 */
export function Tutorial({ video, onDone }: Props) {
  const overlay = useRef<OverlayHandle>(null);
  const [handSeen, setHandSeen] = useState(false);
  // each step ticks itself off the first time you do it
  const [done, setDone] = useState<boolean[]>([false, false, false]);

  useEffect(() => {
    let latest: Frame | null = null;
    let consumed: Frame | null = null;
    const stop = video ? track(video, (f) => (latest = f)) : () => {};
    const pointer = createHandPointer();
    let hovered: Element | null = null;
    let seen = false;
    let travelled = 0;
    let lastPt: { x: number; y: number } | null = null;
    const ticked = [false, false, false];
    const tick = (i: number) => {
      if (ticked[i]) return;
      ticked[i] = true;
      setDone([...ticked]);
    };
    let last = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.25);
      last = now;
      const f: Frame | null = latest;
      if (f !== consumed || !f) pointer.frame(f?.hand ?? null, f?.t ?? now);
      consumed = f;
      const ptr = pointer.tick(dt);
      if (ptr.present && !seen) ((seen = true), setHandSeen(true));
      if (ptr.present) {
        if (lastPt) travelled += Math.hypot(ptr.x - lastPt.x, ptr.y - lastPt.y);
        lastPt = { x: ptr.x, y: ptr.y };
        if (travelled > 220) tick(0);
      }
      if (ptr.swipe) {
        ptr.swipe = 0;
        tick(2);
      }
      const target = ptr.present ? document.elementFromPoint(ptr.x, ptr.y)?.closest("[data-hand-target]") ?? null : null;
      if (target !== hovered) {
        hovered?.removeAttribute("data-hover");
        target?.setAttribute("data-hover", "");
        hovered = target;
      }
      if (ptr.pressed) {
        ptr.pressed = false;
        tick(1);
        const hit = document.elementFromPoint(ptr.pressAt.x, ptr.pressAt.y)?.closest("[data-hand-target]");
        if (hit instanceof HTMLElement) hit.click();
      }
      // no panda face yet: the ears and nose pop in on the song list
      overlay.current?.draw(null, ptr, dt);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      stop();
      cancelAnimationFrame(raf);
    };
  }, [video]);

  return (
    <main className="tutorial" aria-labelledby="tutorial-title">
      <div className="tutorial__inner">
        <h1 id="tutorial-title">How to pick a song</h1>
        <p className="tutorial__lede">Pinch the button below to start.</p>
        <ol className="tutorial__steps">
          {STEPS.map((s, i) => (
            <li key={s.title} data-done={done[i] || undefined} data-next={i === done.indexOf(false) || undefined}>
              <span className="glyph tutorial__glyph" aria-hidden="true">
                <img src={src(s.hand)} alt="" draggable={false} />
              </span>
              <span className="tutorial__text">
                <h2>{s.title}</h2>
                <p>{s.body}</p>
              </span>
              <span className="tutorial__check" aria-label={done[i] ? "Done" : "Not tried yet"}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M7.5 12.5l3 3 6-6.5" />
                </svg>
              </span>
            </li>
          ))}
        </ol>
        <button type="button" className="btn btn--primary tutorial__go" data-hand-target onClick={onDone}>
          Pinch here to start
        </button>
        <p className="tutorial__status" aria-live="polite">
          {!video
            ? "No camera: click the button to continue."
            : !handSeen
              ? "Raise a hand so the camera can see it."
              : status(done)}
        </p>
      </div>
      <Overlay ref={overlay} />
    </main>
  );
}
