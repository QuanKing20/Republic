// Claude 2 QA lane: found by running ESLint's recommended rules over tools/ and tests/ (no-dupe-else-if). The "Integration staging" commit 381746c
// left a byte-identical copy of the `gui` command at the end of qa.js's command chain, which could never run. A command defined twice means one
// of the two edits is dead and a later change may land in the wrong copy.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "tools", "qa", "qa.js"), "utf8");
const commands = [...src.matchAll(/^\s*(?:else )?if \(cmd === "([a-z:-]+)"\)/gm)].map(m => m[1]);
test("every qa.js command is handled by exactly one branch", () => {
  assert.ok(commands.length >= 10, "the scan finds the command chain (" + commands.length + " commands)");
  const dup = commands.filter((c, i) => commands.indexOf(c) !== i);
  assert.deepEqual(dup, [], "duplicate command branches: " + dup.join(", "));
});
test("the duplicate-command check can fail", () => {
  const sample = ['  if (cmd === "a") {}', '  else if (cmd === "b") {}', '  else if (cmd === "a") {}'].join("\n");
  const found = [...sample.matchAll(/^\s*(?:else )?if \(cmd === "([a-z:-]+)"\)/gm)].map(m => m[1]);
  assert.deepEqual(found.filter((c, i) => found.indexOf(c) !== i), ["a"]);
});
