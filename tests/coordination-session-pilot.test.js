"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const P = require("../tools/coordination/session-pilot");
function temp(t) { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "coord-pilot-")); t.after(() => fs.rmSync(dir, { recursive: true, force: true })); return dir; }
function input(event) { return { hook_event_name: event, session_id: "test-session", message: "private text", transcript_path: "/private/file" }; }
test("separate lanes, metadata only, no completion authorization", t => {
  const d = temp(t); for (const actor of ["claude1", "claude2", "freebuff", "chatgpt"]) assert.equal(P.record(d, actor, "Stop", input("Stop")), true);
  for (const actor of ["claude1", "claude2", "freebuff", "chatgpt"]) { const r = P.readRecords(d, actor); assert.equal(r.records.length, 1); assert.equal(r.records[0].actor, actor); assert.equal(r.authorizes, false); assert.doesNotMatch(JSON.stringify(r), /private|test-session|transcript/); }
});
test("reject actor/path traversal and mismatched event", t => {
  const d = temp(t); assert.throws(() => P.lane(d, "../evil")); assert.equal(P.record(d, "claude1", "Stop", input("SessionEnd")), false); assert.equal(P.readRecords(d, "claude1").records.length, 0);
});
const sid = n => ({ hook_event_name: "Stop", session_id: "session-" + n });
test("retention: unlimited turns never fill a lane, SessionEnd is always kept, and an old session is dropped whole when a 65th arrives", t => {
  const d = temp(t);
  assert.equal(P.record(d, "claude1", "SessionStart", { hook_event_name: "SessionStart", session_id: "long" }), true);
  for (let i = 0; i < 700; i++) assert.equal(P.record(d, "claude1", "Stop", { hook_event_name: "Stop", session_id: "long" }, new Date(Date.UTC(2026, 11, 7, 12, 0, i % 60, i))), true);
  assert.equal(P.record(d, "claude1", "SessionEnd", { hook_event_name: "SessionEnd", session_id: "long" }), true, "the earlier 256-slot design refused this after 256 turns");
  const r = P.readRecords(d, "claude1"); assert.equal(r.records.length, 3, "one start, the latest turn end, one session end"); assert.equal(r.sessions.length, 1);
  assert.ok(r.sessions[0].started && r.sessions[0].lastTurnEnded && r.sessions[0].ended);
  const events = path.join(P.lane(d, "claude1"), "events"), longKey = fs.readdirSync(events)[0].split(".")[0];
  for (let n = 0; n < P.SESSIONS + 10; n++) { assert.equal(P.record(d, "claude1", "Stop", sid(n), new Date(Date.UTC(2026, 11, 7, 13, 0, 0, n))), true); const f = path.join(events, require("node:crypto").createHash("sha256").update("session-" + n).digest("hex").slice(0, 32) + ".Stop.json"); fs.utimesSync(f, new Date(Date.UTC(2026, 11, 7, 13, 0, 0, n)), new Date(Date.UTC(2026, 11, 7, 13, 0, 0, n))); for (const x of fs.readdirSync(events).filter(x => x.startsWith(longKey))) fs.utimesSync(path.join(events, x), 1, 1); }
  const after = P.readRecords(d, "claude1"); assert.ok(after.sessions.length <= P.SESSIONS, "sessions per lane are bounded: " + after.sessions.length); assert.ok(fs.readdirSync(events).length <= P.SESSIONS * 4);
  assert.equal(fs.readdirSync(events).some(x => x.startsWith(longKey)), false, "the oldest session went first, and whole");
  assert.ok(after.records.some(r => r.session.startsWith(require("node:crypto").createHash("sha256").update("session-" + (P.SESSIONS + 9)).digest("hex").slice(0, 12))), "the newest session is kept");
});
test("a start or end is recorded once per session; a later turn end replaces only the turn-end time", t => {
  const d = temp(t), ev = (e, s) => ({ hook_event_name: e, session_id: s });
  P.record(d, "claude2", "SessionStart", ev("SessionStart", "s1"), new Date("2026-12-07T10:00:00Z")); P.record(d, "claude2", "SessionStart", ev("SessionStart", "s1"), new Date("2026-12-07T11:00:00Z"));
  P.record(d, "claude2", "Stop", ev("Stop", "s1"), new Date("2026-12-07T10:05:00Z")); P.record(d, "claude2", "Stop", ev("Stop", "s1"), new Date("2026-12-07T10:30:00Z"));
  const s = P.readRecords(d, "claude2").sessions[0]; assert.equal(s.started, "2026-12-07T10:00:00.000Z"); assert.equal(s.lastTurnEnded, "2026-12-07T10:30:00.000Z"); assert.equal(s.ended, null);
});
test("concurrent writers in separate processes lose and duplicate nothing and never store prompt text", t => {
  const d = temp(t), script = path.join(__dirname, "..", "tools", "coordination", "session-pilot.js"), { spawnSync } = require("node:child_process");
  const run = (event, session) => spawnSync(process.execPath, [script, event, "claude1", d], { input: JSON.stringify({ hook_event_name: event, session_id: session, message: "SECRET prompt", transcript_path: "/home/u/t.jsonl" }), encoding: "utf8" });
  for (let i = 0; i < 8; i++) { run("SessionStart", "p" + i); run("Stop", "p" + i); }
  const recs = P.readRecords(d, "claude1"); assert.equal(recs.records.length, 16); assert.equal(recs.invalid, 0); assert.doesNotMatch(JSON.stringify(recs), /SECRET|transcript|"p\d"/);
});
test("stdin is read in bounded chunks: an oversized payload is refused without being held in memory", t => {
  const d = temp(t), f = path.join(d, "in"); fs.writeFileSync(f, "a".repeat(P.STDIN_MAX + 1)); let fd = fs.openSync(f, "r"); try { assert.equal(P.readBounded(fd), null); } finally { fs.closeSync(fd); }
  fs.writeFileSync(f, JSON.stringify({ ok: 1 })); fd = fs.openSync(f, "r"); try { assert.equal(P.readBounded(fd), '{"ok":1}'); } finally { fs.closeSync(fd); }
  fs.writeFileSync(f, "b".repeat(P.STDIN_MAX)); fd = fs.openSync(f, "r"); try { assert.equal(P.readBounded(fd).length, P.STDIN_MAX, "exactly at the limit is accepted"); } finally { fs.closeSync(fd); }
});
test("lane binding: a launcher-set REPUBLIC_LANE for another lane records nothing and injects no context; unset is allowed", t => {
  const d = temp(t), ev = { hook_event_name: "Stop", session_id: "x" };
  assert.equal(P.record(d, "claude1", "Stop", ev, new Date(), { REPUBLIC_LANE: "claude2" }), false); assert.equal(P.readRecords(d, "claude1").records.length, 0);
  assert.equal(P.record(d, "claude1", "Stop", ev, new Date(), { REPUBLIC_LANE: "claude1" }), true); assert.equal(P.record(d, "claude1", "Stop", { ...ev, session_id: "y" }, new Date(), {}), true);
  const script = path.join(__dirname, "..", "tools", "coordination", "session-pilot.js"), { spawnSync } = require("node:child_process");
  const r = spawnSync(process.execPath, [script, "SessionStart", "claude1", d], { input: JSON.stringify({ hook_event_name: "SessionStart", session_id: "z" }), encoding: "utf8", env: { ...process.env, REPUBLIC_LANE: "claude2" } });
  const out = JSON.parse(r.stdout).hookSpecificOutput.additionalContext; assert.match(out, /lane mismatch/); assert.doesNotMatch(out, /Coordination data for/); assert.equal(P.readRecords(d, "claude1").records.filter(x => x.event === "SessionStart").length, 0);
});
test("verify flags one session in two lanes and turn/end records with no start in their lane", t => {
  const d = temp(t), e = (ev, s) => ({ hook_event_name: ev, session_id: s });
  P.record(d, "claude1", "SessionStart", e("SessionStart", "a")); P.record(d, "claude2", "SessionStart", e("SessionStart", "b")); assert.equal(P.verify(d).ok, true);
  P.record(d, "claude2", "SessionStart", e("SessionStart", "a")); const v = P.verify(d); assert.equal(v.ok, false); assert.equal(v.crossLane.length, 1); assert.deepEqual(v.crossLane[0].lanes.sort(), ["claude1", "claude2"]);
  const d2 = temp(t); P.record(d2, "freebuff", "Stop", e("Stop", "orphan")); assert.equal(P.verify(d2).orphans.length, 1);
});
test("lane folders are private to their owner where the platform supports modes", t => {
  if (process.platform === "win32") return; const d = temp(t); P.record(d, "claude1", "Stop", { hook_event_name: "Stop", session_id: "m" });
  assert.equal(fs.statSync(path.join(d, "claude1", "events")).mode & 0o077, 0); assert.equal(fs.statSync(path.join(d, "claude1", "events", fs.readdirSync(path.join(d, "claude1", "events"))[0])).mode & 0o077, 0);
});
test("startup defaults to only one non-shell hook; activity opt-in and advisory", t => {
  const d = temp(t), s = P.settings(d, "claude1"); assert.deepEqual(Object.keys(s.hooks), ["SessionStart"]); const h = s.hooks.SessionStart[0].hooks[0]; assert.equal(h.command, process.execPath); assert.equal(h.args[2], "claude1"); assert.deepEqual(Object.keys(P.settings(d, "claude2", true).hooks), ["SessionStart", "Stop", "StopFailure", "SessionEnd"]);
});
test("fresh snapshot only, missing/stale/future/wrong actor fail closed", t => {
  const d = temp(t), actor = "claude1", dir = P.lane(d, actor); fs.mkdirSync(dir); const f = path.join(dir, "snapshot.json"), now = Date.now(); const context = "Coordination data for claude1, rev 67 [shared registry, read 0 min ago].";
  assert.match(P.snapshot(d, actor, now), /unavailable/); const x = { actor, store: P.STORE, at: new Date(now).toISOString(), context }; fs.writeFileSync(f, JSON.stringify(x)); assert.equal(P.snapshot(d, actor, now), context); assert.match(P.snapshot(d, actor, now + P.TTL), /stale/); assert.match(P.snapshot(d, actor, now - 1), /stale/); x.actor = "claude2"; fs.writeFileSync(f, JSON.stringify(x)); assert.match(P.snapshot(d, actor, now), /unavailable/);
});
test("a record copied under another file name (moved between sessions or events) is invalid, not trusted", t => {
  const d = temp(t); P.record(d, "claude1", "Stop", { hook_event_name: "Stop", session_id: "one" }); const dir = path.join(d, "claude1", "events"), f = fs.readdirSync(dir)[0];
  fs.copyFileSync(path.join(dir, f), path.join(dir, "0".repeat(32) + ".Stop.json")); const r = P.readRecords(d, "claude1"); assert.equal(r.records.length, 1); assert.equal(r.invalid, 1);
});
