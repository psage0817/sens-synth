import { forwardRef, useImperativeHandle, useRef } from "react";
import type { Pt } from "../vision/tracker";
import type { HandPointer } from "../vision/hand";

export type OverlayHandle = {
  draw(face: Pt[] | null, ptr: HandPointer, dt: number): void;
};

const EAR = "M17 31C29 9 69 3 87 20C101 34 96 65 78 81C60 96 27 94 12 77C0 61 5 43 17 31Z";
const RING = 2 * Math.PI * 17;
const NOSE = "M13 24C28 9 72 9 87 24C97 33 70 68 54 80C51 82 49 82 46 80C30 68 3 33 13 24Z";

/** Smooths a value toward its target at a frame-rate independent rate. */
const approach = (from: number, to: number, rate: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-rate * dt));

/**
 * Panda ears and nose on the visitor's face, plus the fingertip cursor. Everything is written straight to the DOM per frame.
 */
export const Overlay = forwardRef<OverlayHandle>(function Overlay(_, ref) {
  const ring = useRef<SVGCircleElement>(null);
  const earL = useRef<SVGGElement>(null);
  const earR = useRef<SVGGElement>(null);
  const nose = useRef<SVGGElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const face = useRef({ seen: 0, x: 0, y: 0, w: 0, roll: 0, show: 0, init: false });

  useImperativeHandle(ref, () => ({
    draw(lm, ptr, dt) {
      // ---- face: ears + nose -------------------------------------------
      const f = face.current;
      if (lm) {
        const top = lm[10];
        const chin = lm[152];
        const a = lm[234];
        const b = lm[454];
        const w = Math.hypot(a.x - b.x, a.y - b.y);
        const roll = Math.atan2(top.y - chin.y, top.x - chin.x) + Math.PI / 2;
        if (!f.init) Object.assign(f, { x: lm[4].x, y: lm[4].y, w, roll, init: true });
        f.x = approach(f.x, lm[4].x, 28, dt);
        f.y = approach(f.y, lm[4].y, 28, dt);
        f.w = approach(f.w, w, 14, dt);
        f.roll = approach(f.roll, roll, 18, dt);
        f.seen = performance.now();
      }
      const visible = performance.now() - f.seen < 350 && f.init;
      // Ears pop in with a little overshoot the first moment a face lands.
      f.show = approach(f.show, visible ? 1 : 0, visible ? 9 : 14, dt);
      const t1 = f.show - 1;
      const pop = visible ? 1 + 2.4 * t1 ** 3 + 1.4 * t1 ** 2 : f.show; // back-out
      const s = f.show < 0.01 ? 0 : Math.max(0, pop);

      if (lm) {
        const top = lm[10];
        const ux = Math.sin(f.roll);
        const uy = -Math.cos(f.roll);
        const rx = Math.cos(f.roll);
        const ry = Math.sin(f.roll);
        const earSize = f.w * 0.36;
        const lift = f.w * 0.34; // onto the crown, clipped by the frame if cropped
        const spread = f.w * 0.44;
        const place = (g: SVGGElement | null, side: number) => {
          if (!g) return;
          const cx = top.x + ux * lift + rx * spread * side;
          const cy = top.y + uy * lift + ry * spread * side;
          const deg = (f.roll * 180) / Math.PI + side * 28;
          g.setAttribute(
            "transform",
            `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${((earSize / 100) * s).toFixed(3)}) translate(-50 -50)`,
          );
        };
        place(earL.current, -1);
        place(earR.current, 1);
        const ns = f.w * 0.18;
        nose.current?.setAttribute(
          "transform",
          `translate(${f.x.toFixed(1)} ${(f.y - ns * 0.12).toFixed(1)}) rotate(${((f.roll * 180) / Math.PI).toFixed(1)}) scale(${((ns / 100) * s).toFixed(3)}) translate(-50 -45)`,
        );
      } else if (s === 0) {
        for (const g of [earL.current, earR.current, nose.current]) g?.setAttribute("transform", "scale(0)");
      }

      // ---- cursor at the index fingertip, with a hold-to-press ring ------
      const cur = cursor.current;
      if (cur) {
        cur.style.opacity = ptr.present ? "1" : "0";
        cur.style.transform = `translate3d(${ptr.x.toFixed(1)}px, ${ptr.y.toFixed(1)}px, 0)`;
        cur.toggleAttribute("data-pointing", ptr.pointing);
        cur.toggleAttribute("data-scrolling", ptr.twoUp);
        cur.toggleAttribute("data-ready", ptr.dwell > 0.05);
        cur.toggleAttribute("data-down", ptr.pressing);
        ring.current?.setAttribute("stroke-dashoffset", String((RING * (1 - ptr.dwell)).toFixed(2)));
      }
    },
  }));

  return (
    <div className="overlay" aria-hidden="true">
      <svg className="overlay__panda" width="100%" height="100%">
        <g ref={earL} transform="scale(0)">
          <path d={EAR} />
        </g>
        <g ref={earR} transform="scale(0)">
          <path d={EAR} />
        </g>
        <g ref={nose} transform="scale(0)">
          <path d={NOSE} />
        </g>
      </svg>
      <div ref={cursor} className="hand-cursor">
        <svg viewBox="0 0 44 44">
          <circle className="hand-cursor__base" cx="22" cy="22" r="17" />
          <circle ref={ring} className="hand-cursor__ring" cx="22" cy="22" r="17" strokeDasharray={RING} strokeDashoffset={RING} />
          <circle className="hand-cursor__dot" cx="22" cy="22" r="5" />
        </svg>
      </div>
    </div>
  );
});
