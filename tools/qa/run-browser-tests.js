"use strict";
// Runs every tests/*.test.js that uses playwright, with playwright installed, 3 at a time. Files listed in tests/browser-known-failures.json
// (file -> reason) are reported but do not fail the run; any other failure does. Usage: node tools/qa/run-browser-tests.js [--part=1/2]
// --part=K/N runs every Nth file starting at the Kth, so N machines together run each file exactly once (tests/browser-parts.test.js). Each result is also printed as it comes in: a run that is cut off still says what it found.
const fs = require("fs"), path = require("path"), cp = require("child_process");
const dir = path.join(__dirname, "..", "..", "tests"), known = JSON.parse(fs.readFileSync(path.join(dir, "browser-known-failures.json"), "utf8"));
const [K, N] = ((process.argv.find(a => a.startsWith("--part=")) || "--part=1/1").slice(7)).split("/").map(Number);
if (!(N >= 1 && K >= 1 && K <= N)) { console.error("usage: --part=K/N"); process.exit(2); }
const files = fs.readdirSync(dir).filter(f => f.endsWith(".test.js") && /playwright/.test(fs.readFileSync(path.join(dir, f), "utf8"))).sort().filter((_, i) => i % N === K - 1);
if (process.argv.includes("--list")) { console.log(files.join("\n")); process.exit(0); }
const results = []; let next = 0;
const run = () => new Promise(done => { const f = files[next++]; if (!f) return done(); const t = Date.now(); const p = cp.spawn(process.execPath, ["--test", path.join(dir, f)], { stdio: ["ignore", "pipe", "pipe"] }); let out = ""; p.stdout.on("data", d => out += d); p.stderr.on("data", d => out += d);
  const timer = setTimeout(() => p.kill(), 600000); p.on("close", code => { clearTimeout(timer); const num = k => +((out.match(new RegExp("^# " + k + " (\\d+)", "m")) || [0, 0])[1]); results.push({ f, code, pass: num("pass"), fail: num("fail"), skipped: num("skipped"), secs: Math.round((Date.now() - t) / 1000), out }); console.log("done " + results.length + "/" + files.length + " " + f + (code === 0 ? "" : "  exit " + code)); run().then(done); }); });
(async () => {
  await Promise.all([run(), run(), run()]);
  let bad = 0, skippedAll = 0;
  for (const r of results.sort((a, b) => a.f.localeCompare(b.f))) {
    const isKnown = r.f in known, ok = r.code === 0 && r.fail === 0;
    if (r.pass === 0 && r.skipped) skippedAll++;
    console.log((ok ? "ok   " : isKnown ? "KNOWN" : "FAIL ") + " " + r.f + "  pass " + r.pass + " fail " + r.fail + " skipped " + r.skipped + " (" + r.secs + " s)" + (isKnown && !ok ? "  " + known[r.f] : ""));
    if (!ok && !isKnown) { bad++; console.log(r.out.split("\n").filter(l => /^not ok|error:|expected|actual|^ +[+-] /.test(l)).map(l => l.slice(0, 300)).slice(0, 40).join("\n")); }
    if (ok && isKnown) console.log("  note: " + r.f + " passes now; remove it from tests/browser-known-failures.json");
  }
  if (skippedAll) { console.log(skippedAll + " file(s) skipped everything: playwright is missing"); process.exit(1); }
  console.log(files.length + " browser test files, " + bad + " unexpected failures");
  process.exit(bad ? 1 : 0);
})();
