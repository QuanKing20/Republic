"use strict";
// CH62 containment verification: production/protected paths preserved, historical CH49/CH60 evidence unchanged,
// CT reference unchanged, opt isolated/reproducible, no global Math mutation.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), { execFileSync } = require("node:child_process");
const ROOT = path.resolve(__dirname, "../..");
const CH60_BASE = "2d1406899aa97b9801c463e995545f20f102e48d";
const CH49_HEAD = "135c84777994b060a2e51c68f2e19742046fa5dc";
const PROD = "f6e3bb8d64098a07c463a36106e19dc60b63e0dd";
const BASE_SRC_TREE = "d3a92a4b0d84630bd1d81037a2a49362a0e60d4c";
const sha = x => crypto.createHash("sha256").update(x).digest("hex");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const readBuf = f => fs.readFileSync(path.join(ROOT, f));
const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim();
const checks = [];
function check(name, fn) {
  try { const detail = fn(); checks.push({ name, ok: true, detail: detail === undefined ? null : detail }); }
  catch (e) { checks.push({ name, ok: false, error: String(e && e.message || e) }); }
}
function ok(cond, msg) { if (!cond) throw Error(msg); }
function assertNoDiff(ref, paths) {
  const out = git("diff", "--name-only", ref, "--", ...paths);
  ok(out === "", `diff against ${ref.slice(0, 9)} in ${paths.join(",")}: ${out}`);
  return "clean";
}
const baseCommit = git("rev-parse", "HEAD~1").startsWith(CH60_BASE) ? git("rev-parse", "HEAD~1") : CH60_BASE;
const mf = JSON.parse(read("docs/ch62/base-src-manifest.json"));
check("production src/ files equal exact #329 manifest", () => {
  const actual = {};
  for (const f of fs.readdirSync(path.join(ROOT, "src")).filter(n => n.endsWith(".js")).sort()) actual[f] = sha(readBuf("src/" + f));
  ok(JSON.stringify(actual) === JSON.stringify(mf.src), "src file hashes differ from #329 manifest");
  return { files: Object.keys(actual).length, srcTree: git("rev-parse", "HEAD:src"), baseSrcTree: BASE_SRC_TREE };
});
check("index.html equals exact #329", () => { ok(sha(readBuf("index.html")) === mf.indexHtml, "index.html changed"); return mf.indexHtml; });
check("protected paths unchanged vs exact #346 base", () => assertNoDiff(CH60_BASE, ["src", "index.html", "tests", "QA", "tools", ".github", "package.json"]));
check("CH49 historical evidence byte-identical to CH49 head", () => assertNoDiff(CH49_HEAD, ["docs/ch49"]));
check("CH60 historical evidence byte-identical to #346 base", () => assertNoDiff(CH60_BASE, ["docs/ch60"]));
check("only docs/ch62 added/changed relative to #346 base", () => {
  const changed = git("diff", "--name-only", CH60_BASE, "HEAD").split("\n").filter(Boolean);
  const untracked = git("ls-files", "--others", "--exclude-standard").split("\n").filter(Boolean);
  const extra = [...changed, ...untracked].filter(f => !f.startsWith("docs/ch62/"));
  ok(extra.length === 0, "unexpected paths changed: " + extra.join(","));
  return { changed: changed.length, untracked: untracked.length };
});
check("production index does not reference candidate builds", () => {
  const html = read("index.html");
  ok(!/docs\/ch60|docs\/ch62|candidate\/|ch60-|ch62-/i.test(html), "production page references candidate");
  return true;
});
check("CT reference build manifest unchanged and verifies", () => {
  const b = JSON.parse(read("docs/ch60/candidate/ct/build.json"));
  ok(b.routeVersion === "ch60-ct-1", "CT version mismatch");
  for (const [f, h] of Object.entries(b.outputHashes)) {
    const got = sha(Buffer.from(read(`docs/ch60/candidate/ct/${f}`).replace(/\r\n/g, "\n")));
    ok(got === h, `ct ${f} hash mismatch`);
  }
  const util = read("docs/ch60/candidate/ct/src/util.js");
  ok(!/Object\.assign\((?:root|globalThis)\.Math|Object\.assign\(Math\b/.test(util), "CT mutates global Math");
  return { version: b.routeVersion, files: Object.keys(b.outputHashes).length };
});
check("opt candidate build manifest verifies isolated output", () => {
  const b = JSON.parse(read("docs/ch62/candidate/opt/build.json"));
  ok(b.base === PROD && b.baseSrcTree === BASE_SRC_TREE, "opt base metadata");
  ok(b.legacyDefault === true && b.productionUntouched === true, "opt isolation metadata");
  ok(b.routeVersion === "ch62-opt-1", "opt version mismatch");
  for (const [f, h] of Object.entries(b.outputHashes)) {
    const got = sha(Buffer.from(read(`docs/ch62/candidate/opt/${f}`).replace(/\r\n/g, "\n")));
    ok(got === h, `opt ${f} hash mismatch`);
  }
  const idx = sha(Buffer.from(read("docs/ch62/candidate/opt/index.html").replace(/\r\n/g, "\n")));
  const baseIdx = sha(Buffer.from(read("index.html").replace(/\r\n/g, "\n")));
  ok(idx === baseIdx, "opt index differs from production index");
  const util = read("docs/ch62/candidate/opt/src/util.js");
  ok(!/Object\.assign\((?:root\/globalThis|globalThis|root)\.Math|Object\.assign\(Math\b/.test(util), "opt mutates global Math");
  ok(util.includes('version: "ch62-opt-1"'), "opt route version missing in util");
  return { version: b.routeVersion, files: Object.keys(b.outputHashes).length, tree: b.candidateTreeHash };
});
check("CH62 raw evidence receipts present", () => {
  for (const f of ["controls.json", "direct-matrix.json", "resume-matrix.json", "desktop/ui.json", "gates.json", "long-career.json", "bench-summary.json", "profile-summary.json", "holdout-node22.json", "holdout-node26.json", "evidence.json"]) ok(fs.existsSync(path.join(ROOT, "docs/ch62/raw", f)), "missing raw/" + f);
  return true;
});
const out = { schema: "ch62-containment/1", at: new Date().toISOString(), branch: "freebuff/chamber-portable-performance-1218", base: CH60_BASE, productionBase: PROD, ch49Head: CH49_HEAD, checks, failures: checks.filter(c => !c.ok) };
fs.mkdirSync(path.join(ROOT, "docs/ch62/raw"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "docs/ch62/raw/containment.json"), JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify({ checks: checks.length, failures: out.failures.length, failed: out.failures.map(f => f.name) }, null, 1));
process.exitCode = out.failures.length ? 1 : 0;
