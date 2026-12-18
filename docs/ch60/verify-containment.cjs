"use strict";
// CH60 containment verification: production restored to #329, CH49 evidence preserved,
// candidate builds isolated and reproducible, provenance tests reproduce/pass.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), { execFileSync } = require("node:child_process");
const ROOT = path.resolve(__dirname, "../..");
const BASE = "f6e3bb8d64098a07c463a36106e19dc60b63e0dd";
const CH49_HEAD = "135c84777994b060a2e51c68f2e19742046fa5dc";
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
const mf = JSON.parse(read("docs/ch60/base-src-manifest.json"));
check("production src/ files equal exact #329 manifest", () => {
  const actual = {};
  for (const f of fs.readdirSync(path.join(ROOT, "src")).filter(n => n.endsWith(".js")).sort()) actual[f] = sha(readBuf("src/" + f));
  ok(JSON.stringify(actual) === JSON.stringify(mf.src), "src file hashes differ from #329 manifest");
  return { files: Object.keys(actual).length, srcTree: git("rev-parse", "HEAD:src"), baseSrcTree: BASE_SRC_TREE };
});
check("index.html equals exact #329", () => { ok(sha(readBuf("index.html")) === mf.indexHtml, "index.html changed"); return mf.indexHtml; });
check("production src tree equals #329 tree after commit", () => {
  const headTree = git("rev-parse", "HEAD:src");
  ok(headTree === BASE_SRC_TREE, `HEAD:src ${headTree} != ${BASE_SRC_TREE}`);
  return headTree;
});
check("working tree has no diff vs #329 in src or index.html", () => assertNoDiff(BASE, ["src", "index.html"]));
check("tests, QA, tools, workflows and package.json unchanged vs CH49 head", () => assertNoDiff(CH49_HEAD, ["tests", "QA", "tools", ".github", "package.json"]));
check("CH49 historical evidence byte-identical to CH49 head", () => assertNoDiff(CH49_HEAD, ["docs/ch49"]));
check("natview.js and sim.js match #329 pinned bytes", () => {
  const nat = sha(Buffer.from(read("src/natview.js").replace(/\r\n/g, "\n")));
  const natBlob = (() => { const b = Buffer.from(read("src/natview.js").replace(/\r\n/g, "\n")); return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex"); })();
  const simBlob = (() => { const b = Buffer.from(read("src/sim.js").replace(/\r\n/g, "\n")); return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex"); })();
  ok(nat === sha(Buffer.from(read("src/natview.js").replace(/\r\n/g, "\n"))) && mf.src["natview.js"] === sha(readBuf("src/natview.js")), "natview changed");
  ok(mf.src["sim.js"] === sha(readBuf("src/sim.js")), "sim changed");
  return { natviewLf: nat, natviewGitBlob: natBlob, simGitBlob: simBlob };
});
check("production index.html does not reference isolated candidate builds", () => {
  const html = read("index.html");
  ok(!/docs\/ch60|candidate\/|ch60-/i.test(html), "production page references candidate");
  return true;
});
for (const arm of ["c", "ct", "p"]) {
  check(`candidate build ${arm}: manifest verifies isolated outputs`, () => {
    const b = JSON.parse(read(`docs/ch60/candidate/${arm}/build.json`));
    ok(b.base === BASE && b.baseSrcTree === BASE_SRC_TREE, "base metadata");
    ok(b.legacyDefault === true && b.productionUntouched === true, "not isolated/default metadata");
    ok(b.routeVersion === { c: "ch60-c-1", ct: "ch60-ct-1", p: "ch60-p-1" }[arm], "version mismatch");
    for (const [f, h] of Object.entries(b.outputHashes)) {
      const got = sha(Buffer.from(read(`docs/ch60/candidate/${arm}/${f}`).replace(/\r\n/g, "\n")));
      ok(got === h, `${arm} ${f} hash ${got} != ${h}`);
    }
    const idx = sha(Buffer.from(read(`docs/ch60/candidate/${arm}/index.html`).replace(/\r\n/g, "\n")));
    const baseIdx = sha(Buffer.from(read("index.html").replace(/\r\n/g, "\n")));
    ok(idx === baseIdx, "candidate index differs from base");
    const util = read(`docs/ch60/candidate/${arm}/src/util.js`);
    ok(!/Object\.assign\((?:root|globalThis)\.Math|Object\.assign\(Math\b/.test(util), "candidate may mutate global Math");
    ok(util.includes(`version: "${b.routeVersion}"`), "route version missing in util");
    return { tree: b.candidateTreeHash, files: Object.keys(b.outputHashes).length, transforms: b.transforms };
  });
}
let reproLog = "", passLog = "";
check("four #343 provenance failures were reproduced and now pass", () => {
  reproLog = read("docs/ch60/raw/logs/repro-343-provenance.log");
  passLog = read("docs/ch60/raw/logs/contained-329-provenance.log");
  ok(/tests 19/.test(reproLog) && /fail 4/.test(reproLog), "#343 reproduction log does not show 4 failures");
  ok(/tests 19/.test(passLog) && /fail 0/.test(passLog), "contained provenance log does not show 19 pass");
  for (const name of ["V7/V8 integrates", "source integrity validates LF", "reversed fix equals exact CH22", "evidence was measured on this revision"]) ok(reproLog.includes(name), "missing reproduced failure: " + name);
  return { reproTests: 19, reproFail: 4, containedPass: 19, containedFail: 0 };
});
const out = { schema: "ch60-containment/1", at: new Date().toISOString(), branch: "freebuff/chamber-determinism-containment-1218", base: BASE, ch49Head: CH49_HEAD, checks, failures: checks.filter(c => !c.ok) };
fs.mkdirSync(path.join(ROOT, "docs/ch60/raw"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "docs/ch60/raw/containment.json"), JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify({ checks: checks.length, failures: out.failures.length, failed: out.failures.map(f => f.name) }, null, 1));
process.exitCode = out.failures.length ? 1 : 0;
