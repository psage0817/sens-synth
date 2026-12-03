import { useEffect, useRef, useState } from "react";
import { KEYS, keyName, type Key } from "../music";

/**
 * Key: the letters you sign take its sharps and flats. A pill that opens a
 * grid of the twelve keys; every key is a big enough target to pinch.
 */
export function KeyPicker(props: { value: Key; songKey: Key | null; onChange(k: Key): void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("pointerdown", away);
    addEventListener("keydown", esc);
    return () => {
      removeEventListener("pointerdown", away);
      removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="keypick" ref={box}>
      <button
        type="button"
        className="pill-btn keypick__btn"
        data-hand-target
        aria-expanded={open}
        aria-controls="keypick-menu"
        title="Letters you sign take this key's sharps and flats"
        onClick={() => setOpen((o) => !o)}
      >
        Key <strong>{keyName(props.value)}</strong>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div className="keypick__menu" id="keypick-menu" role="group" aria-label="Key">
          <div className="keypick__grid">
            {KEYS.map((k) => (
              <button
                key={k}
                type="button"
                className="keypick__key"
                data-hand-target
                aria-pressed={k === props.value}
                data-song={k === props.songKey || undefined}
                onClick={() => {
                  props.onChange(k);
                  setOpen(false);
                }}
              >
                {keyName(k)}
              </button>
            ))}
          </div>
          <p className="keypick__note">
            Letters take the key’s sharps and flats.
            {props.songKey && (
              <>
                {" "}
                <span className="keypick__dot" aria-hidden="true" /> is the song’s key.
              </>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
