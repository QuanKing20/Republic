"use strict";
// Review batch 019 (claude-qa lane, issue #65): tools/qa/advance-local.js, 33 function tasks (the one-launch local sequence: preflight, reference art, art-memory handoff, procedural art, visual QA, experience, the optional memory career, and the opt-in public status).
// The file drives ComfyUI, Ollama and a GPU on the owner's machine, so it cannot be executed here; it was read in full and its two machine-independent parts are now executed by tests.
// Findings: (1) IMPROVEMENT, repaired: the public-status summary (the privacy rule: only names, states, times and counts may leave the machine) was built inline inside the git publishing code and had no test; it is now
// statusSummary(report, reader), and tests/advance-local.test.js fails if an error string, a path or a model note is added to it. activeQA (the guard that keeps two GPU jobs from overlapping) is now tested for no record, a live pid,
// a non-integer pid, an exited pid and a corrupt record (which stops the launch). (2) IMPROVEMENT, open: a stale Republic-Advance.lock (the process was killed) stops the next launch with the raw EEXIST text; it should say what the lock is.
// Usage: node qa-review/build-batch-019.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch019."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tools/qa/advance-local.js";
const BY = {
  pause: "promise that resolves after ms milliseconds; used between polls.",
  run: "runs one repository tool as a child process in the repository root with the owner's home in the environment, output shown, no shell; a failed start or a non-zero exit throws 'Stage command failed' with the script or interpreter name only, so the sequence stops at the failed stage.",
  read: "reads and parses a JSON file; a missing or corrupt file throws, which every caller treats as a stop or as 'not recorded' (never as success).",
  api: "one request to a local service (GET, or POST with a JSON body) with a 20-second bound; a non-2xx answer throws with the status only; an empty body is {}.",
  activeQA: "true when the local gameplay worker's record names a live process (a pid that is an integer; EPERM means alive but not ours); no record or a non-integer pid is false; a corrupt record throws, so the launch stops. Now tested (tests/advance-local.test.js).",
  idle: "the preflight: refuses to start while a gameplay worker is active, an artwork batch lock exists, ComfyUI has running or pending work, Ollama has a model loaded, or free memory is under 700 MB. Each refusal is an error that stops the sequence before any GPU job; nothing is killed.",
  waitModelUnload: "waits up to 90 seconds (45 polls, 2 s) for Ollama to hold no model, otherwise throws so no competing job starts.",
  waitReference: "resumes or completes the reference edit without ever resubmitting: complete returns; anything but queued with a prompt id is an uncertain receipt and throws; polls ComfyUI history for up to 45 minutes; an error status throws and keeps the original asset; completion requires output images in Republic/Refined01 and then writes the receipt as complete; a job missing from queue and history four polls in a row throws (no duplicate submission); still pending at the end throws 'resume rather than resubmit'.",
  pythonArgs: "finds the existing Python runtime (py -3 or python on Windows, python3 or python elsewhere) by running --version; none throws; it installs nothing.",
  publishStatus: "the opt-in public status: an isolated temporary repository, an ls-remote of the report ref (exit status 2 means the ref does not exist yet), a one-commit-depth fetch when it does, the summary written as latest.json, hooks disabled, a commit-tree with the old head as parent, and a non-forced push of that commit to refs/heads/qa-infrastructure-reports; every git failure throws 'Status publication failed at <command>' without output; the temporary directory is always removed. Its summary is now built by statusSummary, which is tested.",
  statusSummary: "NEW this batch (extracted from publishStatus): the sanitized summary: schema, revision, times, state, each stage's name, state and times only, the counts of reviewed and errored visual reviews for this revision, and the number of new experience records and retrieved notes. Error strings, paths and model text are never copied.",
  main: "the sequence: requires --all, requires an explicit exact revision and a clean runtime, creates the exclusive lock, then runs each stage in order (preflight, reference art, art memory handoff, procedural art, game and artwork visual QA, private experience, and with --play one memory-driven career), records every stage's state and time in advance-local-status.json, marks the run failed on the first error and always writes the report, publishes status only with --publish-public-status, closes and removes the lock.",
  save: "writes the full local report (stages with their error text) to the owner's local status file; this file is never published.",
  stage: "runs one named stage: records it as running, then complete or failed (with the first 300 characters of the error), always with an end time, and saves the report each time.",
  node: "runs one of the sibling tools with the same Node binary.",
};
const ANON = [
  [/^r=>setTimeout\(r,ms\)$/, "timer resolver for pause."],
  [/^o=>o\.type==="output"/, "keeps only the real output images saved in Republic/Refined01 (the reference edit's folder; backslashes are normalised), so a preview or another folder never counts as completion."],
  [/^n=>n\.images\|\|\[\]$/, "the images of one output node, or none."],
  [/^v=>v\[1\]===x\.promptId$/, "whether a queue entry is the reference prompt."],
  [/^\(a,allowMissing=false\)=>/, "runs git in the temporary repository with prompts disabled, a 90-second bound and a 1 MiB output bound; status 2 returns null when allowed (a missing remote ref); any other failure throws the command name only."],
  [/^s=>\(\{name:s\.name,state:s\.state/, "projects a stage to its name, state and times only (no error text); tested."],
  [/^x=>x\.status==="reviewed"$/, "counts reviewed visual reviews."],
  [/^x=>x\.status==="error"$/, "counts errored visual reviews."],
  [/^x=>x\.revision===report\.revision$/, "keeps the reviews of this exact revision."],
  [/^s=>s\.name==="private-experience"&&s\.state==="complete"$/, "the experience counts are included only when that stage completed."],
  [/^a=>a\.startsWith\("--expect-revision="\)$/, "finds the exact-revision argument."],
  [/^async\(\)=>\{node\("local-reference-edit\.js"/, "stage body: submits the reference edit once, then waits for it by receipt (never a second submission)."],
  [/^async\(\)=>\{constq=awaitapi\(COMFY\+"\/queue"\);if\(q\.queue_running/, "stage body: requires an idle ComfyUI queue, asks it to unload models and free memory, and pauses three seconds before the next GPU job."],
  [/^\(\)=>node\("procedural-art\.js"/, "stage body: the procedural art tool for Ohio."],
  [/^async\(\)=>\{awaitidle\(\);node\("local-visual-review\.js","--game"/, "stage body: preflight, the game visual review with capture, then waits for the model to unload."],
  [/^async\(\)=>\{awaitidle\(\);node\("local-visual-review\.js","--limit=30"/, "stage body: preflight, the artwork visual review of at most 30 images, then waits for the model to unload."],
  [/^async\(\)=>\{awaitidle\(\);const\[c,a\]=pythonArgs\(\)/, "stage body: preflight, then the private experience tool in prepare mode through the existing Python, then waits for the unload."],
  [/^async\(\)=>\{awaitidle\(\);constdata=read/, "stage body (only with --play): preflight, validates the prepared goal (a string of at most 1,000 characters), and starts one background memory career with the exact revision, as argument values with no shell."],
  [/^e=>\{console\.error\(e\.message\)/, "the entry point's last resort: prints the message and sets a failing exit code."],
];
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(), c = s.replace(/\s+/g, ""); let disp = "reviewed-no-finding", extra = {}, ev;
  const a = ANON.find(([re]) => re.test(c));
  if (BY[t.name]) ev = BY[t.name]; else if (a) ev = a[1]; else throw new Error("no rule for " + one(s, 120));
  if (t.name === "publishStatus") { disp = "improvement"; extra = { nextAction: "None: the summary is now statusSummary(report, reader) and tests/advance-local.test.js fails when an error string, path or model note is added to it (checked by adding error:s.error).", status: "fixed" }; }
  else if (t.name === "activeQA") { disp = "improvement"; extra = { nextAction: "None: the guard that keeps two GPU jobs apart had no test; it is exported and tested for no record, a live pid, a non-integer pid, an exited pid and a corrupt record.", status: "fixed" }; }
  else if (t.name === "main") { disp = "improvement"; extra = { nextAction: "Catch the EEXIST of the exclusive lock and say that another advance sequence is running or that a killed one left Republic-Advance.lock to be checked and removed by hand; today the raw file error is printed. No behaviour change otherwise (the lock must never be removed automatically).", status: "open" }; }
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch019.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "019", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
