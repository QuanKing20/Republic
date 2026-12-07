"use strict";
// Opt-in local pilot. No shared writes, no transcript access, no completion claims.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");
const ACTORS = new Set(["claude1", "claude2", "freebuff", "chatgpt"]);
const EVENTS = new Set(["SessionStart", "Stop", "StopFailure", "SessionEnd"]);
const STORE = "git:https://github.com/QuanKing20/Republic.git#coordination/registry";
const MAX = 256, MAX_BYTES = 1200, TTL = 15 * 60 * 1000;
function lane(root, actor) {
  if (!ACTORS.has(actor) || !path.isAbsolute(root)) throw Error("invalid pilot lane");
  return path.join(root, actor);
}
function record(root, actor, event, input, at = new Date()) {
  if (!EVENTS.has(event) || input?.hook_event_name !== event || typeof input.session_id !== "string" || !input.session_id || input.session_id.length > 512) return false;
  const dir = path.join(lane(root, actor), "events"); fs.mkdirSync(dir, { recursive: true });
  const row = { actor, event, at: at.toISOString(), session: crypto.createHash("sha256").update(input.session_id).digest("hex") };
  // Fixed number of exclusive slots: concurrent writers cannot exceed the cap. Never overwrite a record.
  for (let i = 0; i < MAX; i++) {
    try { fs.writeFileSync(path.join(dir, `${i}.json`), JSON.stringify(row), { flag: "wx", mode: 0o600 }); return true; }
    catch (e) { if (e.code !== "EEXIST") throw e; }
  }
  return false;
}
function readRecords(root, actor) {
  const dir = path.join(lane(root, actor), "events"), records = []; let invalid = 0;
  for (let i = 0; i < MAX; i++) {
    try { const f = path.join(dir, `${i}.json`); if (fs.statSync(f).size > 512) { invalid++; continue; }
      const r = JSON.parse(fs.readFileSync(f, "utf8"));
      if (Object.keys(r).sort().join(",") !== "actor,at,event,session" || r.actor !== actor || !EVENTS.has(r.event) || !Number.isFinite(Date.parse(r.at)) || !/^[a-f0-9]{64}$/.test(r.session)) { invalid++; continue; }
      records.push(r);
    } catch (e) { if (e.code !== "ENOENT") invalid++; }
  }
  return { actor, records, invalid, full: records.length + invalid >= MAX, advisory: true, authorizes: false };
}
function snapshot(root, actor, now = Date.now()) {
  const unavailable = "Republic coordination data unavailable or stale; retrieve a fresh read-only brief before acting. No release authorization.";
  try { const f = path.join(lane(root, actor), "snapshot.json"); if (fs.statSync(f).size > 4096) return unavailable;
    const x = JSON.parse(fs.readFileSync(f, "utf8")), age = now - Date.parse(x.at);
    if (x.actor !== actor || x.store !== STORE || !Number.isFinite(age) || age < 0 || age >= TTL || typeof x.context !== "string" || Buffer.byteLength(x.context) > MAX_BYTES || !x.context.startsWith(`Coordination data for ${actor},`) || !x.context.includes("[shared registry")) return unavailable;
    return x.context;
  } catch { return unavailable; }
}
function settings(root, actor, activity = false) {
  lane(root, actor); const eventHook = event => ({ type: "command", command: process.execPath, args: [__filename, event, actor, root], timeout: 5 });
  const hooks = { SessionStart: [{ matcher: "startup", hooks: [eventHook("SessionStart")] }] };
  if (activity) for (const event of ["Stop", "StopFailure", "SessionEnd"]) hooks[event] = [{ hooks: [eventHook(event)] }];
  return { hooks };
}
function prepare(root, actor, activity = false) {
  const dir = lane(root, actor); fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, "settings.json"), snap = path.join(dir, "snapshot.json");
  if (fs.existsSync(dest) || fs.existsSync(snap)) throw Error("use a new isolated pilot root");
  const started = Date.now(), run = spawnSync(process.execPath, [path.join(__dirname, "cli.js"), "context", `--as=${actor}`, `--store=${STORE}`, `--cache=${path.join(dir, "cache")}`], { cwd: path.resolve(__dirname, "../.."), encoding: "utf8", timeout: 15000, maxBuffer: 8192, windowsHide: true });
  const context = (run.stdout || "").trim();
  if (run.status !== 0 || !context.startsWith(`Coordination data for ${actor},`) || !context.includes("[shared registry") || Buffer.byteLength(context) > MAX_BYTES) throw Error("fresh shared context not available; no hook installed");
  fs.writeFileSync(snap, JSON.stringify({ actor, store: STORE, at: new Date(started).toISOString(), context }), { flag: "wx", mode: 0o600 });
  fs.writeFileSync(dest, JSON.stringify(settings(root, actor, activity), null, 2), { flag: "wx", mode: 0o600 });
  return { actor, settings: dest, contextBytes: Buffer.byteLength(context), readMs: Date.now() - started, activity, context };
}
function main() {
  const [command, actor, root, option] = process.argv.slice(2);
  if (command === "prepare") { console.log(JSON.stringify(prepare(root, actor, option === "--activity"), null, 2)); return; }
  if (command === "summary") { console.log(JSON.stringify(readRecords(root, actor), null, 2)); return; }
  if (!EVENTS.has(command)) throw Error("invalid event");
  // Hook payload is discarded except for the event and session hash; no prompts, messages or transcript files.
  try { const data = fs.readFileSync(0, "utf8"); if (Buffer.byteLength(data) <= 65536) record(root, actor, command, JSON.parse(data)); } catch { /* advisory only */ }
  if (command === "SessionStart") console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: command, additionalContext: snapshot(root, actor) } }));
}
if (require.main === module) try { main(); } catch (e) { if (!EVENTS.has(process.argv[2])) { console.error(e.message); process.exitCode = 1; } }
module.exports = { lane, record, readRecords, snapshot, settings, MAX, TTL, STORE };
