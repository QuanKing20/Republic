"use strict";
// Isolated design candidates: render the same game state under several CSS overlays, compare the *actual renders*,
// and never accept the first output. Nothing here edits a stylesheet, an asset or the game: each variant is injected
// into a freshly loaded page, captured as a PNG, and thrown away.
//
// The comparison is blinded (labels come from the file digest, not from the variant name), order-symmetric (both
// orders are evaluated) and advisory: without a certified preference model it reports measurements and refuses to
// rank by taste. This is the "compare rendered implementations, not intentions" requirement of #169.
const fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto");
const { pathToFileURL } = require("node:url");
const { features } = require("./features");
const { freeze } = require("../visual/collect");
const P = require("./preference");

const ROOT = path.join(__dirname, "..", "..", "..");
const sha = buf => crypto.createHash("sha256").update(buf).digest("hex");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };

/** Variants are {name, css}. The base variant is the game as it ships; the others are isolated overlays. */
function variantsOf(dir) {
  if (!fs.existsSync(dir)) throw new Error("no variant directory: " + dir);
  const files = fs.readdirSync(dir).filter(f => /\.css$/i.test(f)).sort();
  if (!files.length) throw new Error("no .css variants in " + dir);
  return files.map(f => ({ name: path.basename(f, ".css"), css: fs.readFileSync(path.join(dir, f), "utf8") }));
}

async function render(state, out, variants) {
  if (variants.some(v => ["base", "baseline-control"].includes(v.name))) throw new Error("Variant name is reserved for a baseline");
  const { chromium } = require("playwright");
  // Scrollbar visibility can change between otherwise identical offline captures.
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const shots = [];
  async function capture(v) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, offline: true });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.clock.setFixedTime(new Date("2027-01-01T12:00:00Z"));
    await page.goto(pathToFileURL(path.join(ROOT, "index.html")).href);
    await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 20000 });
    await page.evaluate(st => {
      newGame({ st: st.state || "OH", pt: st.pt || "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(21, 2), bg: "teacher", pri: ["edu", "hlt"], start: st.start || "office" });
      G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
      for (let i = 0; i < (st.quarters || 4); i++) tick(1);
      // A screen that only exists for the executive is rendered from the office that holds those powers.
      if (st.office === "pres") { G.off = 2; syncSeat(); setExec("pres", G.me); }
      G.en = null; tab = st.tab || "Office"; render();
    }, state);
    if (v.css.replace(/\/\*[\s\S]*?\*\//g, "").trim()) await page.addStyleTag({ content: v.css });
    await page.evaluate(freeze);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.allSettled([...document.images].map(img => img.decode()));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const file = path.join(out, v.name + ".png");
    await page.screenshot({ path: file, animations: "disabled", caret: "hide" });
    if (errors.length) throw new Error("Render failed for " + v.name + ": " + errors.join("; "));
    await page.close();
    return { variant: v.name, file: path.relative(ROOT, file).split(path.sep).join("/"), errors };
  }
  try {
    for (const v of [{ name: "base", css: "" }, ...variants]) shots.push(await capture(v));
    const control = await capture({ name: "baseline-control", css: "" });
    const digest = row => sha(fs.readFileSync(path.resolve(ROOT, row.file)));
    if (digest(shots[0]) !== digest(control)) throw new Error("Baseline did not reproduce pixel-for-pixel; comparison withheld.");
  } finally {
    await browser.close();
  }
  return shots;
}

/** Compare rendered candidates: descriptive measurements first, then taste only if the head is certified. */
function compare(shots) {
  const model = (() => { try { return require(path.join(ROOT, "qa-report", "art-director", "model.json")); } catch (e) { return null; } })();
  const head = model ? (model.model || model) : null;
  const items = shots.map(s => {
    const buf = fs.readFileSync(path.join(ROOT, s.file)), f = features(buf), digest = sha(buf);
    return { id: digest.slice(0, 8), variant: s.variant, vector: f.vector, measured: f.measured, digest };
  });
  // A variant that changed nothing must measure as nothing: identical renders are reported, never "preferred".
  const base = items.find(i => i.variant === "base");
  const identical = new Map(items.map(i => [i.variant, !!base && i.digest === base.digest]));
  const pairs = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j];
    const forward = head ? P.prob(head, a.vector, b.vector) : null, reverse = head ? P.prob(head, b.vector, a.vector) : null;
    pairs.push({
      a: a.id, b: b.id, variants: [a.variant, b.variant],
      probability_a_wins: forward == null ? null : Math.round(forward * 1e4) / 1e4,
      order_symmetric: forward == null ? null : (forward >= 0.5) !== (reverse >= 0.5) ? false : true,
      verdict: forward == null ? "no-evidence" : "descriptive-only",
    });
  }
  return {
    schema: "republic.art.candidates/1", advisory: true,
    note: "Candidates are compared as rendered. A taste ranking is reported only when the preference head is certified; measurements are always reported.",
    candidates: items.map(i => ({ variant: i.variant, digest: i.digest.slice(0, 12), identical_to_base: identical.get(i.variant), measured: i.measured })),
    pairs, taste_certified: false,
  };
}

async function main() {
  const dir = arg("variants"), stateArg = arg("state") || "office";
  const state = { tab: stateArg.charAt(0).toUpperCase() + stateArg.slice(1), quarters: Number(arg("quarters") || 4) };
  const out = path.resolve(arg("out") || path.join(os.tmpdir(), "republic-art-candidates-" + Date.now()));
  fs.mkdirSync(out, { recursive: true });
  if (!dir) throw new Error("--variants=<dir of .css overlays> is required");
  const shots = await render(state, out, variantsOf(path.resolve(dir)));
  const report = compare(shots);
  report.rendered = shots;
  report.out = path.relative(ROOT, out).split(path.sep).join("/");
  fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 1) + "\n");
  console.log(JSON.stringify({ out: report.out, candidates: report.candidates.map(c => c.variant), taste_certified: report.taste_certified, pairs: report.pairs.length, verdicts: [...new Set(report.pairs.map(p => p.verdict))] }, null, 1));
}

module.exports = { render, compare, variantsOf };
if (require.main === module) main().catch(e => { console.error(e.message); process.exitCode = 1; });
