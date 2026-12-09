"use strict";
// Build an owner comparison pack for a Courts or Justice workspace (Round 3).
//
// This is the workspace-level sibling of `prototype-pack.js` (#169). It does not modify that file, `studio.js`,
// `pack-rules.js` or the Executive workspace: it reuses the same studio page, the same rejection rules and the same
// measurement ideas, and adds the one thing the Executive pack did not need — several screens in one run.
//
// The owner's earlier studio run was unusable because every workspace wrote to the same filenames, so the last
// screen overwrote the others. Here each pack owns `qa-report/art-director/pack-<screen>/` and every capture has a
// unique name. Other packs are never deleted.
//
//   node tools/qa/art-director/workspace-pack.js --screen=Courts
//   node tools/qa/art-director/workspace-pack.js --screen=Justice --width=1440
//
// Output per screen:
//   renders/base.png, renders/base-repeat.png, renders/<dir>.png
//   structure.json   measurements, signatures, accessibility, rejected candidates
//   candidates.json  gallery-first contract: one entry per candidate, no verdicts
//   manifest.json    the A/B comparisons the existing studio page can show
//   index.html       the blinded studio page (built by studio.js)
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const S = require("./studio");
const { features } = require("./features");
const { diffShare, noiseFloor, rejectReason } = require("./pack-rules");
const { decode } = require("../visual/png.js");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = (n, d) => {
  const a = process.argv.find(x => x.startsWith("--" + n + "="));
  if (a) return a.slice(n.length + 3);
  return process.argv.includes("--" + n) ? true : d;
};
const SCREEN = String(arg("screen", "Courts"));
const WIDTH = Number(arg("width", 1440)), HEIGHT = Number(arg("height", 900));
const SEED = Number(arg("seed", 21));
const DIRS = ["A", "B", "C", "D", "E", "F"];
const SPEC = {
  Courts: { file: "courts", global: "COURTPROTO", title: "Courts — six ways to read the judicial record" },
  Justice: { file: "justice", global: "JUSTPROTO", title: "Justice — six ways to read the justice system" }
};
if (!SPEC[SCREEN]) {
  console.error("--screen must be Courts or Justice");
  process.exit(1);
}
const spec = SPEC[SCREEN];
const OUT = path.join(ROOT, "qa-report", "art-director", "pack-" + SCREEN.toLowerCase());
const RENDERS = path.join(OUT, "renders");
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");

// The screen must stay usable, not only look different: every control needs a name and a handler that exists, every
// image needs alt text, and text must clear the 4.5:1 floor against the surface it sits on.
const A11Y = () => {
  const view = document.querySelector("main.view");
  const lum = c => {
    const [r, g, b] = (c.match(/\d+(\.\d+)?/g) || [0, 0, 0]).slice(0, 3).map(Number).map(v => {
      v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const bgOf = el => {
    let n = el;
    while (n && n !== document.documentElement) {
      const c = getComputedStyle(n).backgroundColor;
      const m = c && c.match(/^rgba?\(([^)]+)\)$/);
      const parts = m ? m[1].split(",").map(v => parseFloat(v)) : null;
      const alpha = parts && parts.length === 4 ? parts[3] : 1;
      if (parts && alpha >= 0.85) return c;
      n = n.parentElement;
    }
    return "rgb(11,16,21)";
  };
  const unnamed = [...view.querySelectorAll("button")].filter(b => !(b.textContent || "").trim() && !b.getAttribute("aria-label"));
  const noAlt = [...view.querySelectorAll("img")].filter(i => i.alt === null);
  const missingHandlers = [...view.querySelectorAll("[onclick]")].map(e => (e.getAttribute("onclick").match(/^\s*([A-Za-z_$][\w$]*)/) || [])[1]).filter(Boolean).filter(fn => {
    try { return eval("typeof " + fn) === "undefined"; } catch (e) { return true; }
  });
  const low = [];
  for (const el of view.querySelectorAll("h2, h3, h4, p, small, b, span, td, li, dt, dd, th")) {
    const t = (el.textContent || "").trim();
    if (t.length < 4 || el.children.length) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || cs.opacity === "0") continue;
    const fg = cs.color, bg = bgOf(el);
    const a = lum(fg), b = lum(bg);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.7 && Number(cs.fontWeight) >= 700);
    if (ratio < (big ? 3 : 4.5)) low.push({ text: t.slice(0, 46), ratio: +ratio.toFixed(2) });
  }
  const focusable = [...view.querySelectorAll("button, a[href], input, select, [tabindex]")].filter(e => e.tabIndex >= 0).length;
  return {
    controls: view.querySelectorAll("button").length, focusable,
    unnamed: unnamed.length, images: view.querySelectorAll("img").length, noAlt: noAlt.length,
    missingHandlers: [...new Set(missingHandlers)],
    lowContrast: low.slice(0, 6), lowContrastTotal: low.length
  };
};

const SIGNATURE = () => {
  const view = document.querySelector("main.view");
  const blocks = [...view.querySelectorAll("section, article, table, header, main, aside, dl, ol")].filter(e => e.offsetHeight > 24);
  const heads = [...view.querySelectorAll("h2, h3, h4")].map(h => h.textContent.trim().replace(/\s+/g, " ").slice(0, 48));
  const xs = new Set(blocks.map(e => Math.round((e.getBoundingClientRect().left + window.scrollX) / 40) * 40));
  return {
    nodes: view.querySelectorAll("*").length, blocks: blocks.length, columns: xs.size,
    heads: heads.slice(0, 12), firstHeading: heads[0] || "",
    preview: (view.innerText || "").replace(/\s+/g, " ").trim().slice(0, 240)
  };
};

// Text that would prove the renderer read a field that does not exist. This catches the failure mode both
// recovered PRs were at risk of: a template that prints `undefined`.
const BROKEN = () => {
  const t = document.querySelector("main.view").innerText || "";
  const hit = ["undefined", "NaN", "[object Object]"].filter(w => t.includes(w));
  return hit;
};

const FIXTURE = () => {
  newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
  for (let i = 0; i < 16; i++) tick(1);
  G.en = null; PRO = null; HLP = 0; MNU = 0;
  G.off = 2; syncSeat(); setExec("pres", G.me);
  G.ct.sc.F[1] = null; G.ct.vac = [{ lv: "F", i: 1, q: G.n.q - 9 }]; ctBench();
  CTV = "F"; CTC = null; JSUB = "st";
  tab = "Courts"; render();
};

(async () => {
  // Preserve every other pack: remove only this screen's own directory.
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(RENDERS, { recursive: true });
  const browser = require("playwright").chromium;
  const b = await browser.launch({ args: ["--allow-file-access-from-files"] });
  const page = await b.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("file://" + path.join(ROOT, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  await page.evaluate(FIXTURE);
  await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
  const settle = async () => {
    await page.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
    await page.waitForTimeout(220);
  };
  const shot = async name => {
    const f = path.join(RENDERS, name + ".png");
    await settle();
    await page.screenshot({ path: f });
    return f;
  };
  // The fold is what the owner sees first; the whole page is what the design is judged on.
  const shotFull = async name => {
    const f = path.join(RENDERS, name + "-full.png");
    await settle();
    const h = await page.evaluate(() => Math.min(5200, Math.max(900, document.querySelector("main.view").scrollHeight + 120)));
    await page.setViewportSize({ width: WIDTH, height: h });
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.screenshot({ path: f });
    await page.setViewportSize({ width: WIDTH, height: HEIGHT });
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    return f;
  };
  // The base capture is the shipped screen, before any prototype is injected.
  await page.evaluate(screen => { tab = screen; render(); }, SCREEN);
  const base = await shot("base"), base2 = await shot("base-repeat");
  const sigBase = await page.evaluate(SIGNATURE);
  const a11yBase = await page.evaluate(A11Y);
  const noise = diffShare(decode(fs.readFileSync(base)), decode(fs.readFileSync(base2)));
  const floor = noiseFloor(noise);

  await page.addStyleTag({ path: path.join(__dirname, "prototypes", spec.file + ".css") });
  await page.addScriptTag({ path: path.join(__dirname, "prototypes", spec.file + ".js") });

  const shots = { base }, fulls = {}, sigs = { base: sigBase }, a11y = { base: a11yBase }, broken = {}, functional = {}, rejected = [];
  for (const d of DIRS) {
    const ok = await page.evaluate(({ g, dir }) => window[g] && window[g].render(dir), { g: spec.global, dir: d });
    if (!ok) throw new Error("prototype " + d + " did not render");
    broken[d] = await page.evaluate(BROKEN);
    // Horizontal overflow is a desktop defect: the owner reviews at 1440 and wider, never with a sideways scroll.
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement, main = document.querySelector("main.view");
      return { page: doc.scrollWidth > innerWidth + 1, main: main ? main.scrollWidth > main.clientWidth + 1 : false, scrollWidth: doc.scrollWidth, innerWidth };
    });
    if (overflow.page || overflow.main) rejected.push({ dir: d, why: `horizontal overflow (${overflow.scrollWidth} > ${overflow.innerWidth})` });
    shots[d] = await shot(d);
    fulls[d] = await shotFull(d);
    sigs[d] = await page.evaluate(SIGNATURE);
    a11y[d] = await page.evaluate(A11Y);
    // A candidate must act, not only look different: press its first real control and read the model.
    functional[d] = await page.evaluate(({ g, dir, screen }) => {
      const view = document.querySelector("main.view");
      const btn = [...view.querySelectorAll("[onclick]")].find(el => {
        const code = el.getAttribute("onclick") || "";
        return screen === "Courts" ? /^CTC=/.test(code) : /^jDraft\(/.test(code);
      });
      if (!btn) return { found: false, acted: false };
      // Start from a cleared selection, otherwise a second candidate that opens the same case looks inert.
      if (screen === "Courts") CTC = null; else TXT = "";
      const before = screen === "Courts" ? String(CTC) : String(TXT || "");
      btn.click();
      const after = screen === "Courts" ? String(CTC) : String(TXT || "");
      tab = screen; render();
      if (window[g]) window[g].render(dir);
      return { found: true, acted: before !== after, before: before.slice(0, 40), after: after.slice(0, 40) };
    }, { g: spec.global, dir: d, screen: SCREEN });
    // The federal/state switch is the tab's other live control; a candidate that loses it is not the Courts tab.
    if (SCREEN === "Courts") {
      functional[d].jurisdiction = await page.evaluate(({ g, dir }) => {
        window[g].render(dir);
        const btn = [...document.querySelectorAll("main.view [onclick]")].find(el => {
          const code = el.getAttribute("onclick") || "";
          const target = (code.match(/^CTV='([FS])'/) || [])[1];
          return target && target !== CTV;
        });
        if (!btn) return { found: false, acted: false };
        const before = CTV;
        btn.click();
        const after = CTV;
        tab = "Courts"; render(); window[g].render(dir);
        return { found: true, acted: before !== after, from: before, to: after };
      }, { g: spec.global, dir: d });
      if (!functional[d].jurisdiction.found) rejected.push({ dir: d, why: "no federal/state court switch" });
      else if (!functional[d].jurisdiction.acted) rejected.push({ dir: d, why: "the court switch did not change the jurisdiction" });
    }
  }
  await b.close();

  const dec = f => decode(fs.readFileSync(f));
  const pairs = [["base", "A"], ["base", "B"], ["base", "C"], ["base", "D"], ["base", "E"], ["base", "F"]];
  const diffs = {};
  for (const [a, c] of pairs) diffs[a + "-" + c] = diffShare(dec(shots[a]), dec(shots[c]));
  for (let i = 0; i < DIRS.length; i++) for (let j = i + 1; j < DIRS.length; j++) {
    diffs[DIRS[i] + "-" + DIRS[j]] = diffShare(dec(shots[DIRS[i]]), dec(shots[DIRS[j]]));
  }
  for (const d of DIRS) {
    const why = rejectReason({ diff: diffs["base-" + d], floor, baseSig: sigBase, sig: sigs[d] });
    if (why) rejected.push({ dir: d, why });
    if (broken[d].length) rejected.push({ dir: d, why: "renders broken text: " + broken[d].join(", ") });
    const a = a11y[d];
    if (a.unnamed) rejected.push({ dir: d, why: a.unnamed + " control(s) without an accessible name" });
    else if (a.noAlt) rejected.push({ dir: d, why: a.noAlt + " image(s) without alt text" });
    else if (a.missingHandlers.length) rejected.push({ dir: d, why: "handler not defined: " + a.missingHandlers.join(", ") });
    else if (a.lowContrastTotal) rejected.push({ dir: d, why: a.lowContrastTotal + " text element(s) below the WCAG AA floor, e.g. " + JSON.stringify(a.lowContrast[0]) });
    else if (a.focusable < 3) rejected.push({ dir: d, why: "only " + a.focusable + " keyboard-focusable control(s)" });
    if (!functional[d].found) rejected.push({ dir: d, why: "no working action control" });
    else if (!functional[d].acted) rejected.push({ dir: d, why: "its action did not change the model" });
  }
  // No candidate may be a duplicate of another, whatever it scores against the shipped screen.
  const seenHashes = new Map();
  for (const d of DIRS) {
    const h = sha(shots[d]);
    if (seenHashes.has(h)) rejected.push({ dir: d, why: "identical to candidate " + seenHashes.get(h) });
    seenHashes.set(h, d);
  }

  const report = {
    schema: "republic.art.workspace-pack/1",
    at: new Date().toISOString(), screen: SCREEN,
    viewport: { width: WIDTH, height: HEIGHT }, seed: SEED,
    state: "OH/D/21, president, sixteen quarters, one federal vacancy, ctBench()",
    trainer: "tools/qa/art-director/workspace-pack.js",
    noiseFloorPercent: +(floor * 100).toFixed(2), captureNoisePercent: +(noise * 100).toFixed(2),
    differencesPercent: Object.fromEntries(Object.entries(diffs).map(([k, v]) => [k, +(v * 100).toFixed(2)])),
    structure: Object.fromEntries(Object.entries(sigs).map(([k, v]) => [k, { nodes: v.nodes, blocks: v.blocks, columns: v.columns, firstHeading: v.firstHeading, heads: v.heads.slice(0, 6), preview: v.preview }])),
    features: Object.fromEntries(Object.entries(shots).map(([k, f]) => [k, { measured: features(fs.readFileSync(f)).measured }])),
    accessibility: a11y, functional, brokenText: broken,
    rejected, pageErrors: errors,
    captures: Object.fromEntries(Object.entries(shots).map(([k, f]) => [k, { path: rel(f), sha256: sha(f), full: fulls[k] ? rel(fulls[k]) : null }]))
  };
  fs.writeFileSync(path.join(OUT, "structure.json"), JSON.stringify(report, null, 1) + "\n");
  if (errors.length) { console.log(JSON.stringify({ pageErrors: errors.slice(0, 5), rejected }, null, 1)); process.exitCode = 1; return; }
  if (rejected.length) {
    console.log(JSON.stringify({ rejected, differencesPercent: report.differencesPercent, accessibility: report.accessibility }, null, 1));
    process.exitCode = 1;
    return;
  }

  // Gallery-first contract: one entry per candidate, no verdict, no ranking, nothing the page does not already show.
  const gallery = {
    schema: "republic.art.candidates/1", screen: SCREEN, at: report.at, seed: SEED,
    viewport: report.viewport, state: report.state,
    candidates: DIRS.map(d => ({
      id: d, image: rel(shots[d]), note: "A structurally different arrangement of the same " + SCREEN + " record.",
      facts: { nodes: sigs[d].nodes, blocks: sigs[d].blocks, columns: sigs[d].columns, differencePercent: report.differencesPercent["base-" + d] }
    })),
    baseline: { id: "base", image: rel(shots.base) }
  };
  fs.writeFileSync(path.join(OUT, "candidates.json"), JSON.stringify(gallery, null, 1) + "\n");

  const manifest = path.join(OUT, "manifest.json");
  const comparisons = pairs.map(([a, c]) => ({
    a: rel(shots[a]), b: rel(shots[c]), screen: SCREEN,
    note: "A different arrangement of the same " + SCREEN + " record against the screen as it ships."
  }));
  fs.writeFileSync(manifest, JSON.stringify({ title: spec.title, comparisons }, null, 1) + "\n");
  const built = S.build(rel(manifest), OUT, { seed: SEED });
  console.log(JSON.stringify({
    screen: SCREEN, out: rel(OUT), comparisons: comparisons.length, built,
    viewport: report.viewport, noiseFloorPercent: report.noiseFloorPercent,
    differencesPercent: report.differencesPercent,
    structure: Object.fromEntries(Object.entries(sigs).map(([k, v]) => [k, { blocks: v.blocks, columns: v.columns, first: v.firstHeading }])),
    accessibility: Object.fromEntries(Object.entries(a11y).map(([k, v]) => [k, { controls: v.controls, focusable: v.focusable, lowContrast: v.lowContrastTotal }])),
    functional, pageErrors: errors.length, rejected
  }, null, 1));
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
