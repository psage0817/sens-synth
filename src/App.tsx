import { useEffect, useRef, useState } from "react";
import { Picker } from "./screens/Picker";
import { TweaksPanel } from "./components/TweaksPanel";
import { Synth } from "./screens/Synth";
import { Tutorial } from "./screens/Tutorial";
import { unlockAudio } from "./audio";
import { LETTERS } from "./music";
import { loadModels } from "./vision/tracker";
import { PREVIEW, applyCss, showTweaks, subscribe, tweaks } from "./tweaks";

type Phase =
  | { at: "gate"; error?: string }
  | { at: "starting" }
  | { at: "tutorial" }
  | { at: "picker" }
  | { at: "next"; song: number | null };

export function App() {
  const video = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<Phase>({ at: "gate" });
  const [camera, setCamera] = useState(false);
  const [backdrop, setBackdrop] = useState(tweaks.backdrop);
  const tweaksOn = showTweaks();

  useEffect(() => {
    applyCss();
    return subscribe(() => setBackdrop(tweaks.backdrop));
  }, []);

  const start = async () => {
    unlockAudio();
    if (PREVIEW) {
      setPhase({ at: "tutorial" });
      return;
    }
    setPhase({ at: "starting" });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        // 960×540: a sharper picture than 640×360, still far lighter to
        // process than full HD. Change both numbers here to adjust.
        video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 540 } },
        audio: false,
      });
      const v = video.current!;
      v.srcObject = stream;
      await v.play();
      await loadModels();
      setCamera(true);
      setPhase({ at: "tutorial" });
    } catch (e) {
      const denied = e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");
      setPhase({
        at: "gate",
        error: denied
          ? "Camera access was blocked. Allow it in your browser’s site settings, then try again."
          : "We couldn’t start the camera. Check that no other app is using it, then try again.",
      });
    }
  };

  const screen = phase.at === "starting" ? "gate" : phase.at;
  const standin = !camera && tweaksOn && backdrop === "camera" && phase.at !== "gate" && phase.at !== "starting";

  return (
    <div className="app" data-camera={camera || undefined} data-standin={standin || undefined}>
      <video ref={video} className="camera" playsInline muted aria-hidden="true" />
      {(camera || standin) && <div className="camera-scrim" aria-hidden="true" />}

      {(phase.at === "gate" || phase.at === "starting") && (
        <main className="gate">
          <p className="gate__brand">
            <img src="brand/panda.jpg" alt="" width={44} height={44} />
            WashU Sensasians
          </p>
          <div className="gate__main">
            <h1 className="gate__title">Play Sensasians songs with your hands!</h1>
            <p className="gate__lede">the chords are based off of American Sign Language. the synth will play the chord you sign!</p>
            <div className="gate__actions">
              <button type="button" className="btn btn--primary" onClick={start} disabled={phase.at === "starting"}>
                {phase.at === "starting" ? "Starting camera…" : "Turn on camera"}
              </button>
              <button type="button" className="btn btn--quiet" onClick={() => setPhase({ at: "picker" })}>
                Browse without a camera
              </button>
            </div>
            {phase.at === "gate" && phase.error && (
              <p className="gate__error" role="alert">
                {phase.error}
              </p>
            )}
          </div>
          <ol className="gate__key" aria-label="The ASL key: letters A to G">
            {LETTERS.map((l) => (
              <li key={l}>
                {/* the drawing is a mask, so it takes the band's lilac. The URL is
                    made absolute: a relative one would resolve against the stylesheet. */}
                <span
                  className="gate__hand"
                  role="img"
                  aria-label={`ASL letter ${l}`}
                  style={{ ["--hand" as string]: `url(${new URL(`${import.meta.env.BASE_URL}hands/${l}.svg`, document.baseURI).href})` }}
                />
                <span className="gate__letter">{l}</span>
              </li>
            ))}
          </ol>
        </main>
      )}

      {phase.at === "tutorial" && (
        <Tutorial video={camera ? video.current : null} onDone={() => setPhase({ at: "picker" })} />
      )}

      {phase.at === "picker" && (
        <Picker
          video={camera ? video.current : null}
          onPick={(song) => setPhase({ at: "next", song })}
        />
      )}

      {phase.at === "next" && (
        <Synth video={camera ? video.current : null} songIndex={phase.song} onBack={() => setPhase({ at: "picker" })} />
      )}

      <a
        className="insta"
        href="https://www.instagram.com/washusensasians/"
        target="_blank"
        rel="noopener noreferrer"
        data-hand-target
        aria-label="Sensasians on Instagram, @washusensasians (opens in a new tab)"
        title="@washusensasians"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle className="dot" cx="17.2" cy="6.8" r="1.1" />
        </svg>
      </a>

      {tweaksOn && (
        <TweaksPanel
          screen={screen}
          onScreen={(s) =>
            setPhase(
              s === "next" ? { at: "next", song: 2 } : s === "gate" ? { at: "gate" } : s === "tutorial" ? { at: "tutorial" } : { at: "picker" },
            )
          }
        />
      )}
    </div>
  );
}
