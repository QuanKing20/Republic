"use strict";
// CAREER-HOLDOUT-1219 strict, fail-closed budget and provenance gate.
// This is a separate gate for the immutable CAREER-PATH-1219 archive and new holdout evidence.
// It never edits raw evidence. Text hashes use LF normalization, matching the browser harnesses.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { execFileSync } = require("child_process");

const GATE_SCHEMA = "republic-career-holdout-strict-gate/1";
const PAID_KINDS = new Set(["mobilize-field", "ads-record"]);
const SCHEDULED_KINDS = new Set(["fundraise-campaign", "town-hall", "debate-prep", "endorsement-ask", "appearance"]);
const KNOWN_KINDS = new Set([...PAID_KINDS, ...SCHEDULED_KINDS]);
const TREE_ALGORITHM = "Sorted top-level src/*.js basenames (JavaScript default .sort()); each line is '<basename>:<sha256 hex of LF-normalized UTF-8 bytes>'; lines are joined with a single '\\n' (no trailing newline); the UTF-8 result is hashed with SHA-256. The entry hash is SHA-256 of LF-normalized index.html bytes.";

const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const lfBuf = b => Buffer.from(b.toString("utf8").replace(/\r\n/g, "\n"));
const shaBytes = b => crypto.createHash("sha256").update(b).digest("hex");
const shaFileLf = p => shaBytes(lfBuf(fs.readFileSync(p)));
const isNonNegInt = v => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const isNonEmptyString = v => typeof v === "string" && v.length > 0;

function result() {
  return { ok: true, errors: [], inventory: null, summary: null };
}
function fail(res, code, message, extra) {
  res.ok = false;
  res.errors.push({ code, message: String(message || code), ...(extra || {}) });
}
function validateRow(res, row, label, caps, policy, raw) {
  if (!row || typeof row !== "object" || Array.isArray(row)) { fail(res, "malformed_row", label + " is not an object"); return false; }
  let good = true;
  if (!isNonNegInt(row.q)) { fail(res, "bad_quarter_key", label + " q must be a nonnegative integer", { q: row.q }); good = false; }
  for (const k of ["maxScheduled", "maxPaidBuys", "scheduledUsed", "paidBuysUsed"]) {
    if (!isNonNegInt(row[k])) { fail(res, k === "scheduledUsed" || k === "paidBuysUsed" ? "invalid_usage" : "invalid_cap", label + "." + k + " must be a nonnegative integer", { field: k, value: row[k] }); good = false; }
  }
  if (row.maxScheduled !== caps.maxScheduled) { fail(res, "cap_mismatch", label + ".maxScheduled must equal declared " + caps.maxScheduled, { got: row.maxScheduled }); good = false; }
  if (row.maxPaidBuys !== caps.maxPaidBuys) { fail(res, "cap_mismatch", label + ".maxPaidBuys must equal declared " + caps.maxPaidBuys, { got: row.maxPaidBuys }); good = false; }
  if (policy != null && row.policy !== policy) { fail(res, "policy_mismatch", label + ".policy does not match run policy", { got: row.policy, expected: policy }); good = false; }
  if (!Array.isArray(row.did)) { fail(res, "malformed_did", label + ".did must be an array"); return false; }
  let paid = 0, scheduled = 0;
  for (const kind of row.did) {
    if (typeof kind !== "string" || !KNOWN_KINDS.has(kind)) { fail(res, "unknown_action", label + " has unknown action kind", { action: kind }); good = false; continue; }
    if (PAID_KINDS.has(kind)) paid++; else scheduled++;
  }
  if (isNonNegInt(row.scheduledUsed) && row.scheduledUsed !== scheduled) { fail(res, "usage_count_mismatch", label + " scheduledUsed does not equal scheduled actions in did", { used: row.scheduledUsed, derived: scheduled }); good = false; }
  if (isNonNegInt(row.paidBuysUsed) && row.paidBuysUsed !== paid) { fail(res, "usage_count_mismatch", label + " paidBuysUsed does not equal paid buys in did", { used: row.paidBuysUsed, derived: paid }); good = false; }
  if (isNonNegInt(row.scheduledUsed) && isNonNegInt(row.maxScheduled) && row.scheduledUsed > row.maxScheduled) { fail(res, "overbudget_scheduled", label + " exceeds scheduled slot budget", { used: row.scheduledUsed, cap: row.maxScheduled }); good = false; }
  if (isNonNegInt(row.paidBuysUsed) && isNonNegInt(row.maxPaidBuys) && row.paidBuysUsed > row.maxPaidBuys) { fail(res, "overbudget_paid", label + " exceeds paid buy budget", { used: row.paidBuysUsed, cap: row.maxPaidBuys }); good = false; }
  if (policy === "ordinary") {
    for (const kind of row.did) if (kind !== "fundraise-campaign") { fail(res, "ordinary_policy_violation", label + " ordinary policy used a non-fundraise action", { action: kind }); good = false; }
  }
  return good;
}

function deriveInventory(raw, res, startQ, finalQ) {
  const qmap = new Map();
  for (const q of raw.quarters || []) {
    if (!q || typeof q !== "object" || !isNonNegInt(q.q)) { fail(res, "bad_quarter_snapshot", "quarters contains a row with an invalid q"); continue; }
    if (qmap.has(q.q)) { fail(res, "duplicate_quarter_snapshot", "quarters contains duplicate q " + q.q); continue; }
    qmap.set(q.q, q);
  }
  const regs = Array.isArray(raw.registrations) ? raw.registrations : [];
  const acts = Array.isArray(raw.actions) ? raw.actions : [];
  const inv = new Set();
  for (let q = startQ; q < finalQ; q++) {
    let st = null;
    if (q === startQ) st = raw.initial;
    else { const entry = qmap.get(q); st = entry && entry.snapshot; }
    if (!st || typeof st !== "object") { fail(res, "missing_quarter_state", "no readable quarter state to derive active inventory at q " + q); continue; }
    const activeAtStart = st.inRace === true && !!st.campaign;
    const filedHere = regs.some(r => r && r.q === q && r.passed === true);
    const actedHere = acts.some(a => a && a.q === q && typeof a.campaignKind === "string" && a.campaignKind.length > 0);
    if (activeAtStart || filedHere || actedHere) inv.add(q);
  }
  return inv;
}

// Strict budget gate: nonnegative integer usage, unique quarter keys, active-quarter inventory
// independently derived from raw quarter state, registration and action traces, full action-kind
// reconciliation between budget rows, campaignActions and raw campaign control clicks, and fail-closed
// handling of missing, duplicate, unknown, underreported or overbudget data.
function validateBudget(raw, opts = {}) {
  const res = result();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) { fail(res, "malformed_record", "raw record is not an object"); return res; }
  if (!Array.isArray(raw.campaignBudgetByQuarter)) fail(res, "missing_budget_rows", "campaignBudgetByQuarter must be an array");
  if (!Array.isArray(raw.campaignActions)) fail(res, "missing_campaign_actions", "campaignActions must be an array");
  if (!Array.isArray(raw.quarters)) fail(res, "missing_quarters", "quarters must be an array");
  if (!Array.isArray(raw.actions)) fail(res, "missing_actions", "actions must be an array");
  if (!raw.initial || !isNonNegInt(raw.initial.q)) fail(res, "missing_initial", "initial.q must be a nonnegative integer");
  if (!raw.final || !isNonNegInt(raw.final.q)) fail(res, "missing_final", "final.q must be a nonnegative integer");
  if (res.errors.length) return res;
  const caps = {
    maxScheduled: opts.maxScheduled || 2,
    maxPaidBuys: opts.maxPaidBuys || (opts.maxPaid || (raw.policyBudgets && raw.policyBudgets.max_paid_buys_per_quarter) || 2)
  };
  if (opts.maxScheduled == null && raw.policyBudgets && raw.policyBudgets.max_campaign_slots_per_quarter != null) caps.maxScheduled = raw.policyBudgets.max_campaign_slots_per_quarter;
  if (!isNonNegInt(caps.maxScheduled) || !isNonNegInt(caps.maxPaidBuys)) { fail(res, "invalid_declared_caps", "declared caps must be nonnegative integers"); return res; }
  const startQ = raw.initial.q, finalQ = raw.final.q;
  if (finalQ < startQ) { fail(res, "bad_quarter_range", "final.q is before initial.q"); return res; }
  const inventory = deriveInventory(raw, res, startQ, finalQ);
  const invSorted = Array.from(inventory).sort((a, b) => a - b);
  if (!invSorted.length) fail(res, "empty_inventory", "active campaign-quarter inventory is empty");

  const rows = raw.campaignBudgetByQuarter, rowByQ = new Map();
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i], label = "campaignBudgetByQuarter[" + i + "]";
    if (!row || typeof row !== "object" || Array.isArray(row)) { fail(res, "malformed_row", label + " is not an object"); continue; }
    if (isNonNegInt(row.q)) {
      if (rowByQ.has(row.q)) fail(res, "duplicate_quarter_key", "duplicate budget row for q " + row.q, { q: row.q });
      else rowByQ.set(row.q, row);
    }
  }
  for (const row of rows) validateRow(res, row, "campaignBudgetByQuarter q=" + (row && row.q), caps, raw.policy, raw);

  // Inventory reconciliation: each active quarter must have one row; no row may sit outside inventory.
  for (const q of invSorted) if (!rowByQ.has(q)) fail(res, "missing_active_row", "no budget row for active campaign quarter q " + q, { q });
  for (const q of rowByQ.keys()) if (!inventory.has(q)) fail(res, "unexpected_budget_row", "budget row exists for inactive/unknown quarter q " + q, { q });

  // Cross-reconcile budget rows with campaignActions and raw control-click trace.
  const caByQ = new Map();
  for (let i = 0; i < raw.campaignActions.length; i++) {
    const c = raw.campaignActions[i], label = "campaignActions[" + i + "]";
    if (!c || typeof c !== "object" || Array.isArray(c)) { fail(res, "malformed_campaign_action", label + " is not an object"); continue; }
    if (!isNonNegInt(c.q)) { fail(res, "bad_quarter_key", label + " q must be a nonnegative integer", { q: c.q }); continue; }
    if (caByQ.has(c.q)) fail(res, "duplicate_campaign_action_row", "duplicate campaignActions row for q " + c.q, { q: c.q });
    else caByQ.set(c.q, c);
    if (!Array.isArray(c.did)) { fail(res, "malformed_did", label + ".did must be an array"); continue; }
    let paid = 0, sched = 0;
    for (const kind of c.did) {
      if (typeof kind !== "string" || !KNOWN_KINDS.has(kind)) { fail(res, "unknown_action", label + " has unknown action kind", { action: kind }); continue; }
      if (PAID_KINDS.has(kind)) paid++; else sched++;
    }
    if (!isNonNegInt(c.scheduledUsed)) fail(res, "invalid_usage", label + ".scheduledUsed must be a nonnegative integer", { value: c.scheduledUsed });
    if (!isNonNegInt(c.paidBuysUsed)) fail(res, "invalid_usage", label + ".paidBuysUsed must be a nonnegative integer", { value: c.paidBuysUsed });
    if (isNonNegInt(c.scheduledUsed) && c.scheduledUsed !== sched) fail(res, "usage_count_mismatch", label + " scheduledUsed does not equal scheduled actions in did", { used: c.scheduledUsed, derived: sched });
    if (isNonNegInt(c.paidBuysUsed) && c.paidBuysUsed !== paid) fail(res, "usage_count_mismatch", label + " paidBuysUsed does not equal paid buys in did", { used: c.paidBuysUsed, derived: paid });
  }
  for (const [q, row] of rowByQ) {
    const did = Array.isArray(row.did) ? row.did : [];
    const nonempty = did.length > 0;
    const c = caByQ.get(q);
    if (nonempty && !c) fail(res, "missing_campaign_action_row", "budget row q " + q + " has actions but no campaignActions row", { q });
    if (!nonempty && c) fail(res, "unexpected_campaign_action_row", "zero-action budget row q " + q + " must not have a campaignActions row", { q });
    if (nonempty && c) {
      if (JSON.stringify(c.did) !== JSON.stringify(row.did)) fail(res, "campaign_action_did_mismatch", "campaignActions did differs from budget row at q " + q, { q });
      if (c.scheduledUsed !== row.scheduledUsed || c.paidBuysUsed !== row.paidBuysUsed) fail(res, "campaign_action_usage_mismatch", "campaignActions usage differs from budget row at q " + q, { q });
    }
  }
  for (const q of caByQ.keys()) {
    const row = rowByQ.get(q);
    if (!row) fail(res, "unexpected_campaign_action_row", "campaignActions row has no budget row at q " + q, { q });
    else if (!Array.isArray(row.did) || row.did.length === 0) fail(res, "unexpected_campaign_action_row", "campaignActions row exists for empty budget row at q " + q, { q });
  }
  // Raw campaign control-click trace must match did exactly per active quarter (multiset).
  const traceByQ = new Map();
  for (let i = 0; i < raw.actions.length; i++) {
    const a = raw.actions[i];
    if (!a || typeof a !== "object" || a.campaignKind == null) continue;
    if (typeof a.campaignKind !== "string" || !KNOWN_KINDS.has(a.campaignKind)) { fail(res, "unknown_action", "actions[" + i + "] has unknown campaignKind", { action: a.campaignKind }); continue; }
    if (!isNonNegInt(a.q)) { fail(res, "bad_quarter_key", "actions[" + i + "] has invalid q"); continue; }
    if (!inventory.has(a.q)) fail(res, "campaign_action_outside_inventory", "campaign action control occurred outside active inventory q " + a.q, { q: a.q });
    if (!traceByQ.has(a.q)) traceByQ.set(a.q, []);
    traceByQ.get(a.q).push(a.campaignKind);
  }
  for (const q of invSorted) {
    const row = rowByQ.get(q);
    if (!row || !Array.isArray(row.did)) continue;
    const trace = (traceByQ.get(q) || []).slice().sort();
    const did = row.did.slice().sort();
    if (JSON.stringify(trace) !== JSON.stringify(did)) fail(res, "action_trace_mismatch", "raw campaign control trace does not match budget did at q " + q, { q, trace, did });
  }
  for (const q of traceByQ.keys()) if (!rowByQ.has(q)) fail(res, "missing_active_row", "campaign control trace exists without budget row at q " + q, { q });

  const totals = { rows: rows.length, inventory_quarters: invSorted.length, scheduled_used: 0, paid_buys_used: 0, did_total: 0, zero_action_rows: [] };
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    if (isNonNegInt(row.scheduledUsed)) totals.scheduled_used += row.scheduledUsed;
    if (isNonNegInt(row.paidBuysUsed)) totals.paid_buys_used += row.paidBuysUsed;
    if (Array.isArray(row.did)) {
      totals.did_total += row.did.length;
      if (row.did.length === 0 && isNonNegInt(row.q)) totals.zero_action_rows.push(row.q);
    }
  }
  res.inventory = invSorted;
  res.summary = { policy: raw.policy || null, caps, ...totals, campaign_action_rows: raw.campaignActions.length, action_trace_campaign_clicks: Array.from(traceByQ.values()).reduce((a, x) => a + x.length, 0) };
  return res;
}

const gitCache = new Map();
function git(root, args) {
  const key = root + "\0" + args.join("\0");
  if (gitCache.has(key)) return gitCache.get(key);
  const out = execFileSync("git", ["-C", root, ...args], { encoding: "buffer", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
  gitCache.set(key, out);
  return out;
}
// Shallow CI checkouts may contain only the PR head commit. Materialize the pinned base commit
// (depth 1, no tags) before reading its bytes; if it still cannot be read, provenance fails closed.
const fetchTried = new Set();
function hasCommit(root, sha) {
  try { execFileSync("git", ["-C", root, "cat-file", "-e", sha + "^{commit}"], { stdio: "ignore" }); return true; }
  catch (e) { return false; }
}
function ensurePinnedCommit(root, sha) {
  if (hasCommit(root, sha)) return true;
  const key = root + "\0" + sha;
  if (fetchTried.has(key)) return false;
  fetchTried.add(key);
  const known = {
    "0cddf1f3668faed4cb400635870d2a4b8f502d06": ["refs/pull/392/head", "refs/heads/freebuff/career-filing-fix-1219"],
    "829f83b3be253708d89f4522ff82581506f85eea": ["refs/pull/403/head", "refs/heads/freebuff/career-path-lab-1219"]
  };
  const refs = [...(known[sha] || []), sha];
  for (const ref of refs) {
    try {
      execFileSync("git", ["-C", root, "fetch", "--quiet", "--depth=1", "--no-tags", "origin", ref], { stdio: "ignore", timeout: 120000 });
    } catch (e) { }
    if (hasCommit(root, sha)) return true;
  }
  return false;
}

// Bind entry, source tree and harness hashes to actual bytes at the pinned base commit.
// The tree hash algorithm is the exact algorithm used by the browser harness and documented in TREE_ALGORITHM.
function validateProvenance(raw, opts = {}) {
  const res = result();
  const root = path.resolve(opts.root || path.resolve(__dirname, "..", "..", ".."));
  if (!raw || typeof raw !== "object") { fail(res, "malformed_record", "raw record is not an object"); return res; }
  const art = raw.artifact, harness = raw.harness;
  if (!art || typeof art !== "object") { fail(res, "missing_artifact", "raw.artifact is missing"); return res; }
  if (!harness || typeof harness !== "object") { fail(res, "missing_harness", "raw.harness is missing"); return res; }
  const expectedBase = opts.expectedBase || art.baseCommit;
  if (!isNonEmptyString(expectedBase)) { fail(res, "missing_pinned_base", "no pinned base commit is available"); return res; }
  if (art.baseCommit !== expectedBase) fail(res, "base_mismatch", "artifact baseCommit does not match pinned base", { got: art.baseCommit, expected: expectedBase });
  if (!ensurePinnedCommit(root, expectedBase)) { fail(res, "pinned_base_unavailable", "cannot materialize pinned base commit " + expectedBase); return res; }
  // Entry bytes at pinned base.
  let entryBuf;
  try { entryBuf = git(root, ["show", expectedBase + ":index.html"]); }
  catch (e) { fail(res, "pinned_base_unavailable", "cannot read index.html at pinned base " + expectedBase); return res; }
  const entryLf = shaBytes(lfBuf(entryBuf));
  if (art.entrySha256 !== entryLf) fail(res, "entry_mismatch", "artifact entrySha256 does not match LF-normalized index.html at pinned base", { got: art.entrySha256, expected: entryLf });
  // Source tree at pinned base.
  let srcNamesRaw;
  try { srcNamesRaw = git(root, ["ls-tree", "--name-only", expectedBase, "src/"]).toString("utf8"); }
  catch (e) { fail(res, "pinned_base_unavailable", "cannot list src/ at pinned base " + expectedBase); return res; }
  const names = srcNamesRaw.split(/\r?\n/).map(x => x.trim()).filter(Boolean).filter(x => x.endsWith(".js")).map(x => path.basename(x)).sort();
  if (!names.length) { fail(res, "pinned_source_empty", "no top-level src/*.js files at pinned base"); return res; }
  const pinnedFiles = names.map(f => {
    const b = git(root, ["show", expectedBase + ":src/" + f]);
    return { f: "src/" + f, rawSha256: shaBytes(b), lfSha256: shaBytes(lfBuf(b)), lf: lfBuf(b) };
  });
  const treeLf = sha(pinnedFiles.map(x => path.basename(x.f) + ":" + x.lfSha256).join("\n"));
  const treeRaw = sha(pinnedFiles.map(x => path.basename(x.f) + ":" + x.rawSha256).join("\n"));
  if (art.srcJsFiles !== pinnedFiles.length) fail(res, "source_file_count_mismatch", "artifact srcJsFiles does not match pinned base source count", { got: art.srcJsFiles, expected: pinnedFiles.length });
  if (art.srcTreeSha256 !== treeLf) fail(res, "source_tree_mismatch", "artifact srcTreeSha256 does not match LF-normalized source tree at pinned base", { got: art.srcTreeSha256, expected: treeLf });
  // Raw (non-normalized) hashes are informational only: a CRLF checkout has different raw bytes
  // from the git blob. LF-normalized hashes are the cross-platform identity bound to pinned bytes.
  if (!Array.isArray(art.srcFiles)) fail(res, "source_file_list_missing", "artifact.srcFiles is missing");
  else {
    const gotByName = new Map(art.srcFiles.map(x => [x && x.f, x]));
    for (const pf of pinnedFiles) {
      const g = gotByName.get(pf.f);
      if (!g) { fail(res, "source_file_missing", "artifact.srcFiles is missing " + pf.f, { file: pf.f }); continue; }
      if (g.lfSha256 !== pf.lfSha256) fail(res, "source_file_mismatch", pf.f + " LF hash does not match pinned base bytes", { file: pf.f, got: g.lfSha256, expected: pf.lfSha256 });
    }
    if (gotByName.size !== pinnedFiles.length) fail(res, "source_file_list_mismatch", "artifact.srcFiles has an unexpected number of files", { got: gotByName.size, expected: pinnedFiles.length });
  }
  for (const [field, file] of [["careerJsSha256", "src/career.js"], ["simJsSha256", "src/sim.js"], ["candidacyJsSha256", "src/candidacy.js"], ["contestJsSha256", "src/contest.js"], ["hqJsSha256", "src/hq.js"]]) {
    if (art[field] == null) continue;
    const pf = pinnedFiles.find(x => x.f === file);
    if (!pf || art[field] !== pf.lfSha256) fail(res, "source_file_mismatch", "artifact." + field + " does not match pinned base " + file, { got: art[field], expected: pf && pf.lfSha256 });
  }
  // Harness and intel bytes must match actual files.
  const harnessRel = opts.harnessPath || harness.path;
  const harnessAbs = path.resolve(root, harnessRel || "");
  let harnessSha = null;
  if (!harnessRel || !fs.existsSync(harnessAbs)) fail(res, "harness_missing", "harness file is missing", { path: harnessRel });
  else {
    harnessSha = shaFileLf(harnessAbs);
    if (harness.sha256 !== harnessSha) fail(res, "harness_mismatch", "raw harness sha256 does not match actual harness bytes", { got: harness.sha256, expected: harnessSha });
    if (opts.expectedHarnessSha && harnessSha !== opts.expectedHarnessSha) fail(res, "harness_mismatch", "actual harness bytes do not match expected pinned harness hash", { got: harnessSha, expected: opts.expectedHarnessSha });
  }
  let intelSha = null;
  if (harness.intelPath) {
    const ia = path.resolve(root, harness.intelPath);
    if (!fs.existsSync(ia)) fail(res, "intel_missing", "intel file is missing", { path: harness.intelPath });
    else {
      intelSha = shaFileLf(ia);
      if (harness.intelSha256 !== intelSha) fail(res, "intel_mismatch", "raw harness intelSha256 does not match actual intel bytes", { got: harness.intelSha256, expected: intelSha });
    }
  }
  // Worktree source must not have drifted from pinned base bytes.
  let worktreeEntrySha = null, worktreeTreeSha = null;
  if (opts.checkWorktree !== false) {
    const ip = path.join(root, "index.html");
    if (fs.existsSync(ip)) {
      worktreeEntrySha = shaFileLf(ip);
      if (worktreeEntrySha !== entryLf) fail(res, "worktree_entry_drift", "worktree index.html bytes differ from pinned base");
    }
    const sd = path.join(root, "src");
    if (fs.existsSync(sd)) {
      const wf = fs.readdirSync(sd).filter(f => f.endsWith(".js")).sort().map(f => ({ f, lfSha256: shaFileLf(path.join(sd, f)) }));
      worktreeTreeSha = sha(wf.map(x => x.f + ":" + x.lfSha256).join("\n"));
      if (worktreeTreeSha !== treeLf) fail(res, "worktree_source_drift", "worktree src/*.js bytes differ from pinned base");
    }
  }
  res.summary = {
    base: expectedBase, tree_algorithm: TREE_ALGORITHM,
    entry_sha256: entryLf, src_tree_sha256: treeLf, src_tree_raw_sha256: treeRaw,
    src_js_files: pinnedFiles.length, harness_path: harnessRel || null, harness_sha256: harnessSha, intel_sha256: intelSha,
    worktree_entry_sha256: worktreeEntrySha, worktree_src_tree_sha256: worktreeTreeSha
  };
  return res;
}

module.exports = { GATE_SCHEMA, PAID_KINDS, SCHEDULED_KINDS, KNOWN_KINDS, TREE_ALGORITHM, validateBudget, validateProvenance, ensurePinnedCommit, shaFileLf, lfBuf, sha };
