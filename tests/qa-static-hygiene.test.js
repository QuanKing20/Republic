// Claude 2 QA lane: found by running ESLint's recommended rules over tools/ and tests/ (no-dupe-else-if). The "Integration staging" commit 381746c
// left a byte-identical copy of the `gui` command at the end of qa.js's command chain, which could never run. A command defined twice means one
// of the two edits is dead and a later change may land in the wrong copy.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "tools", "qa", "qa.js"), "utf8");
const COMMAND_BRANCH = /^\s*(?:else )?if \(cmd === "([a-z:-]+)"\)/gm, branches = text => [...text.matchAll(COMMAND_BRANCH)].map(m => m[1]);
const commands = branches(src);
test("every qa.js command is handled by exactly one branch", () => {
  assert.ok(commands.length >= 10, "the scan finds the command chain (" + commands.length + " commands)");
  const dup = commands.filter((c, i) => commands.indexOf(c) !== i);
  assert.deepEqual(dup, [], "duplicate command branches: " + dup.join(", "));
});
test("the duplicate-command check can fail", () => {
  const sample = ['  if (cmd === "a") {}', '  else if (cmd === "b") {}', '  else if (cmd === "a") {}'].join("\n");
  const found = branches(sample); // the same function the real check uses, so the two cannot drift apart
  assert.deepEqual(found.filter((c, i) => found.indexOf(c) !== i), ["a"]);
});

// Issue #65: the neural style gate blocked on every run ("Unexpected scene catalog") because style-recovery.py required the scene manifest
// to list exactly the four reference scenes, but the manifest now lists more. The synthetic self-test needs only Pillow; when Pillow is
// missing the test is reported as skipped with the reason (never as a silent pass), and the dependency-compat workflow always runs it.
const cpx = require("node:child_process");
const havePillow = (() => { try { cpx.execFileSync("python3", ["-I", "-c", "import PIL"], { stdio: "ignore" }); return true; } catch (e) { return false; } })();
test("style recovery accepts a scene catalog larger than the reference set and still refuses a damaged or missing scene", { skip: havePillow ? false : "python3 with Pillow is not installed here; dependency-compat runs this check" }, () => {
  const out = cpx.execFileSync("python3", ["-I", require("node:path").join(__dirname, "../tools/qa/style-recovery-selftest.py")], { encoding: "utf8" });
  assert.match(out, /self-test passed/);
});

// CodeQL js/identity-replacement found three no-op replacements in shipped code (src/almanac.js, src/office.js): a replace whose result can never differ from its input hides a mistake (usually a forgotten capital letter).
test("no source file replaces a literal phrase with itself", () => {
  const fs2 = require("node:fs"), path2 = require("node:path"), dir = path2.join(__dirname, "..", "src"), IDENT = /\.replace\(\/\^?([A-Za-z’' :,.-]{2,})\/[a-z]*,\s*(["'`])\1\2\)/g, hits = [];
  for (const f of fs2.readdirSync(dir).filter(x => x.endsWith(".js"))) for (const m of fs2.readFileSync(path2.join(dir, f), "utf8").matchAll(IDENT)) hits.push(f + ": " + m[0]);
  assert.deepEqual(hits, []);
  const probe = 'x.replace(/^you /,"you ").replace(/ objects: /," objects: ")'; assert.equal([...probe.matchAll(IDENT)].length, 2, "the pattern can fail: it finds both no-ops in the old code");
});
