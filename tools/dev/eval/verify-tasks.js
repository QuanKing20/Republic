#!/usr/bin/env node
"use strict";
// Re-derive the independent task set's file lists without downloading the repository.
//   node tools/dev/eval/verify-tasks.js                 auto: git when the objects exist, else the committed record
//   node tools/dev/eval/verify-tasks.js --git           require every historical commit in this checkout
//   node tools/dev/eval/verify-tasks.js --record        verify the committed record only (shallow checkouts)
//   node tools/dev/eval/verify-tasks.js --api           read each commit from the GitHub API (GITHUB_TOKEN / GH_TOKEN)
//   node tools/dev/eval/verify-tasks.js --all           record + api (used by CI), or git + api in a full clone
//   node tools/dev/eval/verify-tasks.js --refresh       rewrite provenance.json from git (full clone only)
// The API path is 24 requests for commit metadata; it never clones or fetches the repository.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const { load, verify, missingObjects } = require("./provenance");
const ROOT = path.resolve(__dirname, "../../..");
const args = process.argv.slice(2), has = n => args.includes(n);
const option = n => { const a = args.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : undefined; };

async function api(root, repo, token, cases) {
  if (!token) throw Error("The API check needs GITHUB_TOKEN or GH_TOKEN");
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) throw Error("Use --repo=owner/name or GITHUB_REPOSITORY");
  const bad = [];
  for (const c of cases) {
    const url = `https://api.github.com/repos/${repo}/commits/${c.sha}`;
    let body = null, last = "";
    for (let attempt = 0; attempt < 2 && !body; attempt++) {
      if (attempt) await new Promise(r => setTimeout(r, 1000));
      const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 10000);
      try {
        const res = await fetch(url, { headers: { accept: "application/vnd.github+json", authorization: "Bearer " + token, "user-agent": "federalis-toolkit-evidence" }, signal: ac.signal });
        if (res.ok) body = await res.json();
        else { last = "HTTP " + res.status; if (![403, 429, 500, 502, 503].includes(res.status)) break; }
      } catch (e) { last = e.name === "AbortError" ? "timeout" : e.message; }
      finally { clearTimeout(timer); }
    }
    if (!body) { bad.push({ id: c.id, sha: c.sha, why: last, skipped: true }); continue; }
    if (body.sha !== c.sha) { bad.push({ id: c.id, sha: c.sha, why: "API returned " + body.sha }); continue; }
    const files = (body.files || []).map(f => f.filename).sort();
    if (files.join("\n") !== [...c.changed].sort().join("\n")) bad.push({ id: c.id, sha: c.sha, onlyInRecord: c.changed.filter(f => !files.includes(f)), onlyInApi: files.filter(f => !c.changed.includes(f)) });
  }
  return bad;
}

(async () => {
  if (has("--refresh")) {
    // Read the task set alone: a record is refreshed because it is stale, so it must not be validated first.
    const set = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/dev/eval/tasks.json"), "utf8"));
    const missing = missingObjects(ROOT, set.cases.map(c => c.sha));
    if (missing.length) throw Error("A full clone is needed to refresh the record; missing " + missing.join(", "));
    const record = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/dev/eval/provenance.json"), "utf8"));
    record.cases = set.cases.map(c => ({ id: c.id, sha: c.sha, changed: cp.execFileSync("git", ["show", "--name-only", "--format=", c.sha], { cwd: ROOT, encoding: "utf8" }).split(/\r?\n/).filter(Boolean).sort() }));
    record.recordedAt = new Date().toISOString();
    const { digestOf } = require("./provenance");
    record.digest = digestOf(record.cases);
    fs.writeFileSync(path.join(ROOT, "tools/dev/eval/provenance.json"), JSON.stringify(record, null, 1) + "\n");
    console.log("refreshed " + record.cases.length + " cases, digest " + record.digest.slice(0, 16));
    return;
  }
  const { cases } = load(ROOT);
  const modes = [];
  if (has("--git") || has("--record")) modes.push(has("--git") ? "git" : "record");
  else if (has("--all")) modes.push(missingObjects(ROOT, cases.map(c => c.sha)).length ? "record" : "git");
  else modes.push("auto");
  if (has("--api") || has("--all")) modes.push("api");
  let failed = 0;
  for (const mode of modes) {
    if (mode === "api") {
      const repo = option("repo") || process.env.GITHUB_REPOSITORY || "";
      const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
      const bad = await api(ROOT, repo, token, cases);
      const real = bad.filter(x => !x.skipped), skipped = bad.filter(x => x.skipped);
      console.log(`api: ${cases.length - bad.length}/${cases.length} commits match the record${skipped.length ? `, ${skipped.length} could not be read (${skipped[0].why})` : ""}`);
      for (const x of real.slice(0, 5)) console.log("  mismatch", JSON.stringify(x));
      if (real.length) failed++;
      else if (skipped.length) console.log("  api check incomplete; the record check still applies");
      continue;
    }
    const r = verify(ROOT, { mode });
    console.log(`${mode}: ${r.ok ? "ok" : "FAIL"} (checked as ${r.mode}) ${r.cases} cases, ${r.mismatches.length} mismatch(es)${r.shallow ? ", history objects missing in this checkout" : ""}`);
    for (const m of r.mismatches.slice(0, 5)) console.log("  mismatch", JSON.stringify(m));
    if (!r.ok) failed++;
  }
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error("evidence check failed: " + e.message); process.exit(2); });
