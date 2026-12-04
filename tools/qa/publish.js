#!/usr/bin/env node
/* Publish a finished QA run to a dedicated results branch so that other people and agents (the owner, ChatGPT, Claude) can read it on GitHub.
 *
 *   node tools/qa/publish.js [--dir=qa-report/quick] [--name=quick] [--branch=qa-results] [--remote=origin] [--no-screens] [--dry-run]
 *
 * What it does: builds the branch in a temporary git worktree (your working folder is never touched), writes
 *   runs/<name>/  REPORT.md  report.json  report.html  (and screens/ unless --no-screens, at most 40 images)
 *   LATEST.md     one line per mode: when, commit tested, finding counts
 * commits with the tested commit id in the message, and pushes. The branch only ever holds QA output, never game source.
 * The branch is public if the repository is public; the files contain game output only (no keys, no personal data), and the script refuses to run when the report folder holds anything else it does not recognise.
 * Uses only git (already required for the repo). No network service other than the git remote. */
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const arg = (k, d) => { const a = process.argv.find(x => x === "--" + k || x.startsWith("--" + k + "=")); return a === undefined ? d : a.includes("=") ? a.slice(a.indexOf("=") + 1) : true };
const dir = path.resolve(arg("dir", "qa-report/quick")), name = String(arg("name", path.basename(dir))).replace(/[^\w.-]/g, "_"), branch = arg("branch", "qa-results"), remote = arg("remote", "origin"), dry = !!arg("dry-run", false), screens = !arg("no-screens", false);
const git = (args, o = {}) => cp.execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...o }).trim();
const fail = m => { console.error("publish: " + m); process.exit(2) };

if (!fs.existsSync(path.join(dir, "report.json"))) fail(`no report in ${dir}. Run a QA pass first (for example: node tools/qa/qa.js quick).`);
const ALLOWED = /^(REPORT\.md|report\.json|report\.html|screens|screens-.*|[\w.-]+\.(json|md|html|png|txt))$/;
for (const f of fs.readdirSync(dir)) if (!ALLOWED.test(f)) fail(`unexpected file "${f}" in the report folder; remove it or publish by hand.`);
const rep = JSON.parse(fs.readFileSync(path.join(dir, "report.json"), "utf8"));
let tested = "unknown", repoTop;
try { repoTop = git(["rev-parse", "--show-toplevel"]); tested = git(["rev-parse", "--short", "HEAD"], { cwd: repoTop }); } catch (e) { fail("run this inside the Republic git repository"); }
let dirty = ""; try { dirty = git(["status", "--porcelain", "--", "src", "index.html"], { cwd: repoTop }) ? " (+uncommitted changes in src/)" : "" } catch (e) { }
const counts = (rep.findings || []).reduce((a, f) => (a[f.sev] = (a[f.sev] || 0) + 1, a), {});
const line = `| ${name} | ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC | ${tested}${dirty} | ${(rep.findings || []).length} findings (${Object.entries(counts).map(([k, v]) => v + " " + k).join(", ") || "none"}) | ${os.platform()} node ${process.version} |`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "qa-results-")), wt = path.join(tmp, "wt");
const cleanup = () => { try { git(["worktree", "remove", "--force", wt], { cwd: repoTop }) } catch (e) { } if (!dry) try { git(["branch", "-D", branch + "-pub"], { cwd: repoTop }) } catch (e) { } try { fs.rmSync(tmp, { recursive: true, force: true }) } catch (e) { } };
try {
  let haveRemote = true; try { git(["fetch", "--quiet", remote, branch], { cwd: repoTop }) } catch (e) { haveRemote = false }
  if (haveRemote) git(["worktree", "add", "--quiet", "-B", branch + "-pub", wt, "FETCH_HEAD"], { cwd: repoTop });
  else { git(["worktree", "add", "--quiet", "--detach", wt], { cwd: repoTop }); git(["checkout", "--quiet", "--orphan", branch + "-pub"], { cwd: wt }); git(["rm", "-rfq", "."], { cwd: wt }).toString(); }
  const out = path.join(wt, "runs", name); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  for (const f of ["REPORT.md", "report.json", "report.html"]) if (fs.existsSync(path.join(dir, f))) fs.copyFileSync(path.join(dir, f), path.join(out, f));
  let n = 0; const sd = path.join(dir, "screens");
  if (screens && fs.existsSync(sd)) { fs.mkdirSync(path.join(out, "screens")); for (const f of fs.readdirSync(sd).filter(f => /\.png$/.test(f)).slice(0, 40)) { fs.copyFileSync(path.join(sd, f), path.join(out, "screens", f)); n++ } }
  // LATEST.md: one table row per mode, newest run replaces the old row for the same mode
  const lp = path.join(wt, "LATEST.md"), head = "# Latest QA runs\n\nWritten by `tools/qa/publish.js`. Open `runs/<mode>/REPORT.md` for the findings. Automated results never show that the game is fun or polished.\n\n| Mode | When | Commit tested | Result | Machine |\n|---|---|---|---|---|\n";
  let rows = []; if (fs.existsSync(lp)) rows = fs.readFileSync(lp, "utf8").split("\n").filter(l => /^\| \S/.test(l) && !/^\| (Mode|---)/.test(l) && !l.startsWith("| " + name + " |"));
  fs.writeFileSync(lp, head + [line, ...rows].join("\n") + "\n");
  git(["add", "-A"], { cwd: wt });
  if (!git(["status", "--porcelain"], { cwd: wt })) { console.log("publish: nothing new to publish."); }
  else {
    git(["-c", "user.name=Republic QA", "-c", "user.email=qa@users.noreply.github.com", "commit", "--quiet", "-m", `QA results: ${name} on ${tested}${dirty}\n\n${(rep.findings || []).length} findings.`], { cwd: wt });
    if (dry) console.log(`publish: dry run, committed locally on ${branch}-pub (${n} screenshots); nothing pushed.`);
    else { git(["push", "--quiet", remote, `${branch}-pub:${branch}`], { cwd: wt }); console.log(`publish: pushed ${name} (${(rep.findings || []).length} findings, ${n} screenshots) to ${remote}/${branch}`); }
  }
} catch (e) { cleanup(); fail(String(e.stderr || e.message).split("\n").slice(0, 3).join(" ")) }
cleanup();
