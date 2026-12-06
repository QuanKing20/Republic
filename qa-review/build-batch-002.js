"use strict";
// Review batch 002 (claude-qa lane, issue #65): historical QA screenshots (qa/, docs/, reports/), scope "provenance".
// This is NOT a visual review of 1,299 images. For each blob it records what was verified mechanically and exactly: the blob is present, its SHA-256 equals the
// ledger's, its image header dimensions equal the ledger's, when it was first committed, whether it is still in HEAD, and whether any tracked text refers to it.
// The decision is "historical-hold": screenshots of earlier interface iterations are evidence, not shipped artwork; they are kept and none is deleted.
// A blob that fails any mechanical check becomes "needs-evidence" instead.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process"), crypto = require("node:crypto");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), ROOT = path.resolve(__dirname, ".."), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const git = (a, o = {}) => cp.execFileSync("git", a, { cwd: ROOT, maxBuffer: 1 << 30, ...o });
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ ...t, packet: p.id }))).filter(t => t.kind === "asset");
// first commit that added each path, across all refs, in one pass
const first = new Map(); { const txt = git(["log", "--all", "--diff-filter=A", "--name-only", "--format=@@%h %cs", "--", "qa", "docs", "reports"], { encoding: "utf8" }); let cur = ""; for (const l of txt.split("\n")) { if (l.startsWith("@@")) cur = l.slice(2); else if (l && !first.has(l)) first.set(l, cur); } }
const head = new Set(git(["ls-files", "-z"], { encoding: "utf8" }).split("\0")), texts = git(["ls-files", "-z", "*.md", "*.js", "*.json", "*.html", "*.yml"], { encoding: "utf8" }).split("\0").filter(f => f && !f.startsWith("qa-review/") && !f.startsWith("qa/") && !/^tests\/fixtures/.test(f));
const corpus = texts.map(f => { try { return fs.readFileSync(path.join(ROOT, f), "utf8"); } catch (e) { return ""; } }).join("\n");
function dims(buf) {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  if (buf[0] === 0xff && buf[1] === 0xd8) { let o = 2; while (o + 9 < buf.length) { if (buf[o] !== 0xff) { o++; continue; } const m = buf[o + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [buf.readUInt16BE(o + 7), buf.readUInt16BE(o + 5)]; o += 2 + buf.readUInt16BE(o + 2); } }
  return null;
}
const out = {}; const tally = { hold: 0, evidence: 0, inHead: 0, referenced: 0 };
for (const t of tasks) {
  let buf = null; try { buf = git(["cat-file", "blob", t.blob]); } catch (e) { /* missing blob */ }
  const problems = [];
  if (!buf) problems.push("blob not present locally");
  else { if (crypto.createHash("sha256").update(buf).digest("hex") !== t.sha256) problems.push("sha256 differs from the ledger"); const d = dims(buf); if (!d) problems.push("image header unreadable"); else if (t.width != null && (d[0] !== t.width || d[1] !== t.height)) problems.push(`header says ${d[0]}x${d[1]}, ledger says ${t.width}x${t.height}`); }
  const where = t.paths.map(p => `${p} (first added ${first.get(p) || "unknown"}; ${head.has(p) ? "still tracked" : "no longer tracked"}; ${corpus.includes(path.basename(p)) ? "named by a tracked text file" : "not named by any tracked text file"})`);
  if (t.paths.some(p => head.has(p))) tally.inHead++; if (t.paths.some(p => corpus.includes(path.basename(p)))) tally.referenced++;
  const d = problems.length ? { key: t.key, blob: t.blob, scope: "provenance", disposition: "needs-evidence", evidence: `Provenance check failed: ${problems.join("; ")}. ${where.join(" | ")}`, nextAction: "Fetch the blob from the original ref and re-verify its hash and size before any decision." }
    : { key: t.key, blob: t.blob, scope: "provenance", disposition: "historical-hold", evidence: `Provenance only, no visual review: blob ${t.blob.slice(0, 10)} present, ${buf.length} bytes, SHA-256 and ${t.width}x${t.height} header match the ledger. ${where.join(" | ")}. Historical interface capture from QA, not shipped artwork; kept, not deleted.` };
  problems.length ? tally.evidence++ : tally.hold++; (out[t.packet] = out[t.packet] || []).push(d);
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch002.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "002", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ assets: tasks.length, ...tally, packets: Object.keys(out).length }));
