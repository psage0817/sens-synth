import { useEffect, useRef, useState } from "react";
import { CONCERT, SONGS, concertOf } from "../songs";
import { LetterKey, ModifierKey } from "../components/KeyPanels";
import { TabsPanel, chartFor, chordAt, nextChord, slotAt } from "../components/TabsPanel";
import { Overlay, type OverlayHandle } from "../components/Overlay";
import { accGlyph, chartNameIn, chordName, guessKey, inKey, keyAcc, sameChord, toSign, KEYS as ALL_KEYS, QUALITIES, type Accidental, type Chord, type Key, type Letter, type Quality } from "../music";
import { KeyPicker } from "../components/KeyPicker";
import { isMuted, playChord, setMuted, tick, unlockAudio } from "../audio";
import { MOVING, TURNING, readLetter, readQuality, readTilt, settle, shapeMotion, thumbTilt, turnMotion } from "../vision/signs";
import { createHandPointer } from "../vision/hand";
import { track, type Frame } from "../vision/tracker";
import { heartWatcher, rainPandas } from "../easter";

type Props = {
  video: HTMLVideoElement | null;
  songIndex: number | null;
  onBack(): void;
};

const loadOpen = (k: string, d: boolean) => {
  try {
    const v = localStorage.getItem(`panel-${k}`);
    return v === null ? d : v === "1";
  } catch {
    return d;
  }
};
const saveOpen = (k: string, v: boolean) => {
  try {
    localStorage.setItem(`panel-${k}`, v ? "1" : "0");
  } catch {
    /* fine */
  }
};

// the key you picked, remembered per song (and for free play)
const keySlot = (songId: string | undefined) => `sens-key-${songId ?? "free"}`;
function loadKey(songId: string | undefined): Key | null {
  try {
    const v = localStorage.getItem(keySlot(songId)) as Key | null;
    return v && ALL_KEYS.includes(v) ? v : null;
  } catch {
    return null;
  }
}
function saveKey(songId: string | undefined, k: Key) {
  try {
    localStorage.setItem(keySlot(songId), k);
  } catch {
    /* fine */
  }
}

const KEYS: Record<string, Letter> = { a: "A", b: "B", c: "C", d: "D", e: "E", f: "F", g: "G" };
const QKEYS: Record<string, Quality> = { "1": "maj", "2": "m", "3": "7", "4": "maj7", "5": "sus4", "6": "m7" };

function Switch(props: { on: boolean; label: string; title?: string; onToggle(): void }) {
  return (
    <button type="button" role="switch" aria-checked={props.on} className="switch" data-hand-target title={props.title} onClick={props.onToggle}>
      <span className="switch__track" aria-hidden="true">
        <span className="switch__knob" />
      </span>
      {props.label}
    </button>
  );
}

export function Synth({ video, songIndex, onBack }: Props) {
  const song = songIndex === null ? null : SONGS[songIndex];
  const chart = song ? chartFor(song.id) : null;
  // a song starts in its own key, worked out from its chords
  const songKey = chart ? guessKey(chart.measures.flat().map((c) => c.root)) : null;
  const [key, setKeyState] = useState<Key>(() => loadKey(song?.id) ?? songKey ?? "C");
  const keyRef = useRef(key);
  keyRef.current = key;
  const setKey = (k: Key) => {
    setKeyState(k);
    saveKey(song?.id, k);
  };

  // What each input says right now; hands win over mouse/keys while present.
  const [handLetter, setHandLetter] = useState<Letter | null>(null);
  const [handQuality, setHandQuality] = useState<Quality | null>(null);
  const [handAcc, setHandAcc] = useState<Accidental | null>(null);
  const [pressLetter, setPressLetter] = useState<Letter | null>(null);
  const [pickQuality, setPickQuality] = useState<Quality>("maj");
  const [pickAcc, setPickAcc] = useState<Accidental>("natural");

  const [open, setOpen] = useState(() => ({
    key: loadOpen("key", true),
    mods: loadOpen("mods", true),
    tabs: loadOpen("tabs", true),
  }));
  const toggle = (k: keyof typeof open) =>
    setOpen((o) => {
      saveOpen(k, !o[k]);
      return { ...o, [k]: !o[k] };
    });
  const [how, setHow] = useState(false);
  const [swapped, setSwapped] = useState(() => loadOpen("swap-hands", false));
  const swapRef = useRef(swapped);
  swapRef.current = swapped;
  const [muted, setMutedState] = useState(isMuted());
  const [latch, setLatch] = useState(() => loadOpen("hold-chord", false));
  const latchRef = useRef(latch);
  latchRef.current = latch;

  // play-along
  const [playing, setPlaying] = useState(false);
  const [bar, setBar] = useState(0);
  const [slot, setSlot] = useState(() => (chart ? slotAt(chart, 0, 0) : -1));
  const slotRef = useRef(slot);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const barRef = useRef(0);
  const clock = useRef({ start: 0, fromBar: 0 });

  const letter = handLetter ?? pressLetter;
  const quality = handQuality ?? pickQuality;
  const acc = handAcc ?? pickAcc;
  // the letter takes the key's sharp or flat; a tilt moves it a half step from there
  const chord: Chord | null = letter ? { ...inKey(letter, acc, key), q: quality } : null;
  const chordRef = useRef(chord);
  chordRef.current = chord;

  useEffect(() => {
    playChord(chord);
  }, [chord?.letter, chord?.acc, chord?.q]);
  useEffect(() => () => playChord(null), []);

  // Mouse: holding a letter plays until release anywhere.
  useEffect(() => {
    const up = () => setPressLetter(null);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, []);

  // Keyboard: hold A–G to play, 1–6 chord type, - flat, = sharp, 0 natural, space play-along.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
      const k = e.key.toLowerCase();
      if (KEYS[k]) {
        unlockAudio();
        setPressLetter(KEYS[k]);
      } else if (QKEYS[k]) setPickQuality(QKEYS[k]);
      else if (k === "-") setPickAcc("flat");
      else if (k === "=" || k === "+") setPickAcc("sharp");
      else if (k === "0") setPickAcc("natural");
      else if (k === "escape") setHow(false);
    };
    const up = (e: KeyboardEvent) => {
      if (KEYS[e.key.toLowerCase()]) setPressLetter((l) => (l === KEYS[e.key.toLowerCase()] ? null : l));
    };
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
    };
  }, []);

  // Camera: read both hands every frame.
  const overlay = useRef<OverlayHandle>(null);
  const chipL = useRef<HTMLDivElement>(null);
  const chipR = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let latest: Frame | null = null;
    const stop = video ? track(video, (f) => (latest = f)) : () => {};
    const pointer = createHandPointer();
    // a new chord only once the hand has settled on it, not on the way there
    const sL = settle<Letter>();
    const sQ = settle<Quality>();
    const moveL = shapeMotion();
    const moveR = shapeMotion();
    const sA = settle<Accidental>();
    const turnR = turnMotion();
    const thumbLean = thumbTilt();
    let tilt: Accidental = "natural";
    let raf = 0;
    let last = performance.now();
    let lastFrame: Frame | null = null;
    let shown = { l: null as Letter | null, q: null as Quality | null, a: null as Accidental | null };
    const heldL = { v: null as Letter | null, t: 0 };
    const heldQ = { v: null as Quality | null, t: 0 };
    const heldA = { v: null as Accidental | null, t: 0 };
    let lastHands = 0;
    const heart = heartWatcher();
    let rain: { stop(): void } | null = null;
    const onHeart = (e: "start" | "end" | null) => {
      if (e === "start") rain ??= rainPandas();
      if (e === "end") (rain?.stop(), (rain = null));
    };
    let hovered: Element | null = null;

    const place = (el: HTMLDivElement | null, pts: { x: number; y: number }[] | undefined, text: string) => {
      if (!el) return;
      if (!pts || !text) {
        el.style.opacity = "0";
        return;
      }
      const top = pts.reduce((m, p) => (p.y < m.y ? p : m), pts[0]);
      el.style.opacity = "1";
      el.style.transform = `translate3d(${top.x.toFixed(0)}px, ${(top.y - 18).toFixed(0)}px, 0) translate(-50%, -100%)`;
      el.textContent = text;
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.25);
      last = now;
      const f: Frame | null = latest;
      const fresh = f !== lastFrame;
      lastFrame = f;
      if (fresh && f) {
        // Which hand is which: on the mirrored screen your left hand is the one
        // left of your nose. Labels from the model are not trusted.
        const mid = f.face?.[1]?.x ?? innerWidth / 2;
        let sides = f.hands.map((h) => ({ pts: h.pts, left: h.pts[0].x < mid }));
        if (sides.length === 2 && sides[0].left === sides[1].left) {
          const [a, b] = sides[0].pts[0].x < sides[1].pts[0].x ? [sides[0], sides[1]] : [sides[1], sides[0]];
          sides = [{ ...a, left: true }, { ...b, left: false }];
        }
        const letterSide = !swapRef.current;
        const L = sides.find((h) => h.left === letterSide);
        const R = sides.find((h) => h.left !== letterSide);
        // Between two shapes the hand passes through nothing in particular.
        // Keep the last reading for a moment (or, with Hold chord on, until
        // the next one) so the sound doesn't cut out or flash a wrong chord.
        const t = f.t;
        if (f.hands.length) lastHands = t;
        const keep = <T,>(slot: { v: T | null; t: number }, v: T | null): T | null => {
          if (v !== null) {
            slot.v = v;
            slot.t = t;
            return v;
          }
          if (latchRef.current && slot.v !== null && t - lastHands < 2000) return slot.v;
          if (t - slot.t < 380) return slot.v;
          return (slot.v = null);
        };
        // A chord changes only once both hands have settled. Each hand used to
        // switch on its own, so changing both at once (G7 to Cmaj7) played a
        // half-old, half-new chord (C7) between them. Fingers moving on either
        // hand, or the chord hand turning (into a thumbs-up, say), all count.
        const turning = (turnR(R?.pts ?? null, t) / TURNING) * MOVING;
        const moving = Math.max(moveL(L?.pts ?? null, t), moveR(R?.pts ?? null, t), turning);
        const l = keep(heldL, sL(L ? readLetter(L.pts) : null, t, moving));
        const rq = R ? readQuality(R.pts) : null;
        const q = keep(heldQ, rq === undefined ? heldQ.v : sQ(rq, t, moving));
        // a thumbs-up (m7) leans its thumb from wherever it settled; the
        // other shapes lean the whole hand
        if (R && (rq === undefined ? heldQ.v : rq) === "m7") tilt = thumbLean(R.pts, tilt, moving <= MOVING);
        else {
          thumbLean.reset();
          if (R) tilt = readTilt(R.pts, tilt);
        }
        const a = keep(heldA, R ? sA(tilt, t, moving) : null);
        onHeart(heart(f.hands, t));
        if (l !== shown.l) setHandLetter(l);
        if (q !== shown.q) setHandQuality(q);
        if (a !== shown.a) setHandAcc(a);
        shown = { l, q, a };
        place(chipL.current, L?.pts, L ? (l ? `${l}${accGlyph(keyAcc(keyRef.current, l))}` : "…") : "");
        const qName = q ? QUALITIES.find((x) => x.q === q)!.name : "…";
        place(chipR.current, R?.pts, R ? `${qName}${a === "flat" ? " · ♭" : a === "sharp" ? " · ♯" : ""}` : "");
      }
      // One hand alone works the buttons: move over one and pinch.
      // With both hands up you're playing, so the cursor steps aside.
      const one = f && f.hands.length === 1 ? f.hands[0].pts : null;
      if (fresh || !f) pointer.frame(one, f?.t ?? now);
      const ptr = pointer.tick(dt);
      const under = ptr.present ? document.elementFromPoint(ptr.x, ptr.y) : null;
      const target = under?.closest("[data-hand-target]") ?? null;
      if (target !== hovered) {
        hovered?.removeAttribute("data-hover");
        target?.setAttribute("data-hover", "");
        hovered = target;
      }
      // Pinch to click what the cursor is on.
      if (ptr.pressed) {
        ptr.pressed = false;
        const hit = document.elementFromPoint(ptr.pressAt.x, ptr.pressAt.y)?.closest("[data-hand-target]");
        if (hit instanceof HTMLElement) hit.click();
      }
      overlay.current?.draw(f?.face ?? null, ptr, dt);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      stop();
      rain?.stop();
      cancelAnimationFrame(raf);
    };
  }, [video]);

  // Play-along clock.
  useEffect(() => {
    if (!playing || !chart) return;
    const beat = 60 / chart.bpm;
    const barLen = beat * chart.beats;
    clock.current = { start: performance.now() / 1000, fromBar: barRef.current };
    let lastBeat = -1;
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const t = performance.now() / 1000 - clock.current.start;
      const pos = clock.current.fromBar + t / barLen;
      const b = Math.floor(pos);
      if (b >= chart.measures.length) {
        setPlaying(false);
        return;
      }
      const beatN = Math.floor(t / beat);
      if (beatN !== lastBeat) {
        lastBeat = beatN;
        tick(beatN % chart.beats === 0);
      }
      if (b !== barRef.current) {
        barRef.current = b;
        setBar(b);
      }
      // which chord in the bar is due, beat by beat
      const s = slotAt(chart, b, (pos - b) * chart.beats);
      if (s !== slotRef.current) {
        slotRef.current = s;
        setSlot(s);
      }
      const want = chordAt(chart, b, s);
      const c = chordRef.current;
      if (want && c && sameChord(c, want.root, want.q)) {
        setMatched((m) => (m.has(b) ? m : new Set(m).add(b)));
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, chart]);

  const seek = (b: number) => {
    barRef.current = b;
    setBar(b);
    if (chart) {
      slotRef.current = slotAt(chart, b, 0);
      setSlot(slotRef.current);
    }
    clock.current = { start: performance.now() / 1000, fromBar: b };
    if (playing) {
      setPlaying(false);
      requestAnimationFrame(() => setPlaying(true));
    }
  };

  const want = chart ? chordAt(chart, bar, slot) : null;
  // The next different chord, so hands can get ready before it comes.
  const next = chart && want ? nextChord(chart, bar, slot) : null;
  // what to sign for it in this key: a letter, and a tilt if it's off the key
  const nextSign = next ? toSign(next.root, key) : null;
  const onTarget = !!(want && chord && sameChord(chord, want.root, want.q));

  return (
    <main className="synth" onPointerDown={() => unlockAudio()}>
      {/* settings: real on/off switches, so you can see what's on. Sound sits
          beside How it works; the two hand settings go on the line below. */}
      <div className="synth__top-left" role="group" aria-label="Settings">
        <div className="synth__row">
          <button type="button" className="pill-btn" data-hand-target aria-expanded={how} onClick={() => setHow((v) => !v)}>
            How it works
          </button>
          <Switch
            on={!muted}
            label="Sound"
            onToggle={() => {
              unlockAudio();
              setMuted(!muted);
              setMutedState(!muted);
            }}
          />
          <KeyPicker value={key} songKey={songKey} onChange={setKey} />
        </div>
        <div className="synth__row settings">
          <Switch
            on={latch}
            label="Hold chord"
            title="Keep the last chord ringing while you change shape"
            onToggle={() =>
              setLatch((v) => {
                saveOpen("hold-chord", !v);
                return !v;
              })
            }
          />
          <Switch
            on={swapped}
            label="Letters on right hand"
            title="Spell letters with your right hand and use your left for chord type"
            onToggle={() =>
              setSwapped((v) => {
                saveOpen("swap-hands", !v);
                return !v;
              })
            }
          />
        </div>
      </div>

      {how && (
        <div className="how" role="dialog" aria-label="How it works">
          <ol>
            <li>
              <strong>{swapped ? "Right" : "Left"} hand spells the chord’s letter.</strong> Make an ASL letter from A to G and hold it. The synth plays for
              as long as you hold it.
            </li>
            <li>
              <strong>{swapped ? "Left" : "Right"} hand picks the chord type.</strong> A fist is major, one finger minor, two a 7th, three a major 7th, an
              open hand sus4. A thumbs-up (👍) is a minor 7th; once it’s up, lean the thumb left or right to make it flat or sharp.
            </li>
            <li>
              <strong>Tilt that same hand</strong> to the left for flat, to the right for sharp, while keeping its chord shape. A
              tilted fist is a flat major; a tilted open hand is a flat sus4. Mixed up? “Letters on right hand” at the
              top switches which hand does what.
            </li>
            <li>
              <strong>Pick a key</strong> and the letters take its sharps and flats, so you don’t have to tilt for them: in A,
              a C plays C♯, an F plays F♯, a G plays G♯. Tilting then goes a half step down or up from the key’s note. A song
              starts in its own key.
            </li>
            <li>
              <strong>Changing chords?</strong> The sound carries over while your hands move between shapes. Turn on Hold
              chord to keep it ringing until your next chord. In a song, the dashed outlines in the key show the next chord.
            </li>
            <li>
              <strong>To press a button,</strong> move one hand over it and pinch your thumb and index finger together.
            </li>
            <li>
              <strong>No camera?</strong> Hold a letter in the key with your mouse, or hold A–G on your keyboard. Keys 1–6 pick the
              chord type, − and = make it flat or sharp, 0 resets.
            </li>
          </ol>
          <p>Your video never leaves this device.</p>
          <button type="button" className="pill-btn" data-hand-target onClick={() => setHow(false)}>
            Got it
          </button>
        </div>
      )}

      <header className="synth__head">
        <h1>{song ? song.title : "Free play"}</h1>
        {song && <p className="synth__artist">{song.original}</p>}
        <p className="synth__group">
          {song ? concertOf(song).short : CONCERT.short}
        </p>
      </header>

      <div className="synth__keys">
        <LetterKey
          hand={swapped ? "Right hand" : "Left hand"}
          mirror={swapped}
          next={nextSign?.letter ?? null}
          musicKey={key}
          active={letter}
          open={open.key}
          onToggle={() => toggle("key")}
          onPress={(l) => {
            unlockAudio();
            setPressLetter(l);
          }}
        />
        <ModifierKey
          hand={swapped ? "Left hand" : "Right hand"}
          mirror={!swapped}
          nextQ={next?.q ?? null}
          nextAcc={nextSign?.tilt ?? null}
          inKey={key !== "C"}
          quality={quality}
          acc={acc}
          open={open.mods}
          onToggle={() => toggle("mods")}
          onQuality={setPickQuality}
          onAcc={setPickAcc}
        />
      </div>

      {song && chart && (
        <div className="synth__tabs">
          <TabsPanel
            songId={song.id}
            open={open.tabs}
            onToggle={() => toggle("tabs")}
            bar={bar}
            slot={slot}
            musicKey={key}
            playing={playing}
            matched={matched}
            onPlay={() => {
              unlockAudio();
              setPlaying((p) => !p);
            }}
            onSeek={seek}
          />
        </div>
      )}

      <div className="synth__now" aria-live="polite">
        {chord && (
          <p className="now__chord" data-on-target={onTarget || undefined}>
            {chordName(chord)}
          </p>
        )}
        <p className="now__hint">
          {want
            ? `Bar ${bar + 1}: ${chartNameIn(want.root, want.q, key)}${onTarget ? " ✓" : ""}${next ? ` · next ${chartNameIn(next.root, next.q, key)}` : ""}`
            : chord
              ? "Playing"
              : video
                ? `Show a letter with your ${swapped ? "right" : "left"} hand`
                : "Hold a letter in the key, or A–G on your keyboard"}
        </p>
      </div>

      <button type="button" className="pill-btn synth__back" data-hand-target onClick={onBack}>
        Pick a new song
      </button>

      <div ref={chipL} className="hand-chip" aria-hidden="true" />
      <div ref={chipR} className="hand-chip hand-chip--right" aria-hidden="true" />
      <Overlay ref={overlay} />
    </main>
  );
}
