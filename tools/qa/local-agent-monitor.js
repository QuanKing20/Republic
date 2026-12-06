"use strict";
// Local agent monitor: extends tools/qa/local-agent.js (v1) rather than replacing it. It discovers the repository's
// worktrees from git, records which agent lane each belongs to, and reports only sanitized, read-only facts.
//
//   node tools/qa/local-agent-monitor.js --once
//   node tools/qa/local-agent-monitor.js --monitor [--publish] [--interval=300] [--heartbeat=1800]
//   node tools/qa/local-agent-monitor.js --self-test
//
// Publishing reuses v1's publish(): one latest.json on qa-agent-reports, no force push, no remote command execution.
// Nothing here reads a conversation, a credential, an environment variable or an unrelated folder. Process command lines
// are used only to attribute CPU/RAM totals to a worktree and are never written to the report.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), cp = require("node:child_process");
const A = require("./local-agent");
const ownerEvidence=require("./local-benchmark-evidence");
const OUT = A.OUT, STATE = path.join(OUT, "monitor-state.json"), LATEST = path.join(OUT, "monitor-latest.json");
const ACTIVE_MS = 15 * 60e3;
const AGENTS = [[/^freebuff\//, "Freebuff"], [/^claude\//, "Claude"], [/^chatgpt\//, "ChatGPT"], [/^artwork\//, "Artwork"]];
const PATH_RE = /(?:[A-Za-z]:[\\/]|\\\\)[^\s"']{2,}|\/(?:home|Users|root)\/[^\s"']{2,}/g;

/** No absolute path, home directory or account name leaves this process. */
function sanitize(text) {
  return String(text == null ? "" : text)
    .replace(PATH_RE, "<path>")
    .replace(/\b[A-Za-z]:\\Users\\[^\s"']+/gi, "<path>")
    .slice(0, 300);
}
function agentOf(branch) {
  for (const [re, name] of AGENTS) if (re.test(branch || "")) return name;
  return branch ? "other" : "detached";
}
/** Parse `git worktree list --porcelain` without touching the filesystem. */
function parseWorktrees(text) {
  const out = [];
  for (const block of String(text).split(/\r?\n\r?\n/)) {
    const get = k => (block.match(new RegExp("^" + k + " (.+)$", "m")) || [])[1] || null;
    const dir = get("worktree");
    if (!dir) continue;
    out.push({ dir, head: get("HEAD"), branch: (get("branch") || "").replace(/^refs\/heads\//, "") || null,     detached: /^detached$/m.test(block) });
  }
  return out;
}
function discover(root = process.cwd()) {
  const raw = A.git(root, ["worktree", "list", "--porcelain"]);
  return parseWorktrees(raw).map(w => ({ ...w, agent: agentOf(w.branch) }));
}
/** Linked worktrees plus separate clones sitting directly under the Republic home (Claude Code uses its own clones). */
function discoverAll(root = process.cwd(), home = A.HOME) {
  const out = [], seen = new Set();
  const add = w => {
    let key = w.dir;
    try { key = fs.realpathSync(w.dir) } catch (e) { }
    key = key.replace(/\\/g, "/").toLowerCase();
    if (seen.has(key)) return;
    seen.add(key); out.push({ ...w, agent: agentOf(w.branch) });
  };
  for (const w of discover(root)) add(w);
  let kids = [];
  try { kids = fs.readdirSync(home, { withFileTypes: true }) } catch (e) { }
  for (const d of kids.slice(0, 100)) {
    if (!d.isDirectory()) continue;
    const dir = path.join(home, d.name);
    if (!fs.existsSync(path.join(dir, "index.html")) || !fs.existsSync(path.join(dir, ".git"))) continue;
    try {
      add({ dir, head: A.git(dir, ["rev-parse", "HEAD"]).trim(), branch: (() => { const b = A.git(dir, ["rev-parse", "--abbrev-ref", "HEAD"]).trim(); return b === "HEAD" ? null : b })(), detached: A.git(dir, ["rev-parse", "--abbrev-ref", "HEAD"]).trim() === "HEAD" });
    } catch (e) { }
  }
  return out;
}
function statTime(f) { try { return fs.statSync(f).mtimeMs } catch (e) { return 0 } }
function gitPath(dir, name) { try { return path.resolve(dir, A.git(dir, ["rev-parse", "--git-path", name]).trim()) } catch (e) { return null } }
function readSmall(file, limit = 512 * 1024) {
  try { const s = fs.statSync(file); if (!s.isFile() || s.size > limit) return null; return fs.readFileSync(file, "utf8") } catch (e) { return null }
}
/** A timestamp is fresh, stale or absent; a report never implies a measurement it does not have. */
function freshness(at, now = Date.now(), staleMin = 24 * 60) {
  const t = Date.parse(at || "");
  if (!Number.isFinite(t)) return { state: "missing", at: null, ageMinutes: null };
  const ageMinutes = Math.max(0, Math.round((now - t) / 60000));
  return { state: ageMinutes > staleMin ? "stale" : "fresh", at: new Date(t).toISOString(), ageMinutes };
}
function readJson(file, limit = 2 * 1024 * 1024) {
  const text = readSmall(file, limit);
  if (text == null) return { state: "missing", at: null, json: null };
  try { return { state: "available", at: new Date(statTime(file)).toISOString(), json: JSON.parse(text) } } catch (e) { return { state: "unreadable", at: null, json: null } }
}
const numOrNull = v => typeof v === "number" && Number.isFinite(v) ? v : null;
function benchModels(list, keys) {
  return Array.isArray(list) ? list.slice(0, 6).map(m => Object.fromEntries(keys.map(k => {
    const v = m && m[k];
    return [k, typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" ? sanitize(v) : null];
  }))) : null;
}
/**
 * OwnerTools and local-model results are read, never re-run: an absent file is reported as missing, not as a zero.
 * only summarised fields leave the machine (no paths, no prompts, no model output).
 */
function benchmarks(now = Date.now(), home = A.HOME, dir = OUT) {
  const gpu = readJson(path.join(home, "gpu-stack-comparison.json"));
  const retrieval = readJson(path.join(dir, "benchmarks", "retrieval.json"), 512 * 1024);
  const inference = readJson(path.join(dir, "benchmarks", "inference.json"), 512 * 1024);
  // the measurement's own time, not the file's copy time: a result copied today is still old
  const when = r => r.json && typeof r.json.observedAt === "string" ? r.json.observedAt : r.at;
  const src = r => { const at = when(r); return { state: r.state === "available" ? freshness(at, now, 7 * 24 * 60).state : r.state, at, ageMinutes: freshness(at, now).ageMinutes }; };
  const out = { gpu: { ...src(gpu), environments: null, scope: null }, retrieval: { ...src(retrieval), models: null, corpus: null }, inference: { ...src(inference), models: null } };
  if (gpu.json) {
    out.gpu.scope = sanitize(gpu.json.scope);
    out.gpu.environments = Array.isArray(gpu.json.environments) ? gpu.json.environments.slice(0, 6).map(e => ({
      label: sanitize(e.label), torch: sanitize(e.torch), cuda: sanitize(e.cuda),
      fp16MatmulMs: numOrNull(e.probes && e.probes.fp16 && e.probes.fp16.matmul && e.probes.fp16.matmul.medianMs),
      correct: !!(e.probes && e.probes.fp16 && e.probes.fp16.matmul && e.probes.fp16.matmul.correctness),
    })) : null;
  }
  if (retrieval.json) {
    out.retrieval.models = benchModels(retrieval.json.models, ["model", "revision", "recallAt1", "recallAt3", "medianMs", "dim"]);
    const c = retrieval.json.corpus || {}; out.retrieval.corpus = { docs: numOrNull(c.docs), queries: numOrNull(c.queries) };
  }
  if (inference.json) out.inference.models = benchModels(inference.json.models, ["model", "revision", "tokensPerSecond", "promptTokens", "contextTokens", "decisionAccuracy", "medianMs"]);
  const missing = [];
  if (!out.gpu.environments) missing.push("gpu-stack-comparison.json");
  if (!out.retrieval.models) missing.push("retrieval.json");
  if (!out.inference.models) missing.push("inference.json");
  out.ownerDetails = ownerEvidence.collect(home);
  out.missing = missing;
  out.state = missing.length === 0 ? "available" : missing.length === 3 ? "missing" : "partial";
  return out;
}
function gpuUsage(timeout = 6000) {
  try {
    const raw = cp.execFileSync("nvidia-smi", ["--query-gpu=utilization.gpu,memory.used,memory.total", "--format=csv,noheader,nounits"], { encoding: "utf8", timeout, windowsHide: true }).trim().split(/\r?\n/)[0];
    const [u, used, total] = raw.split(",").map(x => Number(String(x).trim()));
    if (![u, used, total].every(Number.isFinite)) return { state: "unavailable" };
    return { state: "available", utilizationPct: u >= 0 && u <= 100 ? u : null, usedMiB: used, totalMiB: total };
  } catch (e) { return { state: "unavailable" } }
}
function testSummary(dir) {
  const base = path.join(dir, "qa-report");
  let best = null;
  try {
    for (const d of fs.readdirSync(base)) {
      const f = path.join(base, d, "report.json"), t = statTime(f);
      if (!t || (best && t <= best.t)) continue;
      if (Date.now() - t > 24 * 3600e3) continue;
      best = { t, f };
    }
  } catch (e) { return null }
  if (!best) return null;
  const text = readSmall(best.f);
  if (!text) return null;
  let j = null; try { j = JSON.parse(text) } catch (e) { return { state: "unreadable", at: new Date(best.t).toISOString() } }
  const s = j.summary || j.counts || {};
  return {
    state: "available", at: new Date(best.t).toISOString(),
    pass: Number.isFinite(s.pass) ? s.pass : null, fail: Number.isFinite(s.fail) ? s.fail : null,
    tests: Number.isFinite(s.tests) ? s.tests : null, files: Number.isFinite(s.files) ? s.files : null,
  };
}
function agentStatus(dir) {
  const text = readSmall(path.join(dir, "local-agent", "status.json"), 16 * 1024);
  if (!text) return null;
  try {
    const j = JSON.parse(text), now = Date.now(), at = Date.parse(j.updatedAt || "");
    if (!Number.isFinite(at) || now - at > 24 * 3600e3) return null;
    return {
      assignment: sanitize(j.assignment), latestTask: sanitize(j.latestTask),
      blockers: Array.isArray(j.blockers) ? j.blockers.slice(0, 5).map(sanitize) : [],
      test: j.test && typeof j.test === "object" ? { state: sanitize(j.test.state), pass: Number(j.test.pass) || null, fail: Number(j.test.fail) || null } : null,
      phase: sanitize(j.phase || ""),
      failures: Array.isArray(j.failures) ? j.failures.slice(0, 3).map(f => sanitize(typeof f === "string" ? f : (f && (f.title || f.name)) || "")) : [],
      updatedAt: new Date(at).toISOString(),
    };
  } catch (e) { return null }
}
/** CPU/RAM totals of processes whose command line names this worktree. Command lines are never returned. */
function processUsage(worktrees, timeout = 12000) {
  const rows = [];
  try {
    let raw = "";
    if (process.platform === "win32") {
      raw = cp.execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command",
        "Get-CimInstance Win32_Process | Where-Object { $_.Name -match '^(node|python|claude|code)(\\.exe)?$' } | ForEach-Object { $_.ProcessId.ToString() + '|' + [int64]$_.WorkingSetSize + '|' + ($_.CommandLine -replace '\\|',' ') }"],
        { encoding: "utf8", timeout, windowsHide: true, maxBuffer: 4 << 20 });
    } else {
      raw = cp.execFileSync("ps", ["-eo", "pid=,rss=,args="], { encoding: "utf8", timeout, windowsHide: true, maxBuffer: 4 << 20 });
    }
    for (const line of raw.split(/\r?\n/)) {
      if (!line.trim()) continue;
      if (process.platform === "win32") { const [pid, ws, cmd] = line.split("|"); rows.push({ pid: +pid, wsMB: Math.round((+ws || 0) / 1048576), cmd: cmd || "" }) }
      else { const m = line.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/); if (m) rows.push({ pid: +m[1], wsMB: Math.round(+m[2] / 1024), cmd: m[3] }) }
    }
  } catch (e) { return { state: "unavailable" } }
  const agents = {};
  for (const w of worktrees) {
    const needles = [w.dir.replace(/\\/g, "/").toLowerCase(), path.basename(w.dir).toLowerCase()];
    const hit = rows.filter(r => { const c = r.cmd.replace(/\\/g, "/").toLowerCase(); return needles.some(n => n && c.includes(n)) });
    agents[path.basename(w.dir)] = { processes: hit.length, ramMB: hit.reduce((a, r) => a + r.wsMB, 0) };
  }
  const load = (() => { try { return os.loadavg()[0] } catch (e) { return null } })();
  const cpuPct = (() => {
    if (process.platform !== "win32") return null;
    try {
      const v = cp.execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", "(Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter \"Name='_Total'\").PercentProcessorTime"], { encoding: "utf8", timeout, windowsHide: true }).trim();
      const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
    } catch (e) { return null }
  })();
  return { state: "available", agents, machineRamMB: Math.round(os.totalmem() / 1048576), freeRamMB: Math.round(os.freemem() / 1048576), load1: load, cpuPct, gpu: gpuUsage(timeout) };
}
let PRCACHE = { at: 0, map: {} };
/** One read-only call maps branches to open PRs; no URLs or logs beyond the pull-request list. */
function prMap() {
  const now = Date.now();
  if (now - PRCACHE.at < 5 * 60e3) return PRCACHE.map;
  const map = {};
  try {
    const raw = cp.execFileSync("gh", ["pr", "list", "--state", "open", "--limit", "100", "--json", "headRefName,number,title"], { encoding: "utf8", timeout: 10000, windowsHide: true, maxBuffer: 2 << 20 });
    for (const p of JSON.parse(raw)) map[p.headRefName] = { number: p.number, title: sanitize(p.title) };
  } catch (e) { }
  PRCACHE = { at: now, map };
  return map;
}
function record(w, procs, now = Date.now(), prs = {}) {
  const base = path.basename(w.dir), ws = A.workspace(w.dir);
  // A process started with a relative command line cannot be attributed from Windows' process list, so the monitor's
  // own worktree adds its real RSS: the number is a floor, not a guess about someone else's process.
  const self = (() => { try { return fs.realpathSync(w.dir).toLowerCase() === fs.realpathSync(process.cwd()).toLowerCase() } catch (e) { return false } })();
  const selfRSS = self ? Math.round(process.memoryUsage().rss / 1048576) : 0;
  const head = gitPath(w.dir, "HEAD");
  const last = (() => { try { return A.git(w.dir, ["log", "-1", "--format=%s%x1f%cI"]).trim().split("\x1f") } catch (e) { return [] } })();
  const dirty = (() => { try { return A.git(w.dir, ["status", "--porcelain=v1", "-z", "--no-renames"]).split("\0").filter(Boolean).slice(0, 60) } catch (e) { return [] } })();
  const tracked = dirty.map(r => path.join(w.dir, r.slice(3))).map(statTime);
  // The index and the .git directory are deliberately not activity clocks: every read-only `git status` refreshes both
  // (it writes a lock file into .git), so counting them would report a scan of thirty quiet worktrees as thirty active
  // sessions. A commit (HEAD), an operation in progress and an edited working file are work; a refreshed index is not.
  const OP_FILES = ["MERGE_HEAD", "rebase-merge", "rebase-apply", "CHERRY_PICK_HEAD"];
  const opPaths = OP_FILES.map(n => gitPath(w.dir, n)).filter(p => p && fs.existsSync(p));
  const activity = Math.max(statTime(head), ...tracked, ...opPaths.map(statTime));
  const ab = (() => { try { const x = A.git(w.dir, ["rev-list", "--left-right", "--count", "@{u}...HEAD"]).trim().split(/\s+/); return { behind: +x[0], ahead: +x[1] } } catch (e) { return null } })();
  const remote = (() => { try { return A.git(w.dir, ["rev-parse", "refs/remotes/origin/" + (w.branch || "")]).trim() } catch (e) { return null } })();
  const conflicts = ws.statusCounts ? (ws.statusCounts.UU || 0) + (ws.statusCounts.AA || 0) : 0;
  const operations = ["MERGE_HEAD", "rebase-merge", "rebase-apply", "CHERRY_PICK_HEAD"].filter(n => { const p = gitPath(w.dir, n); return !!p && fs.existsSync(p) });
  const status = agentStatus(w.dir);
  return {
    label: base, agent: w.agent, branch: w.branch, detached: !!w.detached, revision: w.head,
    state: ws.state, changes: ws.count == null ? null : ws.count, conflicts,
    operations, lastCommit: last[0] ? { subject: sanitize(last[0]), at: last[1] || null } : null,
    ahead: ab ? ab.ahead : null, behind: ab ? ab.behind : null,
    pushed: w.branch && remote && w.head ? remote === w.head : null,
    active: !!activity && now - activity < ACTIVE_MS,
    lastActivity: activity ? new Date(activity).toISOString() : null,
    assignment: status ? status.assignment : null, assignmentSource: status ? "local-agent/status.json" : "unrecorded",
    latestTask: status ? status.latestTask : (last[0] ? sanitize(last[0]) : null),
    blockers: status ? status.blockers : (conflicts ? [`${conflicts} conflicted file(s)`] : operations),
    phase: status ? status.phase : null, failures: status ? status.failures : [],
    test: testSummary(w.dir) || (status && status.test) || null,
    resources: procs && procs.agents ? { ...(procs.agents[base] || { processes: 0, ramMB: 0 }), processes: (procs.agents[base] ? procs.agents[base].processes : 0) + (self ? 1 : 0), ramMB: (procs.agents[base] ? procs.agents[base].ramMB : 0) + selfRSS, floor: true } : null,
    pullRequest: w.branch && prs[w.branch] ? prs[w.branch] : null,
  };
}
function snapshot({ root = process.cwd(), now = Date.now() } = {}) {
  const worktrees = discoverAll(root);
  const procs = processUsage(worktrees), prs = prMap();
  const all = worktrees.map(w => record(w, procs, now, prs));
  // Publish the development lanes (and anything active), not thirty stale detached QA checkouts.
  const lanes = all.filter(a => a.active || (a.branch && /^(freebuff|claude|chatgpt|artwork)\//.test(a.branch)));
  const agents = lanes.slice(0, 12), bench = benchmarks(now);
  return {
    schema: 2, kind: "monitor", observedAt: new Date(now).toISOString(),
    machine: { platform: process.platform, cores: os.cpus().length, ramMB: procs.machineRamMB, freeRamMB: procs.freeRamMB, load1: procs.load1, cpuPct: procs.cpuPct == null ? null : procs.cpuPct, gpu: procs.gpu || { state: "unavailable" } },
    sessions: { active: all.filter(a => a.active).length, total: all.length, reported: agents.length, omitted: all.length - agents.length, byAgent: all.reduce((m, a) => { m[a.agent] = (m[a.agent] || 0) + 1; return m }, {}) },
    agents, resourcesState: procs.state,
    benchmarks: bench, freshness: { observedAt: new Date(now).toISOString(), sources: { gpu: bench.gpu.state, retrieval: bench.retrieval.state, inference: bench.inference.state } },
  };
}
/** Published only when the facts changed, or after a heartbeat; observedAt alone never counts as a change. */
function signature(s) {
  return JSON.stringify({
    agents: s.agents.map(a => ({ ...a, lastActivity: undefined })), sessions: s.sessions,
    // a new benchmark file is a change; the report's own observedAt is not
    bench: s.benchmarks && { gpu: [s.benchmarks.gpu.state, s.benchmarks.gpu.at], retrieval: [s.benchmarks.retrieval.state, s.benchmarks.retrieval.at], inference: [s.benchmarks.inference.state, s.benchmarks.inference.at], ownerDetails:s.benchmarks.ownerDetails },
  });
}
function logLine(text) {
  try {
    fs.mkdirSync(OUT, { recursive: true });
    fs.appendFileSync(path.join(OUT, "monitor.log"), new Date().toISOString() + " " + sanitize(text) + "\n");
    const st = fs.statSync(path.join(OUT, "monitor.log"));
    if (st.size > 512 * 1024) { const keep = fs.readFileSync(path.join(OUT, "monitor.log"), "utf8").split(/\r?\n/).slice(-500); fs.writeFileSync(path.join(OUT, "monitor.log"), keep.join("\n")) }
  } catch (e) { }
}
function shouldPublish(prev, sig, now, intervalMs, heartbeatMs) {
  if (!prev || !prev.sentAt) return { publish: true, why: "first" };
  if (sig !== prev.sig) return { publish: true, why: "change" };
  if (now - prev.sentAt >= heartbeatMs) return { publish: true, why: "heartbeat" };
  return { publish: false, why: "quiet" };
}
function selfTest() {
  const assert = require("node:assert/strict");
  const w = parseWorktrees("worktree C:/x/Republic-Freebuff\nHEAD " + "a".repeat(40) + "\nbranch refs/heads/freebuff/tool\n\nworktree C:/x/Republic-Claude\nHEAD " + "b".repeat(40) + "\ndetached\n");
  assert.equal(w.length, 2); assert.equal(w[0].branch, "freebuff/tool"); assert.equal(w[1].detached, true);
  assert.equal(agentOf("freebuff/x"), "Freebuff"); assert.equal(agentOf("claude/qa"), "Claude"); assert.equal(agentOf("chatgpt/ui"), "ChatGPT"); assert.equal(agentOf(""), "detached");
  assert.equal(sanitize("edit D:\\\\Documents\\\\Republic\\\\x.js now"), "edit <path> now");
  assert.ok(!sanitize("C:/Users/someone/Projects/Republic/x").includes("someone"));
  const s1 = { agents: [{ label: "a", changes: 1, lastActivity: "t1" }], sessions: { active: 1 } }, s2 = { agents: [{ label: "a", changes: 2, lastActivity: "t2" }], sessions: { active: 1 } };
  assert.notEqual(signature(s1), signature(s2), "a changed file count is a change");
  assert.equal(signature({ ...s1, observedAt: "later" }), signature(s1), "a new timestamp alone is not");
  assert.deepEqual(shouldPublish(null, "x", 0, 300e3, 1800e3), { publish: true, why: "first" });
  assert.equal(shouldPublish({ sig: "x", sentAt: 1 }, "y", 2, 300e3, 1800e3).publish, true);
  assert.equal(shouldPublish({ sig: "x", sentAt: 1 }, "x", 2, 300e3, 1800e3).publish, false);
  assert.equal(shouldPublish({ sig: "x", sentAt: 1 }, "x", 1801e3, 300e3, 1800e3).why, "heartbeat");
  assert.equal(parseWorktrees("").length, 0);
  ownerEvidence.selfTest();
  console.log("Local agent monitor self-tests passed: discovery parsing, lanes, sanitization, change vs heartbeat.");
}
async function main() {
  const args = process.argv.slice(2);
  const flags = new Set(args.filter(a => !a.includes("=")));
  const opt = Object.fromEntries(args.filter(a => a.includes("=")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v] }));
  const allowed = ["--self-test", "--once", "--monitor", "--publish", "--status"];
  if ([...flags].some(f => !allowed.includes(f))) throw Error("Unknown option; no action taken");
  if (flags.has("--self-test")) { if (args.length !== 1) throw Error("Self-test must be run alone"); return selfTest() }
  const interval = Math.max(30, +(opt.interval || 300)) * 1000, heartbeat = Math.max(interval, +(opt.heartbeat || 1800) * 1000);
  let prev = null; try { prev = JSON.parse(fs.readFileSync(STATE, "utf8")) } catch (e) { }
  let sent = prev && prev.sentAt ? prev.sentAt : 0;
  if (flags.has("--status")) { const r = snapshot(); console.log(JSON.stringify(r, null, 1)); return }
  do {
    const r = snapshot(), sig = signature(r), now = Date.now();
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(LATEST, JSON.stringify(r, null, 2) + "\n");
    const decision = shouldPublish({ sig: prev && prev.sig, sentAt: sent }, sig, now, interval, heartbeat);
    if (flags.has("--publish") && decision.publish) {
      try {
        r.publishReason = decision.why;
        const commit = A.publish(r, ["latest.json", "monitor.json"]);
        sent = Date.now(); prev = { sig, sentAt: sent, commit };
        fs.writeFileSync(STATE, JSON.stringify(prev, null, 1) + "\n");
        console.log(`published ${decision.why} report ${commit}`);
        logLine(`published ${decision.why} ${commit}`);
      } catch (e) { console.error("publish failed; local report retained: " + sanitize(e.message)); logLine("publish failed: " + e.message) }
    } else { console.log(`snapshot: ${r.sessions.active}/${r.sessions.total} active; ${decision.why}`); logLine(`snapshot ${r.sessions.active}/${r.sessions.total}; ${decision.why}`) }
    if (flags.has("--once")) break;
    await A.delay(interval);
  } while (flags.has("--monitor"));
}
if (require.main === module) main().catch(e => { console.error("Local agent monitor: " + sanitize(e.message)); process.exitCode = 1 });
module.exports = { sanitize, agentOf, parseWorktrees, discover, discoverAll, record, snapshot, signature, shouldPublish, processUsage, testSummary, prMap, logLine, selfTest, freshness, benchmarks, gpuUsage, agentStatus, OUT, STATE };
