"use strict";
// Assertion census: how many assertions did each test actually execute? A test that executes none passes whatever the game does
// (an `if` that never ran, an `||` that is always true, a loop over an empty list). Found by hand in tests/m10.test.js and
// tests/qa-advisor.test.js; this finds the rest by running them.
//
//   node tools/qa/lab/assertion-census.js run [--jobs=3] [--out=qa-report/assertion-census.json] [file ...]   run every tests/*.test.js (or the files given) under the counter
//   node tools/qa/lab/assertion-census.js report [--in=qa-report/assertion-census.json]                  print tests that executed 0 assertions and the lowest counts
// As a preload (what `run` does for each file): node --require tools/qa/lab/assertion-census.js tests/x.test.js, with CENSUS_OUT=<file> to append one JSON line per test.
// It reads the tests; it changes neither the game nor the assertions (each wrapped function calls the original unchanged).
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const NAMES = ["ok", "equal", "notEqual", "strictEqual", "notStrictEqual", "deepEqual", "notDeepEqual", "deepStrictEqual", "notDeepStrictEqual", "throws", "doesNotThrow", "rejects", "doesNotReject", "match", "doesNotMatch", "ifError", "fail"];

function install(out) {
  const Module = require("node:module"), load = Module._load; let count = 0; const cache = new Map();
  const wrapAssert = orig => { if (cache.has(orig)) return cache.get(orig);
    const w = function (...a) { count++; return orig.apply(this, a); }; cache.set(orig, w);
    for (const k of Object.getOwnPropertyNames(orig)) { if (["length", "name", "prototype"].includes(k)) continue; const d = Object.getOwnPropertyDescriptor(orig, k); try { Object.defineProperty(w, k, d); } catch (e) { /* non-configurable: keep the original */ } }
    for (const k of NAMES) if (typeof orig[k] === "function") { const f = orig[k]; Object.defineProperty(w, k, { value: function (...a) { count++; return f.apply(this, a); }, configurable: true, writable: true, enumerable: true }); }
    if (orig.strict && orig.strict !== orig) Object.defineProperty(w, "strict", { value: wrapAssert(orig.strict), configurable: true, writable: true, enumerable: true });
    return w; };
  const wrapTest = orig => { if (cache.has(orig)) return cache.get(orig);
    const t = function (...args) { const i = args.findIndex(x => typeof x === "function"); if (i < 0 || args[i].length >= 2) return orig.apply(this, args); // callback-style tests are left alone
      const name = typeof args[0] === "string" ? args[0] : (args[0] && args[0].name) || "(anonymous)", fn = args[i];
      args[i] = async function (...r) { const c0 = count, t0 = Date.now(); try { return await fn.apply(this, r); } finally { fs.appendFileSync(out, JSON.stringify({ file: process.env.CENSUS_FILE || "?", test: name, asserts: count - c0, ms: Date.now() - t0 }) + "\n"); } };
      return orig.apply(this, args); };
    cache.set(orig, t); for (const k of Object.getOwnPropertyNames(orig)) { if (["length", "name", "prototype"].includes(k)) continue; try { Object.defineProperty(t, k, Object.getOwnPropertyDescriptor(orig, k)); } catch (e) { /* keep */ } }
    return t; };
  Module._load = function (request, ...rest) { const m = load.call(this, request, ...rest);
    if (request === "node:assert" || request === "assert" || request === "node:assert/strict" || request === "assert/strict") return wrapAssert(m);
    if (request === "node:test") return wrapTest(m); return m; };
}

function run(files, jobs, out) {
  fs.mkdirSync(path.dirname(out), { recursive: true }); const tmp = out + ".lines"; fs.rmSync(tmp, { force: true }); fs.writeFileSync(tmp, "");
  const queue = files.slice(), failed = []; let active = 0;
  return new Promise(resolve => { const next = () => { if (!queue.length && !active) return resolve(); while (active < jobs && queue.length) { const f = queue.shift(); active++;
      cp.execFile(process.execPath, ["--require", __filename, f], { env: { ...process.env, CENSUS_OUT: tmp, CENSUS_FILE: f }, maxBuffer: 1 << 28, timeout: 600000 }, (err) => { if (err) failed.push(f); active--; next(); }); } }; next(); })
    .then(() => { const rows = fs.readFileSync(tmp, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l)); fs.rmSync(tmp, { force: true });
      const doc = { schema: 1, files: files.length, tests: rows.length, failedFiles: failed, rows }; fs.writeFileSync(out, JSON.stringify(doc) + "\n"); return doc; });
}

function summarize(doc) {
  const zero = doc.rows.filter(r => r.asserts === 0), low = doc.rows.filter(r => r.asserts === 1);
  return { tests: doc.rows.length, files: doc.files, failedFiles: doc.failedFiles, zero: zero.map(r => `${r.file}: ${r.test}`), oneAssertion: low.length, total: doc.rows.reduce((s, r) => s + r.asserts, 0) };
}

if (process.env.CENSUS_OUT && require.main !== module) install(process.env.CENSUS_OUT);
else if (require.main === module) {
  const arg = (n, d) => ((process.argv.find(a => a.startsWith("--" + n + "=")) || "").split("=")[1]) || d, cmd = process.argv[2];
  if (cmd === "run") { const given = process.argv.slice(3).filter(a => !a.startsWith("--")), root = path.join(__dirname, "..", "..", ".."), files = given.length ? given : fs.readdirSync(path.join(root, "tests")).filter(f => f.endsWith(".test.js")).sort().map(f => path.join("tests", f));
    run(files, +arg("jobs", 3), arg("out", "qa-report/assertion-census.json")).then(d => { const s = summarize(d); console.log(JSON.stringify({ ...s, zero: s.zero.length }), "\n" + s.zero.join("\n")); }); }
  else if (cmd === "report") { const s = summarize(JSON.parse(fs.readFileSync(arg("in", "qa-report/assertion-census.json"), "utf8"))); console.log(JSON.stringify({ ...s, zero: s.zero.length }), "\n" + s.zero.join("\n")); }
  else { console.error("usage: assertion-census.js run|report"); process.exit(2); }
}
module.exports = { install, summarize, NAMES };
