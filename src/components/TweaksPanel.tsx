import { useEffect, useState, type ReactNode } from "react";
import { DEFAULTS, PREVIEW, setTweaks, subscribe, tweaks } from "../tweaks";

type Props = {
  screen: "gate" | "tutorial" | "picker" | "next";
  onScreen(s: "gate" | "tutorial" | "picker" | "next"): void;
};

function Segmented<T extends string>(props: {
  label: string;
  value: T;
  options: [T, string][];
  onChange(v: T): void;
}) {
  return (
    <div className="tw-row">
      <span className="tw-label">{props.label}</span>
      <div className="tw-seg" role="group" aria-label={props.label}>
        {props.options.map(([v, text]) => (
          <button key={v} type="button" aria-pressed={props.value === v} onClick={() => props.onChange(v)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="tw-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export function TweaksPanel({ screen, onScreen }: Props) {
  const [open, setOpen] = useState(() => innerWidth > 900);
  const [, force] = useState(0);
  useEffect(() => subscribe(() => force((n) => n + 1)), []);

  return (
    <aside className="tweaks" data-open={open || undefined} aria-label="Design options">
      <button type="button" className="tweaks__toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M3 6h9M15 6h2M3 14h2M8 14h9" />
          <circle cx="13.5" cy="6" r="1.8" />
          <circle cx="6.5" cy="14" r="1.8" />
        </svg>
        {open ? "Hide options" : "Options"}
      </button>
      {open && (
        <div className="tweaks__body">
          <Section title="Screen">
            <Segmented
              label="Show"
              value={screen}
              options={[
                ["gate", "Camera"],
                ["tutorial", "How-to"],
                ["picker", "Picker"],
                ["next", "Synth"],
              ]}
              onChange={onScreen}
            />
            <Segmented
              label="Background"
              value={tweaks.backdrop}
              options={[
                ["camera", "Camera stand-in"],
                ["lilac", "Lilac"],
              ]}
              onChange={(backdrop) => setTweaks({ backdrop })}
            />
          </Section>

          <Section title="List">
            <Segmented
              label="Shape"
              value={tweaks.fisheye ? "fish" : "flat"}
              options={[
                ["fish", "Fish-eye"],
                ["flat", "Straight"],
              ]}
              onChange={(v) => setTweaks({ fisheye: v === "fish" })}
            />
            <Segmented
              label="Fade away from the selected song"
              value={tweaks.fade}
              options={[
                ["strong", "Strong"],
                ["soft", "Soft"],
                ["off", "Off"],
              ]}
              onChange={(fade) => setTweaks({ fade })}
            />
          </Section>

          <Section title="Feel">
            <Segmented
              label="Scroll"
              value={tweaks.feel}
              options={[
                ["snappy", "Snappy"],
                ["default", "Smooth"],
                ["floaty", "Floaty"],
              ]}
              onChange={(feel) => setTweaks({ feel })}
            />
            <Segmented
              label="Gesture hint"
              value={tweaks.hint ? "on" : "off"}
              options={[
                ["on", "Show"],
                ["off", "Hide"],
              ]}
              onChange={(v) => setTweaks({ hint: v === "on" })}
            />
          </Section>

          <div className="tweaks__foot">
            <button type="button" className="tw-reset" onClick={() => setTweaks({ ...DEFAULTS })}>
              Reset all
            </button>
            {PREVIEW && <p>Preview only: the camera, hand tracking and panda ears need the app running on your laptop.</p>}
          </div>
        </div>
      )}
    </aside>
  );
}
