import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { Pt } from "../vision/tracker";
import type { HandPointer } from "../vision/hand";

export type OverlayHandle = {
  draw(face: Pt[] | null, hand: Pt[] | null, ptr: HandPointer, dt: number): void;
};

const EAR = "M17 31C29 9 69 3 87 20C101 34 96 65 78 81C60 96 27 94 12 77C0 61 5 43 17 31Z";
const NOSE = "M13 24C28 9 72 9 87 24C97 33 70 68 54 80C51 82 49 82 46 80C30 68 3 33 13 24Z";

/** Smooths a value toward its target at a frame-rate independent rate. */
const approach = (from: number, to: number, rate: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-rate * dt));

/**
 * Panda ears and nose on the visitor's face, plus the pinching fingertips
 * and a pinch cursor. Everything is written straight to the DOM per frame.
 */
export const Overlay = forwardRef<OverlayHandle>(function Overlay(_, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const earL = useRef<SVGGElement>(null);
  const earR = useRef<SVGGElement>(null);
  const nose = useRef<SVGGElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const face = useRef({ seen: 0, x: 0, y: 0, w: 0, roll: 0, show: 0, init: false });

  useEffect(() => {
    const c = canvas.current!;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = innerWidth * dpr;
      c.height = innerHeight * dpr;
      c.getContext("2d")!.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, []);

  useImperativeHandle(ref, () => ({
    draw(lm, hand, ptr, dt) {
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

      // ---- hand: thumb + index tips (the two that pinch) and the cursor --
      const ctx = canvas.current?.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, innerWidth, innerHeight);
        if (hand) {
          ctx.fillStyle = "#e4d3fb";
          ctx.strokeStyle = "rgba(20,17,24,0.55)";
          ctx.lineWidth = 1.5;
          for (const i of [4, 8]) {
            ctx.beginPath();
            ctx.arc(hand[i].x, hand[i].y, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
      }
      const cur = cursor.current;
      if (cur) {
        cur.style.opacity = ptr.present ? "1" : "0";
        cur.style.transform = `translate3d(${ptr.x.toFixed(1)}px, ${ptr.y.toFixed(1)}px, 0)`;
        cur.toggleAttribute("data-down", ptr.down);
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
      <canvas ref={canvas} className="overlay__hand" />
      <div ref={cursor} className="hand-cursor">
        <span />
      </div>
    </div>
  );
});
