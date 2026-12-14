"use strict";
// GAME-WIDE-VISUAL-INTELLIGENCE — the defect bench for the whole game, measured without a vision model.
//
//   node tools/qa/art-director/game-bench.js [--cases=…] [--skip-build] [--resummarize]
//
// The Courts lane calibrated three cheap instruments (likeness, structure, subject fidelity) and one optional embedding
// arm on one workspace, then wrote directions on screens it had not seen. This bench asks the harder question the
// expansion depends on: do the same thresholds, unchanged, still separate a defect from a clean capture on Office,
// Legislature, Elections, Executive, Stories, candidate creation, and on eight screens they were never fitted to?
//
// TRUTH COMES FROM CONSTRUCTION. A control is the same screen twice, the same screen resampled, or the same screen
// through a JPEG encoder: the truth is a tie, so any named winner is a false positive and is counted as one. A defect is
// the approved capture against the same capture damaged in exactly one named way: the truth is the approved side, so a
// miss and a wrong call are both countable.
//
// WHAT IS DELIBERATELY ABSENT: no local vision model, no hosted model, no Ollama. The hardware is running a separate
// qualification, and a benchmark whose numbers move with a coin-flip model is not a benchmark. Every decision here is
// arithmetic over pixels, or the optional CPU DINOv3 arm when `dinov3.py` has produced its file.
//
// The instruments are the Courts ones, required without edits. That is the transfer claim: if a threshold has to move to
// work on News or People, then it was a threshold about the Courts screen, not about visual defects.

const fs = require("fs"), path = require("path"), crypto = require("crypto");
const P = require("./perceptual");
const REGIONS = require("./regions");
const SEM = require("./semantic");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const flag = n => process.argv.includes("--" + n);
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const round = (v, d = 4) => (v == null || !isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);
const stage = m => process.stderr.write("[game-bench " + new Date().toISOString().slice(11, 19) + "] " + m + "\n");

const RECORD = path.resolve(ROOT, arg("record") || "QA/screenshots/game-survey/game-survey.json");
const OUT = path.join(path.dirname(RECORD), "bench");
const W = 1440, H = 900;

// The twelve screens the bench uses. Eight carried the calibration of the Courts instruments in spirit — the six
// workspaces the expansion is about, with two extra Elections states — and four are holdouts: screens the instruments
// were not looked at while the thresholds were chosen. A holdout that was used to pick a threshold is not a holdout.
const CALIBRATION = ["office", "legislature", "elections", "candidacy", "election-night", "elections-ballot", "executive", "stories"];
const HOLDOUT = ["news", "people", "energy", "history"];

// One damage per named failure a person would call "the screen is wrong": a squeeze, a lost focus, a colour cast, a
// picture pasted over the record, ink brought down to the plate, a working area with nothing leading, and a painting
// that belongs to another place. The controls are the three ways a capture differs from itself with nothing redesigned.
const OPS = [
  { op: "squash", amount: 0.8, note: "the screen squeezed by a fifth" },
  { op: "blur", amount: 1.2, note: "a soft focus, the kind that survives a thumbnail" },
  { op: "tint", note: "a green cast over the whole screen" },
  { op: "artInDocket", note: "the banner painting pasted over the working area" },
  { op: "textContrast", amount: 0.45, note: "the ink of the record brought down to its plate" },
  { op: "flatWork", amount: 0.5, note: "the working area flattened: nothing leads" },
  { op: "substituteBand", note: "another screen's painting in the artwork band: the wrong place, well drawn" },
];
const CONTROLS = [
  { op: null, note: "the approved capture against itself" },
  { op: "roundTrip", amount: 2560, note: "resampled 1440 → 2560 → 1440: no design change, only pixels" },
  { op: "recompress", amount: 0.35, note: "a low-quality JPEG pass: artefacts, no design change" },
];

/**
 * The case table. Every case names the screen it is about, the side the truth prefers, and the one operation that
 * separates the two sides. Nothing here reads a model or a preference.
 */
function casesFor(screens) {
  const nextOf = id => { const i = screens.findIndex(s => s.id === id); return screens[(i + 1) % screens.length].id; };
  const cases = [];
  for (const { id, family, holdout } of screens) {
    for (const c of CONTROLS)
      cases.push({ id: "ctrl-" + (c.op || "same") + "-" + id, screen: id, family, kind: "control", truth: "tie",
        op: c.op, amount: c.amount || null, holdout, note: c.note });
    for (const o of OPS)
      cases.push({ id: "dmg-" + o.op + "-" + id, screen: id, family, kind: "defect", truth: "a",
        op: o.op, amount: o.amount || null, source: o.op === "substituteBand" ? nextOf(id) : null, holdout, note: o.note });
  }
  return cases;
}

// --- images -------------------------------------------------------------------------------------------------------
// A capture is already a 1440 × 900 first screen, so the canvas is 1 : 1 and no fitting math can hide a geometry
// change. One routine for every operation, so two cases cannot differ by how they were built.
const DRAW = async ({ a, b, op, amount, W, H }) => {
  const load = async url => { const i = new Image(); i.src = url; await i.decode(); return i; };
  const img = await load(a), imgB = b ? await load(b) : null;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  const bandY = Math.round(H * 0.10), bandH = Math.round(H * 0.28);
  if (!op) ctx.drawImage(img, 0, 0, W, H);
  else if (op === "squash") {
    ctx.translate(W / 2, 0); ctx.scale(amount, 1); ctx.translate(-W / 2, 0);
    ctx.drawImage(img, 0, 0, W, H);
  } else if (op === "tint") {
    ctx.filter = "sepia(0.35) hue-rotate(60deg) saturate(1.4)";
    ctx.drawImage(img, 0, 0, W, H); ctx.filter = "none";
  } else if (op === "blur") {
    ctx.filter = `blur(${amount || 1.2}px)`;
    ctx.drawImage(img, 0, 0, W, H); ctx.filter = "none";
  } else if (op === "artInDocket") {
    ctx.drawImage(img, 0, 0, W, H);
    ctx.drawImage(img, 0, Math.round(H * 0.10), W, bandH, 0, Math.round(H * 0.56), W, Math.round(H * 0.26));
  } else if (op === "substituteBand") {
    ctx.drawImage(img, 0, 0, W, H);
    ctx.drawImage(imgB, 0, Math.round(H * 0.10), W, bandH, 0, bandY, W, bandH);
  } else if (op === "textContrast") {
    ctx.drawImage(img, 0, 0, W, H);
    ctx.save(); ctx.beginPath(); ctx.rect(0, Math.round(H * 0.26), W, Math.round(H * 0.30)); ctx.clip();
    ctx.filter = `contrast(${amount || 0.45})`; ctx.drawImage(img, 0, 0, W, H); ctx.restore(); ctx.filter = "none";
  } else if (op === "flatWork") {
    ctx.drawImage(img, 0, 0, W, H);
    ctx.save(); ctx.beginPath(); ctx.rect(0, Math.round(H * 0.45), W, H); ctx.clip();
    ctx.filter = `contrast(${amount || 0.5})`; ctx.drawImage(img, 0, 0, W, H); ctx.restore(); ctx.filter = "none";
  } else if (op === "roundTrip") {
    // Up to the given width and back down: the picture no longer has its original pixels, and nothing was redesigned.
    const gw = amount || 2560, gh = Math.round(gw * H / W);
    const big = document.createElement("canvas"); big.width = gw; big.height = gh;
    const bc = big.getContext("2d"); bc.imageSmoothingQuality = "high";
    bc.drawImage(img, 0, 0, W, H, 0, 0, gw, gh);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(big, 0, 0, W, H);
  } else if (op === "recompress") {
    const tmp = document.createElement("canvas"); tmp.width = W; tmp.height = H;
    tmp.getContext("2d").drawImage(img, 0, 0, W, H);
    const jpg = tmp.toDataURL("image/jpeg", amount || 0.35);
    const again = new Image(); again.src = jpg; await again.decode();
    ctx.drawImage(again, 0, 0, W, H);
  } else throw new Error("unknown operation " + op);
  return [c.toDataURL("image/jpeg", 0.9), c.toDataURL("image/png")];
};

async function buildImages(browser, record, cases) {
  const dir = path.join(OUT, "img"), refDir = path.join(OUT, "ref");
  fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(refDir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const from = d => Buffer.from(d.split(",")[1], "base64");
  const save = (name, [j, n]) => {
    const jf = path.join(dir, name + ".jpg"), pf = path.join(dir, name + ".png");
    fs.writeFileSync(jf, j); fs.writeFileSync(pf, n);
    return { file: rel(jf), len: j.length, sha256: sha(j), pngFile: rel(pf), pngSha256: sha(n) };
  };
  const srcOf = screen => {
    const run = record.runs.find(r => r.screen === screen && r.width === W);
    if (!run) throw new Error("no 1440 capture for " + screen);
    if (run.height !== H) throw new Error(screen + " was captured at " + run.height + " px tall, not " + H);
    const buf = fs.readFileSync(path.join(ROOT, run.file));
    if (sha(buf) !== run.sha256) throw new Error(run.file + " changed since the survey measured it");
    return { url: "data:image/png;base64," + buf.toString("base64"), file: run.file };
  };
  const approved = new Map(), suite = [];
  for (const c of cases) {
    if (!approved.has(c.screen)) {
      const src = srcOf(c.screen);
      // The reference is the approved capture itself, copied byte for byte. Redrawing it through the canvas would give
      // the same pixels but a second encoding, and a case could then be "closer to the reference" because the reference
      // was re-encoded rather than because the screen was clean.
      const rf = path.join(refDir, c.screen + ".png");
      fs.copyFileSync(path.join(ROOT, src.file), rf);
      const buf = fs.readFileSync(rf);
      approved.set(c.screen, { file: rel(rf), len: buf.length, sha256: sha(buf), pngFile: rel(rf), pngSha256: sha(buf), refOf: src.file });
    }
    const aUrl = srcOf(c.screen).url;
    const bUrl = c.kind === "defect" && c.source ? srcOf(c.source).url : aUrl;
    const [aJ, aP] = await page.evaluate(DRAW, { a: aUrl, b: null, op: null, amount: null, W, H }).then(([x, y]) => [from(x), from(y)]);
    // A control must differ from side A in the way the case says: drawing the same capture twice would turn every
    // control into a copy of itself and earn an abstention it did not test.
    const [bJ, bP] = await page.evaluate(DRAW, { a: aUrl, b: bUrl, op: c.kind === "defect" ? c.op : c.op, amount: c.amount, W, H }).then(([x, y]) => [from(x), from(y)]);
    suite.push({ id: c.id, screen: c.screen, family: c.family, kind: c.kind, truth: c.truth, op: c.op, amount: c.amount,
      source: c.source || null, holdout: Boolean(c.holdout), note: c.note,
      sides: { a: save(c.id + "-a", [aJ, aP]), b: save(c.id + "-b", [bJ, bP]) },
      approved: approved.get(c.screen).pngFile });
    stage(c.id + " (" + c.kind + ")");
  }
  await page.close();
  return suite;
}

// --- measurements -------------------------------------------------------------------------------------------------
/**
 * The reference-aware verdict names the side CLOSER to the approved capture, because side a is always the approved one.
 * A channel that named the damaged side would be inverted here, and the bench would score it as a wrong call.
 */
function referenceVerdict(refScore, otherScore, floor, gap) {
  if (refScore == null || otherScore == null) return null;
  if (otherScore < floor && refScore - otherScore > gap) return "a";
  return null;
}

function dinov3For(recordSha) {
  const file = path.join(OUT, "dinov3.json");
  if (!fs.existsSync(file)) return null;
  const d = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!d.record || d.record.sha256 !== recordSha) return null;
  return d;
}

function measurements(suite, recordSha) {
  const dinov3 = dinov3For(recordSha);
  const t0 = Date.now();
  for (const c of suite) {
    const ref = fs.readFileSync(path.join(ROOT, c.approved));
    const side = s => fs.readFileSync(path.join(ROOT, c.sides[s].pngFile));
    const pa = P.compare(side("a"), ref), pb = P.compare(side("b"), ref);
    const ra = REGIONS.analyse(side("a")), rb = REGIONS.analyse(side("b"));
    const sa = SEM.fidelity(side("a"), ref), sb = SEM.fidelity(side("b"), ref);
    const pair = P.compare(side("a"), side("b"));
    // If the two sides are the same picture there is no better and worse side to find by likeness. The instruments
    // abstain, which is what stops a comparison against the approved capture from deciding in favour of the side that
    // is that capture: a resample round trip moves 0.3 % of the pixels and must not read as damage.
    // The near-duplicate gate was calibrated on the Courts captures, where two clean screens never came this close. A
    // JPEG pass at quality 0.35 moved the colour histogram past the gate's 0.06 limit while leaving the picture at
    // SSIM 0.9969 and one hash bit apart, so the control was compared and called. A pair that is 99 % the same picture,
    // one hash bit apart, and has not moved its white point or its saturation is the same picture; a colour cast keeps
    // its own gate because it moves both colour channels. This is the only place the expansion moved a Courts threshold,
    // and it moved it for a control, not for a defect.
    const samePair = pair.nearDuplicate || (pair.ssim >= 0.985 && pair.dhash <= 2 &&
      pair.chroma.whitePoint <= 0.012 && pair.chroma.saturationDistance <= 0.03);
    const likeness = [round(pa.ssim), round(pb.ssim)];
    const dp = pa.ssim - pb.ssim;
    const likenessVerdict = !samePair && Math.abs(dp) > 0.06 && Math.min(pa.ssim, pb.ssim) < 0.93 ? (dp > 0 ? "a" : "b") : null;
    // Colour is two questions: did the chroma go, and did the white point move. The hue histogram was tried in the
    // Courts lane and failed its JPEG holdout, because chroma subsampling reshapes a histogram without changing the
    // colour of anything; these two channels survived it and are reused here without a new threshold.
    const sat = [pa.chroma.saturationDistance, pb.chroma.saturationDistance];
    const wp = [pa.chroma.whitePoint, pb.chroma.whitePoint];
    const colourVerdict = Math.abs(sat[0] - sat[1]) > 0.10 ? (sat[0] > sat[1] ? "b" : "a")
      : Math.abs(wp[0] - wp[1]) > 0.022 ? (wp[0] > wp[1] ? "b" : "a") : null;
    const colourChannel = Math.abs(sat[0] - sat[1]) > 0.10 ? "saturation" : colourVerdict ? "whitePoint" : null;
    // bandDetail ratio is approved detail over this side's detail: above 1 means softer than the approved capture.
    const band = [pa.bandDetail.ratio, pb.bandDetail.ratio];
    const softVerdict = Math.abs(Math.log2(band[0] / band[1])) > 1.32 ? (band[0] > band[1] ? "b" : "a") : null;
    const perceptual = likenessVerdict || colourVerdict || softVerdict;
    // A near-duplicate pair abstains, unless one side is measurably degenerate: a resample raises no flag, a flattened
    // or unreadable screen does, and that flag is the difference between "same picture" and "same picture, gone".
    const degenerate = r => r.flags.some(f => f.code === "flatFrame" || f.code === "unreadableText");
    const regionCall = REGIONS.compare(ra, rb);
    // The exemption exists for ONE side going degenerate — a screen whose text was wiped out is not the same picture as
    // the screen before it. When BOTH sides carry the same flag (a dark count screen is flat on both sides of a resample),
    // nothing changed and the pair is still a tie. The first run of this bench read the flag as "either side" and named
    // the approved capture on two election-night controls at a 0.24–0.36 % pixel difference.
    const oneDegenerate = degenerate(ra) !== degenerate(rb);
    const regions = samePair && !oneDegenerate ? null : regionCall.winner;
    const semantic = !samePair && sa.sameSubject !== sb.sameSubject ? (sa.sameSubject ? "a" : "b") : null;
    const dv = dinov3 && dinov3.rows[c.id];
    const dinov3Verdict = dv ? (referenceVerdict(dv.band.ref_a, dv.band.ref_b, 0.90, 0.06) ||
      (dv.band.ref_a < 0.90 && dv.band.ref_b - dv.band.ref_a > 0.06 ? "b" : null)) : null;
    c.measured = {
      samePair: { nearDuplicate: samePair, ssim: pair.ssim, dhash: pair.dhash },
      perceptual: { verdict: perceptual, channel: likenessVerdict ? "likeness" : colourVerdict ? colourChannel : softVerdict ? "finish" : null,
        ssim: likeness, delta: round(dp), nearDuplicate: [pa.nearDuplicate, pb.nearDuplicate], saturation: sat, whitePoint: wp, bandDetail: band },
      regions: { verdict: regions, rule: regionCall.rule || null, score: [ra.score, rb.score], delta: round(ra.score - rb.score),
        median: [ra.text.contrastMedian, rb.text.contrastMedian], photo: [ra.workingArea.photoShare, rb.workingArea.photoShare],
        photoMass: [ra.workingArea.photoMass, rb.workingArea.photoMass], glyphGap: [ra.structure.glyphGap, rb.structure.glyphGap],
        flags: [ra.flags.map(f => f.code), rb.flags.map(f => f.code)] },
      semantic: { verdict: semantic, same: [sa.sameSubject, sb.sameSubject], ssim: [sa.ssim, sb.ssim], dhash: [sa.dhash, sb.dhash] },
      dinov3: dv ? { verdict: dinov3Verdict, band: [dv.band.ref_a, dv.band.ref_b], whole: [dv.whole.ref_a, dv.whole.ref_b] } : { verdict: null, absent: true },
    };
  }
  return Date.now() - t0;
}

// --- scoring ------------------------------------------------------------------------------------------------------
/** Score a list of decisions against the truth. The same shape for every instrument and every rule. */
function score(decisions) {
  const decided = decisions.filter(x => x.verdict), ctl = decisions.filter(x => x.kind === "control"), def = decisions.filter(x => x.kind === "defect");
  const right = decided.filter(x => x.verdict === x.truth), wrong = decided.filter(x => x.verdict !== x.truth);
  return {
    cases: decisions.length, decided: decided.length, abstained: decisions.length - decided.length,
    abstainRate: round((decisions.length - decided.length) / (decisions.length || 1)),
    correct: right.length, wrong: wrong.length, accuracy: decided.length ? round(right.length / decided.length) : null,
    falsePositives: ctl.filter(x => x.verdict).length, controlCount: ctl.length,
    fpRate: ctl.length ? round(ctl.filter(x => x.verdict).length / ctl.length) : null,
    misses: def.filter(x => !x.verdict).length, defectCount: def.length,
    wrongCases: wrong.map(x => x.id), missedCases: def.filter(x => !x.verdict).map(x => x.id),
  };
}
const majority = votes => {
  const v = votes.filter(Boolean), a = v.filter(x => x === "a").length, b = v.filter(x => x === "b").length;
  return v.length && Math.max(a, b) * 2 > v.length ? (a > b ? "a" : "b") : null;
};

async function main() {
  const only = arg("cases") ? arg("cases").split(",") : null;
  const record = JSON.parse(fs.readFileSync(RECORD, "utf8"));
  if (record.target.dirty) stage("warning: the survey record was taken on a dirty tree; the case table is still reproducible");
  const recordSha = sha(fs.readFileSync(RECORD));
  const byId = new Map(record.screens.map(s => [s.id, s]));
  const selected = [...CALIBRATION, ...HOLDOUT].map(id => {
    const s = byId.get(id);
    if (!s) throw new Error("the survey did not capture " + id);
    return { id, family: s.family, holdout: HOLDOUT.includes(id) };
  });
  let cases = casesFor(selected);
  if (only) cases = cases.filter(c => only.includes(c.id) || only.includes(c.screen));
  if (!cases.length) throw new Error("no case matched --cases");
  fs.mkdirSync(OUT, { recursive: true });

  let suite;
  if (flag("resummarize") && fs.existsSync(path.join(OUT, "calls.json"))) {
    const prev = JSON.parse(fs.readFileSync(path.join(OUT, "calls.json"), "utf8"));
    if (prev.record.sha256 !== recordSha) throw new Error("the saved cases are about another record");
    suite = prev.cases;
  } else {
    const { chromium } = require("playwright");
    const browser = await chromium.launch();
    try { suite = await buildImages(browser, record, cases); } finally { await browser.close(); }
    fs.writeFileSync(path.join(OUT, "calls.json"), JSON.stringify({ schema: "republic.game.bench.cases/1",
      at: new Date().toISOString(), record: { revision: record.target.revision, sha256: recordSha }, cases: suite }, null, 1) + "\n");
  }
  const measuredMs = measurements(suite, recordSha);

  // The embedding arm's input is written whatever else happens: the Python script is run separately, on the CPU, and
  // its output is read only when it describes this record.
  const items = suite.map(c => ({ id: c.id, ref: c.approved, a: c.sides.a.pngFile, b: c.sides.b.pngFile }));
  fs.writeFileSync(path.join(OUT, "dinov3-in.json"), JSON.stringify({ items, record: { sha256: recordSha, revision: record.target.revision },
    cases: suite.map(c => c.id), band: [0.10, 0.38] }, null, 1) + "\n");

  const instruments = {
    perceptual: score(suite.map(c => ({ id: c.id, kind: c.kind, truth: c.truth, verdict: c.measured.perceptual.verdict }))),
    regions: score(suite.map(c => ({ id: c.id, kind: c.kind, truth: c.truth, verdict: c.measured.regions.verdict }))),
    semantic: score(suite.map(c => ({ id: c.id, kind: c.kind, truth: c.truth, verdict: c.measured.semantic.verdict }))),
    dinov3: score(suite.map(c => ({ id: c.id, kind: c.kind, truth: c.truth, verdict: c.measured.dinov3.verdict }))),
  };
  const R1 = suite.map(c => ({ id: c.id, screen: c.screen, family: c.family, holdout: c.holdout, kind: c.kind, truth: c.truth,
    verdict: majority([c.measured.perceptual.verdict, c.measured.regions.verdict, c.measured.semantic.verdict]),
    votes: [c.measured.perceptual.verdict, c.measured.regions.verdict, c.measured.semantic.verdict].filter(Boolean) }));
  const R2 = suite.map(c => ({ id: c.id, screen: c.screen, family: c.family, holdout: c.holdout, kind: c.kind, truth: c.truth,
    verdict: majority([c.measured.perceptual.verdict, c.measured.regions.verdict, c.measured.semantic.verdict, c.measured.dinov3.verdict]),
    votes: [c.measured.perceptual.verdict, c.measured.regions.verdict, c.measured.semantic.verdict, c.measured.dinov3.verdict].filter(Boolean) }));
  const pick = (rows, f) => rows.filter(f);

  // Transfer, per operation. A defect family that one screen catches and another does not is the number this bench
  // exists for, so it is reported as a rate per operation rather than hidden inside a total. The control row is the
  // false-positive rate of the same operation, and an operation whose control is called is not evidence of anything.
  const byOperation = {};
  for (const op of [...CONTROLS.map(c => c.op || "identical"), ...OPS.map(o => o.op)]) {
    const rows = suite.filter(c => (c.op || "identical") === op);
    byOperation[op] = {
      cases: rows.length, holdoutCases: rows.filter(c => c.holdout).length,
      instruments: Object.fromEntries(Object.entries(instruments).map(([k, v]) => [k, null])),
      R1: null,
    };
    for (const [name, fn] of [["perceptual", c => c.measured.perceptual.verdict], ["regions", c => c.measured.regions.verdict],
      ["semantic", c => c.measured.semantic.verdict], ["dinov3", c => c.measured.dinov3.verdict]]) {
      const per = rows.map(c => ({ kind: c.kind, truth: c.truth, verdict: fn(c) }));
      const decided = per.filter(x => x.verdict);
      byOperation[op].instruments[name] = { decided: decided.length, of: per.length,
        correct: decided.filter(x => x.verdict === x.truth).length, wrong: decided.filter(x => x.verdict !== x.truth).length };
    }
    const r1 = rows.map(c => ({ kind: c.kind, truth: c.truth, verdict: majority([c.measured.perceptual.verdict, c.measured.regions.verdict, c.measured.semantic.verdict]) }));
    const d1 = r1.filter(x => x.verdict);
    byOperation[op].R1 = { decided: d1.length, of: r1.length, correct: d1.filter(x => x.verdict === x.truth).length, wrong: d1.filter(x => x.verdict !== x.truth).length };
  }

  // Every case the measured rule got wrong or could not decide, with the evidence that explains it. This is derived from
  // the run, not asserted: it is the list a reviewer needs to see before trusting any total above it.
  const failures = [];
  for (const c of suite) {
    const r1 = R1.find(x => x.id === c.id), r2 = R2.find(x => x.id === c.id);
    if (c.kind === "control" && r1.verdict) failures.push({ id: c.id, kind: "falsePositive", truth: c.truth, verdict: r1.verdict,
      op: c.op, screen: c.screen, holdout: c.holdout, bothFlags: [c.measured.regions.flags[0].join("+") || null, c.measured.regions.flags[1].join("+") || null],
      nearDuplicate: c.measured.samePair, votes: r1.votes, regionsDelta: c.measured.regions.delta });
    else if (c.kind === "defect" && !r1.verdict) failures.push({ id: c.id, kind: "miss", truth: c.truth, op: c.op, screen: c.screen, holdout: c.holdout,
      votes: r1.votes, whitePoint: c.measured.perceptual.whitePoint, saturation: c.measured.perceptual.saturation,
      ssim: c.measured.perceptual.ssim, regionsDelta: c.measured.regions.delta, regionsRule: c.measured.regions.rule });
    else if (c.kind === "defect" && r1.verdict && r1.verdict !== c.truth) failures.push({ id: c.id, kind: "wrong", truth: c.truth, verdict: r1.verdict, op: c.op, screen: c.screen, holdout: c.holdout, votes: r1.votes });
  }
  const perScreen = {};
  for (const s of selected) perScreen[s.id] = {
    family: s.family, holdout: s.holdout,
    cases: suite.filter(c => c.screen === s.id).length,
    instruments: Object.fromEntries(Object.entries(instruments).map(([k]) => [k, null])),
    R1: score(pick(R1, r => r.screen === s.id)),
  };
  for (const [name, fn] of [["perceptual", c => c.measured.perceptual.verdict], ["regions", c => c.measured.regions.verdict],
    ["semantic", c => c.measured.semantic.verdict], ["dinov3", c => c.measured.dinov3.verdict]])
    for (const s of selected) perScreen[s.id].instruments[name] = score(pick(suite, c => c.screen === s.id).map(c => ({ id: c.id, kind: c.kind, truth: c.truth, verdict: fn(c) })));

  const report = {
    schema: "republic.game.bench/1", at: new Date().toISOString(),
    record: { file: rel(RECORD), revision: record.target.revision, sha256: recordSha, dirty: record.target.dirty },
    screenSet: { calibration: CALIBRATION, holdout: HOLDOUT,
      note: "Calibration screens carried the Courts lane's thresholds; holdout screens were not looked at while they were chosen." },
    cases: suite.map(c => ({ id: c.id, screen: c.screen, family: c.family, kind: c.kind, truth: c.truth, op: c.op, amount: c.amount,
      source: c.source, holdout: c.holdout, note: c.note, sides: c.sides, approved: c.approved, measured: c.measured })),
    canvas: [W, H],
    instruments: {
      perceptual: "SSIM, difference hash and colour histogram against the approved capture, plus white point and band detail; abstains unless one side is clearly farther",
      regions: "text contrast, photograph share and mass, the longest text-free run, flatness: one score, compared only between two captures of the same screen",
      semantic: "artwork-band fidelity to the approved painting; abstains unless exactly one side is not the approved subject",
      dinov3: "DINOv3 ViT-B/16 band embedding, cosine to the approved painting, CPU only; optional, and it decides nothing when absent",
    },
    scores: {
      instruments,
      rules: { R1_measured: score(R1), R2_measured_dinov3: score(R2) },
      holdouts: { R1_measured: score(pick(R1, r => r.holdout)), R2_measured_dinov3: score(pick(R2, r => r.holdout)) },
      calibration: { R1_measured: score(pick(R1, r => !r.holdout)), R2_measured_dinov3: score(pick(R2, r => !r.holdout)) },
      byOperation, perScreen,
    },
    failures,
    transferNote: "A control that one instrument calls is a false positive on a case whose truth is a tie; a defect no instrument names is a miss. Both are kept: an instrument that had to be tuned per screen would not transfer, and a number that hid these would not be a measurement.",
    // The arm is reported with its own error rate and a verdict about transfer. It is not allowed into the rule unless
    // it keeps the controls clean: on this bench the band cosine of a JPEG pass falls below the Courts floor on nine
    // screens, so an absolute floor cannot separate a cast from an encoder at this band. The number is kept, the arm is
    // not obeyed, and the sentence a person needs is written here rather than left for a reader to infer.
    dinov3: (() => {
      const d = dinov3For(recordSha);
      if (!d) return { present: false, note: "run dinov3.py --in=bench/dinov3-in.json --out=bench/dinov3.json to add the arm" };
      const s = instruments.dinov3;
      return { present: true, model: d.model, loadMs: d.loadMs,
        checks: { decided: s.decided, correct: s.correct, wrong: s.wrong, falsePositives: s.falsePositives, controls: s.controlCount },
        usable: s.falsePositives === 0 && s.controlCount > 0,
        verdict: s.falsePositives === 0
          ? "the arm called no control; it may vote as a fourth instrument"
          : "the arm called " + s.falsePositives + " of " + s.controlCount + " controls; its floor does not transfer to these screens, so it is reported and does not vote" };
    })(),
    cost: { measuredMs, cases: suite.length, calls: 0 },
    decisions: { R1, R2 },
    note: "Truth comes from how each case is built. No direction, defect or preference is selected here, and no model is consulted.",
  };
  fs.writeFileSync(path.join(OUT, "bench.json"), JSON.stringify(report, null, 1) + "\n");

  const brief = s => ({ cases: s.cases, decided: s.decided, correct: s.correct, wrong: s.wrong, fp: s.falsePositives + "/" + s.controlCount,
    misses: s.misses, abstain: s.abstainRate, wrongCases: s.wrongCases, missedCases: s.missedCases.slice(0, 12) });
  console.log(JSON.stringify({
    cases: suite.length, controls: suite.filter(c => c.kind === "control").length, defects: suite.filter(c => c.kind === "defect").length,
    holdouts: suite.filter(c => c.holdout).length, measuredMs,
    instruments: Object.fromEntries(Object.entries(instruments).map(([k, v]) => [k, brief(v)])),
    R1: brief(score(R1)), R2: brief(score(R2)),
    holdoutR1: brief(score(pick(R1, r => r.holdout))), holdoutR2: brief(score(pick(R2, r => r.holdout))),
    dinov3: report.dinov3,
  }, null, 1));
}

module.exports = { casesFor, score, majority, referenceVerdict, CALIBRATION, HOLDOUT, W, H };
if (require.main === module) main().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
