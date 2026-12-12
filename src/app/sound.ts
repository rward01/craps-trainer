// Dice rattle and clacks, made with the Web Audio API (no sound files needed).
import { IMPACTS_MS } from '../game/diceMotion';

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function noiseBuffer(c: AudioContext): AudioBuffer {
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
}

function tick(c: AudioContext, at: number, gain: number, freq: number, q: number, dur: number) {
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(gain, at + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(c.destination);
  src.start(at, Math.random() * 0.5, dur + 0.02);
}

function knock(c: AudioContext, at: number, gain: number) {
  const o = c.createOscillator();
  o.type = 'triangle';
  o.frequency.setValueAtTime(240, at);
  o.frequency.exponentialRampToValueAtTime(90, at + 0.09);
  const g = c.createGain();
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.11);
  o.connect(g);
  g.connect(c.destination);
  o.start(at);
  o.stop(at + 0.12);
  tick(c, at, gain * 1.5, 3200, 1.2, 0.05);
}

export function playRoll() {
  const c = audio();
  if (!c) return;
  const t0 = c.currentTime + 0.02;
  // Dice rattling in the hand, then flying.
  for (let i = 0; i < 16; i++) {
    tick(c, t0 + i * 0.024 + Math.random() * 0.012, 0.09 + Math.random() * 0.08, 1800 + Math.random() * 2200, 3, 0.02);
  }
  const gains = [0.22, 0.42, 0.3, 0.2, 0.12, 0.3]; // floor, wall, floor, floor, floor, last clack
  IMPACTS_MS.forEach((ms, i) => {
    knock(c, t0 + ms / 1000, gains[i]);
    if (i === IMPACTS_MS.length - 1) knock(c, t0 + ms / 1000 + 0.045, 0.2); // second die
  });
}
