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
  { hand: "V", title: "Swipe two fingers", body: "Raise two fingers and swipe up or down to move one song. Curl them before swiping again, like lifting off a phone. Or pinch the arrows." },
];

/**
 * Shown once the camera is on: how to get around with your hands. You
 * continue by pinching the button, so everyone tries the click once.
 */
export function Tutorial({ video, onDone }: Props) {
  const overlay = useRef<OverlayHandle>(null);
  const [handSeen, setHandSeen] = useState(false);

  useEffect(() => {
    let latest: Frame | null = null;
    let consumed: Frame | null = null;
    const stop = video ? track(video, (f) => (latest = f)) : () => {};
    const pointer = createHandPointer();
    let hovered: Element | null = null;
    let seen = false;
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
      const target = ptr.present ? document.elementFromPoint(ptr.x, ptr.y)?.closest("[data-hand-target]") ?? null : null;
      if (target !== hovered) {
        hovered?.removeAttribute("data-hover");
        target?.setAttribute("data-hover", "");
        hovered = target;
      }
      if (ptr.pressed) {
        ptr.pressed = false;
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
          {STEPS.map((s) => (
            <li key={s.title}>
              <span className="glyph tutorial__glyph" aria-hidden="true">
                <img src={src(s.hand)} alt="" draggable={false} />
              </span>
              <h2>{s.title}</h2>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
        <button type="button" className="btn btn--primary tutorial__go" data-hand-target onClick={onDone}>
          Pinch here to start
        </button>
        <p className="tutorial__status" aria-live="polite">
          {video ? (handSeen ? "Got your hand. Move the ring onto the button and pinch." : "Raise a hand so the camera can see it.") : "No camera: click the button to continue."}
        </p>
      </div>
      <Overlay ref={overlay} />
    </main>
  );
}
