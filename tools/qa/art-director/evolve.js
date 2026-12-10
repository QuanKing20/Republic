"use strict";
// Render one candidate direction of a workspace at both desktop widths, with the same state, and record what was
// measured. This is the evidence path for a single design evolution cycle — not a gallery: it builds no review page.
//
//   node tools/qa/art-director/evolve.js --dir=G --tag=before [--out=qa-report/art-director/evolve/dec9]
//
// It captures the shipped screen (base) and the injected prototype direction, objective accessibility and control
// checks at each width, the structural signature, an image difference, and the archive descriptor. Nothing is
// ranked: a critic, not this script, decides whether the design is better.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { chromium } = require("playwright");
const { decode } = require("../visual/png.js");
const { freeze } = require("../visual/collect.js");
const { diffShare, noiseFloor, rejectReason } = require("./pack-rules");
const { a11y, signature, act } = require("./probe");
const A = require("./archive");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = (n, d = null) => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : d; };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const WIDTHS = String(arg("widths", "1440,1920")).split(",").map(Number);
const HEIGHT = 900, QUARTERS = Number(arg("quarters", 6));
const DIRECTION = arg("dir", "G"), TAG = arg("tag", "candidate");
const OUT = path.resolve(ROOT, arg("out", "qa-report/art-director/evolve/dec9"));
const CONTRACT = { selector: "[onclick^=\"bSet('edu',1)\"]", reset: "if(G.ex&&G.ex.bud&&G.ex.bud.req)G.ex.bud.req.edu=0", read: "JSON.stringify(G.ex.bud.req)" };

(async () => {
  const renders = path.join(OUT, "renders");
  fs.mkdirSync(renders, { recursive: true });
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: WIDTHS[0], height: HEIGHT }, deviceScaleFactor: 1, offline: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.clock.setFixedTime(new Date("2027-01-01T12:00:00Z"));
  await page.goto("file://" + path.join(ROOT, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  await page.evaluate(({ quarters }) => {
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(21, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
    G.off = 2; syncSeat(); setExec("pres", G.me);
    for (let i = 0; i < quarters; i++) tick(1);
    G.en = null; tab = "Executive"; render();
  }, { quarters: QUARTERS });
  const SNAPSHOT = await page.evaluate(() => saveText());
  const settle = async () => {
    await page.evaluate(freeze);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.allSettled([...document.images].map(i => i.decode()));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
  };
  const restore = async () => {
    const ok = await page.evaluate(({ snap }) => { const r = loadText(snap); tab = "Executive"; render(); return r; }, { snap: SNAPSHOT });
    if (!ok) throw new Error("the captured state could not be restored");
    await settle();
  };
  const shot = async (name, width, full = false) => {
    // The game scrolls inside main.view, so a full-page screenshot of a 900 px viewport would hide the rest. The
    // evidence capture grows the viewport to the rendered height, which is the only way to photograph the whole page.
    let height = HEIGHT;
    if (full) height = Math.max(HEIGHT, await page.evaluate(() => document.querySelector("main.view").scrollHeight + 180));
    await page.setViewportSize({ width, height });
    await page.evaluate(() => window.scrollTo(0, 0));
    await settle();
    const file = path.join(renders, name + "-" + width + (full ? "-full" : "") + ".png");
    await page.screenshot({ path: file, animations: "disabled", caret: "hide", fullPage: true });
    return file;
  };

  const shots = {}, a11yByWidth = {};
  await restore();
  for (const w of WIDTHS) { shots.base = Object.assign(shots.base || {}, { [w]: await shot("base", w) }); shots.baseFull = Object.assign(shots.baseFull || {}, { [w]: await shot("base", w, true) }); }
  await page.setViewportSize({ width: WIDTHS[0], height: HEIGHT });
  await page.addStyleTag({ path: path.join(__dirname, "prototypes", "executive.css") });
  await page.addScriptTag({ path: path.join(__dirname, "prototypes", "executive.js") });
  const dirs = await page.evaluate(() => window.EXPROTO.dirs);
  if (!dirs.includes(DIRECTION)) throw new Error("the prototype has no direction " + DIRECTION + " (has " + dirs.join(", ") + ")");
  await restore();
  if (!(await page.evaluate(d => window.EXPROTO.render(d), DIRECTION))) throw new Error("direction " + DIRECTION + " did not render");
  for (const w of WIDTHS) {
    await restore(); await page.evaluate(d => window.EXPROTO.render(d), DIRECTION);
    shots.dir = Object.assign(shots.dir || {}, { [w]: await shot(TAG + "-" + DIRECTION, w) });
    shots.full = Object.assign(shots.full || {}, { [w]: await shot(TAG + "-" + DIRECTION, w, true) });
    a11yByWidth[w] = await page.evaluate(a11y);
  }
  const sig = await page.evaluate(signature);
  const portraited = await page.evaluate(() => [...document.querySelectorAll("main.view img")].filter(i => i.naturalWidth > 0).length);
  await restore();
  const functional = await page.evaluate(act, DIRECTION, CONTRACT);
  await restore();
  await browser.close();

  const dec = f => decode(fs.readFileSync(f));
  const differences = {};
  for (const w of WIDTHS) differences[w] = +(diffShare(dec(shots.base[w]), dec(shots.dir[w])) * 100).toFixed(2);
  const floor = noiseFloor(0.002);
  const descriptor = A.describe(sig);
  const rejects = [];
  for (const w of WIDTHS) {
    const a = a11yByWidth[w] || {};
    if (a.error) rejects.push(w + "px: " + a.error);
    else if (a.unnamed) rejects.push(w + "px: " + a.unnamed + " unnamed control(s)");
    else if (a.noAlt) rejects.push(w + "px: " + a.noAlt + " image(s) without alt text");
    else if (a.missingHandlers && a.missingHandlers.length) rejects.push(w + "px: handler not defined: " + a.missingHandlers.join(", "));
    else if (a.lowContrastTotal) rejects.push(w + "px: " + a.lowContrastTotal + " text element(s) below AA contrast");
    else if (a.focusable < 3) rejects.push(w + "px: only " + a.focusable + " focusable control(s)");
    else if (a.overflowX > 2) rejects.push(w + "px: scrolls sideways by " + a.overflowX + "px");
  }
  if (!functional.rendered) rejects.push("did not render for the action check");
  else if (!functional.clicked) rejects.push("no control matched the contract");
  else if (!functional.changed) rejects.push("the control did not move the model");
  if (errors.length) rejects.push("page errors: " + errors.slice(0, 3).join(" | "));

  const evidence = {
    schema: "republic.art.evolve/1", at: new Date().toISOString(), tag: TAG, direction: DIRECTION, screen: "Executive",
    state: "OH/D/21, president, " + QUARTERS + " quarters", widths: WIDTHS, height: HEIGHT,
    renders: Object.fromEntries(WIDTHS.map(w => [w, { file: rel(shots.dir[w]), sha256: sha(fs.readFileSync(shots.dir[w])), bytes: fs.statSync(shots.dir[w]).size }])),
    base: Object.fromEntries(WIDTHS.map(w => [w, { file: rel(shots.base[w]), sha256: sha(fs.readFileSync(shots.base[w])) }])),
    fullPage: Object.fromEntries(WIDTHS.map(w => [w, { file: rel(shots.full[w]), sha256: sha(fs.readFileSync(shots.full[w])), bytes: fs.statSync(shots.full[w]).size }])),
    differencesPercent: differences, noiseFloorPercent: +(floor * 100).toFixed(2),
    structure: { nodes: sig.nodes, blocks: sig.blocks, columns: sig.columns, height: sig.height, firstHeading: sig.firstHeading, heads: sig.heads.slice(0, 8) },
    descriptor, cell: descriptor ? A.cell(descriptor, "Executive") : null,
    portraitedImages: portraited, accessibility: a11yByWidth, functional, rejects,
  };
  fs.writeFileSync(path.join(OUT, TAG + "-" + DIRECTION + ".json"), JSON.stringify(evidence, null, 1) + "\n");
  console.log(JSON.stringify({ tag: TAG, direction: DIRECTION, renders: evidence.renders, descriptor, cell: evidence.cell,
    differencesPercent: differences, portraitedImages: portraited, rejects, functional }, null, 1));
  if (rejects.length) process.exitCode = 1;
})().catch(e => { console.error(e.message); process.exitCode = 1; });
