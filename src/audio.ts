import { midiToHz, voicing, type Chord } from "./music";

/**
 * A soft choir-ish pad: two detuned saws and a sine per note through a
 * low-pass, a slow vibrato, and a small generated room. Chords crossfade.
 */
type Voice = { stop(at: number): void };

let ctx: AudioContext | null = null;
let master: GainNode;
let bus: BiquadFilterNode;
let current: { key: string; voices: Voice[] } | null = null;
let muted = false;
let volume = 0.8;

function makeRoom(c: AudioContext) {
  const len = c.sampleRate * 2.2;
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6;
  }
  const conv = c.createConvolver();
  conv.buffer = buf;
  return conv;
}

/** Call from a click or key press: browsers only start audio after one. */
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : volume;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3;
    bus = ctx.createBiquadFilter();
    bus.type = "lowpass";
    bus.frequency.value = 1900;
    bus.Q.value = 0.6;
    const dry = ctx.createGain();
    dry.gain.value = 0.8;
    const wet = ctx.createGain();
    wet.gain.value = 0.32;
    const room = makeRoom(ctx);
    bus.connect(dry).connect(comp);
    bus.connect(room).connect(wet).connect(comp);
    comp.connect(master).connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
}

export const audioReady = () => !!ctx && ctx.state === "running";

function startVoice(c: AudioContext, midi: number, level: number): Voice {
  const t = c.currentTime;
  const hz = midiToHz(midi);
  const env = c.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(level, t + 0.09);
  env.gain.setTargetAtTime(level * 0.82, t + 0.09, 0.4);
  env.connect(bus);

  const vib = c.createOscillator();
  vib.frequency.value = 5.1;
  const vibDepth = c.createGain();
  vibDepth.gain.setValueAtTime(0, t);
  vibDepth.gain.linearRampToValueAtTime(hz * 0.0035, t + 0.6);
  vib.connect(vibDepth);

  const oscs: OscillatorNode[] = [];
  for (const [type, cents, g] of [
    ["sawtooth", -7, 0.32],
    ["sawtooth", 7, 0.32],
    ["sine", 0, 0.7],
  ] as const) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = hz;
    o.detune.value = cents;
    vibDepth.connect(o.frequency);
    const og = c.createGain();
    og.gain.value = g;
    o.connect(og).connect(env);
    o.start(t);
    oscs.push(o);
  }
  vib.start(t);
  return {
    stop(at) {
      env.gain.cancelScheduledValues(at);
      env.gain.setValueAtTime(env.gain.value, at);
      env.gain.setTargetAtTime(0, at, 0.16);
      for (const o of [...oscs, vib]) o.stop(at + 1.2);
    },
  };
}

/** Play a chord (or keep playing it); null releases. */
export function playChord(chord: Chord | null) {
  if (!ctx) return;
  const key = chord ? `${chord.letter}${chord.acc}${chord.q}` : "";
  if (current?.key === key) return;
  const now = ctx.currentTime;
  current?.voices.forEach((v) => v.stop(now));
  current = null;
  if (!chord) return;
  const notes = voicing(chord);
  const level = 0.22 / Math.sqrt(notes.length);
  current = { key, voices: notes.map((m, i) => startVoice(ctx!, m, i === 0 ? level * 0.8 : level)) };
}

/** A short wooden click for play-along. */
export function tick(accent: boolean) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "triangle";
  o.frequency.value = accent ? 1560 : 1040;
  g.gain.setValueAtTime(accent ? 0.14 : 0.08, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.08);
}

export function setMuted(m: boolean) {
  muted = m;
  if (ctx) master.gain.setTargetAtTime(m ? 0 : volume, ctx.currentTime, 0.03);
}

export const isMuted = () => muted;
