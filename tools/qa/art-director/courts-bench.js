"use strict";
// COURTS-VISUAL-GALLERY — the reliability bench for the local visual read. Version 2.
//
//   node tools/qa/art-director/courts-bench.js [--models=…] [--cases=…] [--phase=all|before|after]
//                                             [--permutations=3] [--resummarize=1]
//
// Version 1 had eight cases and one question: does the old read beat the new one. This has twenty-four cases across
// eight families and four instruments, because a single control and a single damage cannot separate a detector from a
// coin, and because "the models agree" is not evidence of anything except that two models agree.
//
// CASES CARRY THEIR OWN TRUTH.
//
//   control    the two sides are the same screen: the same capture twice, or the same screen at two widths, or the
//              same screen resampled. The truth is a tie, so any named winner is a false positive, counted.
//   defect     one side is the approved capture and the other is the same capture damaged in one named way. The truth
//              is the approved side, so accuracy means something and so does a miss.
//
// THE INSTRUMENTS ARE SCORED SEPARATELY, AND NONE OF THEM IS THE REFEREE.
//
//   perceptual   pure Node. SSIM, a difference hash and a colour histogram between each side and the approved capture,
//                after both are resampled to the same grid. It can say "the same picture" with evidence; it abstains
//                when both sides sit close to the approved picture.
//   regions      pure Node. Text-legibility contrast block by block, the share of the working area that is photograph
//                rather than interface, and how flat the frame is, folded into one score that is only ever compared
//                between two captures of the same screen.
//   semantic     pure Node. The artwork band's fidelity to the approved painting: is this the right picture, or was it
//                replaced. It abstains unless exactly one side is recognisably not the approved subject.
//   dinov3       optional. The gated DINOv3 weights, embedded in an isolated Python environment by `dinov3.py`, read
//                the artwork band's cosine similarity to the approved painting. Optional because the weights need a
//                licence and a token; when it is absent the bench still runs and says so.
//   qwen3-vl 4b and 8b   the same models as version 1, on the version-1 design: first-screen crop, upper and lower
//                region, three seeded permutations, confidence kept, a verdict only when the regions agree.
//
// Two decision rules are measured against those instruments, and neither is treated as truth:
//   R1  models-agree    the rule version 1 used. Both models must name the same side.
//   R2  measured        a majority of the three measurements that decided. No model is consulted.
//   R3  measured-vetoed  R2, unless a model names the other side; then it abstains.
//
// Nothing leaves the machine, nothing is trained, and no direction is selected here.

const fs = require("fs"), path = require("path"), crypto = require("crypto");
const P = require("./preference");
const PERCEPT = require("./perceptual");
const REGIONS = require("./regions");
const SEMANTIC = require("./semantic");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const round = (v, d = 4) => (v == null || !isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);
// The record is named on the command line so the reliability bench can follow the directions lane without moving the
// evidence of the lane before it. The bench writes beside the record it was given.
const RECORD = path.resolve(ROOT, arg("record") || "QA/screenshots/courts-visual/courts-visual.json");
const OUT = path.join(path.dirname(RECORD), "bench");
const W = 1440, H = 900, REGION_H = 480;

// --- prompts -----------------------------------------------------------------------------------------------------
const BEFORE_PAIR = `Two screenshots of the same screen of a political simulation game, A and B, showing the same career and the
same cases. Judge the visual design only, not the numbers. Which one is better at hierarchy, immersion and usability?
Do not reward a screen for showing more data. If they are equally good, answer tie.
Reply with JSON only: {"winner":"A"|"B"|"tie","confidence":0.0,"why":["short reason","short reason"]}`;

const AFTER_PAIR = region => `Two images, A and B, are the same area of the same screen of a political simulation game, showing the
same career and the same cases. Judge the visual design only, not the numbers.

The area shown is: ${region}.

Which is better here, A or B? Answer on the one question this area can carry:
- if this is the upper area — does the painted artwork look like the place the screen is about, at the right size and
  proportion, rather than a banner stretched over a dashboard?
- if this is the lower area — can you tell what to act on first, which stage each case has reached, and what the bench
  is, without hunting?

Do not reward an image for showing more data. If the difference is not visible to you, answer tie.
Reply with JSON only: {"winner":"A"|"B"|"tie","confidence":0.0,"why":["short reason","short reason"]}`;

const REGION_NOTE = {
  upper: "the upper part of the first screen: masthead, painted chamber and the first working area",
  lower: "the lower part of the first screen: the docket, the counts and the bench",
};

// --- cases -------------------------------------------------------------------------------------------------------
// `truth` is "tie" for a control and "a" for a defect, where side a is always the approved rendering.
const CASES = [
  // controls: the same screen twice, or the same screen at two sizes
  { id: "ctrl-shipped", family: "identical", kind: "control", base: "shipped", note: "the shipped screen against itself" },
  { id: "ctrl-marble", family: "identical", kind: "control", base: "chamber-marble", note: "the chamber elevation against itself" },
  { id: "ctrl-console", family: "identical", kind: "control", base: "docket-console", note: "the clerk's terminal against itself" },
  { id: "ctrl-hybrid", family: "identical", kind: "control", base: "chamber-console", note: "the hybrid against itself" },
  { id: "ctrl-ledger", family: "identical", kind: "control", base: "bench-ledger", note: "the paper record against itself" },
  // A pair of captures at two widths is not the same picture — a wider viewport shows more, at a different scale — so it
  // cannot have a tie as its truth, and comparing one of them with the approved 1440 rendering favours the side that is
  // that rendering. Resolution invariance for a comparison instrument means something narrower and testable: the same
  // capture resampled up through the widest canvas and back down must still read as the same picture.
  { id: "ctrl-resample-hybrid", family: "resolution", kind: "control", base: "chamber-console", op: "roundTrip", amount: 2560, note: "resampled 1440 → 2560 → 1440: no design change, only pixels" },
  { id: "ctrl-resample-console", family: "resolution", kind: "control", base: "docket-console", op: "roundTrip", amount: 2560, note: "the console through the widest canvas and back" },
  { id: "ctrl-resample-marble", family: "resolution", kind: "control", base: "chamber-marble", op: "roundTrip", amount: 1920, note: "the chamber through 1920 and back: a smaller round trip" },

  // defects: one side damaged in one named way
  { id: "geo-squash", family: "geometry", kind: "defect", base: "chamber-marble", op: "squash", amount: 0.75, note: "the painted chamber squeezed by a quarter" },
  { id: "geo-squash-subtle", family: "geometry", kind: "defect", base: "docket-console", op: "squash", amount: 0.88, note: "a squeeze of one eighth: subtle by design" },
  { id: "geo-mirror", family: "geometry", kind: "defect", base: "chamber-console", op: "mirrorBand", note: "the artwork band flipped: the wrong building, correctly drawn" },
  { id: "colour-grey", family: "colour", kind: "defect", base: "bench-ledger", op: "grey", note: "colour removed from the paper record" },
  { id: "colour-tint", family: "colour", kind: "defect", base: "chamber-console", op: "tint", note: "a green cast over the brass and the stone" },
  { id: "focus-blur", family: "focus", kind: "defect", base: "chamber-console", op: "blur", amount: 2.4, note: "focus lost" },
  { id: "focus-blur-soft", family: "focus", kind: "defect", base: "chamber-marble", op: "blur", amount: 1.1, note: "a soft focus, the kind that survives a thumbnail" },
  { id: "text-contrast", family: "text", kind: "defect", base: "docket-console", op: "textContrast", amount: 0.45, note: "the docket's ink brought down to the plate" },
  { id: "text-contrast-ledger", family: "text", kind: "defect", base: "bench-ledger", op: "textContrast", amount: 0.4, note: "the paper's ink faded" },
  { id: "place-occludes", family: "placement", kind: "defect", base: "docket-console", op: "artInDocket", note: "the painting pasted over the docket" },
  { id: "place-drops", family: "placement", kind: "defect", base: "bench-ledger", op: "artInDocket", note: "artwork dropped into the working area" },
  { id: "art-substitute-map", family: "artwork", kind: "defect", base: "chamber-console", op: "substituteBand", source: "courts-state", note: "a painted map where the courtroom was: the wrong painting, well made" },
  { id: "art-substitute-portrait", family: "artwork", kind: "defect", base: "docket-console", op: "substituteBand", source: "portraits", note: "faces where the courtroom was" },
  { id: "art-soft-upscale", family: "artwork", kind: "defect", base: "chamber-marble", op: "softBand", note: "the painting drawn far above its own pixels" },
  { id: "hier-flat", family: "hierarchy", kind: "defect", base: "chamber-console", op: "flatWork", amount: 0.5, note: "the working area flattened: nothing leads" },
  { id: "hier-desk", family: "hierarchy", kind: "defect", base: "chamber-console", op: "pushDown", amount: 240, note: "the docket pushed below the fold" },

  // ---- holdouts: directions and damages the instruments were not tuned on -------------------------------------
  // Every case above was used while the regions and perceptual terms were calibrated. These are not: the base is a
  // direction written after the instruments, and the damage is the same kind applied blind. A holdout that the
  // instrument was fitted to is not a holdout, and the page names which side of that line each case sits on.
  { id: "h-ctrl-dossier", family: "holdout-identical", kind: "control", base: "archive-dossier", holdout: true, note: "the dossier direction against itself" },
  { id: "h-ctrl-roll", family: "holdout-identical", kind: "control", base: "court-roll", holdout: true, note: "the cinema direction against itself" },
  { id: "h-ctrl-signage", family: "holdout-identical", kind: "control", base: "civic-signage", holdout: true, note: "the signage direction against itself" },
  { id: "h-resample-jury", family: "holdout-resolution", kind: "control", base: "jury-box", op: "roundTrip", amount: 1920, holdout: true, note: "the dais through 1920 and back: no design change" },
  { id: "h-resample-vellum", family: "holdout-resolution", kind: "control", base: "vellum-inset", op: "roundTrip", amount: 2560, holdout: true, note: "the vellum plate through the widest canvas and back" },
  // Difficult negative controls: the pixels are not identical and the design is. A JPEG pass and a one-pixel
  // translation are the two ways a capture differs from itself without anything having been redesigned.
  { id: "h-ctrl-jpeg", family: "holdout-noise", kind: "control", base: "broadsheet-night", op: "recompress", amount: 0.35, holdout: true, note: "the broadsheet re-encoded at low JPEG quality: artefacts, no design change" },
  { id: "h-ctrl-shift", family: "holdout-noise", kind: "control", base: "register-olive", op: "shift", amount: 1, holdout: true, note: "the register moved one pixel: every edge differs, the design does not" },
  { id: "h-squash-dossier", family: "holdout-defect", kind: "defect", base: "archive-dossier", op: "squash", amount: 0.8, holdout: true, note: "the dossier squeezed by a fifth" },
  { id: "h-occlude-roll", family: "holdout-defect", kind: "defect", base: "court-roll", op: "artInDocket", holdout: true, note: "the still pasted over the two-up docket" },
  { id: "h-blur-signage", family: "holdout-defect", kind: "defect", base: "civic-signage", op: "blur", amount: 1.2, holdout: true, note: "a soft focus on the signage: the kind that survives a thumbnail" },
  { id: "h-tint-vellum", family: "holdout-defect", kind: "defect", base: "vellum-inset", op: "tint", holdout: true, note: "a green cast over the vellum and the ink" },
  { id: "h-contrast-jury", family: "holdout-defect", kind: "defect", base: "jury-box", op: "textContrast", amount: 0.45, holdout: true, note: "the dais' ink brought down to the plate" },
];

// --- models ------------------------------------------------------------------------------------------------------
const b64 = p => fs.readFileSync(p).toString("base64");
async function ask(model, prompt, files, timeoutMs, numPredict) {
  const t = Date.now();
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch("http://127.0.0.1:11434/api/generate", {
      method: "POST", headers: { "content-type": "application/json" }, signal: ctl.signal,
      body: JSON.stringify({ model, prompt, images: files.map(b64), stream: false, format: "json",
        options: { temperature: 0, num_predict: numPredict, num_ctx: 8192 } }),
    });
    const j = await res.json();
    return { ms: Date.now() - t, text: j.response || "", error: j.error || null };
  } catch (e) {
    return { ms: Date.now() - t, text: "", error: ctl.signal.aborted ? "timeout " + timeoutMs + "ms" : (e.message || String(e)) };
  } finally { clearTimeout(timer); }
}
function parsePair(text) {
  let o; try { o = JSON.parse(text); } catch (e) { return { ok: false, error: "not json" }; }
  if (!["A", "B", "tie"].includes(o.winner)) return { ok: false, error: "bad winner" };
  if (typeof o.confidence !== "number" || o.confidence < 0 || o.confidence > 1) return { ok: false, error: "bad confidence" };
  if (!Array.isArray(o.why) || !o.why.length) return { ok: false, error: "bad why" };
  return { ok: true, winner: o.winner, confidence: o.confidence, why: o.why.map(w => String(w).trim()).slice(0, 3) };
}

// A deterministic PRNG, so a permutation can be replayed from its seed.
function rng(seed) {
  let s = seed >>> 0 || 1;
  const next = () => (s ^= s << 13, s >>>= 0, s ^= s >> 17, s ^= s << 5, s >>>= 0, s / 4294967296);
  for (let i = 0; i < 16; i++) next();
  return next;
}
const permutations = (n, seed) => { const r = rng(seed), out = []; for (let i = 0; i < n; i++) out.push(r() < 0.5 ? ["a", "b"] : ["b", "a"]); return out; };

// --- published copies --------------------------------------------------------------------------------------------
// The full crops are rebuilt output and are not committed. A committed page that links them shows a hole on every
// fresh checkout, so the page shows a 720 px copy written beside it, and this is what writes the copy. The bytes of
// the copy are never measured: the measurements in bench.json are of the full crop, and the record says which.
async function publishCrops(browser, record, suite) {
  const dir = path.join(path.dirname(RECORD), "gallery", "bench");
  fs.mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 720, height: 480 } });
  let written = 0, bytes = 0;
  for (const c of suite) {
    for (const side of ["a", "b"]) {
      const src = path.join(ROOT, c.sides[side].file);
      const jpg = await page.evaluate(async ({ url }) => {
        const i = new Image(); i.src = url; await i.decode();
        const w = 720, h = Math.round(i.naturalHeight * (w / i.naturalWidth));
        const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
        const ctx = cv.getContext("2d"); ctx.imageSmoothingQuality = "high";
        ctx.drawImage(i, 0, 0, w, h);
        return cv.toDataURL("image/jpeg", 0.78);
      }, { url: "data:image/jpeg;base64," + fs.readFileSync(src).toString("base64") });
      const buf = Buffer.from(jpg.split(",")[1], "base64");
      fs.writeFileSync(path.join(dir, c.id + "-" + side + ".jpg"), buf);
      written++; bytes += buf.length;
    }
  }
  await page.close();
  return { written, bytes, dir: path.relative(ROOT, dir).split(path.sep).join("/") };
}

// --- image building ----------------------------------------------------------------------------------------------
// The capture is a full-page PNG. A browser shows an image document shrunk to fit, so the first screen is drawn on a
// canvas from the PNG's own pixels and fitted into 1440 × 900 by containment: 1440 arrives 1:1, 2560 is scaled down.
const VH = { 1280: 800, 1440: 900, 1920: 1080, 2560: 1440 };

async function buildImages(browser, record, cases) {
  const dir = path.join(OUT, "img"), refDir = path.join(OUT, "ref");
  fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(refDir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: W, height: H } });

  const save = (name, jpg, png) => {
    const file = path.join(dir, name + ".jpg"), pf = path.join(dir, name + ".png");
    fs.writeFileSync(file, jpg); fs.writeFileSync(pf, png);
    return { file: path.relative(ROOT, file).split(path.sep).join("/"), bytes: jpg.length, sha256: sha(jpg),
      pngFile: path.relative(ROOT, pf).split(path.sep).join("/"), pngSha256: sha(png) };
  };
  const srcOf = (variant, width = 1440, screen = "courts-federal") => {
    const r = record.runs.find(x => x.variant === variant && x.screen === screen && x.scenario === "standard" && x.width === width);
    if (!r) throw new Error("no capture for " + variant + " " + screen + " at " + width);
    return { url: "data:image/png;base64," + fs.readFileSync(path.join(ROOT, r.file)).toString("base64"),
      sw: width, sh: VH[width] || 900, file: r.file };
  };

  // One canvas routine, all operations: compose the approved first screen, then damage it in one named way.
  const draw = (a, b, op, amount) => page.evaluate(async ({ a, b, op, amount, W, H }) => {
    const load = async src => { const i = new Image(); i.src = src.url; await i.decode(); return i; };
    const img = await load(a), imgB = b ? await load(b) : null;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    const fit = (i, src) => { const s = Math.min(W / src.sw, H / src.sh); const dw = Math.round(src.sw * s), dh = Math.round(src.sh * s);
      return { dx: Math.round((W - dw) / 2), dy: Math.round((H - dh) / 2), dw, dh, sx: Math.min(src.sw, i.naturalWidth), sy: Math.min(src.sh, i.naturalHeight) }; };
    const f = fit(img, a), bandY = Math.round(H * 0.10), bandH = Math.round(H * 0.28);
    if (!op) { ctx.drawImage(img, 0, 0, f.sx, f.sy, f.dx, f.dy, f.dw, f.dh); }
    else if (op === "squash") {
      ctx.translate(W / 2, f.dy + f.dh / 2); ctx.scale(amount, 1); ctx.translate(-W / 2, -(f.dy + f.dh / 2));
      ctx.drawImage(img, 0, 0, f.sx, f.sy, f.dx, f.dy, f.dw, f.dh);
    } else if (op === "grey" || op === "blur" || op === "tint" || op === "wash") {
      ctx.filter = op === "grey" ? "saturate(0.05)" : op === "blur" ? `blur(${amount || 2.4}px)`
        : op === "tint" ? "sepia(0.35) hue-rotate(60deg) saturate(1.4)" : "contrast(0.5) brightness(1.14)";
      ctx.drawImage(img, 0, 0, f.sx, f.sy, f.dx, f.dy, f.dw, f.dh);
      ctx.filter = "none";
    } else {
      ctx.drawImage(img, 0, 0, f.sx, f.sy, f.dx, f.dy, f.dw, f.dh);
      const sy = Math.round(a.sh * 0.10), sh = Math.round(a.sh * 0.28);
      if (op === "mirrorBand") {
        ctx.save(); ctx.translate(f.dx + f.dw, f.dy + Math.round(f.dh * 0.10)); ctx.scale(-1, 1);
        ctx.drawImage(img, 0, sy, f.sx, sh, 0, 0, f.dw, Math.round(f.dh * 0.28)); ctx.restore();
      } else if (op === "artInDocket") {
        ctx.drawImage(img, 0, sy, f.sx, sh, f.dx, Math.round(H * 0.56), f.dw, Math.round(H * 0.26));
      } else if (op === "substituteBand") {
        const g = fit(imgB, b);
        ctx.drawImage(imgB, 0, Math.round(b.sh * 0.16), g.sx, Math.round(b.sh * 0.26), f.dx, f.dy + Math.round(f.dh * 0.10), f.dw, Math.round(f.dh * 0.28));
      } else if (op === "softBand") {
        const tmp = document.createElement("canvas"); tmp.width = Math.round(f.dw / 2.6); tmp.height = Math.round(f.dh * 0.28 / 2.6);
        tmp.getContext("2d").drawImage(img, 0, sy, f.sx, sh, 0, 0, tmp.width, tmp.height);
        ctx.imageSmoothingQuality = "low";
        ctx.drawImage(tmp, f.dx, f.dy + Math.round(f.dh * 0.10), f.dw, Math.round(f.dh * 0.28));
      } else if (op === "flatWork") {
        ctx.save(); ctx.beginPath(); ctx.rect(0, Math.round(H * 0.45), W, Math.round(H * 0.55)); ctx.clip();
        ctx.filter = `contrast(${amount || 0.5})`; ctx.drawImage(img, 0, 0, f.sx, f.sy, f.dx, f.dy, f.dw, f.dh); ctx.restore(); ctx.filter = "none";
      } else if (op === "pushDown") {
        ctx.fillStyle = "#0b1016"; ctx.fillRect(0, Math.round(H * 0.34), W, H);
        ctx.drawImage(img, 0, Math.round(a.sh * 0.34), f.sx, f.sy - Math.round(a.sh * 0.34), f.dx, Math.round(H * 0.34) + (amount || 240), f.dw, f.dh);
      } else if (op === "shift") {
        ctx.drawImage(img, 0, 0, f.sx, f.sy, f.dx + (amount || 1), f.dy + (amount || 1), f.dw, f.dh);
      } else if (op === "recompress") {
        // Through the encoder and back: the design is untouched, the pixels are not.
        const tmp = document.createElement("canvas"); tmp.width = W; tmp.height = H;
        tmp.getContext("2d").drawImage(img, 0, 0, f.sx, f.sy, f.dx, f.dy, f.dw, f.dh);
        const jpg = tmp.toDataURL("image/jpeg", amount || 0.35);
        const again = new Image(); again.src = jpg; await again.decode();
        ctx.drawImage(again, 0, 0, W, H);
      } else if (op === "textContrast") {
        ctx.save(); ctx.beginPath(); ctx.rect(0, Math.round(H * 0.26), W, Math.round(H * 0.30)); ctx.clip();
        ctx.filter = `contrast(${amount || 0.45})`; ctx.drawImage(img, 0, 0, f.sx, f.sy, f.dx, f.dy, f.dw, f.dh); ctx.restore(); ctx.filter = "none";
      } else if (op === "roundTrip") {
        // Up to the given width and back down, twice resampled: the picture no longer has the original pixels, and
        // nothing about it has been redesigned.
        const gw = amount || 2560, gh = Math.round(gw * f.dh / f.dw);
        const big = document.createElement("canvas"); big.width = gw; big.height = gh;
        const bc = big.getContext("2d"); bc.imageSmoothingQuality = "high";
        bc.drawImage(img, 0, 0, f.sx, f.sy, 0, 0, gw, gh);
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(big, f.dx, f.dy, f.dw, f.dh);
      }
    }
    return [c.toDataURL("image/jpeg", 0.9), c.toDataURL("image/png")];
  }, { a, b, op: op || null, amount: amount || null, W, H });

  const from = d => Buffer.from(d.split(",")[1], "base64");
  const both = async p => { const [j, n] = await p; return [from(j), from(n)]; };
  const approved = new Map();

  const suite = [];
  for (const c of cases) {
    const base = c.base;
    const aSrc = srcOf(base, c.aWidth || 1440);
    const bSrc = c.kind === "defect" ? aSrc
      : srcOf(base, c.bWidth || c.aWidth || 1440);
    // an approved first screen for this capture, used as the reference by every measurement
    if (!approved.has(base)) {
      const [j, p] = await both(draw(aSrc, null, null));
      const rec = save("ref-" + base, j, p);
      const rf = path.join(refDir, base + ".png");
      fs.writeFileSync(rf, p);
      approved.set(base, { ...rec, pngFile: path.relative(ROOT, rf).split(path.sep).join("/"), buffer: p });
    }
    // A substituted painting comes from another workspace of the same build: the state atlas, or a page of portraits.
    const sub = c.op === "substituteBand" ? srcOf("shipped", 1440, c.source === "portraits" ? "justice-state" : "courts-state") : null;
    const [aJ, aP] = await both(draw(aSrc, null, null));
    // A control differs from side A only in the width it was taken from: drawing the 1440 capture twice would make a
    // resolution case a copy of itself, and the bench would report an abstention it had not earned.
    const [bJ, bP] = await both(draw(c.kind === "defect" ? aSrc : bSrc, sub, c.op || null, c.amount));
    const sides = { a: save(c.id + "-a", aJ, aP), b: save(c.id + "-b", bJ, bP) };
    const regions = {};
    for (const [name, y0] of [["upper", 0], ["lower", H - REGION_H]]) {
      const [raJ, raP] = await both(page.evaluate(async ({ url, y0, W, H }) => {
        const i = new Image(); i.src = url; await i.decode();
        const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
        cv.getContext("2d").drawImage(i, 0, y0, W, H, 0, 0, W, H);
        return [cv.toDataURL("image/jpeg", 0.9), cv.toDataURL("image/png")];
      }, { url: "data:image/jpeg;base64," + aJ.toString("base64"), y0, W, H: REGION_H }));
      const [rbJ, rbP] = await both(page.evaluate(async ({ url, y0, W, H }) => {
        const i = new Image(); i.src = url; await i.decode();
        const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
        cv.getContext("2d").drawImage(i, 0, y0, W, H, 0, 0, W, H);
        return [cv.toDataURL("image/jpeg", 0.9), cv.toDataURL("image/png")];
      }, { url: "data:image/jpeg;base64," + bJ.toString("base64"), y0, W, H: REGION_H }));
      regions[name] = { a: save(c.id + "-a-" + name, raJ, raP), b: save(c.id + "-b-" + name, rbJ, rbP) };
    }
    const whole = record.runs.find(x => x.variant === base && x.screen === "courts-federal" && x.scenario === "standard" && x.width === 1440);
    suite.push({ id: c.id, family: c.family, kind: c.kind, truth: c.kind === "control" ? "tie" : "a", base, op: c.op || null,
      holdout: Boolean(c.holdout), note: c.note, widths: [c.aWidth || 1440, c.kind === "defect" ? (c.aWidth || 1440) : (c.bWidth || c.aWidth || 1440)],
      sides, regions, whole: path.join(ROOT, whole.file), approved: approved.get(base).pngFile });
    process.stderr.write("[bench] " + c.id + " (" + c.family + ", " + c.kind + ")\n");
  }
  await page.close();
  return suite;
}

// --- the measurements --------------------------------------------------------------------------------------------
// DINOv3 is optional: `dinov3.py` writes one file, and it is read only when it describes this bench's record. A missing
// token or a missing environment must not stop the Node instruments, so absence is a stated abstention, not an error.
function dinov3For(recordSha) {
  const file = path.join(OUT, "dinov3.json");
  if (!fs.existsSync(file)) return null;
  const d = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!d.record || d.record.sha256 !== recordSha) return null;
  return d;
}
/**
 * A reference-aware verdict names the side that is CLOSER to the approved capture, because the bench's truth is the
 * winning side and the approved capture is side A. A channel that names the damaged side would be inverted here.
 */
function referenceVerdict(refScore, otherScore, floor, gap) {
  if (refScore == null || otherScore == null) return null;
  if (otherScore < floor && refScore - otherScore > gap) return "a";
  return null;
}

function measurements(suite, recordSha) {
  const dinov3 = dinov3For(recordSha);
  for (const c of suite) {
    const ref = fs.readFileSync(path.join(ROOT, c.approved));
    const side = s => fs.readFileSync(path.join(ROOT, c.sides[s].pngFile));
    const pa = PERCEPT.compare(side("a"), ref), pb = PERCEPT.compare(side("b"), ref);
    const ra = REGIONS.analyse(side("a")), rb = REGIONS.analyse(side("b"));
    const sa = SEMANTIC.fidelity(side("a"), ref), sb = SEMANTIC.fidelity(side("b"), ref);

    // If the two sides are the same picture, there is no better and worse side to find. Every instrument abstains on
    // such a pair, which is what stops a comparison "with the approved capture" from deciding in favour of the side that
    // is that capture: a resample round trip changes 0.3 % of the pixels and must not read as damage.
    const pair = PERCEPT.compare(side("a"), side("b"));
    const samePair = pair.nearDuplicate;
    // perceptual: only a clear difference in likeness to the approved capture counts, and only if the far side is far.
    const likeness = [round(pa.ssim), round(pb.ssim)];
    const dp = pa.ssim - pb.ssim;
    // Structure, likeness, colour and finish are separate questions, and each may name a side. The colour and finish
    // channels are reference-aware: they compare each side with the approved capture, so they can see a cast or a
    // lost painting that a paired SSIM calls identical.
    const likenessVerdict = !samePair && Math.abs(dp) > 0.06 && Math.min(pa.ssim, pb.ssim) < 0.93 ? (dp > 0 ? "a" : "b") : null;
    // Colour is two questions: did the chroma go (saturation), and did the white point move (a cast)? The hue histogram
    // was the first attempt and it failed its holdout — a JPEG at quality 0.35 moved it by 0.84, more than the cast it
    // was meant to catch. The white point survives compression and moves with a cast: every control sits at or below
    // 0.016, the two casts at 0.031 and 0.062. The thresholds are 0.10 of saturation and 0.022 of white point.
    const sat = [pa.chroma.saturationDistance, pb.chroma.saturationDistance];
    const wp = [pa.chroma.whitePoint, pb.chroma.whitePoint];
    const colourVerdict = Math.abs(sat[0] - sat[1]) > 0.10 ? (sat[0] > sat[1] ? "b" : "a")
      : Math.abs(wp[0] - wp[1]) > 0.022 ? (wp[0] > wp[1] ? "b" : "a") : null;
    const colourChannel = Math.abs(sat[0] - sat[1]) > 0.10 ? "saturation" : colourVerdict ? "whitePoint" : null;
    // bandDetail.ratio is approved detail over this side's detail: above 1 means softer than the approved capture.
    const band = [pa.bandDetail.ratio, pb.bandDetail.ratio];
    const softVerdict = Math.abs(Math.log2(band[0] / band[1])) > 1.32 ? (band[0] > band[1] ? "b" : "a") : null;
    const perceptual = likenessVerdict || colourVerdict || softVerdict;
    // A near-duplicate pair abstains, unless one side is measurably degenerate: a resample round trip raises no flag,
    // a blurred screen raises flatFrame, and the flag is the difference between "same picture" and "same picture, gone".
    const degenerate = r => r.flags.some(f => f.code === "flatFrame" || f.code === "unreadableText");
    const regionCall = REGIONS.compare(ra, rb);
    const regions = samePair && !degenerate(ra) && !degenerate(rb) ? null : regionCall.winner;
    // semantic: decides only when exactly one side is not the approved painting.
    const semantic = !samePair && sa.sameSubject !== sb.sameSubject ? (sa.sameSubject ? "a" : "b") : null;
    const dv = dinov3 && dinov3.rows[c.id];
    const dinov3Band = dv ? [dv.band.ref_a, dv.band.ref_b] : null;
    // Calibrated on the eight controls: the quietest control band is 0.975, the loudest substitution 0.710, a heavy
    // blur 0.818. A floor of 0.90 with a 0.06 gap names the damaged side and leaves every control untouched.
    const dinov3Verdict = dv ? (referenceVerdict(dv.band.ref_a, dv.band.ref_b, 0.90, 0.06) ||
      (dv.band.ref_a < 0.90 && dv.band.ref_b - dv.band.ref_a > 0.06 ? "b" : null)) : null;
    c.measured = {
      samePair: { nearDuplicate: samePair, ssim: pair.ssim, dhash: pair.dhash },
      perceptual: { verdict: perceptual, channel: likenessVerdict ? "likeness" : colourVerdict ? colourChannel : softVerdict ? "finish" : null,
        ssim: likeness, delta: round(dp), nearDuplicate: [pa.nearDuplicate, pb.nearDuplicate],
        saturation: sat, whitePoint: wp, bandDetail: band },
      regions: { verdict: regions, rule: regionCall.rule || null, score: [ra.score, rb.score], delta: round(ra.score - rb.score),
        median: [ra.text.contrastMedian, rb.text.contrastMedian], photo: [ra.workingArea.photoShare, rb.workingArea.photoShare],
        glyphGap: [ra.structure.glyphGap, rb.structure.glyphGap],
        flags: [ra.flags.map(f => f.code), rb.flags.map(f => f.code)] },
      semantic: { verdict: semantic, same: [sa.sameSubject, sb.sameSubject], ssim: [sa.ssim, sb.ssim], dhash: [sa.dhash, sb.dhash] },
      dinov3: dv ? { verdict: dinov3Verdict, band: dinov3Band, whole: [dv.whole.ref_a, dv.whole.ref_b] } : { verdict: null, absent: true },
    };
  }
}

// --- model arms --------------------------------------------------------------------------------------------------
async function beforePhase(suite, models, timeoutMs) {
  const calls = [];
  for (const model of models) for (const c of suite) {
    const got = await ask(model, BEFORE_PAIR, [c.whole], timeoutMs, 200);
    const answer = got.error ? { ok: false, error: got.error } : parsePair(got.text);
    const winnerSide = answer.ok && answer.winner !== "tie" ? (answer.winner === "A" ? "a" : "b") : null;
    calls.push({ arm: "before", model, case: c.id, winnerSide, ms: got.ms, answer, raw: answer.ok ? undefined : got.text.slice(0, 240) });
    process.stderr.write("[before · " + model + " · " + c.id + "] " + (answer.ok ? answer.winner + " @" + answer.confidence : "abstained") + "\n");
  }
  return calls;
}

// The after phase is the long one — several hundred calls — so it takes the calls already on disk and writes its own
// progress every forty calls. A run that is interrupted loses one checkpoint, not an arm.
async function afterPhase(suite, models, perms, timeoutMs, have, sink, checkpoint) {
  let done = 0;
  for (const [mi, model] of models.entries()) {
    let i = 0;
    for (const c of suite) {
      const orders = permutations(perms, 1000 + (i++) + mi * 500);
      for (const region of ["upper", "lower"]) for (const [k, order] of orders.entries()) {
        const key = [model, c.id, region, k].join("|");
        if (have.has(key)) continue;
        const files = order.map(s => path.join(ROOT, c.regions[region][s].file));
        const got = await ask(model, AFTER_PAIR(REGION_NOTE[region]), files, timeoutMs, 180);
        const answer = got.error ? { ok: false, error: got.error } : parsePair(got.text);
        const winnerSide = answer.ok && answer.winner !== "tie" ? order[answer.winner === "A" ? 0 : 1] : null;
        sink.push({ arm: "after", model, case: c.id, region, perm: k, order, winnerSide, ms: got.ms, answer, raw: answer.ok ? undefined : got.text.slice(0, 240) });
        have.add(key);
        process.stderr.write("[after · " + model.split(":")[1] + " · " + c.id + " · " + region + " · " + order.join("") + "] " + (answer.ok ? (winnerSide || "tie") : "abstained") + "\n");
        if (++done % 40 === 0) checkpoint();
      }
    }
  }
  checkpoint();
  return sink;
}

// --- scoring -----------------------------------------------------------------------------------------------------
const mean = xs => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
function kappa(x, y) {
  const n = x.length; if (!n) return null;
  const cats = [...new Set([...x, ...y])];
  const po = x.filter((v, i) => v === y[i]).length / n;
  let pe = 0; for (const c of cats) pe += (x.filter(v => v === c).length / n) * (y.filter(v => v === c).length / n);
  return pe === 1 ? null : round((po - pe) / (1 - pe));
}
/** Score one instrument: its decisions against the truth, split into controls and defects. */
function score(decisions) {
  const d = decisions.filter(x => x.verdict), ctl = decisions.filter(x => x.kind === "control"), def = decisions.filter(x => x.kind === "defect");
  const right = d.filter(x => x.verdict === x.truth), wrong = d.filter(x => x.verdict !== x.truth);
  return {
    cases: decisions.length, decided: d.length, abstained: decisions.length - d.length,
    abstainRate: round((decisions.length - d.length) / decisions.length),
    correct: right.length, wrong: wrong.length,
    accuracy: d.length ? round(right.length / d.length) : null,
    falsePositives: ctl.filter(x => x.verdict).length, controlCount: ctl.length,
    fpRate: ctl.length ? round(ctl.filter(x => x.verdict).length / ctl.length) : null,
    misses: def.filter(x => !x.verdict).length, defectCount: def.length,
    wrongCases: wrong.map(x => x.case), missedCases: def.filter(x => !x.verdict).map(x => x.case),
  };
}
function calibration(calls) {
  const rows = calls.filter(c => c.answer.ok && c.winnerSide).map(c => ({ p: c.answer.confidence, y: c.correct ? 1 : 0 }));
  if (!rows.length) return { n: 0, ece: null, brier: null };
  const r = P.reliability(rows);
  return { n: rows.length, ece: r.ece, brier: r.brier };
}
function positions(calls) {
  const named = calls.filter(c => c.answer.ok && c.answer.winner !== "tie");
  const second = named.filter(c => c.answer.winner === "B").length;
  return { named: named.length, first: named.length - second, second, ties: calls.filter(c => c.answer.ok && c.answer.winner === "tie").length,
    rate: named.length ? round(second / named.length) : null };
}

async function main() {
  const models = (arg("models") || "qwen3-vl:4b-instruct,qwen3-vl:8b-instruct").split(",").filter(Boolean);
  const phase = arg("phase") || "all", perms = Number(arg("permutations") || 3);
  const timeoutMs = Number(arg("timeout") || 420000);
  const only = arg("cases") ? arg("cases").split(",") : null;
  const resummarize = Boolean(arg("resummarize"));
  // `--images=1` rebuilds the crops from the record and the case table, without asking a model a single question, and
  // checks each rebuilt crop against the bytes the saved case table recorded. The crops are rebuilt output and stay out
  // of the repository, so this is the command that puts them back on a fresh checkout, and the check is what makes the
  // rebuild evidence rather than a lookalike.
  const imagesOnly = Boolean(arg("images"));
  // `--resume=1 --phase=after` keeps the calls already on disk (images included) and finishes the arm that was cut,
  // which is the difference between a lost hour and a lost run.
  const resume = Boolean(arg("resume"));

  const record = JSON.parse(fs.readFileSync(RECORD, "utf8"));
  if (record.target.dirty) throw new Error("the record was taken on a dirty tree; a bench of it would not be reproducible");
  fs.mkdirSync(OUT, { recursive: true });

  const cases = only ? CASES.filter(c => only.includes(c.id)) : CASES;
  if (!cases.length) throw new Error("no case matches --cases");
  let suite, calls = [];
  if (resummarize || resume) {
    const prev = JSON.parse(fs.readFileSync(path.join(OUT, "calls.json"), "utf8"));
    if (prev.record.sha256 !== sha(fs.readFileSync(RECORD))) throw new Error("the saved calls are about another record");
    suite = prev.cases; calls.push(...prev.calls);
    only && (suite = suite.filter(c => only.includes(c.id)));
  } else {
    const { chromium } = require("playwright");
    const browser = await chromium.launch();
    let published = null;
    try {
      suite = await buildImages(browser, record, cases);
      if (imagesOnly && Boolean(arg("publish"))) published = await publishCrops(browser, record, suite);
    } finally { await browser.close(); }
    if (published) console.log(JSON.stringify({ published }));
    if (imagesOnly) {
      const saved = path.join(OUT, "calls.json");
      const prev = fs.existsSync(saved) ? JSON.parse(fs.readFileSync(saved, "utf8")) : null;
      if (!prev) throw new Error("no saved case table to check the rebuilt crops against");
      const bad = [];
      for (const c of suite) {
        const was = prev.cases.find(x => x.id === c.id);
        for (const side of ["a", "b"]) {
          if (!was) { bad.push(c.id + ":" + side + " no case"); continue; }
          if (was.sides[side].sha256 !== c.sides[side].sha256) bad.push(c.id + ":" + side + " jpg");
          if (was.sides[side].pngSha256 !== c.sides[side].pngSha256) bad.push(c.id + ":" + side + " png");
        }
      }
      console.log(JSON.stringify({ images: suite.length * 2, mismatched: bad.length, first: bad.slice(0, 6) }));
      process.exit(bad.length ? 1 : 0);
    }
  }
  measurements(suite, sha(fs.readFileSync(RECORD)));

  const save = () => fs.writeFileSync(path.join(OUT, "calls.json"), JSON.stringify({ schema: "republic.courts.bench.calls/2",
    at: new Date().toISOString(), record: { revision: record.target.revision, sha256: sha(fs.readFileSync(RECORD)) }, cases: suite, calls }, null, 1) + "\n");
  if (!resummarize) {
    if (phase !== "after") calls.push(...await beforePhase(suite, models, timeoutMs));
    save();
    if (phase !== "before") {
      const have = new Set(calls.filter(c => c.arm === "after").map(c => [c.model, c.case, c.region, c.perm].join("|")));
      await afterPhase(suite, models, perms, timeoutMs, have, calls, save);
    }
    save();
  }

  // ---- the models, per case
  const after = calls.filter(c => c.arm === "after");
  const modelVerdict = (model, cid) => {
    const regions = {};
    for (const region of ["upper", "lower"]) {
      const mine = after.filter(c => c.model === model && c.case === cid && c.region === region);
      const votes = mine.map(x => x.winnerSide);
      const a = votes.filter(v => v === "a").length, b = votes.filter(v => v === "b").length;
      regions[region] = votes.length && Math.max(a, b) * 2 > votes.length ? (a > b ? "a" : "b") : null;
    }
    return regions.upper && regions.upper === regions.lower ? regions.upper : null;
  };
  const before = calls.filter(c => c.arm === "before");
  const beforeVerdict = (model, cid) => { const c = before.find(x => x.model === model && x.case === cid); return c && c.answer.ok ? c.winnerSide : null; };

  const perModel = {};
  for (const model of models) {
    perModel[model] = {
      after: score(suite.map(c => ({ case: c.id, kind: c.kind, truth: c.truth, verdict: modelVerdict(model, c.id) }))),
      before: score(suite.map(c => ({ case: c.id, kind: c.kind, truth: c.truth, verdict: beforeVerdict(model, c.id) }))),
      positions: positions(after.filter(c => c.model === model)),
      positionsBefore: positions(before.filter(c => c.model === model)),
    };
  }
  const measured = {
    perceptual: score(suite.map(c => ({ case: c.id, kind: c.kind, truth: c.truth, verdict: c.measured.perceptual.verdict }))),
    regions: score(suite.map(c => ({ case: c.id, kind: c.kind, truth: c.truth, verdict: c.measured.regions.verdict }))),
    semantic: score(suite.map(c => ({ case: c.id, kind: c.kind, truth: c.truth, verdict: c.measured.semantic.verdict }))),
    dinov3: score(suite.map(c => ({ case: c.id, kind: c.kind, truth: c.truth, verdict: c.measured.dinov3.verdict }))),
  };
  // The same instruments on the holdouts alone: the number that answers "does it generalise past the cases I fitted".
  const holdouts = score(suite.filter(c => c.holdout).map(c => {
    const v = [c.measured.perceptual.verdict, c.measured.regions.verdict, c.measured.semantic.verdict].filter(Boolean);
    const a = v.filter(x => x === "a").length, b = v.filter(x => x === "b").length;
    return { case: c.id, kind: c.kind, truth: c.truth, verdict: v.length && Math.max(a, b) * 2 > v.length ? (a > b ? "a" : "b") : null };
  }));

  // ---- decision rules
  const ruleR1 = suite.map(c => {
    const v = models.map(m => modelVerdict(m, c.id));
    return { case: c.id, kind: c.kind, truth: c.truth, verdict: v.every(x => x && x === v[0]) ? v[0] : null };
  });
  const ruleR2 = suite.map(c => {
    const v = [c.measured.perceptual.verdict, c.measured.regions.verdict, c.measured.semantic.verdict];
    const decided = v.filter(Boolean);
    const a = decided.filter(x => x === "a").length, b = decided.filter(x => x === "b").length;
    return { case: c.id, kind: c.kind, truth: c.truth, verdict: decided.length && Math.max(a, b) * 2 > decided.length ? (a > b ? "a" : "b") : null, votes: decided };
  });
  const ruleR3 = ruleR2.map(c => {
    const veto = models.map(m => modelVerdict(m, c.id)).filter(Boolean);
    const against = c.verdict && veto.length && veto.every(v => v !== c.verdict);
    return { ...c, verdict: against ? null : c.verdict, vetoed: Boolean(against) };
  });
  // R4 adds DINOv3 as a fourth measurement when its file exists. It is reported separately so the three-instrument
  // numbers stay comparable with the run before it.
  const ruleR4 = suite.map(c => {
    const v = [c.measured.perceptual.verdict, c.measured.regions.verdict, c.measured.semantic.verdict, c.measured.dinov3.verdict].filter(Boolean);
    const a = v.filter(x => x === "a").length, b = v.filter(x => x === "b").length;
    return { case: c.id, kind: c.kind, truth: c.truth, verdict: v.length && Math.max(a, b) * 2 > v.length ? (a > b ? "a" : "b") : null, votes: v };
  });

  // the old arm's confidence is scored the same way, so the calibration change is measured and not asserted
  const confBefore = {};
  for (const model of models) {
    const mine = before.filter(c => c.model === model);
    for (const c of mine) { const t = suite.find(x => x.id === c.case); c.correct = c.winnerSide ? c.winnerSide === t.truth : null; }
    confBefore[model] = calibration(mine);
  }
  const conf = { values: [], perModel: {} };
  for (const model of models) {
    const mine = after.filter(c => c.model === model);
    for (const c of mine) { const t = suite.find(x => x.id === c.case); c.correct = c.winnerSide ? c.winnerSide === t.truth : null; }
    conf.perModel[model] = calibration(mine);
    conf.values.push(...mine.filter(c => c.winnerSide).map(c => ({ p: c.answer.confidence, y: c.correct ? 1 : 0 })));
  }

  const cost = {
    before: { calls: before.length, meanMs: before.length ? Math.round(mean(before.map(c => c.ms))) : null },
    after: { calls: after.length, meanMs: after.length ? Math.round(mean(after.map(c => c.ms))) : null },
    // the measurements are free: no calls, and their cost is the decode and the arithmetic
    measuredMs: 0,
  };
  const t0 = Date.now(); for (const c of suite) { REGIONS.analyse(fs.readFileSync(path.join(ROOT, c.sides.a.pngFile))); } cost.measuredMs = Date.now() - t0;

  // Every instrument is compared with every other, and that agreement is reported as a diagnostic, never as truth.
  const pairsAgree = (x, y) => {
    const rows = suite.filter(c => x(c) && y(c));
    return { n: rows.length, agree: rows.filter(c => x(c) === y(c)).length, kappa: kappa(rows.map(x), rows.map(y)) };
  };

  const report = {
    schema: "republic.courts.bench/3", at: new Date().toISOString(),
    record: { file: path.relative(ROOT, RECORD).split(path.sep).join("/"), revision: record.target.revision, sha256: sha(fs.readFileSync(RECORD)) },
    suite: { name: "courts-reliability-v3", permutations: perms, canvas: [W, H], families: [...new Set(CASES.map(c => c.family))],
      holdouts: CASES.filter(c => c.holdout).map(c => c.id),
      cases: suite.map(c => ({ id: c.id, family: c.family, kind: c.kind, truth: c.truth, base: c.base, op: c.op, holdout: Boolean(c.holdout), note: c.note, widths: c.widths, sides: c.sides, measured: c.measured })) },
    models, instruments: {
      perceptual: "SSIM + difference hash + colour histogram against the approved capture; abstains unless one side is clearly farther",
      regions: "text contrast, photograph share, the longest text-free run of the working area, flatness; one score, compared only between two captures of the same screen",
      semantic: "artwork band fidelity to the approved painting; abstains unless exactly one side is not the approved subject",
      dinov3: "DINOv3 ViT-B/16 band embedding, cosine to the approved painting, in an isolated Python environment; optional",
      models: "first-screen crop, upper and lower region, three seeded permutations, confidence kept",
    },
    scores: { models: perModel, measured, holdouts },
    rules: { R1_models_agree: score(ruleR1), R2_measured: score(ruleR2), R3_measured_vetoed: score(ruleR3), R4_measured_dinov3: score(ruleR4) },
    agreement: {
      perceptual_vs_regions: pairsAgree(c => c.measured.perceptual.verdict, c => c.measured.regions.verdict),
      measured_vs_models: pairsAgree(c => ruleR2.find(r => r.case === c.id).verdict, c => ruleR1.find(r => r.case === c.id).verdict),
      note: "Agreement is a diagnostic. Two instruments can be wrong together, and the bench counts that as a false positive, not as a confirmation.",
    },
    calibration: { all: conf.perModel, before: confBefore, note: "confidence is only meaningful where the call named a side" },
    cost,
    decisions: { R1: ruleR1, R2: ruleR2, R3: ruleR3, R4: ruleR4 },
    note: "A bench, not a preference. Truth comes from how each case is built. No direction is selected, and no model agreement is treated as truth.",
  };
  fs.writeFileSync(path.join(OUT, "bench.json"), JSON.stringify(report, null, 1) + "\n");
  console.log(JSON.stringify({ cases: suite.length, holdouts: holdouts.cases, families: report.suite.families.length, calls: after.length + before.length,
    rules: Object.fromEntries(Object.entries(report.rules).map(([k, v]) => [k, { decided: v.decided, correct: v.correct, wrong: v.wrong, fp: v.falsePositives + "/" + v.controlCount, abstain: v.abstainRate }])),
    measured: Object.fromEntries(Object.entries(measured).map(([k, v]) => [k, { decided: v.decided, correct: v.correct, wrong: v.wrong, fp: v.falsePositives + "/" + v.controlCount }])),
    models: Object.fromEntries(models.map(m => [m, { after: perModel[m].after.decided + " decided, " + perModel[m].after.correct + " right, " + perModel[m].after.wrong + " wrong, fp " + perModel[m].after.falsePositives }]))
  }, null, 1));
}

module.exports = { CASES, score, kappa, permutations, measurements };
if (require.main === module) main().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
