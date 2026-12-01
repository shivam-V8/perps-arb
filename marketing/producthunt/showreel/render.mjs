/**
 * Renders the showreel: seeks stage.html frame by frame in headless Chrome and
 * pipes the frames into ffmpeg, with sub-frame motion blur and the synthesized audio.
 *   node render.mjs                full render → ../out/chainmatch-showreel.mp4
 *   node render.mjs --sheet        stills every 0.5 s → ../out/showreel-sheet.png (fast check)
 *   node render.mjs --at 9.2,12    single stills at given times → ../out/showreel-at-<t>.png
 */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import * as cues from "./cues.mjs";
import { writeAudio } from "./audio.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "..", "out");
mkdirSync(OUT, { recursive: true });
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const FPS = 60;
const SUB = 5; // samples per frame, blended for motion blur
const SHUTTER = 0.5; // 180° shutter: samples span half a frame

const args = process.argv.slice(2);
const mode = args.includes("--sheet") ? "sheet" : args.includes("--at") ? "at" : "full";

function run(cmd, argv, opts = {}) {
  const p = spawn(cmd, argv, { stdio: ["pipe", "inherit", "inherit"], ...opts });
  const done = new Promise((res, rej) => p.on("close", (c) => (c === 0 ? res() : rej(new Error(`${cmd} exited ${c}`)))));
  return { p, done };
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--hide-scrollbars", "--force-device-scale-factor=1", "--disable-lcd-text", "--font-render-hinting=none"],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument((c) => (window.CUES = c), {
    BEAT: cues.BEAT,
    DURATION: cues.DURATION,
    SCENES: cues.SCENES,
    CUES: cues.CUES,
  });
  page.on("pageerror", (e) => console.error("page error:", e.message));
  await page.goto(`file://${join(HERE, "stage.html")}`, { waitUntil: "load", timeout: 120_000 });
  await page.evaluate(() => window.ready);
  const cdp = await page.createCDPSession();
  const grab = async (t, fmt = "jpeg") => {
    await page.evaluate((x) => window.seek(x), t);
    const { data } = await cdp.send("Page.captureScreenshot", { format: fmt, quality: fmt === "jpeg" ? 93 : undefined, optimizeForSpeed: true });
    return Buffer.from(data, "base64");
  };

  if (mode === "sheet" || mode === "at") {
    const times =
      mode === "sheet"
        ? Array.from({ length: Math.floor(cues.DURATION * 2) }, (_, i) => +(i * 0.5 + 0.25).toFixed(2))
        : args[args.indexOf("--at") + 1].split(",").map(Number);
    const dir = join(OUT, "showreel-stills");
    mkdirSync(dir, { recursive: true });
    for (const [i, t] of times.entries()) {
      const { writeFileSync } = await import("node:fs");
      const name = mode === "sheet" ? `s${String(i).padStart(2, "0")}.png` : `showreel-at-${t}.png`;
      writeFileSync(join(mode === "sheet" ? dir : OUT, name), await grab(t, "png"));
    }
    if (mode === "sheet") {
      const { done } = run("ffmpeg", ["-y", "-loglevel", "error", "-i", join(dir, "s%02d.png"), "-vf", `scale=384:-1,tile=6x${Math.ceil((cues.DURATION * 2) / 6)}:padding=4`, "-frames:v", "1", join(OUT, "showreel-sheet.png")]);
      await done;
      console.log("sheet → out/showreel-sheet.png (tile n, row-major ⇒ t = n·0.5 + 0.25 s)");
    } else console.log("stills →", times.map((t) => `out/showreel-at-${t}.png`).join(", "));
  } else {
    const wav = join(OUT, "showreel-audio.wav");
    writeAudio(wav);
    const mp4 = join(OUT, "chainmatch-showreel.mp4");
    const frames = Math.round(cues.DURATION * FPS);
    const ff = run("ffmpeg", [
      "-y", "-loglevel", "error",
      "-f", "image2pipe", "-framerate", String(FPS * SUB), "-c:v", "mjpeg", "-i", "-",
      "-i", wav,
      "-filter_complex", `[0:v]tmix=frames=${SUB},select='eq(mod(n\\,${SUB})\\,${SUB - 1})',setpts=N/(${FPS}*TB),format=yuv420p[v]`,
      "-map", "[v]", "-map", "1:a",
      "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-profile:v", "high", "-r", String(FPS),
      "-c:a", "aac", "-b:a", "320k", "-shortest", "-movflags", "+faststart",
      mp4,
    ]);
    const t0 = Date.now();
    for (let f = 0; f < frames; f++) {
      for (let s = 0; s < SUB; s++) {
        const t = (f + (s / (SUB - 1) - 1) * SHUTTER) / FPS; // samples end on the frame time
        const buf = await grab(Math.max(0, t));
        if (!ff.p.stdin.write(buf)) await new Promise((r) => ff.p.stdin.once("drain", r));
      }
      if (f % 60 === 0) console.log(`frame ${f}/${frames}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.p.stdin.end();
    await ff.done;
    console.log("video →", mp4);
  }
} finally {
  await browser.close();
}
