"use strict";
// Static, whole-repository checks (no game needed): syntax, module registration, forbidden APIs, doc/backlog consistency.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const ROOT = path.resolve(__dirname, "../../..");
const mk = (check, sev, title, expect, actual, src, fix, key) => ({ check, key: key || check, system: "repository", sev, title, expect, actual, src: src || [], fix: fix || "", cfg: null, q: null, label: "static", extra: null });

/** Windows launchers must run in Windows PowerShell 5.1 (the one that ships with Windows): no PowerShell-7-only syntax, ASCII only, CRLF .cmd files */
function launcherChecks(root, out) {
  const files = [], walk = d => { try { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (!/^(node_modules|\.git|qa-report|portraits_ai)$/.test(e.name)) walk(f); } else if (/\.(ps1|cmd|bat)$/i.test(e.name)) files.push(f); } } catch (e) { } };
  walk(path.join(root, "scripts")); walk(path.join(root, "QA"));
  const PS7 = [[/&&|\|\|/, "pipeline chain operator (&& or ||) exists only in PowerShell 7"], [/\?\?=?|\?\./, "null-coalescing / null-conditional operator exists only in PowerShell 7"], [/\)\s*\?\s*[^\s].*:\s/, null], [/-Parallel\b/, "ForEach-Object -Parallel exists only in PowerShell 7"], [/\$IsWindows|\$IsLinux|\$IsMacOS/, "$IsWindows and friends exist only in PowerShell 6+"], [/Get-Content[^\n]*-AsByteStream|ConvertFrom-Json[^\n]*-AsHashtable|-Depth\s+\d+\s*\|\s*ConvertFrom/, "parameter that PowerShell 5.1 does not have"], [/Join-Path\s+\S+\s+\S+\s+\S+(?!\s*-)/, null]];
  for (const f of files) {
    const rel = path.relative(root, f).replace(/\\/g, "/"), buf = fs.readFileSync(f), txt = buf.toString("utf8");
    const bad = [...buf].findIndex(b => b > 127); if (bad >= 0 && !(buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF)) out.push(mk("static.launcher", "high", "A Windows script contains non-ASCII characters", "Scripts are ASCII only (Windows PowerShell 5.1 reads BOM-less files as ANSI and garbles other characters).", `${rel}: byte ${bad}`, [rel], "Replace the character with plain ASCII.", "ascii:" + rel));
    if (/\.(cmd|bat)$/i.test(f)) { if (/[^\r]\n/.test(txt)) out.push(mk("static.launcher", "medium", "A .cmd file has Unix line endings", "Batch files use CRLF line endings.", rel, [rel], "Convert to CRLF.", "crlf:" + rel)); if (!/\bpause\b/i.test(txt)) out.push(mk("static.launcher", "low", "A .cmd launcher does not pause at the end", "Double-click launchers keep the window open so the owner can read the result.", rel, [rel], "Add `pause` as the last line.", "pause:" + rel)); continue; }
    const lines = txt.replace(/<#[\s\S]*?#>/g, m => m.replace(/[^\n]/g, " ")).split(/\r?\n/); lines.forEach((l, i) => { const code = l.replace(/"[^"]*"|'[^']*'/g, '""').replace(/#.*/, ""); for (const [re, why] of PS7) if (why && re.test(code)) out.push(mk("static.launcher", "high", "A PowerShell script uses syntax that Windows PowerShell 5.1 does not support", "Scripts run in the PowerShell that ships with Windows 10/11 (5.1).", `${rel}:${i + 1}: ${why}`, [rel + ":" + (i + 1)], "Rewrite with if/else, -and/-or and separate statements.", `ps7:${rel}:${i + 1}`)); });
  }
}

// Historical root index is hash-pinned. Night A/B is a comparison-only module:
 // it is intentionally registered in the generated V8.4 entry point and desktop
 // preview, not the original root. Require concrete registration and harness
 // coverage rather than an unconditional orphan exemption.
function comparisonEntryModules(root, inOrder) {
  const entries = new Set();
  try {
    const build = fs.readFileSync(path.join(root, "tools/qa/comparison-v8_4/build.py"), "utf8");
    const desktop = fs.readFileSync(path.join(root, "desktop-preview/index.html"), "utf8").replace(/<!--[\s\S]*?-->/g, "");
    const hook = build.split(/\r?\n/).find(line => line.startsWith("html = patch(html,") && line.includes('<script src="src/hq.js"></script>') && line.includes('<script src="src/nightview.js"></script>'));
    const hq = desktop.indexOf('<script src="src/hq.js"></script>'), night = desktop.indexOf('<script src="src/nightview.js"></script>');
    if (hook && hq >= 0 && night > hq && desktop.includes('href="src/night.css"') && inOrder.includes("nightview") && fs.existsSync(path.join(root, "desktop-preview/src/nightview.js")) && fs.existsSync(path.join(root, "desktop-preview/src/night.css"))) entries.add("nightview");
  } catch (_) { /* Missing evidence leaves the ordinary orphan check active. */ }
  return entries;
}

function staticChecks(root = ROOT) {
  const out = [], src = path.join(root, "src");
  const files = fs.readdirSync(src).filter(f => f.endsWith(".js"));
  // 1. syntax of every module
  for (const f of files) { const r = cp.spawnSync(process.execPath, ["--check", path.join(src, f)], { encoding: "utf8" }); if (r.status !== 0) out.push(mk("static.syntax", "critical", "Source file has a syntax error", "Every src/*.js parses.", (r.stderr || "").split("\n").slice(0, 4).join(" "), ["src/" + f], "Fix the syntax error; the game will not start.", "syntax:" + f)); }
  // 2. index.html and the test harness list the same modules
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8"), inHtml = [...html.matchAll(/src="src\/([\w-]+)\.js"/g)].map(m => m[1]);
  const har = fs.readFileSync(path.join(root, "tests/harness.js"), "utf8"), order = (har.match(/ORDER\s*=\s*\[([^\]]*)\]/) || [, ""])[1].match(/"([\w-]+)"/g) || []; const inOrder = order.map(s => s.replace(/"/g, ""));
  for (const m of inHtml) { if (!files.includes(m + ".js")) out.push(mk("static.modules", "critical", "index.html loads a missing file", "Every script tag points at an existing module.", `src/${m}.js does not exist`, ["index.html"], "Remove the tag or add the file.", "missing:" + m)); if (!inOrder.includes(m) && m !== "main" && m !== "mapdata_") out.push(mk("static.modules", "high", "Module is not in tests/harness.js ORDER", "New modules are added to index.html AND ORDER (CLAUDE.md).", `${m} is loaded by the game but never by the tests`, ["tests/harness.js:ORDER"], "Add the module name to ORDER at the same relative position.", "order:" + m)); }
  // Literal worker entry points are loaded in separate browser execution contexts, not script tags.
  const workerEntries = new Set();
  for (const m of inHtml.filter(m=>files.includes(m+".js"))) {
    const code=fs.readFileSync(path.join(src,m+".js"),"utf8");
    for(const match of code.matchAll(/\bnew\s+Worker\s*\(\s*["']src\/([\w-]+)\.js["']\s*[,)]/g)){
      const w=match[1];if(files.includes(w+".js"))workerEntries.add(w);
      else out.push(mk("static.modules","critical","Worker points at a missing file","Every literal Worker entry point exists.",`src/${w}.js does not exist`,["src/"+m+".js"],"Restore the worker file.","missing-worker:"+w));
    }
  }
  const comparisonEntries = comparisonEntryModules(root, inOrder);
  for (const f of files) { const m = f.replace(/\.js$/, ""); if (!inHtml.includes(m) && !workerEntries.has(m) && !comparisonEntries.has(m)) out.push(mk("static.modules", "medium", "Source file is not loaded by index.html", "Every src module is loaded by a supported game entry point.", `${f} is never loaded`, ["src/" + f], "Add a script tag or delete the file.", "orphan:" + m)); }
  // relative order must agree for modules both lists contain
  const common = inHtml.filter(m => inOrder.includes(m)), seq = common.map(m => inOrder.indexOf(m)); for (let i = 1; i < seq.length; i++) if (seq[i] < seq[i - 1]) { out.push(mk("static.modules", "medium", "Load order differs between index.html and tests/harness.js", "Same relative order in both lists.", `${common[i - 1]} then ${common[i]} in index.html, reversed in ORDER`, ["tests/harness.js:ORDER", "index.html"], "Reorder ORDER to match index.html.", "ordering")); break; }
  // 3. forbidden APIs (CLAUDE.md: seeded rnd() only; no fetch/network in an offline game)
  const bad = [[/Math\.random\s*\(/, "Math.random", "critical", "Games must be reproducible: use the seeded rnd()."], [/\bfetch\s*\(|XMLHttpRequest|WebSocket\s*\(/, "network call", "high", "Republic must work offline from index.html."], [/\beval\s*\(|new Function\s*\(/, "eval", "high", "Dynamic code execution is unsafe and blocked by some browsers."], [/\btype="module"|\bimport\s+[\w{]+\s+from\s+["']/, "ES module syntax", "critical", "Modules break on file:// (CLAUDE.md)."]];
  for (const f of files) { const lines = fs.readFileSync(path.join(src, f), "utf8").split("\n"); lines.forEach((l, i) => { for (const [re, what, sev, why] of bad) if (re.test(l) && !/^\s*\/\//.test(l)) out.push(mk("static.forbidden", sev, `Forbidden API in game code: ${what}`, why, `${f}:${i + 1}: ${l.trim().slice(0, 110)}`, [`src/${f}:${i + 1}`], "Replace with the seeded or offline equivalent.", what + ":" + f + ":" + i)); }); }
  if (/type=["']module["']/.test(html)) out.push(mk("static.forbidden", "critical", "index.html uses ES modules", "Classic scripts only (file:// compatibility).", "type=module found", ["index.html"], "Use classic <script src>.", "esm-html"));
  // 4. every saved-version has a migration (existing saves keep loading)
  const sim = fs.readFileSync(path.join(src, "sim.js"), "utf8"), sv = +(sim.match(/SAVE_VER\s*=\s*(\d+)/) || [])[1]; const migr = [...(sim.match(/MIGR\s*=\s*\{([\s\S]*?)\}\s*;?\s*\nfunction migrate/) || [, ""])[1].matchAll(/(?:^|[,{])\s*(\d+)\s*:/g)].map(m => +m[1]);
  if (sv) for (let v = 1; v < sv; v++) if (!migr.includes(v) && v >= 6) out.push(mk("static.migr", "high", "Save version has no migration", "MIGR has an entry for every version below SAVE_VER.", `SAVE_VER ${sv}, MIGR keys ${migr.sort((a, b) => a - b).join(",")}: version ${v} missing`, ["src/sim.js:MIGR"], "Add MIGR[" + v + "].", "migr:" + v));
  // 5. editorial standards (docs/STYLE.md, CLAUDE.md): retired terminology and non-American spellings in player-facing source text
  const STALE = [[/\b\d+ (political )?capital\b(?! (city|letter|punishment|gains))/i, "button names a cost in 'capital', a currency the game no longer has (CLAUDE.md: no political capital)", "high"], [/\b(Aye|Ayes)\b/, "roll calls use Yea/Nay (docs/STYLE.md)", "medium"], [/\b(colour|favour(?!ite|able)|labour|defence|programme|neighbour|centre|judgement|catalogue|licence|whilst|organisation|recognis|realis(?:e|ed|es|ing|ation)\\b|honour|behaviour|travell)/i, "British spelling; the game uses American English (docs/STYLE.md)", "low"], [/\b(very unique|delve|tapestry|landscape of)\b/i, "filler the style guide forbids", "low"], [/\b(\d{1,2}\/\d{1,2}\/\d{2,4})\b(?![^"`']*[\/\\])/, "numeric date; the style guide requires 'Q3 2026' or 'March 4, 2027'", "low"]];
  const skip = new Set(["mapdata.js", "art.js", "look.js", "paint.js"]);
  for (const f of files) { if (skip.has(f)) continue; fs.readFileSync(path.join(src, f), "utf8").split("\n").forEach((l, i) => { if (/^\s*\/\//.test(l)) return; for (const [re, why, sev] of STALE) { const m = l.match(re); if (m && /["'`]/.test(l)) out.push(mk("static.terms", sev, "Stale terminology or style-guide violation in player-facing text", "Text follows docs/STYLE.md and uses the terms the game currently has.", `${f}:${i + 1}: "${m[0]}" — ${why}`, [`src/${f}:${i + 1}`], "Reword per docs/STYLE.md.", "terms:" + f + ":" + m[0].toLowerCase())); } }); }
  // 6. workflow files: a ${{ }} expression inside a { flow mapping } is invalid YAML and silently disables the whole workflow (found on PR #30)
  const wf = path.join(root, ".github/workflows");
  if (fs.existsSync(wf)) for (const f of fs.readdirSync(wf).filter(x => /\.ya?ml$/.test(x))) fs.readFileSync(path.join(wf, f), "utf8").split("\n").forEach((l, i) => { if (/:\s*\{[^}]*\$\{\{/.test(l)) out.push(mk("static.workflow", "high", "Workflow line is invalid YAML", "No ${{ }} expression inside an inline { } mapping.", `${f}:${i + 1}: ${l.trim().slice(0, 100)}`, [`.github/workflows/${f}:${i + 1}`], "Write the mapping on separate lines.", "wf:" + f + ":" + (i + 1))); });
  try { launcherChecks(root, out); } catch (e) { }
  return out;
}
module.exports = { staticChecks, launcherChecks, comparisonEntryModules };
