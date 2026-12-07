"use strict";
// Black-box check of a Claude Code settings file: runs ONE real client (print mode) against a loopback stub instead of the model API.
// Nothing leaves this computer, no credentials are used, no model tokens are spent. It reports which hooks the client really started,
// what each returned, and the exact text the client put into its model request (so "the model was given X" is observed, not assumed).
//   node tools/coordination/pilot-harness.js <absolute settings.json> [--mode=ok|fail:<http status>] [--needle="Coordination data for"] [--claude=/path/to/claude]
// Uses an empty temporary HOME and a scrubbed environment; the client's own user/project/managed settings are not read.
const http = require("node:http"), cp = require("node:child_process"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const opt = Object.fromEntries(process.argv.slice(3).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return m ? [m[1], m[2] || true] : []; }));
const settings = process.argv[2], mode = opt.mode || "ok", needle = typeof opt.needle === "string" ? opt.needle : "Coordination data for", claude = opt.claude || "claude";
if (!settings || !path.isAbsolute(settings) || !fs.existsSync(settings)) { console.error("usage: pilot-harness.js <absolute settings.json> [--mode=ok|fail:400] [--needle=text] [--claude=path]"); process.exit(2); }
const home = fs.mkdtempSync(path.join(os.tmpdir(), "pilot-home-")), work = fs.mkdtempSync(path.join(os.tmpdir(), "pilot-work-")), reqs = [];
const sse = (n, d) => `event: ${n}\ndata: ${JSON.stringify(d)}\n\n`;
const srv = http.createServer((q, s) => { let b = ""; q.on("data", d => b += d); q.on("end", () => {
  let j = null; try { j = JSON.parse(b); } catch (e) { }
  if (q.url.startsWith("/v1/messages") && j) reqs.push(j);
  const json = (code, o) => { s.writeHead(code, { "content-type": "application/json" }); s.end(JSON.stringify(o)); };
  if (q.url.includes("count_tokens")) return json(200, { input_tokens: 10 });
  if (!q.url.startsWith("/v1/messages")) return json(200, {});
  if (mode.startsWith("fail")) return json(+(mode.split(":")[1] || 400), { type: "error", error: { type: "invalid_request_error", message: "stub: forced failure" } });
  if (j && j.stream) { s.writeHead(200, { "content-type": "text/event-stream" }); return s.end(sse("message_start", { type: "message_start", message: { id: "msg_stub", type: "message", role: "assistant", model: j.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } }) + sse("content_block_start", { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }) + sse("content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "stub reply" } }) + sse("content_block_stop", { type: "content_block_stop", index: 0 }) + sse("message_delta", { type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 2 } }) + sse("message_stop", { type: "message_stop" })); }
  json(200, { id: "msg_stub", type: "message", role: "assistant", model: (j && j.model) || "stub", content: [{ type: "text", text: "stub reply" }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 2 } });
}); });
const texts = x => typeof x === "string" ? [x] : Array.isArray(x) ? x.flatMap(texts) : x && typeof x === "object" ? Object.values(x).flatMap(texts) : [];
srv.listen(0, "127.0.0.1", () => {
  const t0 = process.hrtime.bigint(), env = { PATH: process.env.PATH, HOME: home, USERPROFILE: home, LANG: "C.UTF-8", TERM: "dumb", ANTHROPIC_API_KEY: "local-stub-key", ANTHROPIC_BASE_URL: "http://127.0.0.1:" + srv.address().port, DISABLE_TELEMETRY: "1", DISABLE_AUTOUPDATER: "1", CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1", DISABLE_ERROR_REPORTING: "1" };
  const c = cp.spawn(claude, ["-p", "Use no tools. Say ok.", "--settings", settings, "--model", "haiku", "--max-turns", "1", "--no-session-persistence", "--output-format", "stream-json", "--verbose", "--include-hook-events"], { cwd: work, env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  let out = ""; c.stdout.on("data", d => out += d); const kill = setTimeout(() => c.kill("SIGKILL"), 60000);
  c.on("error", e => { console.error("could not start the client: " + e.message); process.exitCode = 2; });
  c.on("close", code => { clearTimeout(kill); const wallMs = Math.round(Number(process.hrtime.bigint() - t0) / 1e6); srv.close();
    const L = out.trim().split("\n").filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return {}; } }), st = L.filter(e => e.subtype === "hook_started"), rs = L.filter(e => e.subtype === "hook_response"), res = L.find(e => e.type === "result");
    const hooks = rs.map(r => ({ event: r.hook_event, outcome: r.outcome, exit: r.exit_code, stdoutBytes: Buffer.byteLength(r.stdout || ""), ms: Date.parse(r.written_at) - Date.parse((st.find(x => x.hook_id === r.hook_id) || {}).written_at) }));
    const seen = reqs.map(r => { const t = texts(r.messages || []).filter(x => x.includes("SessionStart hook additional context:")).map(x => x.slice(x.indexOf("SessionStart hook additional context:") + 38).split("\n\n# ")[0]); return { model: r.model, hookContext: t[0] || null, containsNeedle: JSON.stringify(r.messages || []).includes(needle) }; });
    console.log(JSON.stringify({ clientExit: code, wallMs, result: res && (res.subtype + "/" + res.terminal_reason), hooksStarted: st.map(s => s.hook_event), hooks, modelRequests: seen.length, modelSaw: seen, authorizes: false }, null, 2));
    fs.rmSync(home, { recursive: true, force: true }); fs.rmSync(work, { recursive: true, force: true }); });
});
