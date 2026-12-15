"use strict";
// Windows / cross-platform probe for the frozen Foundry (read-only review). Usage: node probe.js [OUT.json]
// Clones the repository into a fresh temp directory, checks out the exact released commit, runs the Foundry commands
// and compares deterministic outputs with docs/foundry-review/linux-reference.json. Nothing outside the temp clone is
// modified; the clone is deleted at the end. Needs git and node on PATH. No credentials, no browser, no network
// beyond the read-only clone.
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process"), crypto = require("node:crypto");
const SHA = "26a7ae6a3edd20a307e16b17b6e05e200f7c895a", URL = "https://github.com/QuanKing20/Republic";
const ref = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "linux-reference.json"), "utf8"));
const out = process.argv[2] || path.join(os.tmpdir(), "foundry-windows-probe.json");
const h = b => crypto.createHash("sha256").update(b).digest("hex");
const run = (cmd, args, o = {}) => { const t = Date.now(); const r = cp.spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 << 20, ...o }); return { code: r.status, out: (r.stdout || "").trim(), err: (r.stderr || "").trim(), error: r.error && r.error.code, ms: Date.now() - t }; };
const rep = { when: new Date().toISOString(), platform: process.platform, arch: process.arch, node: process.version, release: os.release(), checks: [] };
const rec = (id, ok, detail) => { rep.checks.push({ id, ok, detail }); console.log((ok ? "ok   " : "FAIL ") + id + (detail ? " :: " + String(detail).slice(0, 300) : "")); };
rep.git = run("git", ["--version"]).out; rep.autocrlf = run("git", ["config", "--get", "core.autocrlf"]).out || "(unset)";
rep.tar = run("tar", ["--version"]).out.split("\n")[0] || "(no tar)"; rep.tarWhere = run(process.platform === "win32" ? "where" : "which", ["tar"]).out.split("\n").slice(0, 3);
rep.python = ["python", "python3", "py"].map(n => [n, run(n, ["--version"]).out || run(n, ["--version"]).error || "missing"]);
rep.shell = process.env.ComSpec || process.env.SHELL || "";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rv-foundry-")); rep.dir = dir;
const wt = path.join(dir, "wt");
try {
  let r = run("git", ["clone", "--quiet", "--no-checkout", URL, wt]); if (r.code) { rec("clone", false, r.err); throw Error("clone failed"); }
  r = run("git", ["-C", wt, "checkout", "--quiet", "--detach", SHA]); rec("checkout exact commit", r.code === 0 && run("git", ["-C", wt, "rev-parse", "HEAD"]).out === SHA, r.err);
  const F = (...a) => run(process.execPath, ["tools/foundry", ...a], { cwd: wt });
  r = run(process.execPath, ["--test", "tests/foundry.test.js"], { cwd: wt }); const m = /# pass (\d+)[\s\S]*# fail (\d+)/.exec(r.out); rec("foundry.test.js (9 expected)", !!m && m[1] === "9" && m[2] === "0", m ? "pass " + m[1] + " fail " + m[2] : r.err.slice(0, 200));
  const five = ["foundry", "toolkit-foundation", "qa-visual-core", "qa-package-acceptance", "qa-secret-scan"].map(n => "tests/" + n + ".test.js");
  r = run(process.execPath, ["--test", "--test-concurrency=1", ...five], { cwd: wt }); const m5 = /# pass (\d+)[\s\S]*# fail (\d+)[\s\S]*# skipped (\d+)/.exec(r.out); rec("five reported test files (53 expected)", !!m5 && m5[1] === "53" && m5[2] === "0", m5 ? "pass " + m5[1] + " fail " + m5[2] + " skipped " + m5[3] : r.err.slice(0, 300));
  r = F("brief", "Elections primary fundraising after defeat"); rec("brief output byte-identical to Linux", h(r.out + "\n") === ref.brief || h(r.out) === ref.brief, r.code ? r.err : "sha " + h(r.out + "\n").slice(0, 12) + " vs " + ref.brief.slice(0, 12));
  r = F("skills"); rec("skills list identical to Linux", h(r.out + "\n") === ref.skills || h(r.out) === ref.skills, r.err);
  r = F("benchmark"); let bm; try { bm = JSON.parse(r.out) } catch (e) { }
  rec("benchmark case results identical to Linux", !!bm && h(JSON.stringify(bm.arms.map(a => a.cases.map(x => [x.id, x.files, x.chars, x.recall])))) === ref.benchmarkCases, bm ? "arms ms " + bm.arms.map(a => a.arm + ":" + a.ms).join(" ") : r.err);
  r = F("demo", "defect", "rvwin1"); let dm; try { dm = JSON.parse(r.out) } catch (e) { }
  rec("demo defect runs", r.code === 0 && !!dm, r.code ? r.err : "signature " + (dm && dm.summary.signature) + " in " + r.ms + " ms");
  if (dm) { const obs = fs.readFileSync(path.join(wt, "qa-report/foundry/rvwin1/observations.json")); rec("defect observations byte-identical to Linux (replays real source on this OS)", h(obs) === ref.defectObservations, h(obs).slice(0, 12) + " vs " + ref.defectObservations.slice(0, 12));
    r = F("check-demo", "defect", "rvwin1", dm.receipt); rec("check-demo accepts own receipt", r.code === 0, r.err); }
  // Reserved device names as task IDs (accepted by id(); Windows treats CON, NUL, AUX, PRN, COM1, LPT1 specially)
  for (const n of ["con", "nul", "aux"]) { r = F("atlas", n); const exists = fs.existsSync(path.join(wt, "qa-report", "foundry", n)); rec("atlas with reserved name '" + n + "'", false === (r.code === 0), "rc " + r.code + "; " + (r.err || r.out).slice(0, 120).replace(/\s+/g, " ") + "; dir exists: " + exists); }
  // tar flavour: snapshot() shells out to `tar -xf C:\...\sources.tar -C C:\...`
  const snap = run(process.execPath, ["-e", "const c=require('./tools/foundry/core');const s=c.snapshot(c.git('rev-parse','HEAD'));console.log(require('fs').readdirSync(s.tmp).join(','));s.cleanup()"], { cwd: wt });
  rec("snapshot() extraction with PATH tar", snap.code === 0 && /index\.html/.test(snap.out), snap.code ? snap.err.slice(0, 200) : snap.out);
  if (process.platform === "win32") { const gnu = ["C:\\Program Files\\Git\\usr\\bin", "C:\\Program Files (x86)\\Git\\usr\\bin"].find(p => fs.existsSync(path.join(p, "tar.exe")));
    if (gnu) { const s2 = run(process.execPath, ["-e", "const c=require('./tools/foundry/core');const s=c.snapshot(c.git('rev-parse','HEAD'));console.log('extracted');s.cleanup()"], { cwd: wt, env: { ...process.env, PATH: gnu + ";" + process.env.PATH } });
      rec("snapshot() with Git's GNU tar first on PATH (Git Bash users)", s2.code === 0, s2.code ? s2.err.slice(0, 200) : "extracted"); } else rec("GNU tar from Git for Windows", true, "not installed; skipped"); }
  r = run(process.execPath, ["tools/foundry", "pack", "rvwinpack", SHA], { cwd: wt }); let pk; try { pk = JSON.parse(r.out) } catch (e) { }
  rec("pack default python", r.code === 0 && !!pk, r.code ? r.err : "zip sha " + (pk && pk.sha256.slice(0, 12)));
  if (r.code) { for (const py of ["python3", "py"]) { const q = run(process.execPath, ["tools/foundry", "pack", "rvwinpack-" + py.replace(/\W/g, ""), SHA], { cwd: wt, env: { ...process.env, PYTHON: py } }); let p2; try { p2 = JSON.parse(q.out) } catch (e) { } rec("pack with PYTHON=" + py, q.code === 0, q.code ? q.err : "zip sha " + (p2 && p2.sha256.slice(0, 12))); if (q.code === 0) { rec("zip sha equals Linux build", p2.sha256 === ref.zipSha256, p2.sha256); break; } } }
  else rec("zip sha equals Linux build", pk.sha256 === ref.zipSha256, pk.sha256);
  rep.lineEndings = run("git", ["-C", wt, "ls-files", "--eol", "src/util.js", "tools/foundry/index.js"]).out;
} catch (e) { rec("probe aborted", false, e.message) }
finally { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }) } catch (e) { rep.cleanupError = String(e.message).slice(0, 120) } fs.writeFileSync(out, JSON.stringify(rep, null, 1)); console.log("report: " + out); }
