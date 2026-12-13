/**
 * Gridlings' own sounds: a few soft synthesised cues (Web Audio, no files)
 * and one on/off switch remembered as `gridlings:sound`. The AudioContext
 * is made on the first tap (autoplay rules) and every failure is silent.
 */
import { useSyncExternalStore } from 'react';

export type Cue = 'tap' | 'right' | 'again' | 'box' | 'star' | 'hatch' | 'open' | 'giggle' | 'crack' | 'level';

const KEY = 'gridlings:sound';
const MASTER = 0.14;

let on = readPreference();
let context: AudioContext | null = null;
const listeners = new Set<() => void>();

function readPreference(): boolean {
  try {
    return globalThis.localStorage?.getItem(KEY) !== '0';
  } catch {
    return true;
  }
}

function audio(): AudioContext | null {
  if (context) return context;
  try {
    const Maker = globalThis.AudioContext ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Maker) return null;
    context = new Maker();
    return context;
  } catch {
    return null;
  }
}

interface Note {
  freq: number;
  to?: number;
  at?: number;
  dur?: number;
  peak?: number;
  type?: OscillatorType;
}

function note(ctx: AudioContext, start: number, { freq, to, at = 0, dur = 0.18, peak = 1, type = 'sine' }: Note): void {
  const t = start + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(peak * MASTER, t + Math.min(0.02, dur / 4));
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

const CUES: Record<Cue, Note[]> = {
  tap: [{ freq: 520, dur: 0.05, peak: 0.35, type: 'triangle' }],
  box: [{ freq: 660, dur: 0.1, peak: 0.6, type: 'triangle' }, { freq: 880, at: 0.07, dur: 0.12, peak: 0.6, type: 'triangle' }],
  right: [
    { freq: 587, dur: 0.12, peak: 0.8, type: 'triangle' },
    { freq: 784, at: 0.09, dur: 0.14, peak: 0.8, type: 'triangle' },
    { freq: 1175, at: 0.19, dur: 0.24, peak: 0.7 },
  ],
  // A soft "hm?", never a buzzer.
  again: [{ freq: 330, to: 262, dur: 0.22, peak: 0.5 }],
  star: [{ freq: 988, dur: 0.1, peak: 0.7 }, { freq: 1319, at: 0.08, dur: 0.22, peak: 0.7 }],
  hatch: [
    { freq: 392, dur: 0.1, peak: 0.7, type: 'triangle' },
    { freq: 523, at: 0.1, dur: 0.1, peak: 0.7, type: 'triangle' },
    { freq: 659, at: 0.2, dur: 0.1, peak: 0.7, type: 'triangle' },
    { freq: 784, at: 0.3, dur: 0.12, peak: 0.8, type: 'triangle' },
    { freq: 1047, at: 0.42, dur: 0.4, peak: 0.8 },
  ],
  open: [{ freq: 440, to: 660, dur: 0.18, peak: 0.5, type: 'triangle' }],
  // A poke: three quick squeaks going up.
  giggle: [
    { freq: 700, to: 900, dur: 0.07, peak: 0.6 },
    { freq: 850, to: 1100, at: 0.09, dur: 0.07, peak: 0.6 },
    { freq: 1000, to: 1350, at: 0.18, dur: 0.1, peak: 0.6 },
  ],
  crack: [{ freq: 180, to: 90, dur: 0.08, peak: 0.9, type: 'square' }, { freq: 1400, to: 700, at: 0.02, dur: 0.06, peak: 0.4, type: 'triangle' }],
  // Growing up: a rising run with a long top note.
  level: [
    { freq: 523, dur: 0.1, peak: 0.8, type: 'triangle' },
    { freq: 659, at: 0.09, dur: 0.1, peak: 0.8, type: 'triangle' },
    { freq: 784, at: 0.18, dur: 0.1, peak: 0.8, type: 'triangle' },
    { freq: 1047, at: 0.27, dur: 0.12, peak: 0.8, type: 'triangle' },
    { freq: 1319, at: 0.39, dur: 0.14, peak: 0.8 },
    { freq: 1568, at: 0.52, dur: 0.5, peak: 0.8 },
  ],
};

export function play(cue: Cue): void {
  if (!on) return;
  const ctx = audio();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const start = ctx.currentTime + 0.01;
    for (const each of CUES[cue]) note(ctx, start, each);
  } catch {
    /* sound is never worth an error */
  }
}

export function soundOn(): boolean {
  return on;
}

export function setSound(next: boolean): void {
  on = next;
  try {
    globalThis.localStorage?.setItem(KEY, next ? '1' : '0');
  } catch {
    /* lasts for this visit only */
  }
  listeners.forEach((listener) => listener());
  if (next) play('open');
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** True while sound is switched on; re-renders when the switch flips. */
export function useSoundOn(): boolean {
  return useSyncExternalStore(subscribe, soundOn, soundOn);
}
