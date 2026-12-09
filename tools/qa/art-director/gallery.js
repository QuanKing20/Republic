"use strict";
// Build the owner's gallery of Executive design directions as an immutable, versioned pack (#169, gallery round).
//
// The owner's brief: four to six genuinely different layouts, seen side by side at full size, with several favorites,
// a way to say nothing is good enough, and optional notes on which part (layout, artwork, hierarchy, controls, charts)
// made the difference. This script renders the design directions from one state at more than one desktop resolution,
// measures how different they are, checks that their controls are accessible and that they act on the real simulation,
// and then hands them to the studio's gallery page. It never deletes a previous pack: a rebuild is a new version
// directory, and an existing version is refused.
//
//   node tools/qa/art-director/gallery.js [--screen=Executive] [--widths=1440,1920] [--state=office|pres] [--quarters=6]
//   node tools/qa/art-director/gallery.js --screen=Courts --tab=Courts --proto=path/to/courts.js --css=path/to/courts.css
//       (accepts a prototype contributed by another lane without touching this file's registry)
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { chromium } = require("playwright");
const { decode } = require("../visual/png.js");
const { freeze } = require("../visual/collect.js");
const { diffShare, noiseFloor, rejectReason } = require("./pack-rules");
const { a11y, signature, act } = require("./probe");
const S = require("./studio");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = (n, d = null) => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : d; };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");

const SCREENS = {
  Executive: { tab: "Executive", state: "pres", proto: "prototypes/executive.js", css: "prototypes/executive.css", title: "Executive — directions for a presidential command center" },
  Courts: { tab: "Courts", state: "pres", proto: null, css: null, title: "Courts — directions for a constitutional court" },
  Justice: { tab: "Justice", state: "office", proto: null, css: null, title: "Justice — directions for a state justice system" },
};

const screen = arg("screen", "Executive");
const spec = Object.assign({}, SCREENS[screen] || {}, {
  tab: arg("tab", (SCREENS[screen] || {}).tab || screen),
  state: arg("state", (SCREENS[screen] || {}).state || "office"),
  proto: arg("proto", (SCREENS[screen] || {}).proto),
  css: arg("css", (SCREENS[screen] || {}).css),
});
const WIDTHS = String(arg("widths", "1440,1920")).split(",").map(Number).filter(Boolean);
const HEIGHT = Number(arg("height", 900));
const QUARTERS = Number(arg("quarters", 6));
const SEED = Number(arg("seed", 21));

if (!spec.proto || !spec.css) {
  console.error("No prototype is registered for " + screen + ". Pass --proto=<file> --css=<file> to photograph a direction set contributed by another lane.");
  process.exit(2);
}

/** Immutable versions: pick the next number, or refuse to reuse an existing one. */
function versionDir(force) {
  const base = path.join(ROOT, "qa-report", "art-director", "packs", screen.toLowerCase());
  fs.mkdirSync(base, { recursive: true });
  const used = fs.readdirSync(base).map(d => /^v(\d+)$/.exec(d)).filter(Boolean).map(m => +m[1]);
  if (force) {
    if (used.includes(+force)) throw new Error("v" + force + " already exists and is immutable; build a new version instead");
    return { dir: path.join(base, "v" + force), version: +force };
  }
  const next = (used.length ? Math.max(...used) : 0) + 1;
  return { dir: path.join(base, "v" + next), version: next };
}

async function main() {
  const { dir: OUT, version } = versionDir(arg("into"));
  const RENDERS = path.join(OUT, "renders");
  fs.mkdirSync(RENDERS, { recursive: true });

  const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const page = await browser.newPage({ viewport: { width: WIDTHS[0], height: HEIGHT }, deviceScaleFactor: 1, offline: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.clock.setFixedTime(new Date("2027-01-01T12:00:00Z"));
  await page.goto("file://" + path.join(ROOT, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  await page.evaluate((st) => {
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(21, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
    if (st.state === "pres") { G.off = 2; syncSeat(); setExec("pres", G.me); }
    for (let i = 0; i < st.quarters; i++) tick(1);
    G.en = null; tab = st.tab;
  }, { state: spec.state, tab: spec.tab, quarters: QUARTERS });
  await page.evaluate(() => render());

  const settle = async () => {
    await page.evaluate(freeze);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.allSettled([...document.images].map(i => i.decode()));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
  };
  const shot = async (name, width) => {
    await page.setViewportSize({ width, height: HEIGHT });
    await page.evaluate(() => window.scrollTo(0, 0));
    await settle();
    const f = path.join(RENDERS, name + "-" + width + ".png");
    await page.screenshot({ path: f, animations: "disabled", caret: "hide", fullPage: true });
    return f;
  };

  const shots = { base: {} }, sigs = {}, a11yReport = {}, functional = {}, rejected = [];
  for (const w of WIDTHS) shots.base[w] = await shot("base", w);
  const noise = diffShare(decode(fs.readFileSync(shots.base[WIDTHS[0]])), decode(fs.readFileSync(await shot("base-repeat", WIDTHS[0]))));
  const floor = noiseFloor(noise);

  await page.setViewportSize({ width: WIDTHS[0], height: HEIGHT });
  await page.addStyleTag({ path: path.join(__dirname, spec.css) });
  await page.addScriptTag({ path: path.join(__dirname, spec.proto) });

  const dirs = await page.evaluate(() => (window.EXPROTO && window.EXPROTO.dirs) || []);
  if (dirs.length < 4) throw new Error("only " + dirs.length + " direction(s) found; a gallery needs four to six");
  for (const dir of dirs) {
    const ok = await page.evaluate(d => window.EXPROTO.render(d), dir);
    if (!ok) { rejected.push({ dir, why: "did not render" }); continue; }
    shots[dir] = {};
    for (const w of WIDTHS) shots[dir][w] = await shot(dir, w);
    sigs[dir] = await page.evaluate(signature);
    a11yReport[dir] = await page.evaluate(a11y);
    functional[dir] = await page.evaluate(act, dir);
    await page.evaluate(() => render());
  }
  sigs.base = await page.evaluate(signature);
  await browser.close();

  // --- difference, measured on every captured width ---------------------------------------------------------------
  const dec = f => decode(fs.readFileSync(f));
  const diffs = {};
  for (const w of WIDTHS) {
    for (const d of dirs) if (shots[d] && shots[d][w]) diffs[d + "@" + w] = +(diffShare(dec(shots.base[w]), dec(shots[d][w])) * 100).toFixed(2);
  }
  const pairwise = {};
  for (let i = 0; i < dirs.length; i++) for (let j = i + 1; j < dirs.length; j++) {
    const a = dirs[i], b = dirs[j];
    if (!shots[a] || !shots[b]) continue;
    pairwise[a + "-" + b] = +(diffShare(dec(shots[a][WIDTHS[0]]), dec(shots[b][WIDTHS[0]])) * 100).toFixed(2);
  }

  // --- rejection before the owner is asked ----------------------------------------------------------------------
  for (const d of dirs) {
    if (!shots[d]) continue;
    const why = rejectReason({ diff: diffs[d + "@" + WIDTHS[0]] / 100, floor, baseSig: sigs.base, sig: sigs[d] });
    if (why) rejected.push({ dir: d, why });
    const a = a11yReport[d] || {};
    if (a.error) rejected.push({ dir: d, why: a.error });
    else if (a.unnamed) rejected.push({ dir: d, why: a.unnamed + " control(s) without an accessible name, e.g. " + (a.unnamedSample || []).join(", ") });
    else if (a.noAlt) rejected.push({ dir: d, why: a.noAlt + " image(s) without alt text" });
    else if (a.missingHandlers && a.missingHandlers.length) rejected.push({ dir: d, why: "handler not defined: " + a.missingHandlers.join(", ") });
    else if (a.lowContrastTotal) rejected.push({ dir: d, why: a.lowContrastTotal + " text element(s) below the WCAG AA contrast floor, e.g. " + JSON.stringify((a.lowContrast || [])[0]) });
    else if (a.focusable < 3) rejected.push({ dir: d, why: "only " + a.focusable + " keyboard-focusable control(s)" });
    else if (a.overflowX > 2) rejected.push({ dir: d, why: "the design scrolls sideways at " + WIDTHS[0] + "px by " + a.overflowX + "px" });
    const f = functional[d] || {};
    if (!f.rendered) rejected.push({ dir: d, why: "did not render for the functional check" });
    else if (!f.clicked) rejected.push({ dir: d, why: "no budget control found, so the design cannot be shown to act" });
    else if (!f.changed) rejected.push({ dir: d, why: "its budget control did not move the model" });
  }

  const report = {
    schema: "republic.art.gallery.pack/1", at: new Date().toISOString(), screen, version, pack: rel(OUT),
    state: spec.state === "pres" ? "OH/D/21, president, " + QUARTERS + " quarters" : "OH/D/21, legislator, " + QUARTERS + " quarters",
    viewport: { widths: WIDTHS, height: HEIGHT }, seed: SEED,
    noiseFloorPercent: +(floor * 100).toFixed(2), noisePercent: +(noise * 100).toFixed(2),
    differencesPercent: diffs, pairwisePercent: pairwise,
    structure: Object.fromEntries(Object.entries(sigs).map(([k, v]) => [k, { nodes: v.nodes, blocks: v.blocks, columns: v.columns, height: v.height, firstHeading: v.firstHeading, heads: v.heads.slice(0, 6) }])),
    accessibility: a11yReport, functional, rejects: rejected,
  };
  fs.writeFileSync(path.join(OUT, "pack.json"), JSON.stringify(report, null, 1) + "\n");
  if (errors.length) throw new Error("page errors: " + errors.slice(0, 4).join(" | "));
  if (rejected.length) {
    console.log(JSON.stringify({ version, rejected, differencesPercent: diffs, accessibility: a11yReport }, null, 1));
    fs.rmSync(OUT, { recursive: true, force: true });
    process.exitCode = 1;
    return;
  }

  // --- the gallery manifest the studio reads ----------------------------------------------------------------
  const cands = dirs.map((d, i) => ({
    id: "design-" + (i + 1),
    dir: d,
    screen,
    file: rel(shots[d][WIDTHS[0]]),
    files: Object.fromEntries(WIDTHS.map(w => [w, rel(shots[d][w])])),
    note: "direction " + d,
    sha256: Object.fromEntries(WIDTHS.map(w => [w, sha(fs.readFileSync(shots[d][w]))])),
  }));
  const manifest = {
    schema: "republic.art.gallery/1",
    title: spec.title + " · v" + version,
    screen,
    version,
    state: report.state,
    widths: WIDTHS,
    candidates: cands,
    baseline: { file: rel(shots.base[WIDTHS[0]]), files: Object.fromEntries(WIDTHS.map(w => [w, rel(shots.base[w])])) },
  };
  fs.writeFileSync(path.join(OUT, "gallery-manifest.json"), JSON.stringify(manifest, null, 1) + "\n");
  const built = S.buildGallery(path.join(OUT, "gallery-manifest.json"), OUT, { seed: SEED });
  console.log(JSON.stringify({
    screen, version, pack: rel(OUT), built, dirs, widths: WIDTHS,
    noiseFloorPercent: report.noiseFloorPercent,
    differencesPercent: diffs,
    minimumPairwisePercent: Math.min(...Object.values(pairwise)),
    structure: report.structure,
    accessibility: Object.fromEntries(Object.entries(a11yReport).map(([k, v]) => [k, { controls: v.controls, focusable: v.focusable, unnamed: v.unnamed, lowContrast: v.lowContrastTotal }])),
    functional,
  }, null, 1));

}

if (require.main === module) main().catch(e => { console.error(e.message); process.exitCode = 1; });
module.exports = { main };
