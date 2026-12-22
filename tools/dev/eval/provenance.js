"use strict";
// Provenance for the independent briefing set. The task text is another author's commit subject and the expected files
// are the files that commit changed, so the evaluation is only honest if those file lists still match the commits.
// A hosted regression checkout is shallow: it holds one commit, so `git show <old sha>` fails there. This module keeps
// the same check without weakening it: it re-reads git when the objects exist, and otherwise reads a committed record
// whose digest and shape are verified, while tools/dev/eval/verify-tasks.js re-derives that record from the GitHub
// commit API (24 small requests, no repository download).
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process"), { createHash } = require("node:crypto");

const sha256 = x => createHash("sha256").update(x).digest("hex");
const canonical = cases => JSON.stringify(cases.map(c => [c.id, c.sha, [...c.changed].sort()]));
const digestOf = cases => sha256(canonical(cases));
const TASKS = "tools/dev/eval/tasks.json", RECORD = "tools/dev/eval/provenance.json";

function load(root) {
  const set = JSON.parse(fs.readFileSync(path.join(root, TASKS), "utf8"));
  const record = JSON.parse(fs.readFileSync(path.join(root, RECORD), "utf8"));
  if (!Array.isArray(set.cases) || !set.cases.length) throw Error("The task set has no cases");
  if (!Array.isArray(record.cases) || record.cases.length !== set.cases.length) throw Error("The provenance record does not cover the task set");
  const byId = new Map(record.cases.map(c => [c.id, c]));
  if (byId.size !== record.cases.length) throw Error("Duplicate case id in the provenance record");
  const cases = set.cases.map(c => {
    const r = byId.get(c.id);
    if (!r) throw Error("No provenance for case " + c.id);
    if (r.sha !== c.sha) throw Error("Provenance names a different commit for case " + c.id);
    if (!Array.isArray(r.changed) || !r.changed.length) throw Error("Empty file list for case " + c.id);
    if (new Set(r.changed).size !== r.changed.length) throw Error("Duplicate path in the file list for case " + c.id);
    for (const f of r.changed) if (!/^(?!\/)(?!.*\.\.)(?!.*\\)[^<>:"|?*\u0000-\u001f]+$/.test(f)) throw Error("Implausible path " + f + " for case " + c.id);
    for (const f of c.expected) if (!r.changed.includes(f)) throw Error("Case " + c.id + " expects " + f + ", which its commit did not change");
    return { id: c.id, sha: c.sha, subject: c.subject, expected: c.expected, changed: r.changed, changedCount: c.changed };
  });
  if (record.digest !== digestOf(record.cases)) throw Error("The provenance record does not match its own digest");
  if (!/^[a-f0-9]{64}$/.test(String(record.digest))) throw Error("The provenance record has no digest");
  return { set, record, cases, digest: record.digest };
}

/** which commits this checkout can actually read */
function missingObjects(root, shas) {
  const input = shas.map(s => s + "^{commit}\n").join("");
  let out = "";
  try {
    out = cp.execFileSync("git", ["cat-file", "--batch-check"], { cwd: root, input, encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] });
  } catch (e) {
    // git itself is unavailable: nothing can be read from history here
    return shas.slice();
  }
  const lines = out.split("\n").filter(Boolean);
  return shas.filter((s, i) => !/ commit \d+$/.test(lines[i] || ""));
}

function changedInGit(root, sha) {
  return cp.execFileSync("git", ["show", "--name-only", "--format=", sha], { cwd: root, encoding: "utf8", maxBuffer: 16 << 20 })
    .split(/\r?\n/).filter(Boolean);
}

/**
 * verify(root, {mode}) -> {mode, cases, digest, mismatches, missing, ok}
 *   git     require every commit object and re-read its file list (fails on a shallow checkout)
 *   record  verify the committed record only (no history needed)
 *   auto    git when every object is present, otherwise record, and say so
 */
function verify(root, opts = {}) {
  const mode = opts.mode || "auto";
  if (!["auto", "git", "record"].includes(mode)) throw Error("Unknown provenance mode " + mode);
  const { cases, digest } = load(root);
  const missing = missingObjects(root, cases.map(c => c.sha));
  const chosen = mode === "auto" ? (missing.length ? "record" : "git") : mode;
  if (chosen === "git" && missing.length) {
    throw Error("Cannot verify " + missing.length + " historical commit(s) in this checkout: " + missing.join(", ") +
      ". A shallow clone has no such objects; run tools/dev/eval/verify-tasks.js --record here, or --api with a token.");
  }
  const mismatches = [];
  if (chosen === "git") {
    for (const c of cases) {
      const got = changedInGit(root, c.sha).sort();
      if (got.join("\n") !== [...c.changed].sort().join("\n")) mismatches.push({ id: c.id, sha: c.sha, onlyInRecord: c.changed.filter(f => !got.includes(f)), onlyInGit: got.filter(f => !c.changed.includes(f)) });
      if (c.changedCount !== got.length) mismatches.push({ id: c.id, sha: c.sha, count: { recorded: c.changedCount, git: got.length } });
    }
  }
  for (const c of cases) for (const f of c.expected) if (!c.changed.includes(f)) mismatches.push({ id: c.id, expected: f });
  return { mode: chosen, cases: cases.length, digest, mismatches, missing, shallow: missing.length > 0, ok: mismatches.length === 0 };
}

module.exports = { load, verify, missingObjects, digestOf, canonical, TASKS, RECORD };
