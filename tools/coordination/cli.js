#!/usr/bin/env node
"use strict";
// node tools/coordination/cli.js <command> [args] [--file F] [--now ISO] [--as dev] [--json]
// Read-only: validate status ready blocked order report notices ci schedule contract
// Writes (lock + revision check): add claim renew release sweep notice takeover move block unblock revision evidence review complete consolidate touch ingest
// Hooks (local only, never block): hook SessionStart | hook Stop | hook Notification
const fs = require("node:fs"), path = require("node:path");
const { Registry, CoordError, save, withLock } = require("./registry"), { analyze } = require("./graph"), Rep = require("./report"), H = require("./handoff"), Hk = require("./hooks"), CI = require("./ci");
const args = process.argv.slice(2), cmd = args.find(a => !a.startsWith("--")) || "status", pos = args.filter(a => !a.startsWith("--")).slice(1);
const opt = Object.fromEntries(args.filter(a => a.startsWith("--")).map(a => { const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : true]; }));
const FILE = path.resolve(opt.file || process.env.REPUBLIC_COORD_FILE || path.join(__dirname, "registry.json"));
const now = () => opt.now || new Date().toISOString(), who = () => opt.as || process.env.REPUBLIC_DEV || "";
const out = x => console.log(typeof x === "string" ? x : JSON.stringify(x, null, opt.json === true || opt.compact ? 0 : 1));
const fail = (e) => { const c = e instanceof CoordError ? e : null; console.error(JSON.stringify({ error: c ? c.code : "ERROR", message: e.message, details: c && c.details })); process.exit(c ? 2 : 1); };

function hook(event) {
  // A hook must never break or slow a session: any problem prints nothing and exits 0.
  try {
    let input = {}; try { if (!process.stdin.isTTY) { const s = fs.readFileSync(0, "utf8"); if (s.trim()) input = JSON.parse(s); } } catch (e) { }
    const t = now(), dev = who();
    if (event === "SessionStart") { if (!dev || !fs.existsSync(FILE)) return; out(Hk.sessionStart(Registry.load(FILE), dev, t)); return; }
    const spool = process.env.REPUBLIC_COORD_SPOOL || path.join(__dirname, ".spool.jsonl"); Hk.spoolAppend(spool, Hk.spoolLine(event, input, t));
  } catch (e) { }
}
function mutate(fn) {
  return withLock(FILE, () => { const r = Registry.load(FILE), rev = r.rev, res = fn(r); save(FILE, r, rev); return res; });
}
const need = (n, w) => { if (pos.length < n) { console.error(`usage: ${w}`); process.exit(2); } };
try {
  if (cmd === "hook") hook(pos[0]);
  else if (cmd === "validate") { const r = Registry.load(FILE); const an = analyze(r.toJSON(), now()); out({ ok: !an.cycles.length && !an.missing.length, tasks: Object.keys(r.tasks).length, rev: r.rev, cycles: an.cycles, missing: an.missing }); }
  else if (cmd === "status") { const r = Registry.load(FILE), rep = Rep.build(r, now()); if (opt.json) out(rep); else { const c = rep.counts; out(`rev ${rep.registryRev} (${rep.freshness})  ` + Object.entries(c).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(" · ") + `\nrelease gate: ${rep.release.ok ? "open" : rep.release.blockers.length + " blocker(s)"}   integration-first: ${rep.integration.pending ? "work waiting" : "clear"}\nnext: ${rep.actions.slice(0, 5).map(a => `${a.type} ${a.task}`).join("; ") || "nothing"}`); } }
  else if (cmd === "ready") out(analyze(Registry.load(FILE).toJSON(), now()).suggestions);
  else if (cmd === "blocked") out(analyze(Registry.load(FILE).toJSON(), now()).blocked);
  else if (cmd === "order") out(analyze(Registry.load(FILE).toJSON(), now()).integrationOrder);
  else if (cmd === "report") { const rep = Rep.build(Registry.load(FILE), now()); const p = Rep.validate(rep); if (p.length) { console.error(JSON.stringify({ error: "INVALID_REPORT", problems: p })); process.exit(2); } if (opt.out) fs.writeFileSync(path.resolve(opt.out), JSON.stringify(rep, null, 1) + "\n"); else out(rep); }
  else if (cmd === "notices") { const r = Registry.load(FILE); const sent = new Set(r.toJSON().events.filter(e => e.type === "notice-sent").map(e => e.data && e.data.key)); const an = analyze(r.toJSON(), now()); an.reviewers = Object.entries(r.toJSON().developers).filter(([, v]) => v.reviewer).map(([k]) => k); const ns = H.build(r, an, now(), sent); out(opt.markdown ? ns.map(H.render).join("\n\n===\n\n") : ns); }
  else if (cmd === "ci") { const ws = CI.workflows(); out({ workflows: ws.length, findings: CI.findings(ws), shardPrediction: CI.shardPrediction(+opt.shards || 4) }); }
  else if (cmd === "contract") out(fs.readFileSync(path.join(__dirname, "contract.json"), "utf8"));
  else if (cmd === "add") { need(1, "add '<task json>' --as dev"); mutate(r => { r.addTask(JSON.parse(pos[0]), who(), now()); out({ ok: true, rev: r.rev }); }); }
  else if (cmd === "claim") { need(1, "claim ID --as dev [--ack=ID,ID]"); mutate(r => { const t = r.claim(pos[0], who(), now(), { overlapAck: opt.ack ? String(opt.ack).split(",") : [] }); out({ ok: true, id: t.id, expires: t.lease.expires }); }); }
  else if (cmd === "renew") { need(1, "renew ID --as dev"); mutate(r => out({ ok: true, expires: r.renew(pos[0], who(), now()).lease.expires })); }
  else if (cmd === "release") { need(1, "release ID --as dev"); mutate(r => { r.release(pos[0], who(), now()); out({ ok: true }); }); }
  else if (cmd === "sweep") mutate(r => out({ expired: r.sweep(now()) }));
  else if (cmd === "notice") { need(1, "notice ID --as dev [text]"); mutate(r => { r.notice(pos[0], who(), now(), pos.slice(1).join(" ")); out({ ok: true }); }); }
  else if (cmd === "takeover") { need(1, "takeover ID --as dev [reason]"); mutate(r => out({ ok: true, owner: r.takeover(pos[0], who(), now(), pos.slice(1).join(" ")).owner })); }
  else if (cmd === "move") { need(2, "move ID STATE --as dev"); mutate(r => out({ ok: true, ...(({ duplicate }) => ({ duplicate }))(r.transition(pos[0], pos[1], who(), now())) })); }
  else if (cmd === "block") { need(2, "block ID 'reason' --as dev"); mutate(r => { r.block(pos[0], pos.slice(1).join(" "), who(), now()); out({ ok: true }); }); }
  else if (cmd === "unblock") { need(2, "unblock ID BLOCKER --as dev"); mutate(r => { r.unblock(pos[0], pos[1], who(), now()); out({ ok: true }); }); }
  else if (cmd === "revision") { need(2, "revision ID SHA --as dev [--branch=b]"); mutate(r => out({ ok: true, ...r.setRevision(pos[0], pos[1], who(), now(), opt.branch || null), task: undefined })); }
  else if (cmd === "evidence") { need(4, "evidence ID KIND RESULT SHA --as dev [--run=ID] [--url=U]"); mutate(r => out({ ok: true, ...r.addEvidence(pos[0], { kind: pos[1], result: pos[2], revision: pos[3], runId: opt.run, url: opt.url }, who(), now()) })); }
  else if (cmd === "review") { need(3, "review ID VERDICT SHA --as reviewer"); mutate(r => out({ ok: true, ...r.addReview(pos[0], { reviewer: who(), verdict: pos[1], revision: pos[2] }, now()) })); }
  else if (cmd === "complete") { need(1, "complete ID --as dev"); mutate(r => out({ ok: true, duplicate: r.complete(pos[0], who(), now(), opt.event).duplicate })); }
  else if (cmd === "consolidate") { need(2, "consolidate ID SHA --as dev"); mutate(r => out({ ok: true, ...r.consolidate(pos[0], pos[1], who(), now()) })); }
  else if (cmd === "touch") { need(1, "touch ID --as dev"); mutate(r => out({ ok: true, ...r.touch(pos[0], who(), now(), "cli") })); }
  else if (cmd === "ingest") { const spool = path.resolve(opt.spool || process.env.REPUBLIC_COORD_SPOOL || path.join(__dirname, ".spool.jsonl")); mutate(r => out(Hk.ingest(r, spool, who(), now()))); }
  else { console.error("commands: validate status ready blocked order report notices ci contract | add claim renew release sweep notice takeover move block unblock revision evidence review complete consolidate touch ingest | hook <Event>"); process.exit(2); }
} catch (e) { if (cmd === "hook") process.exit(0); fail(e); }
