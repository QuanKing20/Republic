#!/usr/bin/env node
/* Publish a finished QA run to the dedicated results branch so that other people and agents (the owner, ChatGPT, Claude) can read it on GitHub.
 *
 *   node tools/qa/publish.js [--dir=qa-report/quick] [--name=quick] [--branch=qa-results] [--remote=origin] [--no-screens] [--dry-run] [--allow-stale]
 *
 * Safety rules (each one fails loudly with its own exit code, and every attempt is recorded in qa-report/publish-status.json):
 *   4  the report is STALE: the game source or the QA tools changed after it was made (publishing it would label old results with a new commit)
 *   5  the push appeared to work but the remote branch does not point at our commit (verified with ls-remote)
 *   6  the push was rejected or the network failed after retries
 *   2  usage problem (no report, unknown files in the folder, not a git repository)
 * What it writes on the branch: runs/<name>/ (REPORT.md, report.json, report.html, up to 40 screenshots), history/<time>_<commit>_<mode>.json
 * (small comparable summary), LATEST.md (one row per mode with provenance). The branch only ever holds QA output, never game source. */
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const PV = require("./lab/provenance"), H = require("./lab/history");
const arg = (k, d) => { const a = process.argv.find(x => x === "--" + k || x.startsWith("--" + k + "=")); return a === undefined ? d : a.includes("=") ? a.slice(a.indexOf("=") + 1) : true };
const dir = path.resolve(arg("dir", "qa-report/quick")), name = String(arg("name", path.basename(dir))).replace(/[^\w.-]/g, "_"), branch = arg("branch", "qa-results"), remote = arg("remote", "origin"), dry = !!arg("dry-run", false), screens = !arg("no-screens", false), allowStale = !!arg("allow-stale", false);
// a remote URL may carry a token (https://user:token@host/...): git quotes it in its error text, so nothing printed or recorded may contain one
const { redact } = require("./lab/redact");
const git = (args, o = {}) => cp.execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...o }).trim();
let statusFile = path.join(process.cwd(), "qa-report", "publish-status.json");
const record = s => { try { fs.mkdirSync(path.dirname(statusFile), { recursive: true }); fs.writeFileSync(statusFile, redact(JSON.stringify({ at: new Date().toISOString(), name, branch, remote, ...s }, null, 1))); } catch (e) { } };
const fail = (code, m, extra) => { m = redact(m); console.error("publish: " + m); record({ ok: false, code, error: m, ...(extra || {}) }); process.exit(code); };

// The results branch only ever holds QA output (runs/, history/, LATEST.md). A branch that is not named like one (main, a feature branch) would receive those files on top of game source,
// and a remote or branch that starts with "-" would be read by git as an option. Both are refused before git is run.
if (!/^qa-results[A-Za-z0-9._\/-]*$/.test(String(branch)) || /\.\.|\/\/|\.lock$|\/$/.test(String(branch))) fail(2, `the results branch must be named qa-results or qa-results/<name> (got "${branch}"); QA output is never pushed to a source branch.`);
if (!/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(String(remote))) fail(2, `the remote must be a configured remote name (got "${remote}").`);
if (!fs.existsSync(path.join(dir, "report.json"))) fail(2, `no report in ${dir}. Run a QA pass first (for example: node tools/qa/qa.js quick).`);
const ALLOWED = /^(REPORT\.md|report\.json|report\.html|screens|screens-.*|[\w.-]+\.(json|md|html|png|txt))$/;
for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
  // The lab's resumable job cache is local-only; it is never copied to the results branch.
  if (f.name === "jobs" && f.isDirectory()) continue;
  if (f.isSymbolicLink() || !ALLOWED.test(f.name)) fail(2, `unexpected file "${f.name}" in the report folder; remove it or publish by hand.`);
}
const rep = JSON.parse(fs.readFileSync(path.join(dir, "report.json"), "utf8")), prov = rep.provenance;
let repoTop; try { repoTop = git(["rev-parse", "--show-toplevel"]); statusFile = path.join(repoTop, "qa-report", "publish-status.json"); } catch (e) { fail(2, "run this inside the Federalis git repository"); }
const st = PV.staleness(prov);
if (st.stale && !allowStale) fail(4, `refusing to publish a stale report: ${st.why}. Run QA again (or pass --allow-stale to publish it labelled STALE).`, { stale: st.why });
const label = (prov ? prov.short + (prov.dirty ? "+" : "") : "unknown") + (st.stale ? " STALE" : "");
const counts = (rep.findings || []).reduce((a, f) => (a[f.sev] = (a[f.sev] || 0) + 1, a), {});
const m = prov && prov.machine || {};
const line = `| ${name} | ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC | ${label} | ${(rep.findings || []).length} findings (${Object.entries(counts).map(([k, v]) => v + " " + k).join(", ") || "none"}; ${rep.summary ? rep.summary.new : "?"} new) | ${m.os || os.platform()} · ${m.cores || "?"} cores · node ${(m.node || process.version).replace(/^v/, "")} · ${m.id || "?"} |`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "qa-results-")), wt = path.join(tmp, "wt");
const cleanup = () => { try { git(["worktree", "remove", "--force", wt], { cwd: repoTop }) } catch (e) { } if (!dry) try { git(["branch", "-D", branch + "-pub"], { cwd: repoTop }) } catch (e) { } try { fs.rmSync(tmp, { recursive: true, force: true }) } catch (e) { } };
const sleep = ms => { try { cp.execFileSync(process.execPath, ["-e", `setTimeout(()=>{},${ms})`]); } catch (e) { } };
let commitSha = "", n = 0;
try {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try { git(["worktree", "remove", "--force", wt], { cwd: repoTop }) } catch (e) { }
    try { git(["branch", "-D", branch + "-pub"], { cwd: repoTop }) } catch (e) { }
    let haveRemote = true; try { git(["fetch", "--quiet", remote, branch], { cwd: repoTop }) } catch (e) { haveRemote = false; if (/Could not resolve|unable to access|Connection|timed out|Authentication|denied/i.test(String(e.stderr))) throw new Error("cannot reach " + remote + ": " + String(e.stderr).split("\n")[0]); }
    if (haveRemote) git(["worktree", "add", "--quiet", "-B", branch + "-pub", wt, "FETCH_HEAD"], { cwd: repoTop });
    else { git(["worktree", "add", "--quiet", "--detach", wt], { cwd: repoTop }); git(["checkout", "--quiet", "--orphan", branch + "-pub"], { cwd: wt }); git(["rm", "-rfq", "."], { cwd: wt }); }
    const out = path.join(wt, "runs", name); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
    for (const f of ["REPORT.md", "report.json", "report.html"]) if (fs.existsSync(path.join(dir, f))) fs.copyFileSync(path.join(dir, f), path.join(out, f));
    n = 0; const sd = path.join(dir, "screens");
    if (screens && fs.existsSync(sd)) { fs.mkdirSync(path.join(out, "screens")); for (const f of fs.readdirSync(sd).filter(f => /\.png$/.test(f)).slice(0, 40)) { fs.copyFileSync(path.join(sd, f), path.join(out, "screens", f)); n++ } }
    // small comparable history entry (provenance included)
    const hs = H.summarize(rep); fs.mkdirSync(path.join(wt, "history"), { recursive: true }); fs.writeFileSync(path.join(wt, "history", H.dirLocal && (hs.prov ? `${(hs.prov.startedAt || "").replace(/[:.]/g, "-").slice(0, 19)}_${hs.prov.short}_${hs.mode}.json` : `${Date.now()}_unknown_${hs.mode}.json`)), JSON.stringify({ ...hs, stale: st.stale || undefined }));
    // keep the branch small: at most 400 history entries
    const hd = path.join(wt, "history"), hf = fs.readdirSync(hd).sort(); for (const f of hf.slice(0, Math.max(0, hf.length - 400))) fs.unlinkSync(path.join(hd, f));
    const lp = path.join(wt, "LATEST.md"), head = "# Latest QA runs\n\nWritten by `tools/qa/publish.js`. Open `runs/<mode>/REPORT.md` for the findings; `history/` holds one small summary per run (compare with `node tools/qa/qa.js compare`). Automated results never show that the game is fun or polished.\n\n| Mode | When | Commit tested | Result | Machine |\n|---|---|---|---|---|\n";
    let rows = []; if (fs.existsSync(lp)) rows = fs.readFileSync(lp, "utf8").split("\n").filter(l => /^\| \S/.test(l) && !/^\| (Mode|---)/.test(l) && !l.startsWith("| " + name + " |"));
    fs.writeFileSync(lp, head + [line, ...rows].join("\n") + "\n");
    git(["add", "-A"], { cwd: wt });
    if (!git(["status", "--porcelain"], { cwd: wt })) { console.log("publish: nothing new to publish."); record({ ok: true, unchanged: true, commit: label }); cleanup(); process.exit(0); }
    git(["-c", "user.name=Federalis QA", "-c", "user.email=qa@users.noreply.github.com", "commit", "--quiet", "-m", `QA results: ${name} on ${label}\n\n${(rep.findings || []).length} findings.`], { cwd: wt });
    commitSha = git(["rev-parse", "HEAD"], { cwd: wt });
    if (dry) { console.log(`publish: dry run, committed locally on ${branch}-pub (${n} screenshots); nothing pushed.`); record({ ok: true, dry: true, commit: label }); process.exit(0); }
    try { git(["push", "--quiet", remote, `${branch}-pub:${branch}`], { cwd: wt }); break; }
    catch (e) { const msg = String(e.stderr || e.message).split("\n").filter(Boolean).slice(0, 2).join(" "); if (attempt === 3) throw new Error("push failed after 3 tries: " + msg); console.error(`publish: push attempt ${attempt} failed (${msg}); retrying`); sleep(1500 * attempt); }
  }
  // verify: the remote must now point at exactly our commit
  let remoteSha = ""; try { remoteSha = git(["ls-remote", remote, `refs/heads/${branch}`], { cwd: repoTop }).split(/\s+/)[0]; } catch (e) { }
  if (remoteSha !== commitSha) { cleanup(); fail(5, `push reported success but ${remote}/${branch} is ${remoteSha ? remoteSha.slice(0, 7) : "missing"}, expected ${commitSha.slice(0, 7)}. The results are NOT on GitHub.`, { commitSha, remoteSha }); }
  console.log(`publish: pushed ${name} (${(rep.findings || []).length} findings, ${n} screenshots) to ${remote}/${branch} at ${commitSha.slice(0, 7)} and verified on the remote.`);
  record({ ok: true, commit: label, remoteSha, findings: (rep.findings || []).length });
} catch (e) { cleanup(); fail(6, String(e.message || e).slice(0, 300)); }
cleanup();
