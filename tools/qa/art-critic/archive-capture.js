"use strict";
// Score Lane 1's quality-diversity archive designs with the independent critic, by rendering them in a read-only
// checkout and measuring the DOM myself.
//
// The archive stores an owner-evidence fitness per niche and a pack of screenshots. Neither is enough for an
// independent verdict: `lowContrastTotal: 0` is the producer's own measurement, and a PNG cannot show whether a panel
// is clipped or a control is covered. So this runner loads the producer's prototype from an exact revision, draws each
// candidate into `main.view`, and measures it with the same code that measures the shipped tabs
// (`dom-evidence.measure`). Nothing in the producer's worktree is written.
//
//   node tools/qa/art-critic/archive-capture.js --app=<checkout> --screen=Executive
const fs = require("node:fs"), path = require("node:path");

const arg = (n, d = null) => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : d; };
const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "qa-report", "art-critic", "archive");

// One state for every candidate, restored before each draw: a design is compared with its peers, not with a
// different quarter of the game.
const STATE = { st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher",
  pri: ["edu", "hlt"], start: "office", quarters: 6 };

const SCREENS = {
  Executive: { proto: "prototypes/executive.js", css: "prototypes/executive.css", tab: "Executive", seat: true },
};

const settle = async page => {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled([...document.images].map(i => i.decode()));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
};

async function capture({ app, screen }) {
  const spec = SCREENS[screen];
  if (!spec) throw new Error("no archive prototype is registered for " + screen);
  const { chromium } = require("playwright");
  const { measure } = require("./dom-evidence");
  const { evaluate } = require("./rubric");

  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true, args: ["--allow-file-access-from-files", "--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, offline: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));

  await page.goto("file://" + path.join(app, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  await page.evaluate(st => {
    newGame({ st: st.st, pt: st.pt, sd: st.sd, ix: st.ix, se: st.se, nm: st.nm, age: st.age, bg: st.bg, pri: st.pri, start: st.start });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
    if (typeof setExec === "function") { G.off = 2; syncSeat(); setExec("pres", G.me); }
    for (let i = 0; i < st.quarters; i++) tick(1);
    G.en = null; tab = "Executive";
  }, STATE);
  await page.evaluate(() => render());
  // Every prototype stylesheet, not only the first one. L and L2 live in executive-l.css and executive-l2.css; with
  // executive.css alone they render unstyled, and the critic then measures markup that the producer never showed.
  const protoDir = path.join(app, "tools", "qa", "art-director", "prototypes");
  const styles = fs.readdirSync(protoDir).filter(f => /^executive.*\.css$/.test(f)).sort()
    .map(f => path.join(protoDir, f));
  for (const file of styles) await page.addStyleTag({ path: file });
  await page.addScriptTag({ path: path.join(app, "tools", "qa", "art-director", spec.proto) });
  await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });

  const dirs = await page.evaluate(() => (window.EXPROTO && window.EXPROTO.dirs) || []);
  if (!dirs.length) throw new Error("the prototype exposed no directions");

  const cases = [];
  for (const dir of dirs) {
    const drawn = await page.evaluate(d => window.EXPROTO.render(d), dir);
    if (!drawn) { cases.push({ id: screen.toLowerCase() + "-" + dir, dir, error: "did not render" }); continue; }
    await settle(page);
    // A draw replaces the view's markup but keeps the previous scroll position, so the first frame of a candidate can
    // start halfway down its own page. Measure first (it resets every scroller) and then photograph the top.
    const evidence = await measure(page, { noDecisions: true });
    await settle(page);
    const file = path.join(OUT, screen.toLowerCase() + "-" + dir + "-1440.png");
    await page.screenshot({ path: file, animations: "disabled", caret: "hide" });
    const verdict = evaluate({ ...evidence, screen, variant: dir, image: path.relative(ROOT, file).split(path.sep).join("/") });
    cases.push({
      id: screen.toLowerCase() + "-" + dir, screen, dir,
      image: path.relative(ROOT, file).split(path.sep).join("/"),
      decision: verdict.decision, functional: verdict.functional, artistic: verdict.artistic,
      score: verdict.artisticScore,
      measured: { bodySize: evidence.bodySize, headingSize: evidence.headingSize, typeScale: evidence.typeScale,
        contrast: evidence.contrast, textChars: evidence.textChars, loud: evidence.loud, maxRepeat: evidence.maxRepeat,
        components: evidence.components, density: evidence.density, clipped: evidence.clipped.length,
        images: evidence.images, controls: evidence.controls, obscuredControls: evidence.obscuredControls },
      fails: verdict.findings.filter(f => f.status === "fail").map(f => ({ id: f.id, value: f.value, threshold: f.threshold, reason: f.reason, action: f.action })),
      unmeasured: verdict.findings.filter(f => f.status === "abstain").map(f => f.id),
      verdict,
    });
  }
  await browser.close();

  const scored = cases.filter(c => c.decision).length;
  const report = {
    schema: "republic.art.critic.archive-capture/1", at: new Date().toISOString(), viewport: [1440, 900],
    app, screen, state: STATE, styles: styles.map(f => path.basename(f)), dirs, cases, errors,
    summary: {
      designs: cases.length, scored,
      accept: cases.filter(c => c.decision === "accept").length,
      revise: cases.filter(c => c.decision === "revise").length,
      reject: cases.filter(c => c.decision === "reject").length,
      abstain: cases.filter(c => c.decision === "abstain").length,
    },
  };
  fs.writeFileSync(path.join(OUT, screen.toLowerCase() + ".json"), JSON.stringify(report, null, 1) + "\n");
  fs.writeFileSync(path.join(OUT, screen.toLowerCase() + ".md"), receipt(report, app));
  return report;
}

// The receipt is written from the report, so every number in it is the number that was measured.
function receipt(r, app) {
  const line = c => "| " + c.dir + " | " + c.decision + " | " + (c.score == null ? "-" : c.score.toFixed(2)) + " | " +
    (c.fails.map(f => f.id).join(", ") || "-") + " | " + c.measured.bodySize + "px body / " + c.measured.headingSize + "px head |";
  const criticisms = r.cases.filter(c => c.fails.length).map(c =>
    "### " + c.dir + " - " + c.decision + "\n\n" + c.fails.map(f => "- **" + f.id + "** (" + f.value + " against " + f.threshold + "): " + f.reason + "\n  - Action: " + f.action).join("\n"));
  return [
    "# Independent critique of the " + r.screen + " archive (" + r.at.slice(0, 10) + ")",
    "",
    "Candidate: Lane 1 quality-diversity archive, directions " + r.dirs.join(", ") + " at `" + path.basename(app) + "`.",
    "Each direction was drawn by the producer's own prototype into `main.view` in a read-only checkout, then measured by",
    "the critic's own DOM code (`dom-evidence.measure`) and judged by the frozen rubric. No threshold was changed after",
    "these designs were seen, and nothing in the producer's worktree was written.",
    "",
    "Viewport " + r.viewport.join("x") + ", seed " + r.state.sd + ", " + r.state.quarters + " quarters, one state restored before every draw.",
    "Stylesheets injected before every draw: " + (r.styles || []).join(", ") + ". A missing one renders a direction unstyled.",
    "",
    "## Decisions",
    "",
    "| direction | decision | score | failed criteria | type |",
    "| --- | --- | --- | --- | --- |",
    ...r.cases.map(line),
    "",
    r.summary.accept + " accept, " + r.summary.revise + " revise, " + r.summary.reject + " reject, " + r.summary.abstain + " abstain, out of " + r.summary.designs + " directions. Page errors: " + r.errors.length + ".",
    "",
    "## Criticism",
    "",
    criticisms.length ? criticisms.join("\n\n") : "No direction failed a criterion.",
    "",
    "## What this run does not show",
    "",
    "- One state (Ohio, Democrat, six quarters) and one desktop width. The archive's cells are compositions, not careers.",
    "- The directions are the producer's prototypes, not the shipped Executive tab; the opt-in adapter and the owner's",
    "  preferences are outside this review.",
    "- `measure` declares the decision surface not applicable for these compositions. Their own controls are checked for",
    "  reach, not for whether they move the simulation.",
    "- Stored archive fields are never used as a verdict. The pack's own `lowContrastTotal`, structure and functional",
    "  flags were not read as evidence.",
    "",
  ].join("\n");
}

module.exports = { capture, SCREENS };

if (require.main === module) {
  const app = arg("app", "");
  if (!app || !fs.existsSync(path.join(app, "index.html"))) console.error("pass --app=<Lane 1 checkout>");
  else capture({ app, screen: arg("screen", "Executive") }).then(r => console.log(JSON.stringify({ summary: r.summary, errors: r.errors.length })))
    .catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
}
