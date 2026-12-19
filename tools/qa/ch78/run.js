"use strict";
// CH78 read-only staged comparative runner. Extracts revisions with git archive into a temp cache and
// spawns one worker per (job, revision, runtime). No source files or git worktrees are modified.
const cp = require("node:child_process"), fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const { loadPanel, validate, jobsFor } = require("./panel");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const WORKER = path.join(__dirname, "worker.js");
const DEFAULT_NODE22 = "C:/Users/dquan/AppData/Local/npm-cache/_npx/21784b25f44bd496/node_modules/node/bin/node.exe";
const arg = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, ...v] = a.slice(2).split("="); return [k, v.join("=") || true]; }));
if (arg.help) { console.log("node tools/qa/ch78/run.js --stage=q64|q160|q450|all --out=docs/ch78/raw [--workers=4] [--node22=PATH] [--filter=id]"); process.exit(0); }
const outDir = path.resolve(ROOT, arg.out || path.join("tools", "qa", "ch78", "out"));
fs.mkdirSync(outDir, { recursive: true });
const { panel, sha256: panelSha } = loadPanel();
const summary = validate(panel);
const stageArg = arg.stage || "all";
const stages = stageArg === "all" ? Object.keys(panel.stages) : [stageArg];
for (const s of stages) if (!panel.stages[s]) throw Error("unknown stage " + s);
const node22 = arg.node22 || process.env.CH78_NODE22 || DEFAULT_NODE22, node26 = process.env.CH78_NODE26 || process.execPath;
for (const [n, b] of [["node22", node22], ["node26", node26]]) if (!fs.existsSync(b)) throw Error(n + " binary missing: " + b);
const ver = b => cp.execFileSync(b, ["--version"], { encoding: "utf8" }).trim();
const runtimes = { node22: { bin: node22, version: ver(node22) }, node26: { bin: node26, version: ver(node26) } };
const cacheDir = arg.cache || path.join(os.tmpdir(), "ch78-revs");
fs.mkdirSync(cacheDir, { recursive: true });
function ensureRev(key, sha) {
  const dir = path.join(cacheDir, key);
  if (fs.existsSync(path.join(dir, "tests", "harness.js"))) return dir;
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const tar = path.join(cacheDir, key + ".tar"), posix = p => p.replace(/\\/g, "/");
  cp.execFileSync("git", ["-C", ROOT, "archive", "--format=tar", "--output=" + posix(tar), sha, "src", "tools", "tests/harness.js"], { timeout: 120000 });
  const tarCandidates = [process.env.CH78_TAR, "C:/Users/dquan/AppData/Local/Programs/@codebufffreebuff-desktop/resources/git/usr/bin/tar.exe", "C:/Program Files/Git/usr/bin/tar.exe"].filter(Boolean);
  const tarBin = (process.platform === "win32" ? tarCandidates.find(p => fs.existsSync(p)) : null) || "tar";
  cp.execFileSync(tarBin, ["--force-local", "-xf", posix(tar), "-C", posix(dir)], { timeout: 120000 });
  fs.rmSync(tar, { force: true });
  if (!fs.existsSync(path.join(dir, "tests", "harness.js"))) throw Error("revision extraction failed: " + key);
  return dir;
}
const revDirs = {}; for (const [k, sha] of Object.entries(panel.revisions)) revDirs[k] = ensureRev(k, sha);

function csv(rows) {
  const head = ["stage","id","kind","strategy","state","party","seed","route","horizon","rev","revSha","runtime","node","crashed","dead","errors","ms","rssKb","heapUsedKb","saveKb","roundTripOk","roundTripSame","heldMax","heldFinal","cashFinal","offFinal","ageFinal","top","won","lost","elections","prodFinal","uFinal","infFinal","debtFinal","consRFinal","declared","reentries","offices","winnerOffices","losingOffices","billsFiled","billsEnacted","repeatRatio","storyKinds","newsUnique","snapDigest"];
  const esc = v => { if (v == null) return ""; if (Array.isArray(v)) v = v.join(";"); if (typeof v === "object") v = JSON.stringify(v); v = String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const lines = [head.join(",")];
  for (const r of rows) {
    const f = r.final || {}, last = (r.snaps || [])[(r.snaps || []).length - 1] || {}, st = f.story || {};
    lines.push([r.stage, r.job.id, r.job.kind, r.job.strategy, r.job.st, r.job.pt, r.job.sd, r.job.route || "", r.job.horizon, r.rev, r.revSha, r.runtime, r.node, r.crashed, r.dead, (r.errors || []).join(" | "), r.ms, r.mem && r.mem.rssKb, r.mem && r.mem.heapUsedKb, r.save && r.save.kb, r.roundTrip && r.roundTrip.ok, r.roundTrip && r.roundTrip.same, f.heldMax, f.held, f.cash, f.off, f.age, f.top, f.won, f.lost, f.elections, last.prod, last.u, last.inf, last.debt, last.consR, (f.declared || []).length, f.reentries, f.offices || [], f.wonOffices || [], f.lostOffices || [], f.bills && f.bills.filed, f.bills && f.bills.enacted, f.repeat && f.repeat.ratio, st.storyKinds, st.newsUnique, r.snapDigest].map(esc).join(","));
  }
  return lines.join("\n") + "\n";
}

function runOne(task) {
  return new Promise(resolve => {
    const { stage, job, rev, runtime } = task, revSha = panel.revisions[rev];
    const child = cp.spawn(runtimes[runtime].bin, [WORKER, "--job=" + JSON.stringify(job), "--rev-root=" + revDirs[rev], "--rev=" + rev, "--panel-sha=" + panelSha], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] });
    let out = "", err = "";
    child.stdout.on("data", d => out += d); child.stderr.on("data", d => err += d);
    const timer = setTimeout(() => { try { child.kill(); } catch (e) {} }, +(arg.timeout || 900000));
    child.on("close", code => {
      clearTimeout(timer);
      let row = null; const line = out.split(/\r?\n/).filter(Boolean).pop();
      try { row = JSON.parse(line); } catch (e) { row = null; }
      if (!row) row = { schema: "republic-ch78-run/1", era: "simulation", job: { ...job, policy: job.strategy }, rev, crashed: true, dead: false, errors: ["worker failed code " + code + ": " + (err || out).slice(-1000)], snaps: [], snapKeys: [], final: {}, save: null, roundTrip: null, mem: null, ms: 0 };
      row.stage = stage; row.revSha = revSha; row.runtime = runtime; row.nodeExpected = runtimes[runtime].version; row.panelSha256 = panelSha;
      resolve(row);
    });
  });
}

(async () => {
  for (const stage of stages) {
    const jobs = jobsFor(panel, stage), tasks = [];
    for (const job of jobs) for (const rev of Object.keys(panel.revisions)) for (const runtime of Object.keys(runtimes)) tasks.push({ stage, job, rev, runtime });
    const keyOf = t => `${t.rev}|${t.runtime}|${t.job.id}`;
    const filtered = arg.filter ? tasks.filter(t => t.job.id === arg.filter || t.rev === arg.filter || t.runtime === arg.filter) : tasks;
    const W = Math.max(1, +(arg.workers || 4)), rows = new Array(filtered.length);
    const partial = path.join(outDir, stage + "-runs.partial.json");
    const cached = new Map();
    if (!arg.fresh && fs.existsSync(partial)) { try { const d = JSON.parse(fs.readFileSync(partial, "utf8")); if (d.panelSha256 === panelSha && d.stage === stage) for (const r of d.rows || []) if (r && r.job) cached.set(keyOf(r), r); } catch (e) {} }
    const queue = []; let done = 0;
    for (let i = 0; i < filtered.length; i++) { const k = keyOf(filtered[i]); if (cached.has(k)) { rows[i] = cached.get(k); done++; } else queue.push(i); }
    if (cached.size) console.log(`resume ${stage}: ${done} cached, ${queue.length} to run`);
    const writePartial = () => { fs.writeFileSync(partial, JSON.stringify({ schema: "republic-ch78-stage/1", stage, panelSha256: panelSha, panelSummary: summary, revisions: panel.revisions, runtimes, jobs, partial: true, completed: rows.filter(Boolean).length, total: filtered.length, rows: rows.filter(Boolean) }, null, 0)); };
    let next = 0;
    const worker = async () => { while (true) { const qi = next++; if (qi >= queue.length) return; const i = queue[qi]; rows[i] = await runOne(filtered[i]); done++; writePartial(); process.stderr.write(`\r${stage} ${done}/${filtered.length} `); } };
    await Promise.all(Array.from({ length: Math.min(W, queue.length) }, worker));
    if (!queue.length) console.log(`resume ${stage}: all ${done} cached`);
    process.stderr.write("\n");
    const full = { schema: "republic-ch78-stage/1", stage, panelSha256: panelSha, panelSummary: summary, generatedAt: new Date().toISOString(), revisions: panel.revisions, runtimes, jobs, rows };
    fs.writeFileSync(path.join(outDir, stage + "-runs.json"), JSON.stringify(full, null, 1));
    fs.writeFileSync(path.join(outDir, stage + "-runs.csv"), csv(rows));
    fs.rmSync(partial, { force: true });
    console.log(`${stage}: ${rows.length} rows -> ${path.relative(ROOT, path.join(outDir, stage + "-runs.json"))}`);
  }
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
