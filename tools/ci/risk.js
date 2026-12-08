"use strict";
// Regression-risk classification and TARGETED retest advice.
// Targeted retests are a fast feedback aid for the author. They are NEVER acceptance: `full_required` comes from the
// same classifier the integration gate uses (integration-plan.js), and this file can only ADD risk classes to it.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const { classify } = require("./integration-plan");
const ROOT = path.join(__dirname, "..", "..");

const RULES = [ // first match names the class; every matching class is reported
  ["workflow", /^\.github\/workflows\//, "CI gate", 4],
  ["ci-tooling", /^tools\/ci\//, "CI gate", 4],
  ["package", /^(package(-lock)?\.json|tools\/package\.js)$/, "release packaging", 3],
  ["entry", /^index\.html$|^tests\/harness\.js$/, "load order / global scope", 4],
  ["save", /(?:^|\/)(?:sim|persist|codec|save)[^/]*\.js$|migrat/i, "save data", 4],
  ["simulation", /^src\/[^/]+\.js$/, "game rules", 3],
  ["style", /^src\/[^/]+\.css$/, "presentation", 2],
  ["assets", /^assets\//, "binary art", 2],
  ["qa-tooling", /^tools\/(qa|dev)\//, "QA tooling", 2],
  ["tests", /^tests\//, "tests", 1],
  ["docs", /^(docs\/|README\.md|DEVELOPMENT\.md|CLAUDE\.md|QA\/)/, "documentation", 0],
];
const SAVE_MARKERS = /\b(SAVE_VER|MIGR\s*\[|saveCore|saveOk|loadText)\b/;

function classes(paths, diffText) {
  const out = new Map();
  for (const p of paths) {
    let hit = false;
    for (const [id, re, why, w] of RULES) if (re.test(p)) { hit = true; if (!out.has(id)) out.set(id, { id, why, weight: w, paths: [] }); out.get(id).paths.push(p); }
    if (!hit) { if (!out.has("unclassified")) out.set("unclassified", { id: "unclassified", why: "path matches no rule", weight: 4, paths: [] }); out.get("unclassified").paths.push(p); }
  }
  if (typeof diffText === "string" && SAVE_MARKERS.test(diffText) && paths.some(p => /^src\//.test(p))) {
    if (!out.has("save-schema")) out.set("save-schema", { id: "save-schema", why: "diff touches SAVE_VER, MIGR or the loader", weight: 5, paths: paths.filter(p => /^src\//.test(p)) });
  }
  return [...out.values()].sort((a, b) => b.weight - a.weight || a.id.localeCompare(b.id));
}

/** tests that read or name a changed module (advice only) */
function relatedTests(paths, testsDir = path.join(ROOT, "tests")) {
  const files = fs.readdirSync(testsDir).filter(f => /\.test\.js$/.test(f)), want = new Set();
  const bodies = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(testsDir, f), "utf8")]));
  for (const p of paths) {
    if (/^tests\/[^/]+\.test\.js$/.test(p) && files.includes(path.basename(p))) { want.add(path.basename(p)); continue; }
    const m = /^(?:src|tools\/[a-z]+)\/(?:.*\/)?([^/]+?)\.(?:js|css)$/.exec(p); if (!m) continue;
    const stem = m[1];
    for (const f of files) if (f.includes(stem) || bodies[f].includes(stem + ".js") || bodies[f].includes(`/${stem}"`) || bodies[f].includes(`/${stem}'`)) want.add(f);
  }
  return [...want].sort();
}

function assess(paths, opts = {}) {
  const base = classify(paths), cl = classes(paths, opts.diffText), top = cl[0], weight = top ? top.weight : 0;
  const level = weight >= 4 ? "high" : weight >= 3 ? "medium" : weight >= 1 ? "low" : "docs-only";
  const targeted = opts.testsDir === null ? [] : relatedTests(paths, opts.testsDir);
  const need = [];
  if (cl.some(c => ["save", "save-schema"].includes(c.id))) need.push("save/load round trip and migration tests (tests/qa-migrations.test.js) on a real prior-version save");
  if (cl.some(c => ["entry", "simulation", "style", "assets"].includes(c.id))) need.push("browser regression (qa.yml) and desktop visual comparison against approved baselines");
  if (cl.some(c => ["workflow", "ci-tooling"].includes(c.id))) need.push("independent review of the gate change; a gate change cannot vouch for itself");
  if (base.endurance) need.push("endurance run (long-career soak)");
  return {
    schema: 1,
    level,
    classes: cl.map(({ id, why, weight, paths }) => ({ id, why, weight, paths })),
    full_required: base.full,          // from the integration gate's own classifier; targeted tests never replace this
    endurance_required: base.endurance,
    acceptance: base.full ? "FULL acceptance required; targeted tests below are author feedback only" : "documentation-only change; the gate's own docs-only rule applies",
    targeted_tests: targeted,
    targeted_command: targeted.length ? "node --test " + targeted.map(f => "tests/" + f).join(" ") : null,
    additional_checks: need,
    paths: paths.length,
  };
}

function git(...a) { return cp.execFileSync("git", a, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }); }
function main(argv) {
  const [base, head] = argv.filter(a => !a.startsWith("--"));
  if (!/^[0-9a-f]{7,40}$/.test(base || "") || !/^[0-9a-f]{7,40}$/.test(head || "")) { console.error("usage: node tools/ci/risk.js BASE HEAD [--json]"); process.exit(2); }
  const paths = git("diff", "--name-only", "--no-renames", "-z", base, head).split("\0").filter(Boolean);
  if (!paths.length) { console.error("empty diff: no trustworthy changed-path inventory"); process.exit(2); }
  const r = assess(paths, { diffText: git("diff", "--unified=0", base, head, "--", "src") });
  if (argv.includes("--json")) console.log(JSON.stringify(r, null, 2));
  else { console.log(`risk ${r.level.toUpperCase()}: ${r.classes.map(c => c.id).join(", ")}\n${r.acceptance}`); if (r.targeted_command) console.log("author feedback (not acceptance):\n  " + r.targeted_command); for (const n of r.additional_checks) console.log(" + " + n); }
}
if (require.main === module) main(process.argv.slice(2));
module.exports = { assess, classes, relatedTests, RULES };
