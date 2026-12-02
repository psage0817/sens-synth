import {
  FaceLandmarker,
  FilesetResolver,
  HandLandmarker,
  type NormalizedLandmark,
} from "@mediapipe/tasks-vision";

export type Pt = { x: number; y: number };

export type TrackedHand = {
  pts: Pt[];
  /** The visitor's own hand: on the mirrored screen their left hand is on the left. */
  side: "left" | "right";
};

export type Frame = {
  /** Screen-space landmarks (CSS px, already mirrored + cover-fitted). */
  hand: Pt[] | null;
  hands: TrackedHand[];
  face: Pt[] | null;
  /** performance.now() of the analysed frame */
  t: number;
};

// Served from public/, under whatever base path the site is hosted at.
const BASE = import.meta.env.BASE_URL;

let handModel: HandLandmarker | null = null;
let faceModel: FaceLandmarker | null = null;

export async function loadModels(): Promise<void> {
  if (handModel && faceModel) return;
  const files = await FilesetResolver.forVisionTasks(`${BASE}mediapipe/wasm`);
  const make = async <T,>(fn: (d: "GPU" | "CPU") => Promise<T>) => {
    try {
      return await fn("GPU");
    } catch {
      return await fn("CPU");
    }
  };
  [handModel, faceModel] = await Promise.all([
    make((delegate) =>
      HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: `${BASE}models/hand_landmarker.task`, delegate },
        runningMode: "VIDEO",
        numHands: 2,
        minHandDetectionConfidence: 0.6,
        minTrackingConfidence: 0.5,
      }),
    ),
    make((delegate) =>
      FaceLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: `${BASE}models/face_landmarker.task`, delegate },
        runningMode: "VIDEO",
        numFaces: 1,
      }),
    ),
  ]);
}

/** Maps normalised video coords to the mirrored, object-fit: cover screen. */
function toScreen(video: HTMLVideoElement, pts: NormalizedLandmark[]): Pt[] {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const W = window.innerWidth;
  const H = window.innerHeight;
  const s = Math.max(W / vw, H / vh);
  const ox = (W - vw * s) / 2;
  const oy = (H - vh * s) / 2;
  return pts.map((p) => ({ x: W - (ox + p.x * vw * s), y: oy + p.y * vh * s }));
}

/**
 * Runs both models on every new video frame (face on alternate frames to
 * keep the hand responsive) and hands screen-space results to `onFrame`.
 */
export function track(video: HTMLVideoElement, onFrame: (f: Frame) => void): () => void {
  let raf = 0;
  let lastVideoTime = -1;
  let tick = 0;
  let face: Pt[] | null = null;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (!handModel || !faceModel || video.readyState < 2) return;
    if (video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime;
    const t = performance.now();
    const h = handModel.detectForVideo(video, t);
    // the face only places the panda ears and nose, which are smoothed, so
    // every third frame is plenty and leaves more time for the hands
    if (tick++ % 3 === 0) {
      const f = faceModel.detectForVideo(video, t);
      face = f.faceLandmarks[0] ? toScreen(video, f.faceLandmarks[0]) : null;
    }
    const hands: TrackedHand[] = h.landmarks.map((lm, i) => {
      // MediaPipe labels assume a mirrored image; ours is raw, so flip them.
      const label = h.handedness[i]?.[0]?.categoryName;
      return { pts: toScreen(video, lm), side: label === "Left" ? "right" : "left" };
    });
    if (hands.length === 2) {
      // Two hands: trust screen position over the label.
      const [a, b] = hands[0].pts[0].x < hands[1].pts[0].x ? [hands[0], hands[1]] : [hands[1], hands[0]];
      a.side = "left";
      b.side = "right";
    }
    onFrame({ hand: hands[0]?.pts ?? null, hands, face, t });
  };
  raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}
