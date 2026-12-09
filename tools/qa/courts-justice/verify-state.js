"use strict";
// Controlled semantic comparison of two game roots under the seeded setup publish.js uses.
//   node tools/qa/courts-justice/verify-state.js --a=. --b=<base root> --out=QA/screenshots/courts-justice/state-equivalence.json
const { chromium } = require("playwright");
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { pathToFileURL } = require("node:url");
const { sharedState } = require("./state");

const arg = (k, d) => { const m = process.argv.find(a => a.startsWith("--" + k + "=")); return m ? m.split("=").slice(1).join("=") : d; };
const sha = s => crypto.createHash("sha256").update(s).digest("hex");

// One source for the setup: read the literal out of publish.js so the two tools cannot drift apart.
function setupSource() {
  const pub = fs.readFileSync(path.join(__dirname, "publish.js"), "utf8");
  const a = pub.indexOf("const SETUP = `"), v = pub.indexOf("const VIEWS");
  const e = v >= 0 ? pub.lastIndexOf("`;", v) : -1;
  if (a < 0 || e < 0) throw Error("cannot read SETUP from publish.js");
  return pub.slice(a + "const SETUP = `".length, e);
}

async function readState(browser, root, SETUP) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(pathToFileURL(path.join(root, "index.html")).href);
  await page.locator(".mn").first().waitFor();
  await page.evaluate(SETUP);
  const st = await page.evaluate(() => ({ q: G.n.q, cs: G.ct.cs.map(c => [c.id, c.st, c.lv]), sc: G.ct.sc, vac: G.ct.vac, jx: G.S.OH.jx }));
  await page.close();
  return { st, errors };
}

(async () => {
  const a = path.resolve(arg("a", ".")), b = path.resolve(arg("b", ""));
  if (!b) throw Error("pass --b=<base root>");
  const SETUP = setupSource();
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  try {
    const A = await readState(browser, a, SETUP), B = await readState(browser, b, SETUP);
    const fullA = JSON.stringify(A.st), fullB = JSON.stringify(B.st);
    const shA = JSON.stringify(sharedState(A.st)), shB = JSON.stringify(sharedState(B.st));
    const out = {
      a: { root: path.basename(a), full: sha(fullA), shared: sha(shA), errors: A.errors },
      b: { root: path.basename(b), full: sha(fullB), shared: sha(shB), errors: B.errors },
      equal: shA === shB,
      at: new Date().toISOString()
    };
    const file = arg("out", "");
    if (file) fs.writeFileSync(file, JSON.stringify(out, null, 2));
    console.log(JSON.stringify(out, null, 2));
    if (!out.equal || A.errors.length || B.errors.length) process.exitCode = 1;
  } finally { await browser.close(); }
})();
