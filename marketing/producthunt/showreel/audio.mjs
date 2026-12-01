/**
 * Original sound design for the showreel, synthesized sample by sample from the
 * cue sheet (cues.mjs): kicks, impacts, whooshes, UI ticks, a riser and a final
 * chord over a soft 128 BPM pulse. No samples, no licensed audio.
 *   node audio.mjs [out.wav]
 */
import { writeFileSync } from "node:fs";
import { BEAT, CHORDS, CUES, DURATION, PULSE } from "./cues.mjs";

const SR = 48000;
const N = Math.round(DURATION * SR);
const TAU = Math.PI * 2;

/* ── building blocks ───────────────────────────────────────────── */

let seed = 0x2f6b1a;
const white = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2147483648 - 1);

class Biquad {
  constructor() {
    this.x1 = this.x2 = this.y1 = this.y2 = 0;
    this.set("lp", 1000, 0.707);
  }
  set(type, f, q) {
    const w = (TAU * Math.min(f, SR * 0.45)) / SR;
    const cos = Math.cos(w), alpha = Math.sin(w) / (2 * q);
    let b0, b1, b2;
    if (type === "lp") [b0, b1, b2] = [(1 - cos) / 2, 1 - cos, (1 - cos) / 2];
    else if (type === "hp") [b0, b1, b2] = [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2];
    else [b0, b1, b2] = [alpha, 0, -alpha]; // band-pass
    const a0 = 1 + alpha;
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0;
    this.a1 = (-2 * cos) / a0; this.a2 = (1 - alpha) / a0;
    return this;
  }
  run(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

/** band-limited saw (polyBLEP) */
function saw(phase, dt) {
  let v = 2 * phase - 1;
  if (phase < dt) { const t = phase / dt; v -= t + t - t * t - 1; }
  else if (phase > 1 - dt) { const t = (phase - 1) / dt; v -= t * t + t + t + 1; }
  return v;
}

const L = new Float32Array(N), R = new Float32Array(N);
/** render `dur` seconds from time `t`; fn(tt, p) returns a sample or [l, r] */
function voice(t, dur, gain, fn, pan = 0) {
  const s0 = Math.max(0, Math.round(t * SR)), s1 = Math.min(N, Math.round((t + dur) * SR));
  const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4), gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = s0; i < s1; i++) {
    const tt = Math.max(0, i / SR - t); // sample rounding can land a hair before t
    const v = fn(tt, tt / dur);
    if (Array.isArray(v)) { L[i] += v[0] * gain; R[i] += v[1] * gain; }
    else { L[i] += v * gl * 1.414; R[i] += v * gr * 1.414; }
  }
}

/* ── instruments ──────────────────────────────────────────────── */

function kick(t, g = 0.9, lo = 45, hi = 115, decay = 7) {
  let ph = 0;
  voice(t, 0.5, g, (tt) => {
    ph += (lo + hi * Math.exp(-tt * 28)) / SR;
    return Math.sin(TAU * ph) * Math.exp(-tt * decay) + white() * Math.exp(-tt * 380) * 0.35;
  });
}

function noiseHit(t, dur, g, type, f, q, decay, pan = 0) {
  const flt = new Biquad().set(type, f, q);
  voice(t, dur, g, (tt) => flt.run(white()) * Math.exp(-tt * decay), pan);
}

function sub(t, dur, g, f = 42, decay = 3) {
  voice(t, dur, g, (tt) => Math.sin(TAU * f * tt) * Math.exp(-tt * decay) * Math.min(1, tt * 200));
}

function impact(t) {
  kick(t, 1.15, 38, 150, 5);
  sub(t, 1.4, 0.7, 41, 2.4);
  noiseHit(t, 0.6, 0.55, "lp", 1400, 0.8, 9);
  noiseHit(t, 1.2, 0.12, "hp", 5000, 0.7, 3.2); // air tail
}

function whoosh(t, dur, dir = 1, g = 0.5) {
  const flt = new Biquad();
  const [f0, f1] = dir > 0 ? [350, 6500] : [6500, 350];
  let k = 0;
  voice(t, dur, g, (tt, p) => {
    if (k++ % 32 === 0) flt.set("bp", f0 * Math.pow(f1 / f0, p), 1.1);
    const env = Math.pow(Math.sin(Math.PI * Math.min(1, p)), 1.6);
    const v = flt.run(white()) * env * 2.2;
    const pan = dir * (p * 1.6 - 0.8);
    return [v * Math.cos(((pan + 1) * Math.PI) / 4), v * Math.sin(((pan + 1) * Math.PI) / 4)];
  });
}

function tick(t, pitch = 1, g = 0.22, pan = 0) {
  voice(t, 0.07, g, (tt) => Math.sin(TAU * 1900 * pitch * tt) * Math.exp(-tt * 60) + white() * Math.exp(-tt * 500) * 0.25, pan);
}

function pop(t, pitch = 1, g = 0.35, pan = 0) {
  let ph = 0;
  voice(t, 0.16, g, (tt) => {
    ph += (820 * pitch * (1 + 0.9 * Math.exp(-tt * 45))) / SR;
    return Math.sin(TAU * ph) * Math.exp(-tt * 24);
  }, pan);
}

function bell(t, f, g, decay = 3, pan = 0) {
  voice(t, 1.6, g, (tt) =>
    (Math.sin(TAU * f * tt) + 0.5 * Math.sin(TAU * f * 2.76 * tt) * Math.exp(-tt * 4) + 0.25 * Math.sin(TAU * f * 5.4 * tt) * Math.exp(-tt * 7)) *
      Math.exp(-tt * decay) * Math.min(1, tt * 400), pan);
}

function zaps(t, dur, g = 0.12) {
  let ph = 0, f = 300, k = 0;
  voice(t, dur, g, (tt, p) => {
    if (k++ % 1100 === 0) f = 180 + Math.abs(white()) * 2200;
    ph = (ph + f / SR) % 1;
    const sq = ph < 0.5 ? 1 : -1;
    return Math.round(sq * (1 - p) * 6) / 6; // crushed
  });
}

function typing(t, dur, g = 0.09) {
  for (let x = 0; x < dur; x += 0.03 + Math.abs(white()) * 0.035) noiseHit(t + x, 0.03, g, "hp", 3200, 0.9, 260, white() * 0.4);
}

function riser(t, dur, g = 0.3) {
  const fl = new Biquad(), fr = new Biquad();
  let p1 = 0, p2 = 0, p3 = 0, k = 0;
  voice(t, dur, g, (tt, p) => {
    if (k++ % 32 === 0) { const c = 250 * Math.pow(30, p); fl.set("lp", c, 1.6); fr.set("lp", c * 1.05, 1.6); }
    const f = 110 * Math.pow(2, p * 1.5);
    p1 = (p1 + f / SR) % 1; p2 = (p2 + (f * 1.007) / SR) % 1; p3 = (p3 + (f * 0.993) / SR) % 1;
    const env = Math.pow(p, 2.2);
    const n = white() * 0.35 * env;
    return [fl.run(saw(p1, f / SR) + saw(p3, f / SR) + n) * env, fr.run(saw(p2, f / SR) + saw(p3, f / SR) + n) * env];
  });
}

function chord(t) {
  const notes = [87.31, 174.61, 220, 261.63, 329.63, 392]; // F maj9 spread
  notes.forEach((f, i) => {
    const flt = new Biquad().set("lp", 2600, 0.8);
    let ph = 0;
    const pan = (i / (notes.length - 1)) * 1.4 - 0.7;
    voice(t, DURATION - t, i === 0 ? 0.22 : 0.1, (tt) => {
      const fq = f * (1 + 0.002 * Math.sin(TAU * 0.3 * tt + i));
      ph = (ph + fq / SR) % 1;
      return flt.run(saw(ph, fq / SR)) * Math.min(1, tt * 30) * Math.exp(-tt * 0.8);
    }, pan);
  });
  bell(t, 880, 0.18, 1.6, 0.3);
  bell(t + 0.12, 1318.5, 0.12, 1.8, -0.3);
  sub(t, DURATION - t, 0.5, 43.65, 1.2);
}

function swell(t, lock) {
  // low drone rising into the ring lock, plus a reversed shimmer
  const flt = new Biquad();
  let ph = 0, k = 0;
  voice(t, lock, 0.32, (tt, p) => {
    if (k++ % 32 === 0) flt.set("lp", 180 + 1800 * p * p, 1.2);
    ph = (ph + 55 / SR) % 1;
    return flt.run(saw(ph, 55 / SR)) * p * p;
  });
  const hp = new Biquad().set("hp", 6000, 0.7);
  voice(t, lock, 0.22, (tt, p) => hp.run(white()) * Math.pow(p, 3));
}

/* ── the score: cue sheet → sounds ───────────────────────────── */

for (const c of CUES) {
  const pan = Math.sin(c.t * 3.1) * 0.5;
  switch (c.kind) {
    case "swell": swell(c.t, c.dur); break;
    case "wall": whoosh(c.t, 1.2, 1, 0.35); { let ph = 0; voice(c.t, c.dur, 0.06, (tt, p) => { ph += (70 + 8 * Math.sin(tt * 3)) / SR; return Math.sin(TAU * ph) * Math.sin(Math.PI * p); }); } break;
    case "closed": kick(c.t, 0.6, 55, 70, 14); noiseHit(c.t, 0.18, 0.4, "bp", 1200, 1.1, 24, pan); noiseHit(c.t + 0.01, 0.08, 0.25, "hp", 3500, 0.8, 60, pan); break;
    case "powerdown": { let ph = 0; voice(c.t, c.dur, 0.3, (tt, p) => { ph += (420 * Math.pow(0.1, p)) / SR; return Math.sin(TAU * ph) * (1 - p) + white() * 0.15 * (1 - p) * (1 - p); }); } break;
    case "shimmer": [1318.5, 1760, 2093, 2637].forEach((f, i) => bell(c.t + i * 0.06, f, 0.07, 2.5, (i - 1.5) * 0.4)); noiseHit(c.t, 0.6, 0.05, "hp", 8000, 0.7, 4); break;
    case "spark": voice(c.t, 0.5, 0.18, (tt) => Math.sin(TAU * (2400 + 3200 * Math.min(1, tt * 8)) * tt) * Math.exp(-tt * 9)); noiseHit(c.t, 0.6, 0.08, "hp", 7000, 0.7, 5); break;
    case "impact": impact(c.t); break;
    case "kick": kick(c.t); break;
    case "thud": kick(c.t, 0.8, 40, 70, 10); noiseHit(c.t, 0.25, 0.35, "lp", 420, 0.9, 18); break;
    case "whoosh": whoosh(c.t, c.dur, c.dir); break;
    case "tick": tick(c.t, c.pitch, 0.2, pan); break;
    case "scan": { let ph = 0; voice(c.t, c.dur, 0.08, (tt, p) => { ph += (300 + 700 * p) / SR; return Math.sin(TAU * ph) * (0.6 + 0.4 * Math.sin(TAU * 24 * tt)) * Math.sin(Math.PI * p); }); break; }
    case "pop": pop(c.t, c.pitch, 0.35, pan); break;
    case "card": whoosh(c.t - 0.12, 0.3, 1, 0.3); pop(c.t + 0.1, c.pitch * 0.7, 0.3, pan); break;
    case "count": for (let x = 0; x < c.dur; x += 0.045) tick(c.t + x, 0.8 + (x / c.dur) * 0.8, 0.08 * (1 - x / c.dur) + 0.03, white() * 0.3); break;
    case "badge": bell(c.t, 1318.5, 0.2, 4, 0.4); bell(c.t + 0.07, 1760, 0.14, 4, 0.4); break;
    case "scramble": zaps(c.t, c.dur, 0.07); break;
    case "stamp": kick(c.t, 0.8, 50, 90, 12); noiseHit(c.t, 0.2, 0.45, "bp", 1500, 0.9, 22); break;
    case "type": typing(c.t, c.dur); break;
    case "check": pop(c.t, c.pitch * 1.3, 0.25, pan); bell(c.t + 0.02, 1568 * c.pitch, 0.08, 7, pan); break;
    case "drop": whoosh(c.t - 0.25, 0.3, -1, 0.3); kick(c.t, 0.55, 60, 80, 14); break;
    case "status": pop(c.t, c.pitch * 0.9, 0.3, pan); break;
    case "confetti":
      for (let x = 0; x < 0.7; x += 0.012) noiseHit(c.t + x + Math.abs(white()) * 0.01, 0.02, 0.06 * (1 - x / 0.7), "hp", 4000, 0.8, 300, white() * 0.9);
      [2093, 2637, 3136].forEach((f, i) => bell(c.t + i * 0.04, f, 0.06, 3, (i - 1) * 0.5));
      break;
    case "riser": riser(c.t, c.dur); break;
    case "glitch": kick(c.t); zaps(c.t, 0.28, 0.16); break;
    case "slam": noiseHit(c.t, 0.25, 0.4, "bp", 1900, 0.7, 14); voice(c.t, 0.2, 0.25, (tt) => Math.sin(TAU * 190 * tt) * Math.exp(-tt * 22)); break;
    case "chord": chord(c.t); break;
  }
}

// the music bed: low-passed detuned pad + root bass following CHORDS, ducked by every kick and impact
const KICKS = CUES.filter((c) => ["kick", "impact", "glitch"].includes(c.kind)).map((c) => c.t);
const duck = (t) => {
  let g = 1;
  for (const k of KICKS) if (t >= k && t - k < 0.5) g = Math.min(g, 1 - 0.65 * Math.exp(-(t - k) * 9));
  return g;
};
for (let beat = CHORDS.from, n = 0; beat < CHORDS.to; beat += CHORDS.every, n++) {
  const ch = CHORDS.progression[n % CHORDS.progression.length];
  const t = beat * BEAT, len = Math.min(CHORDS.every, CHORDS.to - beat) * BEAT;
  ch.notes.forEach((f, i) => {
    const flt = new Biquad().set("lp", 1100, 0.7);
    let p1 = 0, p2 = 0;
    const pan = (i / (ch.notes.length - 1)) * 1.2 - 0.6;
    voice(t, len + 0.4, 0.045, (tt) => {
      p1 = (p1 + (f * 1.004) / SR) % 1; p2 = (p2 + (f * 0.996) / SR) % 1;
      const env = Math.min(1, tt / 0.35) * Math.min(1, (len + 0.4 - tt) / 0.4);
      return flt.run(saw(p1, f / SR) + saw(p2, f / SR)) * env * duck(t + tt);
    }, pan);
  });
  // bass: the root on every beat, a short plucked sine
  for (let x = 0; x < len / BEAT - 0.01; x++) {
    const bt = t + x * BEAT;
    voice(bt, BEAT * 0.9, 0.2, (tt) => (Math.sin(TAU * ch.root * 2 * tt) * 0.6 + Math.sin(TAU * ch.root * tt)) * Math.exp(-tt * 5) * Math.min(1, tt * 300) * duck(bt + tt));
  }
}

// rhythm: hats on the off-beat, busier during the kit scene
for (let beat = PULSE.from; beat < PULSE.to; beat++) {
  const t = beat * BEAT;
  noiseHit(t + BEAT / 2, 0.05, 0.05, "hp", 7500, 0.7, 70, 0.3);
  if (beat >= 36 && beat < 47) [0.25, 0.75].forEach((o) => noiseHit(t + BEAT * o, 0.04, 0.03, "hp", 9000, 0.7, 90, -0.3));
}

/* ── master: DC block, soft clip, normalise to -1 dBFS, fade out ── */

export function master() {
  const hl = new Biquad().set("hp", 25, 0.7), hr = new Biquad().set("hp", 25, 0.7);
  let peak = 0;
  for (let i = 0; i < N; i++) {
    L[i] = Math.tanh(hl.run(L[i]) * 1.15);
    R[i] = Math.tanh(hr.run(R[i]) * 1.15);
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const gain = 0.891 / peak;
  const fade = Math.round(0.35 * SR);
  for (let i = 0; i < N; i++) {
    const f = i > N - fade ? (N - i) / fade : 1;
    L[i] *= gain * f;
    R[i] *= gain * f;
  }
}

export function writeAudio(path) {
  master();
  const buf = Buffer.alloc(44 + N * 4);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4);
  }
  writeFileSync(path, buf);
  return path;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log("audio →", writeAudio(process.argv[2] ?? new URL("../out/showreel-audio.wav", import.meta.url).pathname));
}
