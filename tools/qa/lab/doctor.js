"use strict";
// "Is this PC ready to run QA?" Read-only checks that explain every problem in plain words and say what to do. Never installs anything and never touches the portrait environment.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), cp = require("node:child_process");
const ROOT = path.resolve(__dirname, "../../..");
const run = (cmd, args, ms = 8000) => { try { return { ok: true, out: cp.execFileSync(cmd, args, { cwd: ROOT, encoding: "utf8", timeout: ms, stdio: ["ignore", "pipe", "pipe"], windowsHide: true }).trim() }; } catch (e) { return { ok: false, out: String(e.stderr || e.message || "").trim().slice(0, 200) }; } };

function diagnose(opt = {}) {
  const rows = [], add = (name, level, detail, fix) => rows.push({ name, level, detail, fix: fix || "" }); // level: ok | warn | fail
  const major = +process.versions.node.split(".")[0];
  major >= 18 ? add("Node.js", "ok", process.version) : add("Node.js", "fail", process.version + " is too old", "Install Node.js 20 or newer from nodejs.org (the LTS button).");
  const g = run("git", ["--version"]); g.ok ? add("Git", "ok", g.out) : add("Git", "fail", "git was not found", "Install Git for Windows from git-scm.com, then open a new window.");
  if (g.ok) {
    const top = run("git", ["rev-parse", "--show-toplevel"]); top.ok ? add("Repository", "ok", top.out) : add("Repository", "fail", "this folder is not a git repository", "Run the launcher from inside the Federalis folder.");
    const st = run("git", ["status", "--porcelain", "--", "src", "index.html"]); if (st.ok && st.out) add("Game source", "warn", st.out.split("\n").length + " uncommitted file(s) in src/: reports will be marked 'uncommitted changes'", "This is fine for testing your own edits; publish after committing to get a clean commit label.");
    const rm = run("git", ["remote", "get-url", "origin"]); if (!rm.ok) add("Remote 'origin'", "warn", "no remote configured", "Publishing needs the GitHub remote; clone the repository again if it is missing.");
    else if (opt.network) { const l = run("git", ["ls-remote", "--heads", "origin", "qa-results"], 20000); l.ok ? add("GitHub reachable", "ok", l.out ? "branch qa-results exists" : "reachable (qa-results branch will be created on first publish)") : add("GitHub reachable", "warn", "cannot reach origin: " + l.out.slice(0, 100), "Check the internet connection and that you are signed in to GitHub (Git Credential Manager)."); }
  }
  const nm = fs.existsSync(path.join(ROOT, "node_modules")); nm ? add("Dependencies", "ok", "node_modules present") : add("Dependencies", "warn", "node_modules missing: graphical checks and npm test need it", "Run scripts\\windows\\setup-qa-tools.ps1 (one time).");
  let pw = false; try { require.resolve("playwright", { paths: [ROOT] }); pw = true; } catch (e) { }
  pw ? add("Playwright", "ok", "installed (graphical checks available)") : add("Playwright", "warn", "not installed: graphical checks are skipped, everything else works", "Run scripts\\windows\\setup-qa-tools.ps1 (one time).");
  const free = os.freemem() / 2 ** 20, tot = os.totalmem() / 2 ** 20; free < 1500 ? add("Memory", "warn", `${Math.round(free)} MB free of ${Math.round(tot)} MB: QA will use fewer parallel workers`, "Close browsers or games to let QA use more workers.") : add("Memory", "ok", `${Math.round(free)} MB free of ${Math.round(tot)} MB`);
  try { const s = fs.statfsSync(ROOT); const gb = s.bavail * s.bsize / 2 ** 30; gb < 2 ? add("Disk space", "warn", gb.toFixed(1) + " GB free", "Free some disk space; reports and screenshots are small but the node cache is large.") : add("Disk space", "ok", gb.toFixed(1) + " GB free"); } catch (e) { }
  add("Processor", "ok", `${os.cpus().length} cores (${(os.cpus()[0] || {}).model || "?"})`);
  try { const RES = require("./resources"), p = RES.probe(), gpu = p.gpu; add("Graphics card", "ok", gpu ? `${gpu.name}, ${gpu.util}% busy, ${gpu.usedMB}/${gpu.totalMB} MB` + (p.portrait.running ? "; portrait generation is running, QA will go easy on the CPU and use fewer workers" : "") : "none detected (not needed for QA)"); } catch (e) { add("Resources", "warn", "resource probe failed: " + e.message); }
  const P = require("./provenance"), rp = path.join(ROOT, "qa-report"), last = ["quick", "full", "long"].map(m => path.join(rp, m, "report.json")).filter(fs.existsSync).map(f => ({ f, t: fs.statSync(f).mtimeMs })).sort((a, b) => b.t - a.t)[0];
  if (last) { try { const rep = JSON.parse(fs.readFileSync(last.f, "utf8")), s = P.staleness(rep.provenance); s.stale ? add("Latest local report", "warn", `${path.basename(path.dirname(last.f))} report is stale: ${s.why}`, "Run QA again before publishing; publish refuses stale reports.") : add("Latest local report", "ok", `${path.basename(path.dirname(last.f))} report matches the current code`); } catch (e) { add("Latest local report", "warn", "unreadable: " + e.message); } }
  else add("Latest local report", "warn", "no report yet", "Double-click 'QA quick' to make one.");
  try { const ps = path.join(rp, "publish-status.json"); if (fs.existsSync(ps)) { const s = JSON.parse(fs.readFileSync(ps, "utf8")); add("Last publish", s.ok ? "ok" : "warn", s.ok ? `${s.at || ""} verified on GitHub (${s.remote || "origin"}/${s.branch || "qa-results"})` : `${s.at || ""} FAILED (exit ${s.code || "?"}): ${s.error || "unknown"}`, s.ok ? "" : "Fix the reason above and publish again; nothing was lost, the report is still on this PC."); } } catch (e) { }
  const bad = rows.filter(r => r.level === "fail").length, warn = rows.filter(r => r.level === "warn").length;
  return { rows, ok: bad === 0, summary: bad ? `${bad} problem(s) must be fixed before QA can run` : warn ? `ready, with ${warn} note(s)` : "everything is ready" };
}
const print = (d, say = console.log) => { for (const r of d.rows) say(`  ${r.level === "ok" ? "[ ok ]" : r.level === "warn" ? "[note]" : "[FAIL]"} ${r.name.padEnd(20)} ${r.detail}${r.fix ? "\n         -> " + r.fix : ""}`); say(`\n${d.summary}.`); };
module.exports = { diagnose, print };
