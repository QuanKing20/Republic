"use strict";
// Task-specific developer briefing from the dependency map: the files a task most likely touches, in load order, with
// their definitions, callers, tests and the project rules those files are bound by. Bounded output, advisory only.
const fs = require("node:fs"), path = require("node:path");
const { build, search } = require("./depmap");

const RULES = [
  { test: f => /save|load|sim\.js$/.test(f), note: "save shape change needs SAVE_VER + a MIGR entry" },
  { test: f => f === "src/parser.js", note: "unsupported bill text must land in `bad` with a reason" },
  { test: f => /^src\/ui|screens|govui|econui|justui|storyui/.test(f), note: "escape player text with esc(); a render must not create people or call rnd()" },
  { test: f => f === "src/policy.js", note: "a provision needs PROV desc/stat/lean/val/tk/on/off/sup and a PARSERS function" },
];

function signatureOf(map, file) {
  const rec = map.files.find(f => f.file === file); if (!rec) return {};
  const code = fs.readFileSync(path.join(map.root, file), "utf8");
  return {
    rnd: /\brnd\s*\(/.test(code), mathRandom: /Math\.random\s*\(/.test(code),
    innerHTML: /innerHTML/.test(code), esc: /\besc\s*\(/.test(code),
    stateWrites: rec.globals.length, save: /SAVE_VER|MIGR\[/.test(code),
  };
}

function briefing(root, task, { maxChars = 2400, files = 4 } = {}) {
  // Caller expansion fills the bounded list with the files that call the best matches: a change usually lands in the
  // module and in its consumers. A file added this way is marked `via` in the briefing.
  const map = build(root), hits = search(map, task, files, { expand: true });
  const git = args => { try { return require("node:child_process").execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch { return null; } };
  const revision = (git(["rev-parse", "HEAD"]) || "unknown\n").trim();
  const dirty = !!(git(["status", "--porcelain"]) || "").trim();
  const lines = [`TASK: ${task}`, `REV: ${revision.slice(0, 9)}${dirty ? " (dirty worktree)" : ""}`, `MAP: ${map.files.length} source files, ${map.defs.length} definitions, ${map.tests.length} test files`];
  const alerts = new Set();
  hits.forEach((h, i) => {
    const sig = signatureOf(map, h.file), deps = map.fileDeps(h.file);
    // Per-symbol call sites: exact, unlike a file-level count, which also picks up same-named locals elsewhere.
    const callers = [];
    for (const hit of h.hits.slice(0, 4)) { const sites = map.callers(hit.name, { limit: 60 }).filter(s => s.file !== h.file); if (sites.length) callers.push(`${hit.name} <- ` + [...new Set(sites.map(s => s.file))].slice(0, 3).join(", ")); }
    lines.push(`\n${i + 1}. ${h.file} (load order ${h.order})${h.via ? ` — calls ${h.via}` : ""}`);
    if (!h.via) lines.push(`   defines ${h.hits.slice(0, 6).map(x => `${x.name}:${x.line}`).join(" ")}`);
    if (callers.length) lines.push(`   used by: ${callers.join("; ")}`);
    if (deps.after.length) lines.push(`   reads symbols from ${deps.after.slice(0, 5).join(", ")}`);
    if (h.tests.length) lines.push(`   tests that name these symbols: ${h.tests.slice(0, 4).join(", ")}`);
    const flags = [];
    if (sig.mathRandom) flags.push("uses Math.random (forbidden: use rnd)");
    if (sig.rnd) flags.push("draws from the seeded rnd stream");
    if (sig.save) flags.push("touches the save version");
    if (sig.stateWrites >= 6) flags.push(`writes G.* (${sig.stateWrites} keys)`);
    if (sig.innerHTML && !sig.esc) flags.push("writes HTML with no esc() in the file");
    if (flags.length) lines.push(`   flags: ${flags.join("; ")}`);
    for (const r of RULES) if (r.test(h.file)) alerts.add(`${h.file}: ${r.note}`);
  });
  if (alerts.size) lines.push(`\nRULES: ` + [...alerts].join(" | "));
  lines.push(`\nADVISORY: lexical map, not a proof of coverage. Run the focused tests above, then the full suite.`);
  let text = lines.join("\n");
  if (text.length > maxChars) text = text.slice(0, maxChars - 40).replace(/\n[^\n]*$/, "") + `\n[trimmed: ${text.length - maxChars + 40} chars]`;
  return { text, chars: text.length, tokens: Math.ceil(text.length / 4), files: hits.map(h => h.file), revision, dirty };
}

if (require.main === module) {
  const args = process.argv.slice(2).filter(a => !a.startsWith("--"));
  const maxArg = process.argv.find(a => a.startsWith("--max=")), json = process.argv.includes("--json");
  if (!args.length) { console.error("usage: node tools/dev/brief.js <task words> [--max=2400] [--json]"); process.exit(2); }
  try {
    const b = briefing(process.cwd(), args.join(" "), maxArg ? { maxChars: +maxArg.split("=")[1] } : {});
    console.log(json ? JSON.stringify({ chars: b.chars, tokens: b.tokens, files: b.files, revision: b.revision, dirty: b.dirty, text: b.text }) : b.text);
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
module.exports = { briefing, signatureOf };
