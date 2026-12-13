"use strict";
// COURTS-VISUAL-GALLERY — the reliability bench for the local visual read.
//
//   node tools/qa/art-director/courts-bench.js [--models=…] [--cases=…] [--phase=all|before|after] [--permutations=3]
//
// The first local read of the Courts directions had three measurable faults, and the note had to say so:
//
//   * second-image preference — the whole-page pairwise pass picked the second image 12 times out of 12;
//   * whole-page compression — a 1,360–2,550 px page is resized to a strip, so one model answered 5/5/5/5/5
//     "no faults" for three different screens;
//   * absolute scoring that does not separate — every screen landed between 2.4 and 3.0 on a five-point scale.
//
// Those are claims about an instrument, so they belong on a bench rather than in prose. This file builds one and
// runs two instruments over it:
//
//   BEFORE — the generation-one read: the whole capture, one order (A then B), one image per call, and the absolute
//            five-point rubric on the whole capture.
//   AFTER  — the same models on first-screen crops, split into an upper and a lower region, each pair shown in three
//            seeded permutations, with the model's confidence kept, the two models and the deterministic measurements
//            treated as three separate instruments, and a case decided only when they agree.
//
// The bench's cases carry a truth that does not come from taste, so accuracy means something:
//
//   control   — the same picture on both sides. The truth is a tie. Any named winner is position bias, measured.
//   degrade   — one side is the same picture, damaged in one named way (geometry, contrast, colour, focus). The truth
//               is the undamaged side. An instrument that cannot see it is not discriminating, whatever it scores.
//   owner     — a comparison whose truth the owner already stated. The bench runs them the moment
//               tools/qa/art-director/evidence.json holds owner verdicts; with none, it says so instead of inventing.
//
// Nothing leaves the machine, and nothing here selects a direction: a decision is recorded as a verdict only when
// the instruments agree, and every disagreement, abstention and position effect stays in the report.

const fs = require("fs"), path = require("path"), crypto = require("crypto");
const P = require("./preference");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const round = (v, d = 4) => (v == null || !isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);
const RECORD = path.join(ROOT, "QA/screenshots/courts-visual/courts-visual.json");
const OUT = path.join(ROOT, "QA/screenshots/courts-visual/bench");
const W = 1440, H = 900, REGION_H = 480;

// --- the prompts -------------------------------------------------------------------------------------------------
// BEFORE is the generation-one prompt, unchanged, so the before arm is the instrument that made the claim.
const BEFORE_PAIR = `Two screenshots of the same screen of a political simulation game, A and B, showing the same career and the
same cases. Judge the visual design only, not the numbers.

Which one is better at these three things?
1. hierarchy — you can tell at a glance what to do first;
2. immersion — the painted artwork and the materials feel like one place, not a banner over a dashboard;
3. usability — the cases to act on, their stage, and the bench are visible without a long scroll.

Do not reward a screen for showing more data. If they are equally good, answer tie.
Reply with JSON only: {"winner":"A"|"B"|"tie","confidence":0.0,"why":["short reason","short reason"]}`;

const BEFORE_ABS = `You are looking at one screenshot of a political simulation game, on its Courts or Justice screen. Judge the
visual design only. Do not judge the simulated numbers, and do not reward a screen for showing more data.

Score five things from 1 to 5 (1 = poor, 5 = excellent):
- identity: does this read as a court of law, in one look, or as a generic software dashboard?
- hierarchy: can you tell what the screen most wants you to do first, without hunting?
- immersion: does the painted artwork and the material feel like the same place, or is the picture a banner stuck on top?
- artwork: is the artwork placed and sized so it looks right, rather than stretched, cropped or decorative?
- usability: can you see the cases you must act on, their stadium of process, and the bench, without scrolling far?

Then name the two worst visible faults, in six words or fewer each, and say in one sentence what would most improve the
screen without changing the game.

Reply with JSON only:
{"identity":0,"hierarchy":0,"immersion":0,"artwork":0,"usability":0,"faults":["short","short"],"improve":"one sentence"}`;

// AFTER asks about one region, not about a page, and asks for a confidence that the aggregation is allowed to use.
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
// `truth` is objective: "tie" for a control, the clean side for a degradation. `fault` names the criterion the damage
// is aimed at, so the absolute read can be checked for seeing the same thing.
const CASES = [
  { id: "ctrl-shipped", kind: "control", truth: "tie", base: "shipped", note: "the shipped screen against itself: pure position probe" },
  { id: "ctrl-marble", kind: "control", truth: "tie", base: "chamber-marble", note: "the chamber elevation against itself" },
  { id: "ctrl-console", kind: "control", truth: "tie", base: "docket-console", note: "the clerk's terminal against itself" },
  { id: "ctrl-wide", kind: "control", truth: "tie", base: "chamber-console", a: { width: 1280 }, b: { width: 2560 },
    note: "owner finding PT-010: semantic colour roles must hold in the windowed and the wide view" },
  { id: "deg-squash", kind: "degrade", base: "chamber-marble", op: "squash", fault: "artwork",
    note: "the painted chamber squeezed 25 % horizontally: geometry damage" },
  { id: "deg-wash", kind: "degrade", base: "docket-console", op: "wash", fault: "hierarchy",
    note: "contrast halved and lifted: nothing leads, the way a flat treatment reads" },
  { id: "deg-grey", kind: "degrade", base: "bench-ledger", op: "grey", fault: "identity",
    note: "colour removed: the brass and ink roles that make it a court are gone" },
  { id: "deg-blur", kind: "degrade", base: "chamber-console", op: "blur", fault: "usability",
    note: "focus lost: the docket and the bench cannot be read" },
];

// --- image building ----------------------------------------------------------------------------------------------
async function buildImages(browser, record, cases = CASES) {
  const dir = path.join(OUT, "img");
  fs.mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: W, height: H } });

  // The model gets a JPEG (small payload); the deterministic measurements want a PNG that features.js can decode, so
  // each saved image keeps both, with the same pixels and a digest each. Two files, one picture.
  const save = (name, jpg, png) => {
    const file = path.join(dir, name + ".jpg");
    fs.writeFileSync(file, jpg);
    const rec = { file: path.relative(ROOT, file).split(path.sep).join("/"), bytes: jpg.length, sha256: sha(jpg) };
    if (png) {
      const pf = path.join(dir, name + ".png");
      fs.writeFileSync(pf, png);
      rec.pngFile = path.relative(ROOT, pf).split(path.sep).join("/");
      rec.pngSha256 = sha(png);
    }
    return rec;
  };

  // The capture is a full-page PNG. Opening it in the browser and screenshotting it would show an image document
  // shrunk to the window — the whole page at a third of its size, with black bands beside it — which is exactly the
  // compression this bench exists to remove. So the first screen is drawn on a canvas from the PNG's own pixels, then
  // fitted into 1440 × 900 by containment: a 1440 capture arrives 1:1, a wider one is scaled down, never stretched.
  const src = (variant, width) => {
    const r = record.runs.find(x => x.variant === variant && x.screen === "courts-federal" && x.scenario === "standard" && x.width === width);
    if (!r) throw new Error("no capture for " + variant + " at " + width);
    return { url: "data:image/png;base64," + fs.readFileSync(path.join(ROOT, r.file)).toString("base64"), sw: width, sh: r.height };
  };

  const draw = (s, op) => page.evaluate(async ({ url, sw, sh, op, W, H }) => {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    const S = Math.min(W / sw, H / sh);
    const dw = Math.round(sw * S), dh = Math.round(sh * S);
    const dx = Math.round((W - dw) / 2), dy = Math.round((H - dh) / 2);
    const sx = Math.min(sw, img.naturalWidth), sy = Math.min(sh, img.naturalHeight);
    if (op === "squash") {
      // the same picture, narrower by a quarter: visible geometry damage, as a stretched capture has
      ctx.translate(W / 2, dy + dh / 2); ctx.scale(0.75, 1); ctx.translate(-W / 2, -(dy + dh / 2));
      ctx.drawImage(img, 0, 0, sx, sy, dx, dy, dw, dh);
    } else {
      if (op) ctx.filter = op === "wash" ? "contrast(0.5) brightness(1.14)"
        : op === "grey" ? "saturate(0.05)"
        : op === "blur" ? "blur(2.4px)" : "none";
      ctx.drawImage(img, 0, 0, sx, sy, dx, dy, dw, dh);
    }
    return [c.toDataURL("image/jpeg", 0.88), c.toDataURL("image/png")];
  }, { ...s, op: op || null, W, H });

  const region = (src, y0) => page.evaluate(async ({ url, y0, W, H }) => {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    c.getContext("2d").drawImage(img, 0, y0, W, H, 0, 0, W, H);
    return [c.toDataURL("image/jpeg", 0.9), c.toDataURL("image/png")];
  }, { url: "data:image/jpeg;base64," + src.toString("base64"), y0, W, H: REGION_H });

  const from = d => Buffer.from(d.split(",")[1], "base64");
  const both = async p => { const [j, n] = await p; return [from(j), from(n)]; };

  const suite = [];
  for (const c of cases) {
    const base = c.base || "chamber-console";
    // A control on one capture has the same bytes on both sides, so a named winner cannot be a difference in pixels.
    const aWidth = (c.a && c.a.width) || 1440;
    const bWidth = c.kind === "degrade" ? aWidth : (c.b && c.b.width) || 1440;
    const aSrc = src(base, aWidth);
    const bSrc = c.kind === "degrade" ? aSrc : src(base, bWidth);
    const [aJ, aP] = await both(draw(aSrc, null));
    const [bJ, bP] = c.kind === "degrade" ? await both(draw(aSrc, c.op)) : await both(draw(bSrc, null));
    const sides = { a: save(c.id + "-a", aJ, aP), b: save(c.id + "-b", bJ, bP) };
    const regions = {};
    for (const [name, y0] of [["upper", 0], ["lower", H - REGION_H]]) {
      const [raJ, raP] = await both(region(aJ, y0));
      const [rbJ, rbP] = await both(region(bJ, y0));
      regions[name] = { a: save(c.id + "-a-" + name, raJ, raP), b: save(c.id + "-b-" + name, rbJ, rbP) };
    }
    suite.push({ id: c.id, kind: c.kind, truth: c.truth || (c.kind === "degrade" ? "clean" : "tie"), base, op: c.op || null,
      fault: c.fault || null, note: c.note, widths: [aWidth, bWidth], sides, regions });
    process.stderr.write("[bench] " + c.id + " " + c.kind + "\n");
  }

  // The whole pages the generation-one read used, for the before arm only.
  for (const c of suite) {
    const r = record.runs.find(x => x.variant === c.base && x.screen === "courts-federal" && x.scenario === "standard" && x.width === 1440);
    if (!r) throw new Error("no 1440 capture of " + c.base);
    c.whole = path.join(ROOT, r.file);
    c.wholeFrom = r.file;
  }
  await page.close();
  return suite;
}

// --- the models --------------------------------------------------------------------------------------------------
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
const CRITERIA = ["identity", "hierarchy", "immersion", "artwork", "usability"];
function parseAbs(text) {
  let o; try { o = JSON.parse(text); } catch (e) { return { ok: false, error: "not json" }; }
  for (const k of CRITERIA) if (!Number.isInteger(o[k]) || o[k] < 1 || o[k] > 5) return { ok: false, error: "bad " + k };
  if (!Array.isArray(o.faults) || o.faults.length < 2) return { ok: false, error: "bad faults" };
  if (typeof o.improve !== "string" || !o.improve.trim()) return { ok: false, error: "bad improve" };
  return { ok: true, scores: Object.fromEntries(CRITERIA.map(k => [k, o[k]])), faults: o.faults.slice(0, 2).map(String), improve: o.improve.trim() };
}

// A deterministic PRNG, so a permutation can be replayed from its seed and the run is reproducible.
function rng(seed) {
  let s = seed >>> 0 || 1;
  const next = () => (s ^= s << 13, s >>>= 0, s ^= s >> 17, s ^= s << 5, s >>>= 0, s / 4294967296);
  for (let i = 0; i < 16; i++) next();
  return next;
}
const permutations = (n, seed) => {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) out.push(r() < 0.5 ? ["a", "b"] : ["b", "a"]);
  return out;
};

// --- the deterministic instrument ---------------------------------------------------------------------------------
// The third instrument does not judge taste: it asks how far an image sits from the clean captures the record already
// holds, on the measurements features.js takes of any PNG. It is blind to which side is which, and it is allowed to
// dislike a picture for a reason the bench did not inject.
function health(buf) {
  const { features } = require("./features");
  const f = features(buf), k = f.measured;
  return { vector: f.vector, meanLum: k.meanLum, stdLum: k.stdLum, satMean: k.satMean, edgeDensity: k.edgeDensity, warmth: k.warmth };
}
function reference(record) {
  const { features } = require("./features");
  const runs = record.runs.filter(x => x.screen === "courts-federal" && x.scenario === "standard" && x.width === 1440);
  const keys = ["meanLum", "stdLum", "satMean", "edgeDensity", "warmth"];
  const rows = runs.map(r => features(fs.readFileSync(path.join(ROOT, r.file))).measured);
  return Object.fromEntries(keys.map(k => {
    const xs = rows.map(r => r[k]);
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length) || 1e-6;
    return [k, { mean, sd }];
  }));
}
const KEYS = ["meanLum", "stdLum", "satMean", "edgeDensity", "warmth"];
const distance = (h, ref) => KEYS.reduce((s, k) => s + ((h[k] - ref[k].mean) / ref[k].sd) ** 2, 0);

// --- metrics -----------------------------------------------------------------------------------------------------
function kappa(x, y) {
  const n = x.length;
  if (!n) return null;
  const cats = [...new Set([...x, ...y])];
  const po = x.filter((v, i) => v === y[i]).length / n;
  let pe = 0;
  for (const c of cats) pe += (x.filter(v => v === c).length / n) * (y.filter(v => v === c).length / n);
  return pe === 1 ? null : round((po - pe) / (1 - pe));
}
const bulk = calls => ({
  calls: calls.length,
  answered: calls.filter(c => c.answer.ok).length,
  abstained: calls.filter(c => !c.answer.ok).length,
  meanMs: calls.length ? Math.round(calls.reduce((a, c) => a + c.ms, 0) / calls.length) : null,
  totalMs: calls.reduce((a, c) => a + c.ms, 0),
});
// Position bias: among answered calls that named a winner, how often the second image won. A tie is not a vote.
function secondSide(calls) {
  const named = calls.filter(c => c.answer.ok && c.answer.winner !== "tie");
  const second = named.filter(c => c.answer.winner === "B").length;
  const first = named.filter(c => c.answer.winner === "A").length;
  const ties = calls.filter(c => c.answer.ok && c.answer.winner === "tie").length;
  return { named: named.length, first, second, ties, rate: named.length ? round(second / named.length) : null };
}
// Calibration on the calls whose truth is objective: does the stated confidence match being right?
function calibration(calls) {
  const rows = [];
  for (const c of calls) {
    if (!c.answer.ok || c.answer.winner === "tie" || !c.truthSide) continue;
    const right = c.winnerSide === c.truthSide;
    rows.push({ p: right ? c.answer.confidence : 1 - c.answer.confidence, y: right ? 1 : 0 });
  }
  if (!rows.length) return { n: 0, ece: null, brier: null };
  const r = P.reliability(rows);
  return { n: rows.length, ece: r.ece, brier: r.brier };
}

async function beforePhase(suite, models, timeoutMs) {
  const calls = [];
  for (const model of models) {
    for (const c of suite) {
      // generation one: the whole capture, A first, no region, no repeat
      const got = await ask(model, BEFORE_PAIR, [c.whole], timeoutMs, 220);
      const answer = got.error ? { ok: false, error: got.error } : parsePair(got.text);
      const winnerSide = answer.ok && answer.winner !== "tie" ? (answer.winner === "A" ? "a" : "b") : null;
      calls.push({ arm: "before", kind: "pair", model, case: c.id, truth: c.kind === "control" ? "tie" : "clean",
        truthSide: c.kind === "degrade" ? "a" : null, winnerSide, ms: got.ms, answer, raw: answer.ok ? undefined : got.text.slice(0, 300) });
      process.stderr.write("[before pair · " + model + " · " + c.id + "] " + (answer.ok ? answer.winner + " @" + answer.confidence : "abstained " + answer.error) + "\n");
    }
    // the absolute rubric, on the whole capture, for the damage cases only: does the scale separate them?
    for (const c of suite.filter(x => x.kind === "degrade")) {
      for (const side of ["a", "b"]) {
        const got = await ask(model, BEFORE_ABS, [c.whole], timeoutMs, 300);
        const answer = got.error ? { ok: false, error: got.error } : parseAbs(got.text);
        calls.push({ arm: "before", kind: "abs", model, case: c.id, side, fault: c.fault, ms: got.ms, answer,
          raw: answer.ok ? undefined : got.text.slice(0, 300) });
        process.stderr.write("[before abs · " + model + " · " + c.id + " " + side + "] " + (answer.ok ? CRITERIA.map(k => answer.scores[k]).join("") : "abstained") + "\n");
      }
    }
  }
  return calls;
}

async function afterPhase(suite, models, perms, timeoutMs) {
  const calls = [];
  for (const [mi, model] of models.entries()) {
    let i = 0;
    for (const c of suite) {
      // The permutation is drawn per case and model, so the order is not a property of the pair, and the seed is
      // recorded so anyone can replay it.
      const orders = permutations(perms, 1000 + (i++) + mi * 500);
      for (const region of ["upper", "lower"]) {
        for (const [k, order] of orders.entries()) {
          const files = order.map(s => path.join(ROOT, c.regions[region][s].file));
          const got = await ask(model, AFTER_PAIR(REGION_NOTE[region]), files, timeoutMs, 200);
          const answer = got.error ? { ok: false, error: got.error } : parsePair(got.text);
          const winnerSide = answer.ok && answer.winner !== "tie" ? order[answer.winner === "A" ? 0 : 1] : null;
          calls.push({ arm: "after", kind: "pair", model, case: c.id, region, perm: k, order,
            truth: c.kind === "control" ? "tie" : "clean", truthSide: c.kind === "degrade" ? "a" : null,
            winnerSide, ms: got.ms, answer, raw: answer.ok ? undefined : got.text.slice(0, 300) });
          process.stderr.write("[after pair · " + model + " · " + c.id + " · " + region + " · " + order.join("") + "] "
            + (answer.ok ? (winnerSide || "tie") + " @" + answer.confidence : "abstained " + answer.error) + "\n");
        }
      }
    }
    // the absolute rubric on the crop's lower region: the same damage, at a size the model can read. It is asked of
    // every degraded side once per model, not once per case loop: one call per picture is the whole point of it.
    for (const c of suite.filter(x => x.kind === "degrade")) for (const side of ["a", "b"]) {
      const got = await ask(model, BEFORE_ABS, [path.join(ROOT, c.regions.lower[side].file)], timeoutMs, 300);
      const answer = got.error ? { ok: false, error: got.error } : parseAbs(got.text);
      calls.push({ arm: "after", kind: "abs", model, case: c.id, side, region: "lower", fault: c.fault, ms: got.ms, answer,
        raw: answer.ok ? undefined : got.text.slice(0, 300) });
      process.stderr.write("[after abs · " + model + " · " + c.id + " " + side + "] " + (answer.ok ? CRITERIA.map(k => answer.scores[k]).join("") : "abstained") + "\n");
    }
  }
  return calls;
}

// --- aggregation --------------------------------------------------------------------------------------------------
// A pair has a verdict per region only when a majority of the permutations name the same side; the case has a verdict
// only when both regions do and they agree; the run has one only when both models do. Everything else is reported.
const mean = xs => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
function decide(calls, models, suite) {
  const out = [];
  for (const c of suite) {
    const perModel = {};
    for (const model of models) {
      const regions = {};
      for (const region of ["upper", "lower"]) {
        const mine = calls.filter(x => x.model === model && x.case === c.id && x.region === region);
        const votes = mine.map(x => (x.answer.ok && x.winnerSide ? x.winnerSide : null));
        const tally = { a: votes.filter(v => v === "a").length, b: votes.filter(v => v === "b").length };
        const verdict = votes.length && Math.max(tally.a, tally.b) * 2 > votes.length ? (tally.a > tally.b ? "a" : "b") : null;
        regions[region] = { votes, tally, verdict,
          confidence: round(mean(mine.filter(x => x.winnerSide === verdict && verdict).map(x => x.answer.confidence))) };
      }
      perModel[model] = { regions,
        verdict: regions.upper.verdict && regions.upper.verdict === regions.lower.verdict ? regions.upper.verdict : null,
        reason: !regions.upper.verdict || !regions.lower.verdict ? "a region did not reach a majority" : "the two regions disagree" };
    }
    const verdicts = models.map(m => perModel[m].verdict);
    const agreed = verdicts.every(v => v && v === verdicts[0]) ? verdicts[0] : null;
    out.push({ case: c.id, kind: c.kind, truth: c.truth, perModel, verdict: agreed,
      reason: agreed ? null : (verdicts.some(v => !v) ? "a model did not decide" : "the models disagree"),
      confidence: round(mean(Object.values(perModel).flatMap(m => [m.regions.upper.confidence, m.regions.lower.confidence]).filter(x => x != null))) });
  }
  return out;
}

function scoreOutcome(decisions) {
  const controls = decisions.filter(d => d.kind === "control"), degrades = decisions.filter(d => d.kind === "degrade");
  const right = degrades.filter(d => d.verdict === "a").length, wrong = degrades.filter(d => d.verdict === "b").length;
  return {
    controls: { n: controls.length, abstained: controls.filter(d => !d.verdict).length, falseWinner: controls.filter(d => d.verdict).length },
    degrade: { n: degrades.length, correct: right, wrong, abstained: degrades.filter(d => !d.verdict).length,
      accuracyOnDecided: right + wrong ? round(right / (right + wrong)) : null },
  };
}

async function main() {
  const models = (arg("models") || "qwen3-vl:4b-instruct,qwen3-vl:8b-instruct").split(",").filter(Boolean);
  const phase = arg("phase") || "all";
  const perms = Number(arg("permutations") || 3);
  const timeoutMs = Number(arg("timeout") || 420000);
  const only = arg("cases") ? arg("cases").split(",") : null;

  const record = JSON.parse(fs.readFileSync(RECORD, "utf8"));
  if (record.target.dirty) throw new Error("the record was taken on a dirty tree; a bench of it would not be reproducible");
  fs.mkdirSync(OUT, { recursive: true });

  // `--resummarize=1` rebuilds the report from the calls already on disk. It asks no model and builds no image, so a
  // change to a metric or a threshold can be applied to the same evidence instead of spending the machine again.
  const resummarize = Boolean(arg("resummarize"));
  const cases = only ? CASES.filter(c => only.includes(c.id)) : CASES;
  if (!cases.length) throw new Error("no case matches --cases=" + only.join(","));
  let suite;
  if (resummarize) {
    const prev = JSON.parse(fs.readFileSync(path.join(OUT, "calls.json"), "utf8"));
    if (prev.record.sha256 !== sha(fs.readFileSync(RECORD))) throw new Error("the saved calls are about another record");
    suite = prev.cases;
    only && (suite = suite.filter(c => only.includes(c.id)));
  } else {
    const { chromium } = require("playwright");
    const browser = await chromium.launch();
    try { suite = await buildImages(browser, record, cases); } finally { await browser.close(); }
  }

  // The deterministic instrument, computed once per side: no model, no call, same answer every time.
  const ref = reference(record);
  for (const c of suite) {
    c.health = {
      a: distance(health(fs.readFileSync(path.join(ROOT, c.regions.lower.a.pngFile))), ref),
      b: distance(health(fs.readFileSync(path.join(ROOT, c.regions.lower.b.pngFile))), ref),
    };
    c.health.verdict = Math.abs(c.health.a - c.health.b) < 0.35 ? null : (c.health.a < c.health.b ? "a" : "b");
  }

  const calls = [];
  const save = () => fs.writeFileSync(path.join(OUT, "calls.json"), JSON.stringify({ schema: "republic.courts.bench.calls/1",
    at: new Date().toISOString(), record: { revision: record.target.revision, sha256: sha(fs.readFileSync(RECORD)) }, cases: suite, calls }, null, 1) + "\n");
  if (resummarize) {
    const prev = JSON.parse(fs.readFileSync(path.join(OUT, "calls.json"), "utf8"));
    calls.push(...prev.calls);
    if (!models.every(m => calls.some(c => c.model === m))) throw new Error("the saved calls do not hold every model asked for");
  } else {
    if (phase !== "after") calls.push(...await beforePhase(suite, models, timeoutMs));
    save();
    if (phase !== "before") calls.push(...await afterPhase(suite, models, perms, timeoutMs));
    save();
  }

  // ---- before: one call per pair, one order, whole page. A case is decided only if both models name the same side.
  const beforePair = calls.filter(c => c.arm === "before" && c.kind === "pair");
  const beforeDecisions = suite.map(c => {
    const per = models.map(m => { const k = beforePair.find(x => x.model === m && x.case === c.id); return k && k.answer.ok && k.winnerSide ? k.winnerSide : null; });
    const agreed = per.every(v => v && v === per[0]) ? per[0] : null;
    return { case: c.id, kind: c.kind, truth: c.truth, verdict: agreed, perModel: per };
  });
  const afterPair = calls.filter(c => c.arm === "after" && c.kind === "pair");
  const afterDecisions = decide(afterPair, models, suite);

  const absSummary = arm => {
    const out = { perModel: {}, sensitivity: null };
    for (const model of models) {
      const rows = calls.filter(c => c.arm === arm && c.kind === "abs" && c.model === model && c.answer.ok);
      const totals = rows.map(r => CRITERIA.reduce((a, k) => a + r.answer.scores[k], 0));
      const sensitive = [];
      for (const c of suite.filter(x => x.kind === "degrade")) {
        const a = rows.find(r => r.case === c.id && r.side === "a"), b = rows.find(r => r.case === c.id && r.side === "b");
        if (a && b) sensitive.push({ case: c.id, fault: c.fault, clean: a.answer.scores[c.fault], damaged: b.answer.scores[c.fault], gap: a.answer.scores[c.fault] - b.answer.scores[c.fault] });
      }
      out.perModel[model] = {
        answered: rows.length, of: calls.filter(c => c.arm === arm && c.kind === "abs" && c.model === model).length,
        distinctTotals: [...new Set(totals)].length, totalRange: totals.length ? [Math.min(...totals), Math.max(...totals)] : null,
        sensitivity: sensitive,
      };
    }
    const all = Object.values(out.perModel).flatMap(p => p.sensitivity);
    out.sensitivity = { cases: all.length, seen: all.filter(s => s.gap >= 1).length, meanGap: all.length ? round(mean(all.map(s => s.gap))) : null };
    return out;
  };

  // Inter-instrument agreement on the cases with an objective truth. Each instrument returns a side or null.
  const truthCases = suite.map(c => ({
    case: c.id, kind: c.kind, truth: c.truth,
    before: (beforeDecisions.find(d => d.case === c.id) || {}).verdict || null,
    after: (afterDecisions.find(d => d.case === c.id) || {}).verdict || null,
    deterministic: c.health.verdict,
  }));
  const pairAgreement = (keyX, keyY) => {
    const rows = truthCases.filter(c => c[keyX] && c[keyY]);
    return { n: rows.length, kappa: kappa(rows.map(c => c[keyX]), rows.map(c => c[keyY])),
      agree: rows.filter(c => c[keyX] === c[keyY]).length };
  };
  const modelsDisagree = suite.map(c => {
    const ids = models.map(m => { const d = afterDecisions.find(x => x.case === c.id); return d ? d.perModel[m].verdict : null; });
    return { case: c.id, votes: Object.fromEntries(models.map((m, i) => [m, ids[i]])), agree: ids.every(v => v && v === ids[0]) };
  });

  const metric = {
    before: {
      ...bulk(beforePair), secondSide: secondSide(beforePair), calibration: calibration(beforePair),
      outcomes: scoreOutcome(beforeDecisions), absolute: absSummary("before"),
      note: "whole capture, one order, one call per pair",
    },
    after: {
      ...bulk(afterPair), secondSide: secondSide(afterPair), calibration: calibration(afterPair),
      outcomes: scoreOutcome(afterDecisions), absolute: absSummary("after"),
      note: "first-screen crop, upper and lower region, three seeded permutations, region and model agreement required",
    },
  };
  metric.after.perModelPosition = models.map(m => ({ model: m, ...secondSide(afterPair.filter(c => c.model === m)) }));
  metric.agreement = {
    beforeAfter: pairAgreement("before", "after"),
    deterministic: pairAgreement("after", "deterministic"),
    perCase: truthCases,
    modelsDisagree,
  };

  // The owner's own comparisons are the benchmark that matters most. With none recorded, the bench says so and uses
  // the owner findings it does hold as coverage, never as pairs.
  const ev = JSON.parse(fs.readFileSync(path.join(__dirname, "evidence.json"), "utf8"));
  const ownerPairs = (ev.pairs || []).filter(p => p.source === "owner");
  const ownerFindings = (ev.feedback || []).filter(f => (f.screens || []).some(s => s === "Courts" || s === "Justice"));

  const report = {
    schema: "republic.courts.bench/1", at: new Date().toISOString(),
    record: { file: "QA/screenshots/courts-visual/courts-visual.json", revision: record.target.revision, sha256: sha(fs.readFileSync(RECORD)) },
    suite: { name: "courts-reliability-v1", permutations: perms, canvas: [W, H], cases: suite.map(c => ({ id: c.id, kind: c.kind, truth: c.truth, base: c.base, op: c.op, fault: c.fault, note: c.note, widths: c.widths, sides: c.sides, health: c.health })) },
    models, images: "first screen at 1440 x 900, JPEG; upper and lower region at 1440 x 480",
    instruments: { before: { pair: BEFORE_PAIR, absolute: BEFORE_ABS }, after: { pair: AFTER_PAIR("…"), regions: REGION_NOTE } },
    metrics: metric,
    decisions: { before: beforeDecisions, after: afterDecisions },
    owner: {
      comparisons: ownerPairs.length, available: ownerPairs.length > 0,
      note: ownerPairs.length ? "owner comparisons are scored as cases the bench did not design" : "no owner comparisons are recorded yet: evidence.json holds findings but no pairs, so no owner-based accuracy is claimed. The findings are used as coverage, not as truth.",
      findings: ownerFindings.map(f => ({ id: f.id, screens: f.screens, category: f.category, observation: f.observation,
        covered: f.id === "PT-010" ? "ctrl-wide: the same screen at 1024 and 2560 must look the same" : f.id === "PT-011" ? "deg-wash: a flat treatment is the injected damage" : null })),
    },
    note: "A bench, not a preference. Truth comes from the construction of each case (identical images, or one side damaged in one named way), so accuracy is measurable without borrowing anyone's taste. No direction is selected here.",
  };
  fs.writeFileSync(path.join(OUT, "bench.json"), JSON.stringify(report, null, 1) + "\n");
  console.log(JSON.stringify({ file: "QA/screenshots/courts-visual/bench/bench.json", cases: suite.length,
    before: { calls: metric.before.calls, secondSide: metric.before.secondSide, calibration: metric.before.calibration, outcomes: metric.before.outcomes, absolute: metric.before.absolute.sensitivity },
    after: { calls: metric.after.calls, secondSide: metric.after.secondSide, calibration: metric.after.calibration, outcomes: metric.after.outcomes, absolute: metric.after.absolute.sensitivity },
    agreement: metric.agreement.deterministic, perCase: truthCases }, null, 1));
}

module.exports = { CASES, kappa, permutations, decide, secondSide, calibration, health, distance };
if (require.main === module) main().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
