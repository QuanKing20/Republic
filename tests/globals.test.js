// All source files share one global scope, so two top-level functions with the same name silently overwrite each other (this once broke the contest engine).
const test = require("node:test"), assert = require("node:assert");
const fs = require("fs"), path = require("path");
test("no top-level function name is declared in two places", () => {
  const seen = new Map(), dup = [];
  for (const f of fs.readdirSync(path.join(__dirname, "../src")).filter(x => x.endsWith(".js"))) {
    const t = fs.readFileSync(path.join(__dirname, "../src", f), "utf8").split("\n");
    for (const line of t) { const m = /^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/.exec(line); if (!m) continue; if (seen.has(m[1]) && seen.get(m[1]) !== f) dup.push(`${m[1]} in ${seen.get(m[1])} and ${f}`); else if (seen.has(m[1])) dup.push(`${m[1]} twice in ${f}`); seen.set(m[1], f); }
  }
  assert.deepEqual(dup, []);
});
