/**
 * One timing sheet for picture and sound. 112 BPM: 56 beats = 30.0 s.
 * Scenes and sound cues are in beats so cuts and hits always line up.
 */
export const BPM = 112;
export const BEAT = 60 / BPM; // 0.5357 s
export const BEATS = 56;
export const DURATION = BEATS * BEAT; // 30.0 s
export const b = (beats) => +(beats * BEAT).toFixed(5);

/** scene starts, in beats */
export const SCENE_BEATS = {
  ignition: 0,
  problem: 6,
  headline: 14,
  linked: 17.5,
  resume: 21,
  match: 28,
  kit: 36,
  montage: 47,
  end: 51,
};
/** scene starts, in seconds */
export const SCENES = Object.fromEntries(Object.entries(SCENE_BEATS).map(([k, v]) => [k, b(v)]));

const at = (beats, kind, extra = {}) => ({ t: b(beats), kind, ...extra });

/** moments the picture hits; the sound design is built from the same list */
export const CUES = [
  // 1 · ignition: spark, rings draw, lock, breathe, fly through
  at(0, "swell", { dur: b(3) }),
  at(0.5, "spark"),
  at(3, "impact"),
  at(5, "whoosh", { dur: b(1), dir: 1 }),
  // 2 · the problem: a wall of postings, stamped, then powered down
  at(6, "wall", { dur: b(6) }),
  at(7, "slam"),
  ...[8, 9, 10, 10.5, 11].map((x) => at(x, "closed")),
  at(10, "slam"),
  at(12.5, "powerdown", { dur: b(1.25) }),
  at(13.5, "spark"),
  // 3 · headline
  ...[0, 1, 2, 3, 4, 6, 7, 8, 9].map((i) => at(14 + i * 0.25, "tick", { pitch: 1 + i * 0.04 })),
  at(14, "kick"),
  at(16, "kick"),
  at(17.5, "impact"),
  at(17.5, "whoosh", { dur: b(1.5), dir: -1 }),
  at(20.25, "whoosh", { dur: b(0.75), dir: 1 }),
  // 4 · résumé
  at(22, "thud"),
  at(22.75, "scan", { dur: b(2) }),
  ...[23.5, 24.5, 25.5, 26.5].map((x, i) => at(x, "pop", { pitch: 1 + i * 0.12 })),
  at(27.5, "whoosh", { dur: b(0.75), dir: 1 }),
  // 5 · live match: four cards, one closes and drops out
  ...[28, 28.5, 29, 29.5].map((x, i) => at(x, "card", { pitch: 1 + i * 0.08 })),
  at(30.5, "closed"),
  at(31, "drop"),
  at(32, "kick"),
  at(32.5, "count", { dur: b(2) }),
  at(34, "badge"),
  at(35, "whoosh", { dur: b(1), dir: -1 }),
  // 6 · application kits (NEW)
  at(36, "impact"),
  ...[37.75, 38.75, 39.75].map((x) => at(x, "scramble", { dur: b(0.8) })),
  at(40.5, "stamp"),
  at(40.75, "type", { dur: b(2) }),
  ...[41.75, 42.25, 42.75].map((x, i) => at(x, "check", { pitch: 1 + i * 0.12 })),
  at(43.25, "drop"),
  ...[43.75, 44.5, 45.25, 46].map((x, i) => at(x, "status", { pitch: 1 + i * 0.12 })),
  at(46, "confetti"),
  // 7 · montage: one word per beat
  at(47, "riser", { dur: b(4) }),
  ...[47, 48, 49, 50].map((x, i) => at(x, i === 3 ? "glitch" : "kick")),
  ...[47, 48, 49, 50].map((x) => at(x, "slam")),
  // 8 · end card
  at(51, "impact"),
  at(51, "chord"),
  at(51.8, "tick", { pitch: 1.3 }),
  at(52.3, "tick", { pitch: 1.5 }),
  at(53.5, "shimmer"),
];

/** soft rhythm bed: beats on which the pulse plays */
export const PULSE = { from: 6, to: 51 };

/** the music bed: one chord per two bars (8 beats), Am – F – C – G, from the problem scene to the end card */
export const CHORDS = {
  from: 6,
  to: 51,
  every: 8,
  progression: [
    { root: 55, notes: [220, 261.63, 329.63, 440] }, // Am
    { root: 43.65, notes: [174.61, 220, 261.63, 349.23] }, // F
    { root: 65.41, notes: [196, 261.63, 329.63, 392] }, // C
    { root: 49, notes: [196, 246.94, 293.66, 392] }, // G
  ],
};
