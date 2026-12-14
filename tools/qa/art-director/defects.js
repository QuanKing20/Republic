"use strict";
// GAME-WIDE-VISUAL-INTELLIGENCE — judgement over the survey record.
//
//   node tools/qa/art-director/defects.js [--record=QA/screenshots/game-survey/game-survey.json]
//                                         [--bench=QA/screenshots/game-survey/bench/bench.json]
//                                         [--out=…/defects.json]
//
// game-survey.js records facts: boxes, sizes, computed finishes, the type ladder. This file turns those facts into
// findings, and every finding says what kind of statement it is:
//
//   technical   the rendering is wrong, whatever you like. A control that names no handler, a picture that never
//               painted, text cut off by its own box, a target too small to hit, two controls on top of each other,
//               text under the WCAG floor, a picture drawn with `object-fit: fill` at the wrong aspect. These are
//               defects a fix can close without asking anyone's taste.
//   budget      a measurement against a stated threshold: the share of near-white area, the share of the working area
//               that is photograph, the ink/plate step of the working area, how flat the frame is. Each one has a case
//               in the bench that proves the instrument can see the defect it claims, and the report links the case.
//   preference  a number about design taste: repetition between screens, a short type ladder, a sparse screen. It is
//               shown with its measurement and never acted on. No instrument in this file chooses a design.
//
// The glow around "the owner found the surfaces too bright" is the reason the comfort budget is a `budget` and not a
// `preference`: the owner stated the fact, the capture measures it, and the lane already holds a threshold for it.
//
// A detector that fires on every screen is not detecting anything. Every rule below is written to be quiet on the
// shipped game unless the pixels or the boxes say otherwise, and the record carries the numbers behind each silence.

const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { decode } = require("../visual/png.js");
const P = require("./perceptual");
const REGIONS = require("./regions");
const { luminance, GATE } = require("./comfort");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const round = (v, d = 3) => (v == null || !isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

// Thresholds. They are data, so a report can be re-read after one changes; every one is either a published standard or
// the lane's own stated budget, and each carries which it is.
const T = {
  glareBright95: GATE.bright95,        // lane budget: the share of pixels above 0.95 relative luminance
  glareMean: GATE.meanLum,             // lane budget: mean frame luminance
  glareDarkFloor: GATE.dark15,         // lane budget: at least this share of the frame must have a dark ground
  textContrastFloor: 4.5,              // WCAG 2.2 1.4.3
  largeTextContrastFloor: 3,           // WCAG 2.2 1.4.3
  targetMin: 24,                       // WCAG 2.2 2.5.8
  photoMass: 0.10,                     // bench: artInDocket / docketOccluded
  photoShare: 0.45,                    // bench: artInDocket
  glyphGap: 0.22,                      // bench: docketOccluded — a covered record leaves a long text-free run
  topEnergy: 0.16,                     // bench: flatWork
  typeSteps: 4,                        // lane rule: a screen needs a ladder, not one size
  typeLead: 1.45,                      // lane rule: biggest type against body type
  sparseChars: 900,                    // lane rule: below this a workspace has no readable record in its first screen
  artOverTextShare: 0.20,              // lane rule: a picture that covers a fifth of a text box
};

const read = f => JSON.parse(fs.readFileSync(f, "utf8"));
const exists = f => fs.existsSync(f);

/** Area of the overlap between two boxes, in px². */
function overlap(a, b) {
  const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return x * y;
}

/** Mean relative luminance and the shares the comfort budget is written in. */
function frame(buf) {
  const l = luminance(buf);
  const { w, h, data } = decode(buf);
  let sat = 0, n = 0, lowThird = 0, midThird = 0, topThird = 0;
  const rows = [0, 0, 0];
  for (let i = 0, o = 0; i < w * h; i++, o += 4) {
    const L = (0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]) / 255;
    rows[Math.min(2, Math.floor((i / w) / (h / 3)))] += L;
    const mx = Math.max(data[o], data[o + 1], data[o + 2]), mn = Math.min(data[o], data[o + 1], data[o + 2]);
    sat += mx ? (mx - mn) / mx : 0;
    n++;
  }
  const total = rows.reduce((a, b) => a + b, 0) || 1;
  return { ...l, saturation: round(sat / (n || 1)), byThird: rows.map(v => round(v / total)) };
}

/** The bench cases that prove this detector can see its defect. */
function evidenceFor(bench, codes) {
  if (!bench) return null;
  const nav = { glare: ["colour"], brightness: ["colour"], photoInWorkingArea: ["placement"], artOverText: ["placement"],
    stretchedArt: ["geometry"], flatFrame: ["hierarchy"], lowContrast: ["text"], blurredFrame: ["focus"] };
  const want = new Set(codes.map(c => nav[c]).filter(Boolean).flat());
  const rows = (bench.suite && bench.suite.cases || []).filter(c => want.has(c.family));
  if (!rows.length) return null;
  return { families: [...want], cases: rows.length, holdoutCases: rows.filter(c => c.holdout).length,
    note: "cases in these families are scored in bench.json; the instrument's accuracy there is the evidence that it can see this defect at all" };
}

function main() {
  const recordPath = path.resolve(ROOT, arg("record") || "QA/screenshots/game-survey/game-survey.json");
  const outPath = path.resolve(ROOT, arg("out") || path.join(path.dirname(recordPath), "defects.json"));
  const benchPath = path.resolve(ROOT, arg("bench") || path.join(path.dirname(recordPath), "bench", "bench.json"));
  const record = read(recordPath);
  const bench = exists(benchPath) ? read(benchPath) : null;
  const sha256 = sha(fs.readFileSync(recordPath));

  const screens = [];
  for (const run of record.runs) {
    const buf = fs.readFileSync(path.join(ROOT, run.file));
    const f = frame(buf);
    const area = REGIONS.analyse(buf);
    const findings = [];
    const add = (code, kind, severity, measurement, threshold, message, standard) =>
      findings.push({ code, kind, severity, measurement, threshold, message, standard: standard || null });

    // ---- technical: rendering that is wrong whatever you like ----------------------------------------------------
    for (const x of run.defects.missingHandler || [])
      add("missingHandler", "technical", "high", { handler: x.fn }, "a handler must exist", "a control names " + x.fn + "(), which is not defined");
    for (const x of run.defects.unpaintedImage || [])
      add("unpaintedImage", "technical", "high", { src: x.src }, "an image in the first screen must paint", "the picture " + x.src + " is in the first screen and never painted");
    for (const x of run.defects.clippedText || [])
      add("clippedText", "technical", "medium", { text: x.text, box: x.box, content: x.text_ }, "text must not be cut by its own box", "the line \"" + x.text + "\" is wider than its box with no way to read the rest");
    for (const x of run.defects.offCanvas || [])
      add("offCanvas", "technical", "high", { text: x.text, edge: x.right || x.left }, "content stays inside the canvas", "\"" + x.text + "\" is drawn past the window edge");
    for (const x of run.defects.overlappingControls || [])
      add("overlappingControls", "technical", "high", { a: x.a, b: x.b }, "two controls must not share the same area", "\"" + x.a + "\" and \"" + x.b + "\" are drawn on top of one another");
    for (const x of run.defects.sidewaysOverflow || [])
      add("sidewaysOverflow", "technical", "high", { pixels: x.pixels, where: x.where }, "no horizontal scrolling", "the page is " + x.pixels + " px wider than the window");
    for (const x of run.defects.smallTarget || [])
      add("smallTarget", "technical", "low", { text: x.text, size: x.size }, ">= " + T.targetMin + " px", "\"" + x.text + "\" is " + x.size.join("x") + " px, below the " + T.targetMin + " px target");
    for (const x of run.defects.stretchedArt || [])
      add("stretchedArt", "technical", "medium", { src: x.src, aspectError: x.aspectError, fit: x.fit, natural: x.natural, drawn: x.drawn },
        "a picture keeps its aspect", "the picture " + x.src + " is drawn " + Math.round(x.aspectError * 100) + " % off its own aspect with object-fit: " + x.fit);
    for (const x of run.defects.lowContrast || []) {
      const floor = x.size >= 24 ? T.largeTextContrastFloor : T.textContrastFloor;
      if (x.ratio >= floor - 0.005) continue;
      add("lowContrast", "technical", x.ratio < 2.4 ? "high" : "medium", { text: x.text, ratio: x.ratio, size: x.size, fg: x.fg, bg: x.bg },
        ">= " + floor + ":1", "\"" + x.text + "\" is " + x.ratio + ":1 against its plate, below " + floor + ":1", "WCAG 2.2 1.4.3");
    }

    // ---- budget: eyes on a measured surface ----------------------------------------------------------------------
    const bright = f.bright95 > T.glareBright95, mean = f.mean > T.glareMean;
    if (bright || mean)
      add("glare", "budget", bright && f.bright95 > 2 * T.glareBright95 ? "high" : "medium",
        { bright95: f.bright95, mean: f.mean, p95: f.p95 }, "near-white <= " + T.glareBright95 + ", mean <= " + T.glareMean,
        "the frame carries " + Math.round(f.bright95 * 100) + " % near-white pixels at mean luminance " + f.mean,
        "lane comfort budget (WCAG 2.2 contrast floors; APCA large-area guidance)");
    if (f.dark15 < T.glareDarkFloor)
      add("noDarkGround", "budget", "low", { dark15: f.dark15 }, ">= " + T.glareDarkFloor + " of the frame below 0.15",
        "only " + Math.round(f.dark15 * 100) + " % of the frame is a dark ground", "lane comfort budget");
    const wk = area.workingArea;
    // A picture in the working area is not a fault: the map on the State screen, the chamber on the Legislature
    // screen and the count on election night are the point of those screens. The proven defect is a record that has
    // been *covered* — a long run of working area with no text in it and one photograph over it. The first run of this
    // detector fired on any picture at 2 % of the working area and called four clean screens defective.
    const coveredRecord = wk.photoShare > T.photoShare || (wk.photoMass >= T.photoMass && area.structure.glyphGap >= T.glyphGap);
    if (coveredRecord)
      add("photoInWorkingArea", "budget", wk.photoShare > 0.45 ? "high" : "medium",
        { photoShare: wk.photoShare, photoMass: wk.photoMass, of: wk.of }, "one picture covering the working area is a covered record",
        "the working area is " + Math.round(wk.photoShare * 100) + " % photograph and its largest connected run is " + Math.round(wk.photoMass * 100) + " %", "bench: artInDocket");
    if (area.structure.topEnergy < T.topEnergy)
      add("flatFrame", "budget", "low", { topEnergy: area.structure.topEnergy, lumStd: area.structure.lumStd }, ">= " + T.topEnergy + " of edge energy in the leading band",
        "the leading band carries only " + Math.round(area.structure.topEnergy * 100) + " % of the frame's edge energy; nothing leads", "bench: flatWork");
    // The region instrument's own flags, at its calibrated thresholds. flatFrame is a frame with no contrast range at
    // all; it is the same shape as the bench's flatWork case, measured on the whole frame rather than a region.
    if (area.flags.some(x => x.code === "flatFrame"))
      add("flatFrame", "budget", "medium", { lumStd: area.structure.lumStd, threshold: 0.10 }, ">= 0.10 luminance spread",
        "the frame's luminance spread is " + area.structure.lumStd + ": a page with almost no light and shade", "bench: flatWork");
    if (area.flags.some(x => x.code === "pictureDominates"))
      add("pictureDominates", "budget", "medium", { lumStd: area.structure.lumStd, photoShare: wk.photoShare }, "a picture may lead without taking the frame",
        "the picture takes the frame: luminance spread " + area.structure.lumStd + " with " + Math.round(wk.photoShare * 100) + " % photograph", "bench: artInDocket");
    if (area.flags.some(x => x.code === "unreadableText"))
      add("unreadableText", "budget", "high", area.text, "a median glyph/plate contrast of 3:1", "the working area's text reads " + area.text.contrastMedian + ":1 at the median", "bench: textContrast");

    // ---- preference: numbers about design, never acted on --------------------------------------------------------
    const ladder = run.type;
    const lead = ladder.biggest && ladder.body ? ladder.biggest / ladder.body : null;
    if (ladder.steps < T.typeSteps || (lead != null && lead < T.typeLead))
      add("shortLadder", "preference", "low", { steps: ladder.steps, biggest: ladder.biggest, body: ladder.body, lead: round(lead) },
        ">= " + T.typeSteps + " steps, biggest at least " + T.typeLead + "x body",
        "the screen sets " + ladder.steps + " sizes" + (lead != null ? ", the largest " + round(lead) + "x the body" : "") + ": little hierarchy in type");
    if (run.layout.textChars < T.sparseChars)
      add("sparse", "preference", "low", { textChars: run.layout.textChars, cards: run.layout.cards },
        ">= " + T.sparseChars + " characters in the first screen",
        "the first screen holds " + run.layout.textChars + " characters of record: a workspace with little to read");

    // A picture drawn over a block of words. Measured on the boxes, so it can name the line it covers; the region
    // instrument sees the same fault as a text-free run in the working area.
    const covered = [];
    for (const img of run.images) {
      if (img.box.y < run.height * 0.45) continue;   // a banner at the head of the page is not over the working area
      for (const t of run.textRuns) {
        const share = overlap(img.box, t.box) / Math.max(1, t.box.w * t.box.h);
        if (share > T.artOverTextShare) covered.push({ src: img.src, text: t.t, share: round(share), at: img.box });
      }
    }
    if (covered.length)
      add("artOverText", "budget", "high", { count: covered.length, worst: covered.sort((a, b) => b.share - a.share)[0] },
        "a picture covers less than " + T.artOverTextShare + " of a text box",
        "a picture sits over " + covered.length + " block(s) of words in the working area", "bench: artInDocket");

    const technical = findings.filter(x => x.kind === "technical");
    const budget = findings.filter(x => x.kind === "budget");
    screens.push({
      screen: run.screen, variant: run.variant || "shipped", family: run.family, holdout: Boolean(run.holdout), file: run.file, full: run.full,
      note: run.note, sha256: run.sha256,
      measures: {
        luminance: { mean: f.mean, median: f.median, p95: f.p95, bright85: f.bright85, bright95: f.bright95, dark15: f.dark15, byThird: f.byThird },
        saturation: f.saturation,
        region: { score: area.score, median: area.text.contrastMedian, below3: area.text.below3, of: area.text.blocks,
          photoShare: wk.photoShare, photoMass: wk.photoMass, glyphGap: area.structure.glyphGap,
          topEnergy: area.structure.topEnergy, lumStd: area.structure.lumStd, strength: area.structure.strength, byThird: area.structure.byThird },
        type: { steps: ladder.steps, biggest: ladder.biggest, body: ladder.body, lead: round(lead) },
        content: { chars: run.layout.textChars, images: run.images.length, controls: run.layout.controls, cards: run.layout.cards, pageHeight: run.layout.pageHeight },
      },
      findings,
      counts: { technical: technical.length, budget: budget.length, preference: findings.filter(x => x.kind === "preference").length },
      status: technical.length ? "technical" : budget.length ? "budget" : "clean",
    });
  }

  // ---- repetition: two screens that read as the same layout ----------------------------------------------------
  // Measured between captures, not between descriptions: SSIM and a difference hash on the same 320 x 200 grid the
  // composition distance uses. This is a preference finding by construction: two workspaces may legitimately share a
  // skeleton, and only a person can say whether that is house style or a rut.
  // Repetition is a statement about a population. With three or four captures in a subset (a corrections run), two
  // workspaces that share a dark ground read as "the same composition" and the finding is an artefact of the sample.
  // Below eight screens the pass does not run, and the report says so rather than printing a number it cannot mean.
  const repetitionRun = screens.length >= 8;
  const pairs = [];
  for (let i = 0; repetitionRun && i < screens.length; i++) for (let j = i + 1; j < screens.length; j++) {
    const A = fs.readFileSync(path.join(ROOT, screens[i].file)), B = fs.readFileSync(path.join(ROOT, screens[j].file));
    const p = P.compare(A, B);
    pairs.push({ a: screens[i].screen, b: screens[j].screen, sameFamily: screens[i].family === screens[j].family,
      ssim: p.ssim, dhash: p.dhash, histogram: p.histogram, distinct: p.ssim < 0.72 || p.dhash > 22 });
  }
  for (const s of screens) {
    const near = repetitionRun ? pairs.filter(p => (p.a === s.screen || p.b === s.screen) && !p.distinct) : []
      .map(p => ({ with: p.a === s.screen ? p.b : p.a, ssim: p.ssim, dhash: p.dhash }));
    s.repetition = near;
    if (near.length) s.findings.push({ code: "repetition", kind: "preference", severity: "low",
      measurement: { readsLike: near.map(x => x.with), ssim: near[0].ssim, dhash: near[0].dhash }, threshold: "a distinct composition",
      message: "this screen reads as the same composition as " + near.map(x => x.with).join(", ") + " (SSIM " + round(near[0].ssim) + ", " + near[0].dhash + " hash bits apart)",
      standard: "composition distance, measured between captures" });
    // The counts were taken before the pairwise pass, so they are restated here. A count that disagrees with the list it
    // counts is worse than no count: the page prints both, and a reader would have to guess which one is right.
    s.counts = { technical: s.findings.filter(f => f.kind === "technical").length,
      budget: s.findings.filter(f => f.kind === "budget").length,
      preference: s.findings.filter(f => f.kind === "preference").length };
    s.status = s.counts.technical ? "technical" : s.counts.budget ? "budget" : "clean";
  }

  // ---- image styling, across the game ---------------------------------------------------------
  // The same object should be finished the same way wherever it appears. A portrait drawn at 4 px radius on one screen
  // and 5 px on another, at the same size, is a style that drifted; a portrait beside a scene banner is not, because
  // the two are different objects.
  const portraits = [];
  for (const run of record.runs) for (const img of run.images) {
    if (!/portraits\//.test(img.src) || !img.loaded) continue;
    portraits.push({ screen: run.screen, src: img.src, drawn: img.drawn, radius: img.radius, shadow: img.shadow, border: img.border, fit: img.fit });
  }
  const sizes = {};
  for (const p of portraits) { const k = p.drawn.join("x"); (sizes[k] = sizes[k] || []).push(p); }
  const styleDrift = [];
  for (const [size, list] of Object.entries(sizes)) {
    const radii = [...new Set(list.map(p => p.radius))], shadows = [...new Set(list.map(p => p.shadow))], borders = [...new Set(list.map(p => p.border))];
    if (radii.length > 1 || shadows.length > 1 || borders.length > 1)
      styleDrift.push({ drawn: size, count: list.length, radii, shadows, borders, screens: [...new Set(list.map(p => p.screen))],
        note: "the same drawn size is finished differently on different screens" });
  }

  const technical = screens.filter(s => s.counts.technical);
  const budget = screens.filter(s => s.counts.budget);
  const byCode = {};
  for (const s of screens) for (const f of s.findings) byCode[f.code] = (byCode[f.code] || 0) + 1;
  const families = [...new Set(screens.map(s => s.family))].map(fam => {
    const own = screens.filter(s => s.family === fam);
    return { family: fam, screens: own.map(s => s.screen),
      technical: own.reduce((a, s) => a + s.counts.technical, 0), budget: own.reduce((a, s) => a + s.counts.budget, 0),
      preference: own.reduce((a, s) => a + s.counts.preference, 0),
      meanLum: round(own.reduce((a, s) => a + s.measures.luminance.mean, 0) / own.length),
      meanTypeSteps: round(own.reduce((a, s) => a + s.measures.type.steps, 0) / own.length) };
  });
  const distinct = pairs.filter(p => p.distinct).length;
  const report = {
    schema: "republic.game.defects/1", at: new Date().toISOString(),
    record: { file: path.relative(ROOT, recordPath).split(path.sep).join("/"), revision: record.target.revision, sha256 },
    bench: bench ? { file: path.relative(ROOT, benchPath).split(path.sep).join("/"), schema: bench.schema,
      cases: (bench.suite && bench.suite.cases || []).length,
      holdoutCases: (bench.suite && bench.suite.cases || []).filter(c => c.holdout).length } : null,
    thresholds: T,
    evidence: evidenceFor(bench, Object.keys(byCode)),
    summary: {
      screens: screens.length, calibration: screens.filter(s => !s.holdout).length, holdout: screens.filter(s => s.holdout).length,
      clean: screens.filter(s => s.status === "clean").map(s => s.screen),
      technical: technical.map(s => ({ screen: s.screen, findings: s.findings.filter(f => f.kind === "technical").map(f => f.code) })),
      budget: budget.map(s => ({ screen: s.screen, findings: s.findings.filter(f => f.kind === "budget").map(f => f.code) })),
      preference: screens.filter(s => s.counts.preference).map(s => ({ screen: s.screen, findings: s.findings.filter(f => f.kind === "preference").map(f => f.code) })),
      byCode, families, repetition: { run: repetitionRun, screens: screens.length,
        note: repetitionRun ? "composition distance measured between every pair of captures" : "not run: fewer than eight captures is not a population" },
      distinctPairs: distinct, pairs: pairs.length,
      meanBright95: round(screens.reduce((a, s) => a + s.measures.luminance.bright95, 0) / screens.length),
    },
    screens, pairs, portraits, styleDrift,
    note: "Technical findings are defects a fix can close. Budget findings are measurements against a stated threshold, each with a bench family behind it. Preference findings are numbers about design and choose nothing. No detector here outranks the owner's eye.",
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(report, null, 1) + "\n");

  const pad = (s, n) => String(s).padEnd(n);
  for (const s of screens) {
    const codes = s.findings.map(f => f.code + (f.kind === "preference" ? "?" : "")).join(",") || "—";
    console.log(pad(s.screen, 20), pad(s.status, 10), "mean", pad(s.measures.luminance.mean, 6), "bright95", pad(s.measures.luminance.bright95, 7),
      "photo", pad(s.measures.region.photoMass, 6), "top", pad(s.measures.region.topEnergy, 6), "chars", pad(s.measures.content.chars, 5), codes);
  }
  console.log("technical", technical.length, "screens; budget", budget.length, "screens;", distinct + "/" + pairs.length, "distinct compositions; image style drift groups", styleDrift.length);
  console.log("wrote", path.relative(ROOT, outPath).split(path.sep).join("/"));
}

module.exports = { T, frame, overlap, main };
if (require.main === module) { try { main(); } catch (e) { console.error(e.stack || e.message); process.exitCode = 1; } }
