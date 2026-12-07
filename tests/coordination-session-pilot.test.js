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
test("fixed slots bound records, no overwrite, wrong actor fails closed", t => {
  const d = temp(t); for (let i = 0; i < P.MAX; i++) assert.equal(P.record(d, "claude1", "Stop", input("Stop")), true);
  assert.equal(P.record(d, "claude1", "Stop", input("Stop")), false); assert.equal(P.readRecords(d, "claude1").records.length, P.MAX);
  const f = path.join(d, "claude1", "events", "0.json"), x = JSON.parse(fs.readFileSync(f)); x.actor = "claude2"; fs.writeFileSync(f, JSON.stringify(x)); assert.equal(P.readRecords(d, "claude1").invalid, 1);
});
test("startup defaults to only one non-shell hook; activity opt-in and advisory", t => {
  const d = temp(t), s = P.settings(d, "claude1"); assert.deepEqual(Object.keys(s.hooks), ["SessionStart"]); const h = s.hooks.SessionStart[0].hooks[0]; assert.equal(h.command, process.execPath); assert.equal(h.args[2], "claude1"); assert.deepEqual(Object.keys(P.settings(d, "claude2", true).hooks), ["SessionStart", "Stop", "StopFailure", "SessionEnd"]);
});
test("fresh snapshot only, missing/stale/future/wrong actor fail closed", t => {
  const d = temp(t), actor = "claude1", dir = P.lane(d, actor); fs.mkdirSync(dir); const f = path.join(dir, "snapshot.json"), now = Date.now(); const context = "Coordination data for claude1, rev 67 [shared registry, read 0 min ago].";
  assert.match(P.snapshot(d, actor, now), /unavailable/); const x = { actor, store: P.STORE, at: new Date(now).toISOString(), context }; fs.writeFileSync(f, JSON.stringify(x)); assert.equal(P.snapshot(d, actor, now), context); assert.match(P.snapshot(d, actor, now + P.TTL), /stale/); assert.match(P.snapshot(d, actor, now - 1), /stale/); x.actor = "claude2"; fs.writeFileSync(f, JSON.stringify(x)); assert.match(P.snapshot(d, actor, now), /unavailable/);
});
