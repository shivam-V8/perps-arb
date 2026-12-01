/**
 * One timing sheet for picture and sound. 128 BPM: 32 beats = 15.0 s.
 * Scenes and sound cues are in beats so cuts and hits always line up.
 */
export const BPM = 128;
export const BEAT = 60 / BPM; // 0.46875 s
export const DURATION = 32 * BEAT; // 15.0 s
export const b = (beats) => +(beats * BEAT).toFixed(5);

/** scene starts, in seconds */
export const SCENES = {
  ignition: b(0),
  headline: b(3),
  linked: b(5),
  resume: b(7),
  match: b(12),
  kit: b(17.5),
  montage: b(25),
  end: b(29),
};

/** moments the picture hits; the sound design is built from the same list */
export const CUES = [
  // 1 · ignition
  { t: b(0), kind: "swell" },
  { t: b(0.25), kind: "spark" },
  { t: b(2), kind: "impact" }, // rings lock
  { t: b(2.75), kind: "whoosh", dur: b(0.5), dir: 1 },
  // 2 · headline
  ...[0, 1, 2, 3, 4, 6, 7, 8, 9].map((i) => ({ t: b(3 + i * 0.125), kind: "tick", pitch: 1 + i * 0.04 })),
  { t: b(3), kind: "kick" },
  { t: b(4), kind: "kick" },
  { t: b(5), kind: "impact" }, // LINKED TO YOU.
  { t: b(5), kind: "whoosh", dur: b(1), dir: -1 }, // chain whips across
  { t: b(6), kind: "kick" },
  { t: b(6.5), kind: "whoosh", dur: b(0.5), dir: 1 },
  // 3 · résumé
  { t: b(7.9), kind: "thud" }, // card lands
  { t: b(8.4), kind: "scan", dur: b(1.6) },
  ...[9, 9.5, 10, 10.5].map((x, i) => ({ t: b(x), kind: "pop", pitch: 1 + i * 0.12 })),
  { t: b(11.5), kind: "whoosh", dur: b(0.5), dir: 1 },
  // 4 · match
  ...[12, 12.5, 13].map((x, i) => ({ t: b(x), kind: "card", pitch: 1 + i * 0.1 })),
  { t: b(13.5), kind: "kick" },
  { t: b(14), kind: "count", dur: b(1.6) },
  { t: b(15), kind: "badge" },
  { t: b(16.5), kind: "whoosh", dur: b(1), dir: -1 },
  // 5 · application kits (NEW)
  { t: b(17.5), kind: "impact" }, // NEW stamp
  ...[18.5, 19, 19.5].map((x) => ({ t: b(x), kind: "scramble", dur: b(0.45) })),
  { t: b(20), kind: "stamp" }, // tailored for Orbit Pay
  { t: b(20.25), kind: "type", dur: b(2) },
  ...[21, 21.5, 22].map((x, i) => ({ t: b(x), kind: "check", pitch: 1 + i * 0.12 })),
  { t: b(22.5), kind: "drop" }, // résumé PDF
  ...[23, 23.5, 24, 24.5].map((x, i) => ({ t: b(x), kind: "status", pitch: 1 + i * 0.12 })),
  { t: b(24.5), kind: "confetti" },
  // 6 · montage: one word per beat
  { t: b(25), kind: "riser", dur: b(4) },
  ...[25, 26, 27, 28].map((x, i) => ({ t: b(x), kind: i === 3 ? "glitch" : "kick" })),
  ...[25, 26, 27, 28].map((x) => ({ t: b(x), kind: "slam" })),
  // 7 · end card
  { t: b(29), kind: "impact" },
  { t: b(29), kind: "chord" },
  { t: b(29.5), kind: "tick", pitch: 1.3 },
  { t: b(30), kind: "tick", pitch: 1.5 },
];

/** a soft rhythm bed under the effects: beats on which the pulse plays */
export const PULSE = { from: 3, to: 29 };
