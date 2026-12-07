"use strict";
// Opt-in local pilot. No shared writes, no transcript access, no completion claims.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");
const ACTORS = new Set(["claude1", "claude2", "freebuff", "chatgpt"]);
const EVENTS = new Set(["SessionStart", "Stop", "StopFailure", "SessionEnd"]);
const STORE = "git:https://github.com/QuanKing20/Republic.git#coordination/registry";
const MAX_BYTES = 1200, TTL = 15 * 60 * 1000;
// Retention: at most SESSIONS sessions per lane, at most one file per (session, event), so a lane never holds more than SESSIONS * 4 records. Stop and StopFailure keep only the LATEST time
// (a turn count cannot be kept correctly under concurrent writers), SessionStart and SessionEnd keep the FIRST, and when a new session needs room the OLDEST session is dropped whole.
// The earlier design had 256 permanent slots: after 256 turns every later event, including SessionEnd, was silently refused.
const SESSIONS = 64, STDIN_MAX = 65536, FILES = SESSIONS * 4 + 8;
const LATEST = new Set(["Stop", "StopFailure"]);
function lane(root, actor) {
  if (!ACTORS.has(actor) || !path.isAbsolute(root)) throw Error("invalid pilot lane");
  return path.join(root, actor);
}
/** REPUBLIC_LANE, when the launcher sets it for ONE process (never globally), must equal the lane this settings file belongs to; a mismatch means the file was applied to the wrong session. */
function bound(actor, env = process.env) { const l = env && env.REPUBLIC_LANE; return l === undefined || l === "" || l === actor; }
const keyOf = hash => hash.slice(0, 32);
function evict(dir, keep) {
  const now = Date.now(), groups = new Map();
  for (const name of fs.readdirSync(dir)) {
    const f = path.join(dir, name);
    try {
      const st = fs.statSync(f);
      if (name.endsWith(".tmp")) { if (now - st.mtimeMs > 60000) fs.rmSync(f, { force: true }); continue; }
      const k = name.split(".")[0], g = groups.get(k) || { newest: 0, files: [] }; g.newest = Math.max(g.newest, st.mtimeMs); g.files.push(f); groups.set(k, g);
    } catch { /* removed by another writer */ }
  }
  groups.delete(keep);
  if (groups.size < SESSIONS) return;
  const oldest = [...groups.entries()].sort((x, y) => x[1].newest - y[1].newest).slice(0, groups.size - SESSIONS + 1);
  for (const [, g] of oldest) for (const f of g.files) fs.rmSync(f, { force: true });
}
function record(root, actor, event, input, at = new Date(), env = process.env) {
  if (!bound(actor, env)) return false;
  if (!EVENTS.has(event) || input?.hook_event_name !== event || typeof input.session_id !== "string" || !input.session_id || input.session_id.length > 512) return false;
  const dir = path.join(lane(root, actor), "events"); fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const hash = crypto.createHash("sha256").update(input.session_id).digest("hex"), file = path.join(dir, `${keyOf(hash)}.${event}.json`);
  const row = { actor, event, at: at.toISOString(), session: hash };
  if (!LATEST.has(event) && fs.existsSync(file)) return true;      // SessionStart / SessionEnd happen once per session: the first record stands
  evict(dir, keyOf(hash));
  const tmp = `${file}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  try { fs.writeFileSync(tmp, JSON.stringify(row), { flag: "wx", mode: 0o600 }); fs.renameSync(tmp, file); return true; }
  catch { try { fs.rmSync(tmp, { force: true }); } catch { /* best effort */ } return false; }
}
function readRecords(root, actor) {
  const dir = path.join(lane(root, actor), "events"), records = []; let invalid = 0, names = [];
  try { names = fs.readdirSync(dir).filter(n => !n.endsWith(".tmp")).slice(0, FILES); } catch (e) { if (e.code !== "ENOENT") invalid++; }
  for (const name of names) {
    try {
      const f = path.join(dir, name); if (fs.statSync(f).size > 512) { invalid++; continue; }
      const r = JSON.parse(fs.readFileSync(f, "utf8"));
      if (Object.keys(r).sort().join(",") !== "actor,at,event,session" || r.actor !== actor || !EVENTS.has(r.event) || !Number.isFinite(Date.parse(r.at)) || !/^[a-f0-9]{64}$/.test(r.session) || name !== `${keyOf(r.session)}.${r.event}.json`) { invalid++; continue; }
      records.push(r);
    } catch { invalid++; }
  }
  records.sort((x, y) => Date.parse(x.at) - Date.parse(y.at) || x.event.localeCompare(y.event));
  const by = new Map(); for (const r of records) { const s = by.get(r.session) || { session: r.session.slice(0, 12), started: null, lastTurnEnded: null, failedTurnAt: null, ended: null }; if (r.event === "SessionStart") s.started = r.at; else if (r.event === "Stop") s.lastTurnEnded = r.at; else if (r.event === "StopFailure") s.failedTurnAt = r.at; else s.ended = r.at; by.set(r.session, s); }
  return { actor, records, sessions: [...by.values()], invalid, limits: { sessions: SESSIONS, filesPerLane: SESSIONS * 4 }, advisory: true, authorizes: false,
    note: "A Stop record is the end of one AI turn and SessionEnd the end of a session. Neither says that any task is complete or tested." };
}
/** Cross-lane check over every lane under one root: the same session in two lanes, or turn/end records with no start in that lane, means a settings file was applied to the wrong session. */
function verify(root) {
  const seen = new Map(), orphans = []; let invalid = 0;
  for (const actor of ACTORS) { const r = readRecords(root, actor); invalid += r.invalid; for (const s of r.sessions) { (seen.get(s.session) || seen.set(s.session, []).get(s.session)).push(actor); if (!s.started && (s.lastTurnEnded || s.ended || s.failedTurnAt)) orphans.push({ actor, session: s.session }); } }
  const crossLane = [...seen.entries()].filter(([, a]) => a.length > 1).map(([session, lanes]) => ({ session, lanes }));
  return { ok: !crossLane.length && !orphans.length && !invalid, crossLane, orphans, invalid, advisory: true, authorizes: false };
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
  const dir = lane(root, actor); fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const dest = path.join(dir, "settings.json"), snap = path.join(dir, "snapshot.json");
  if (fs.existsSync(dest) || fs.existsSync(snap)) throw Error("use a new isolated pilot root");
  const started = Date.now(), run = spawnSync(process.execPath, [path.join(__dirname, "cli.js"), "context", `--as=${actor}`, `--store=${STORE}`, `--cache=${path.join(dir, "cache")}`], { cwd: path.resolve(__dirname, "../.."), encoding: "utf8", timeout: 15000, maxBuffer: 8192, windowsHide: true });
  const context = (run.stdout || "").trim();
  if (run.status !== 0 || !context.startsWith(`Coordination data for ${actor},`) || !context.includes("[shared registry") || Buffer.byteLength(context) > MAX_BYTES) throw Error("fresh shared context not available; no hook installed");
  fs.writeFileSync(snap, JSON.stringify({ actor, store: STORE, at: new Date(started).toISOString(), context }), { flag: "wx", mode: 0o600 });
  fs.writeFileSync(dest, JSON.stringify(settings(root, actor, activity), null, 2), { flag: "wx", mode: 0o600 });
  return { actor, settings: dest, contextBytes: Buffer.byteLength(context), readMs: Date.now() - started, activity, context };
}
/** Reads at most `max` bytes of stdin in small chunks and gives up as soon as the limit is passed, so a hostile or runaway payload is never held in memory (the earlier readFileSync read it all first). */
function readBounded(fd = 0, max = STDIN_MAX) {
  const chunks = [], buf = Buffer.alloc(8192); let total = 0, again = 0;
  for (;;) {
    let n; try { n = fs.readSync(fd, buf, 0, buf.length, null); } catch (e) { if (e.code === "EOF") break; if (e.code === "EAGAIN" && again++ < 400) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5); continue; } throw e; }
    if (!n) break; total += n; if (total > max) return null; chunks.push(Buffer.from(buf.subarray(0, n)));
  }
  return Buffer.concat(chunks).toString("utf8");
}
function main() {
  const [command, actor, root, option] = process.argv.slice(2);
  if (command === "prepare") { console.log(JSON.stringify(prepare(root, actor, option === "--activity"), null, 2)); return; }
  if (command === "summary") { console.log(JSON.stringify(readRecords(root, actor), null, 2)); return; }
  if (command === "verify") { const v = verify(actor); console.log(JSON.stringify(v, null, 2)); process.exitCode = v.ok ? 0 : 1; return; }
  if (!EVENTS.has(command)) throw Error("invalid event");
  // Hook payload is discarded except for the event and session hash; no prompts, messages or transcript files.
  try { const data = readBounded(); if (data !== null) record(root, actor, command, JSON.parse(data)); } catch { /* advisory only */ }
  if (command === "SessionStart") console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: command, additionalContext: bound(actor) ? snapshot(root, actor) : `Republic coordination lane mismatch: this session was launched for lane ${String(process.env.REPUBLIC_LANE).slice(0, 24).replace(/[^A-Za-z0-9_-]/g, "")}, not ${actor}. No coordination context was injected and nothing was recorded.` } }));
}
if (require.main === module) try { main(); } catch (e) { if (!EVENTS.has(process.argv[2])) { console.error(e.message); process.exitCode = 1; } }
module.exports = { lane, record, readRecords, verify, bound, readBounded, snapshot, settings, SESSIONS, STDIN_MAX, TTL, STORE };
