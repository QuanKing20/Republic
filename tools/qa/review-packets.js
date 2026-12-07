"use strict";
// Review-packet delivery (issue #65). The exhaustive-review packets used to reach reviewers only as a GitHub Actions artifact, and artifact
// downloads are refused in the sandboxed review sessions. This tool moves them through the one channel that always works, the job log:
//   export  (in CI)  tar+gzip the chosen lanes, print them as base64 chunks, each with its own SHA-256, plus a trailer with the archive hash.
//   fetch   (review) read `gh run view <id> --log`, verify every chunk and the archive, unpack into qa-report/review-packets/.
//   next    list the next bounded batch of packets that have no report yet (resumable: the reports directory is the progress record).
//   status  count tasks and decisions per lane from the unpacked plan and the reports.
// Free (no artifact, release or storage service), read-only for the repository, no network except `gh` for the log, no code from the packets runs.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process"), zlib = require("node:zlib"), crypto = require("node:crypto");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const PFX = "RPK1|";
const arg = (a, n, d) => (a.find(x => x.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;

/** minimal ustar writer/reader: names < 100 bytes, regular files only (packet files are plain JSON) */
function tarPack(files) {
  const blocks = [];
  for (const [name, data] of files) {
    if (Buffer.byteLength(name) > 99) throw new Error("name too long for the packet archive: " + name);
    const h = Buffer.alloc(512); h.write(name, 0); h.write("0000644\0", 100); h.write("0000000\0", 108); h.write("0000000\0", 116);
    h.write(data.length.toString(8).padStart(11, "0") + "\0", 124); h.write("00000000000\0", 136); h.write("        ", 148); h.write("0", 156); h.write("ustar\0" + "00", 257);
    let sum = 0; for (const b of h) sum += b; h.write(sum.toString(8).padStart(6, "0") + "\0 ", 148);
    blocks.push(h, data, Buffer.alloc((512 - (data.length % 512)) % 512));
  }
  blocks.push(Buffer.alloc(1024)); return Buffer.concat(blocks);
}
function tarUnpack(buf) {
  const out = []; let o = 0;
  while (o + 512 <= buf.length) {
    const h = buf.subarray(o, o + 512); if (h.every(b => b === 0)) break;
    const name = h.toString("utf8", 0, 100).replace(/\0.*$/, ""), size = parseInt(h.toString("utf8", 124, 135).trim() || "0", 8);
    let sum = 0; for (let i = 0; i < 512; i++) sum += i >= 148 && i < 156 ? 32 : h[i];
    if (sum !== parseInt(h.toString("utf8", 148, 154), 8)) throw new Error("archive header checksum mismatch at " + o);
    if (!name || name.includes("..") || path.isAbsolute(name) || /[\\:]/.test(name)) throw new Error("unsafe path in archive: " + name);
    out.push([name, buf.subarray(o + 512, o + 512 + size)]); o += 512 + Math.ceil(size / 512) * 512;
  }
  return out;
}

function listFiles(dir, roles) {
  const files = [];
  for (const role of roles) {
    const d = path.join(dir, role); if (!fs.existsSync(d)) throw new Error("no packets for lane " + role);
    for (const f of fs.readdirSync(d).filter(x => /^[a-z0-9-]+\.json$/.test(x)).sort()) files.push([role + "/" + f, fs.readFileSync(path.join(d, f))]);
  }
  // the plan restricted to the exported lanes, so `--reports=` verification counts exactly these tasks
  const plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8")); plan.packets = plan.packets.filter(p => roles.includes(p.owner)); plan.lanes = roles;
  files.push(["plan.json", Buffer.from(JSON.stringify(plan))]);
  const sp = path.join(dir, "summary.json"); if (fs.existsSync(sp)) files.push(["summary.json", fs.readFileSync(sp)]);
  return files;
}

/** lines to print: BEGIN, chunk lines, END (the archive hash) */
function exportLines(files, chunk) {
  const gz = zlib.gzipSync(tarPack(files), { level: 9 }), n = Math.ceil(gz.length / chunk), lines = [];
  lines.push(`${PFX}BEGIN|${n}|${gz.length}|${files.length}`);
  for (let i = 0; i < n; i++) {
    const part = gz.subarray(i * chunk, (i + 1) * chunk), b64 = part.toString("base64");
    for (let j = 0, k = 0; j < b64.length; j += 3000, k++) lines.push(`${PFX}CHUNK|${i}|${k}|${sha(part).slice(0, 16)}|${b64.slice(j, j + 3000)}`);
  }
  lines.push(`${PFX}END|${sha(gz)}|${gz.length}`);
  return lines;
}

/** rebuild the archive from log text (any other log lines are ignored); throws on any missing or altered piece */
function parseLog(text) {
  const rows = []; let begin = null, end = null;
  for (const raw of text.split("\n")) {
    const at = raw.indexOf(PFX); if (at < 0) continue;
    const f = raw.slice(at + PFX.length).trim().split("|");
    if (f[0] === "BEGIN") begin = { n: +f[1], bytes: +f[2], files: +f[3] };
    else if (f[0] === "END") end = { sha: f[1], bytes: +f[2] };
    else if (f[0] === "CHUNK") rows.push({ i: +f[1], k: +f[2], h: f[3], d: f[4] });
  }
  if (!begin || !end) throw new Error("log has no complete packet export (BEGIN/END missing); the job may still be running or the log was truncated");
  const parts = [];
  for (let i = 0; i < begin.n; i++) {
    const mine = rows.filter(r => r.i === i).sort((a, b) => a.k - b.k);
    if (!mine.length || mine.some((r, k) => r.k !== k)) throw new Error("chunk " + i + " is incomplete");
    const buf = Buffer.from(mine.map(r => r.d).join(""), "base64");
    if (sha(buf).slice(0, 16) !== mine[0].h || mine.some(r => r.h !== mine[0].h)) throw new Error("chunk " + i + " fails its checksum");
    parts.push(buf);
  }
  const gz = Buffer.concat(parts);
  if (gz.length !== begin.bytes || gz.length !== end.bytes || sha(gz) !== end.sha) throw new Error("archive hash mismatch");
  return { files: tarUnpack(zlib.gunzipSync(gz)), sha: end.sha, bytes: gz.length };
}

function writeOut(files, out) {
  fs.mkdirSync(out, { recursive: true });
  for (const [name, data] of files) { const p = path.join(out, name); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); }
}
function fetchRun(run, out, repo) {
  const txt = cp.execFileSync("gh", ["run", "view", String(run), "--log", ...(repo ? ["--repo", repo] : [])], { encoding: "utf8", maxBuffer: 1 << 30 });
  const r = parseLog(txt); writeOut(r.files, out);
  fs.writeFileSync(path.join(out, "delivery.json"), JSON.stringify({ run: String(run), archiveSha256: r.sha, bytes: r.bytes, files: r.files.length }, null, 1) + "\n");
  return r;
}

function lanePackets(dir, role) { return JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8")).packets.filter(p => p.owner === role); }
function reportedPackets(reports) {
  const done = new Set(); if (!fs.existsSync(reports)) return done;
  for (const f of fs.readdirSync(reports).filter(x => x.endsWith(".json"))) { try { done.add(JSON.parse(fs.readFileSync(path.join(reports, f), "utf8")).packet); } catch (e) { /* unreadable report: stays outstanding */ } }
  return done;
}
function next(dir, reports, role, n) {
  const done = reportedPackets(reports), todo = lanePackets(dir, role).filter(p => !done.has(p.id));
  return { role, packets: lanePackets(dir, role).length, reported: done.size, outstandingPackets: todo.length, next: todo.slice(0, n).map(p => ({ id: p.id, tasks: p.tasks.length, file: path.join(dir, role, p.id + ".json") })) };
}

/** source text of one task occurrence from its exact blob (never from the working tree, which may have moved on) */
function sourceOf(task, root = path.resolve(__dirname, "../..")) {
  const o = task.occurrences.find(x => x.current) || task.occurrences[0];
  if (!o) return null; let blob; try { blob = cp.execFileSync("git", ["cat-file", "blob", o.blob], { cwd: root, maxBuffer: 1 << 26 }); } catch (e) { return null; }
  return { blob: o.blob, line: o.line, endLine: o.endLine, current: o.current, text: blob.toString("utf8").slice(o.start, o.end) };
}
/** print a packet for reading: one block per task with its coverage status (if a coverage map is given) and source */
function show(dir, packetId, covFile, maxLines) {
  const plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8")), pk = plan.packets.find(p => p.id === packetId); if (!pk) throw new Error("no such packet " + packetId);
  const cov = covFile ? new Map(JSON.parse(fs.readFileSync(covFile, "utf8")).rows.map(r => [r.key, r])) : new Map(), out = [];
  for (const t of pk.tasks) {
    if (t.kind !== "function") { out.push(`### ${t.key.slice(0, 10)} ${t.kind} ${t.paths ? t.paths[0] : t.ref || ""}`); continue; }
    const src = sourceOf(t), c = cov.get(t.key), lines = src ? src.text.split("\n") : [];
    out.push(`### ${t.key.slice(0, 10)} ${t.path}:${src ? src.line : "?"}-${src ? src.endLine : "?"} ${t.name} contexts=${new Set(t.occurrences.map(o => o.blob)).size} ${t.current ? "current" : "historical"} ${c ? "[" + c.status + "]" : ""}\n` + (src ? lines.slice(0, maxLines).join("\n") + (lines.length > maxLines ? `\n… (${lines.length - maxLines} more lines)` : "") : "(blob not available locally: fetch all refs)"));
  }
  return out.join("\n");
}

/** honest counts: tasks per kind, decisions recorded per disposition (reports are the only source), and what is still undecided. Machine evidence is not counted as review. */
function status(dir, reports, role) {
  const plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8")), tasks = new Map(plan.packets.filter(p => p.owner === role).flatMap(p => p.tasks.map(t => [t.key, t])));
  const decided = new Map(), dup = []; let bad = 0;
  for (const f of fs.existsSync(reports) ? fs.readdirSync(reports).filter(x => x.endsWith(".json")).sort() : []) {
    let r; try { r = JSON.parse(fs.readFileSync(path.join(reports, f), "utf8")); } catch (e) { bad++; continue; }
    for (const d of r.decisions || []) { if (!tasks.has(d.key)) continue; if (decided.has(d.key)) dup.push(d.key); else decided.set(d.key, d); }
  }
  const kinds = {}, disp = {}, fixed = { fixed: 0, open: 0 };
  for (const t of tasks.values()) { const k = kinds[t.kind + (t.current ? "/current" : "/historical")] ||= { tasks: 0, decided: 0 }; k.tasks++; if (decided.has(t.key)) k.decided++; }
  for (const d of decided.values()) { disp[d.disposition] = (disp[d.disposition] || 0) + 1; if (["defect", "improvement", "needs-evidence"].includes(d.disposition)) fixed[d.status === "fixed" ? "fixed" : "open"]++; }
  return { role, tasks: tasks.size, decided: decided.size, remaining: tasks.size - decided.size, byKind: kinds, byDisposition: disp, findings: fixed, duplicateDecisions: dup.length, unreadableReports: bad };
}

/** Severity rubric (recorded in the decision as `severity`; a finding without one is reported as "unrated", never guessed):
 *  high   = a gate, test or report could PASS or stay silent while the thing it guards is broken (false assurance);
 *  medium = a QA tool misreports, loses evidence or checks the wrong thing under realistic conditions, or a player-facing defect with a workaround;
 *  low    = robustness, wording, performance or a cosmetic fault with no effect on a verdict. */
const SEVERITIES = ["high", "medium", "low"], FINDING = ["defect", "improvement", "needs-evidence"];

/** Machine-readable inventory of every task in a lane: which functions (and historical assets/branches) were decided, which are not, and every finding with its
 *  severity, evidence and corrective status. Built only from the plan and the reports: executing a function or opening its file never marks it reviewed. */
function inventory(dir, reports, role) {
  const plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8")), tasks = new Map(plan.packets.filter(p => p.owner === role).flatMap(p => p.tasks.map(t => [t.key, t])));
  const decided = new Map(), dup = []; let bad = 0, orphans = 0;
  for (const f of fs.existsSync(reports) ? fs.readdirSync(reports).filter(x => x.endsWith(".json")).sort() : []) {
    let r; try { r = JSON.parse(fs.readFileSync(path.join(reports, f), "utf8")); } catch (e) { bad++; continue; }
    for (const d of r.decisions || []) { if (!tasks.has(d.key)) { orphans++; continue; } if (decided.has(d.key)) dup.push(d.key); else decided.set(d.key, { ...d, report: f, batch: r.batch || null, reviewer: r.reviewer || null }); }
  }
  const where = t => t.kind === "function" ? t.path : t.kind === "asset" ? (t.paths ? t.paths[0] : t.path || "(asset)") : "(" + t.kind + ")";
  const files = new Map(), unreviewed = [], findings = [];
  for (const t of tasks.values()) {
    const w = where(t), f = files.get(w) || { path: w, tasks: 0, reviewed: 0, unreviewed: 0, findings: { open: 0, fixed: 0 } }; files.set(w, f); f.tasks++;
    const d = decided.get(t.key), o = (t.occurrences || []).find(x => x.current) || (t.occurrences || [])[0] || {};
    if (!d) { f.unreviewed++; unreviewed.push({ key: t.key, kind: t.kind, current: !!t.current, path: w, name: t.name || null, line: o.line || null, endLine: o.endLine || null }); continue; }
    f.reviewed++;
    if (FINDING.includes(d.disposition)) {
      const fx = d.status === "fixed"; f.findings[fx ? "fixed" : "open"]++;
      findings.push({ key: d.key, disposition: d.disposition, severity: SEVERITIES.includes(d.severity) ? d.severity : "unrated", status: fx ? "fixed" : "open", path: w, name: t.name || null, line: o.line || null, batch: d.batch, report: d.report, nextAction: d.nextAction || null, evidence: String(d.evidence || "") });
    }
  }
  const by = (a, k) => a.reduce((m, x) => (m[x[k]] = (m[x[k]] || 0) + 1, m), {});
  const summary = { role, tasks: tasks.size, reviewed: decided.size, unreviewed: unreviewed.length, findings: findings.length, bySeverity: by(findings, "severity"), byStatus: by(findings, "status"), byDisposition: by(decided.size ? [...decided.values()] : [], "disposition"),
    unratedFindings: findings.filter(x => x.severity === "unrated").length, duplicateDecisions: dup.length, decisionsForUnknownTasks: orphans, unreadableReports: bad };
  return { schema: 1, ledgerRevision: plan.ledgerRevision || null, summary, files: [...files.values()].sort((a, b) => b.unreviewed - a.unreviewed || a.path.localeCompare(b.path)), findings, unreviewed };
}

function selfTest() {
  const assert = require("node:assert/strict"), os = require("node:os");
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "rpk-")); fs.mkdirSync(path.join(d, "claude-qa")); fs.mkdirSync(path.join(d, "freebuff"));
  const mk = (role, i, nt) => ({ id: `${role}-${String(i).padStart(4, "0")}`, owner: role, tasks: Array.from({ length: nt }, (_, k) => ({ key: `${role}${i}-${k}`, kind: "function", path: "tools/a.js", body: sha("b" + k) })) });
  const qa = [mk("claude-qa", 1, 3), mk("claude-qa", 2, 5)], fb = [mk("freebuff", 1, 2)];
  for (const p of [...qa, ...fb]) fs.writeFileSync(path.join(d, p.owner, p.id + ".json"), JSON.stringify(p));
  fs.writeFileSync(path.join(d, "plan.json"), JSON.stringify({ schema: 1, packets: [...qa, ...fb] }));
  const lines = exportLines(listFiles(d, ["claude-qa"]), 150), log = lines.map(l => "job\tstep\t2026-01-01T00:00:00Z " + l).join("\n") + "\nother log noise\n";
  const r = parseLog(log), names = r.files.map(x => x[0]).sort();
  assert.deepEqual(names, ["claude-qa/claude-qa-0001.json", "claude-qa/claude-qa-0002.json", "plan.json"], "only the requested lane is delivered");
  assert.equal(JSON.parse(r.files.find(x => x[0] === "plan.json")[1]).packets.length, 2);
  assert.ok(lines.length > 4, "the archive is split into several chunks");
  const flip = log.replace(/(CHUNK\|1\|0\|[0-9a-f]{16}\|)(.)/, (m, a, c) => a + (c === "A" ? "B" : "A")); assert.throws(() => parseLog(flip), /checksum|hash/);
  assert.throws(() => parseLog(log.split("\n").filter(l => !l.includes("CHUNK|1|")).join("\n")), /incomplete/);
  assert.throws(() => parseLog(log.split("\n").filter(l => !l.includes("|END|")).join("\n")), /BEGIN\/END/);
  const evil = tarPack([["../x.json", Buffer.from("{}")]]); assert.throws(() => tarUnpack(evil), /unsafe path/);
  const out = path.join(d, "out"), rep = path.join(d, "reports"); writeOut(r.files, out);
  let s = next(out, rep, "claude-qa", 1); assert.equal(s.outstandingPackets, 2); assert.deepEqual(s.next.map(x => x.id), ["claude-qa-0001"]);
  fs.mkdirSync(rep); fs.writeFileSync(path.join(rep, "a.json"), JSON.stringify({ packet: "claude-qa-0001", decisions: [] })); fs.writeFileSync(path.join(rep, "broken.json"), "{");
  s = next(out, rep, "claude-qa", 5); assert.deepEqual(s.next.map(x => x.id), ["claude-qa-0002"], "a reported packet is skipped; an unreadable report does not count");
  const st = status(out, rep, "claude-qa"); assert.deepEqual([st.tasks, st.decided, st.remaining], [8, 0, 8], "no decisions yet: every task remains");
  fs.writeFileSync(path.join(rep, "b.json"), JSON.stringify({ packet: "claude-qa-0002", decisions: [{ key: "claude-qa2-0", disposition: "defect", status: "fixed" }, { key: "claude-qa2-1", disposition: "reviewed-no-finding" }, { key: "unknown-task", disposition: "defect" }] }));
  const st2 = status(out, rep, "claude-qa"); assert.equal(st2.decided, 2); assert.deepEqual(st2.findings, { fixed: 1, open: 0 }); assert.equal(st2.remaining, 6); assert.equal(st2.unreadableReports, 1, "the broken report file is counted, not hidden");
  const iv = inventory(out, rep, "claude-qa"); assert.deepEqual([iv.summary.tasks, iv.summary.reviewed, iv.summary.unreviewed], [8, 2, 6]);
  assert.equal(iv.findings.length, 1); assert.deepEqual([iv.findings[0].severity, iv.findings[0].status], ["unrated", "fixed"], "a finding without a recorded severity is unrated, never guessed");
  assert.equal(iv.summary.decisionsForUnknownTasks, 1, "a decision for a task that is not in the plan is counted, not silently accepted"); assert.equal(iv.unreviewed.length, 6);
  assert.equal(iv.unreviewed.some(u => u.key === "claude-qa2-0" || u.key === "claude-qa2-1"), false, "a decided task is not listed as unreviewed");
  console.log("Review packet delivery self-test passed");
}

function main() {
  const a = process.argv.slice(2), cmd = a.find(x => !x.startsWith("--")) || "";
  if (a.includes("--self-test")) return selfTest();
  const out = path.resolve(arg(a, "out", "qa-report/review-packets")), reports = path.resolve(arg(a, "reports", "qa-review/reports"));
  if (cmd === "export") {
    const roles = arg(a, "roles", "claude-qa,claude-simulation").split(",").map(x => x.trim()).filter(Boolean), dir = path.resolve(arg(a, "from", "qa-report/parallel-review"));
    const files = listFiles(dir, roles), lines = exportLines(files, +arg(a, "chunk", "900000"));
    process.stdout.write(lines.join("\n") + "\n"); console.error(`exported ${files.length} files, ${lines.length} log lines`);
  } else if (cmd === "fetch") {
    const run = arg(a, "run"); if (!run) throw new Error("usage: fetch --run=<export run id> [--repo=owner/name] [--out=DIR]");
    const r = fetchRun(run, out, arg(a, "repo")); console.log(JSON.stringify({ unpackedTo: out, files: r.files.length, archiveSha256: r.sha }));
  } else if (cmd === "show") console.log(show(out, arg(a, "packet"), arg(a, "coverage"), +arg(a, "lines", "30")));
  else if (cmd === "status") console.log(JSON.stringify(status(out, reports, arg(a, "role", "claude-qa")), null, 1));
  else if (cmd === "inventory") {
    const role = arg(a, "role", "claude-qa"), iv = inventory(out, reports, role), to = arg(a, "to"); if (!to) { console.log(JSON.stringify(iv.summary, null, 1)); return; }
    fs.mkdirSync(to, { recursive: true });
    fs.writeFileSync(path.join(to, "inventory.json"), JSON.stringify({ schema: iv.schema, ledgerRevision: iv.ledgerRevision, summary: iv.summary, files: iv.files, findings: iv.findings }, null, 1) + "\n");
    fs.writeFileSync(path.join(to, "unreviewed.jsonl"), iv.unreviewed.map(u => JSON.stringify(u)).join("\n") + "\n"); console.log(JSON.stringify(iv.summary, null, 1));
  } else if (cmd === "next") console.log(JSON.stringify(next(out, reports, arg(a, "role", "claude-qa"), +arg(a, "n", "5")), null, 1));
  else console.log("usage: review-packets.js export|fetch|next|inventory [--role=] [--to=DIR] [--n=] [--run=] [--out=] [--reports=] | --self-test");
}
if (require.main === module) main();
module.exports = { inventory, status, sourceOf, show, tarPack, tarUnpack, exportLines, parseLog, next, listFiles };
