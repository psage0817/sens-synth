import { useEffect, useRef, useState } from "react";
import { Picker, type GalleryKind } from "./screens/Picker";
import { TweaksPanel } from "./components/TweaksPanel";
import { Synth } from "./screens/Synth";
import { Tutorial } from "./screens/Tutorial";
import { unlockAudio } from "./audio";
import { loadModels } from "./vision/tracker";
import { PREVIEW, applyCss, showTweaks, subscribe, tweaks } from "./tweaks";

type Phase =
  | { at: "gate"; error?: string }
  | { at: "starting" }
  | { at: "tutorial" }
  | { at: "picker" }
  | { at: "next"; song: number | null };

const initialGallery = (): GalleryKind => {
  const q = new URLSearchParams(location.search).get("gallery");
  if (q === "list" || q === "stacks") return q;
  try {
    return localStorage.getItem("gallery-v2") === "stacks" ? "stacks" : "list";
  } catch {
    return "list";
  }
};

export function App() {
  const video = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<Phase>(PREVIEW ? { at: "picker" } : { at: "gate" });
  const [camera, setCamera] = useState(false);
  const [gallery, setGallery] = useState<GalleryKind>(initialGallery);
  const [backdrop, setBackdrop] = useState(tweaks.backdrop);
  const tweaksOn = showTweaks();

  useEffect(() => {
    applyCss();
    return subscribe(() => setBackdrop(tweaks.backdrop));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("gallery-v2", gallery);
    } catch {
      /* private mode: the choice just won't persist */
    }
  }, [gallery]);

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
          <img className="gate__logo" src="brand/panda.jpg" alt="WashU Sensasians logo" width={224} height={224} />
          <h1 className="gate__title">Play Sensasians songs with your hands!</h1>
          <p className="gate__lede">
            The gestures are based off of ASL and the synth plays them.
          </p>
          <button type="button" className="btn btn--primary" onClick={start} disabled={phase.at === "starting"}>
            {phase.at === "starting" ? "Starting camera…" : "Turn on camera"}
          </button>
          {phase.at === "gate" && phase.error && (
            <p className="gate__error" role="alert">
              {phase.error}
            </p>
          )}
          <button type="button" className="btn btn--quiet" onClick={() => setPhase({ at: "picker" })}>
            Browse without a camera
          </button>
        </main>
      )}

      {phase.at === "tutorial" && (
        <Tutorial video={camera ? video.current : null} onDone={() => setPhase({ at: "picker" })} />
      )}

      {phase.at === "picker" && (
        <Picker
          video={camera ? video.current : null}
          gallery={gallery}
          onGallery={setGallery}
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
          gallery={gallery}
          onGallery={setGallery}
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
