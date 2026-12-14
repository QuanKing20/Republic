"use strict";
// Repository intelligence: the scanner must not read words inside text as symbols, and the map must name the file that
// declares a symbol, the files that call it, the load order and the possible tests.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { build, search, stripNoise, parseFile } = require("../tools/dev/depmap");
const { briefing } = require("../tools/dev/brief");

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "depmap-"));
function tree(files) {
  const dir = tmp();
  for (const [name, text] of Object.entries(files)) { const p = path.join(dir, name); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text.replace(/\n/g, "\r\n")); }
  return dir;
}
const kept = src => stripNoise(src).replace(/\s/g, "");

test("text, comments, template text and regex bodies are not code", () => {
  const src = [
    '// function inComment(){}',
    '/* function inBlock(){} */',
    'const a = "function inString(){}";',
    "const b = 'function inSingle(){}';",
    "const c = `function inTemplate(){}`;",
    "const d = /function inRegex\\(/;",
    "function real(){ return `${helper(1)} and text` }",
  ].join("\n");
  const found = parseFile("src/x.js", src).defs.map(d => d.name);
  assert.deepEqual(found.filter(n => /^in/.test(n)), [], "no declaration may come from text or a comment");
  assert.ok(found.includes("real"), "a real declaration is found");
  assert.ok(/\bhelper\b/.test(stripNoise(src)), "code inside ${} stays visible");
  assert.ok(!/text/.test(stripNoise(src)), "template text is blanked");
});

test("an apostrophe in template text cannot swallow the code after it", () => {
  const src = "const s = `don't`; function after(){ return 1 }";
  assert.ok(parseFile("src/x.js", src).defs.some(d => d.name === "after"));
  assert.ok(kept(src).includes("functionafter()"));
});

test("division is not mistaken for a regular expression", () => {
  const src = "function f(a,b,c){ const r = a / b / c; return r }\nfunction later(){}";
  const names = parseFile("src/x.js", src).defs.filter(d => d.kind !== "value").map(d => d.name);
  assert.deepEqual(names.sort(), ["f", "later"]);
});

test("a name declared in two files is reported, and the first declaration owns it", () => {
  const dir = tree({
    "index.html": '<script src="src/a.js"></script><script src="src/b.js"></script>',
    "src/a.js": "function shared(){ return 1 }\nfunction onlyA(){ return shared() }",
    "src/b.js": "function shared(){ return 2 }\nfunction onlyB(){ return onlyA() }",
    "tests/b.test.js": "test('b', () => { onlyB() })",
  });
  const map = build(dir);
  assert.deepEqual(map.order, ["src/a.js", "src/b.js"]);
  assert.equal(map.defOf("shared").file, "src/a.js");
  assert.deepEqual(map.dupes, [{ name: "shared", files: ["src/a.js", "src/b.js"] }]);
  assert.deepEqual(map.callers("shared"), [{ file: "src/a.js", line: 2 }], "the declaration itself is not a call, and the call site is found");
  assert.deepEqual(map.testsFor("onlyB"), ["tests/b.test.js"]);
  assert.deepEqual(map.fileDeps("src/b.js").after, ["src/a.js"], "onlyB calls onlyA, so b depends on a");
  assert.deepEqual(map.impact("onlyA").levels[0], ["onlyB"], "impact answers who uses a symbol, not what it uses");
  assert.deepEqual(map.impact("shared").levels[0], ["onlyA"]);
});

test("search names the declaring file first and ignores locals as evidence", () => {
  const dir = tree({
    "index.html": '<script src="src/owner.js"></script><script src="src/view.js"></script>',
    "src/owner.js": "function ledgerRecord(s){ return s }\nfunction ledgerWrite(s){ return ledgerRecord(s) }",
    "src/view.js": "function view(){ const record = 1; return record }",
  });
  const map = build(dir), r = search(map, "ledger record");
  assert.equal(r[0].file, "src/owner.js");
  assert.equal(r[0].covered, 2);
  assert.ok(!r.some(f => f.file === "src/view.js"), "a local variable is not a reason to rank a file");
  assert.throws(() => search(map, "  "), /provide a symbol/);
  assert.throws(() => search(map, "ledger", 0), /invalid limit/);
});

test("a briefing is bounded, names the file and carries the rule that binds it", () => {
  const dir = tree({
    "index.html": '<script src="src/sim.js"></script>',
    "src/sim.js": "function saveText(){ return JSON.stringify({SAVE_VER:11}) }\nfunction loadText(t){ return t }",
  });
  const b = briefing(dir, "save load text", { maxChars: 600 });
  assert.ok(b.text.length <= 600, "the briefing respects its budget");
  assert.ok(b.files.includes("src/sim.js"));
  assert.match(b.text, /src\/sim\.js/);
  assert.match(b.text, /SAVE_VER/);
  assert.equal(b.tokens, Math.ceil(b.chars / 4));
  assert.equal(b.revision, "unknown", "a tree without git is reported honestly");
});

test("the real repository map is consistent with its own files", () => {
  const root = path.resolve(__dirname, ".."), map = build(root);
  assert.ok(map.files.length >= 50, "source files are indexed");
  assert.ok(map.order.length >= map.files.length, "index.html loads every source file");
  const office = map.bySymbol.get("lawLedger");
  assert.equal(office.file, "src/office.js");
  const sites = map.callers("lawLedger");
  assert.ok(sites.length >= 1, "lawLedger is called");
  assert.ok(!sites.some(s => s.file === "src/office.js" && s.line === office.line), "its declaration is not reported as a call");
});
