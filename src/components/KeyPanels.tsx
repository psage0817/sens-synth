import type { CSSProperties, ReactNode } from "react";
import { LETTERS, QUALITIES, accGlyph, keyAcc, type Accidental, type Key, type Letter, type Quality } from "../music";
import { LetterGlyph, QualityGlyph, TiltGlyph } from "./HandGlyph";

export function Panel(props: {
  id: string;
  title: string;
  hint?: string;
  open: boolean;
  onToggle(): void;
  className?: string;
  actions?: ReactNode;
  /** rendered inside the panel before its header (e.g. a resize handle) */
  edge?: ReactNode;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <section
      className={`panel ${props.className ?? ""}`}
      data-open={props.open || undefined}
      aria-labelledby={`${props.id}-h`}
      style={props.style}
    >
      {props.edge}
      <header className="panel__head">
        <button
          type="button"
          className="panel__toggle"
          data-hand-target
          aria-expanded={props.open}
          aria-controls={`${props.id}-body`}
          onClick={props.onToggle}
        >
          <span id={`${props.id}-h`} className="panel__title">
            {props.title}
            {props.hint && <span className="panel__hint">{props.hint}</span>}
          </span>
          <svg className="panel__chev" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 6l4 4 4-4" />
          </svg>
        </button>
        {props.open && props.actions}
      </header>
      {props.open && (
        <div className="panel__body" id={`${props.id}-body`}>
          {props.children}
        </div>
      )}
    </section>
  );
}

export function LetterKey(props: {
  hand: string;
  mirror: boolean;
  next: Letter | null;
  active: Letter | null;
  /** letters show the key's sharps and flats */
  musicKey: Key;
  open: boolean;
  onToggle(): void;
  onPress(l: Letter): void;
}) {
  return (
    <Panel id="key" title="ASL key" hint={props.hand} open={props.open} onToggle={props.onToggle} className="panel--key">
      <ul className="key-list">
        {LETTERS.map((l) => (
          <li key={l}>
            <button
              type="button"
              className="key-row"
              data-next={props.next === l && props.active !== l ? "" : undefined}
              aria-pressed={props.active === l}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                props.onPress(l);
              }}
            >
              <LetterGlyph letter={l} mirror={props.mirror} />
              <span className="key-row__letter">
                {l}
                {accGlyph(keyAcc(props.musicKey, l))}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function ModifierKey(props: {
  hand: string;
  mirror: boolean;
  nextQ: Quality | null;
  nextAcc: Accidental | null;
  /** a key is set: tilting moves a half step from the key's note */
  inKey: boolean;
  quality: Quality;
  acc: Accidental;
  open: boolean;
  onToggle(): void;
  onQuality(q: Quality): void;
  onAcc(a: Accidental): void;
}) {
  return (
    <Panel id="mods" title="Modifiers" hint={props.hand} open={props.open} onToggle={props.onToggle} className="panel--mods">
      <h3 className="panel__sub">Chord type</h3>
      <ul className="key-list">
        {QUALITIES.map((q) => (
          <li key={q.q}>
            <button
              type="button"
              className="key-row key-row--mod"
              data-next={props.nextQ === q.q && props.quality !== q.q ? "" : undefined}
              aria-pressed={props.quality === q.q}
              onClick={() => props.onQuality(q.q)}
            >
              <QualityGlyph q={q.q} label={q.fingers} mirror={props.mirror} />
              <span className="key-row__name">
                {q.name}
                <span className="key-row__symbol">{q.symbol ? `C${q.symbol}` : "C"}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <h3 className="panel__sub">{props.inKey ? "Off the key: tilt that same hand" : "Flat or sharp: tilt that same hand"}</h3>
      <div className="tilt-row" role="group" aria-label="Flat or sharp">
        {(["flat", "natural", "sharp"] as const).map((a) => (
          <button
            key={a}
            type="button"
            className="tilt"
            data-next={props.nextAcc === a && props.acc !== a ? "" : undefined}
            aria-pressed={props.acc === a}
            onClick={() => props.onAcc(a)}
          >
            <TiltGlyph acc={a} q={props.quality} mirror={props.mirror} />
            <span>
              {props.inKey
                ? a === "flat"
                  ? "Lower ♭"
                  : a === "sharp"
                    ? "Raise ♯"
                    : "In key"
                : a === "flat"
                  ? "Flat ♭"
                  : a === "sharp"
                    ? "Sharp ♯"
                    : "Natural"}
            </span>
          </button>
        ))}
      </div>
    </Panel>
  );
}
