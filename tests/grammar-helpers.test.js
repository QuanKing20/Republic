// The helpers that build English sentences: number agreement, a/an by sound, sentence capitals.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), vm = require("vm");
const src = fs.readFileSync(path.join(__dirname, "..", "desktop-preview/src/util.js"), "utf8");
const grab = name => { const m = new RegExp("^(?:const " + name + "=.*|\\/\\*[^\\n]*\\*\\/\\nconst " + name + "=.*)$", "m").exec(src); assert.ok(m, name + " not found"); return m[0]; };
const ctx = vm.createContext({});
vm.runInContext([grab("nn"), grab("capFirst"), grab("aAn"), grab("msign"), grab("sg")].join("\n"), ctx);
const run = c => vm.runInContext(c, ctx);
test("nn agrees a noun with its number", () => {
  assert.equal(run('nn(1,"seat")'), "1 seat");
  assert.equal(run('nn(0,"seat")'), "0 seats");
  assert.equal(run('nn(3,"seat")'), "3 seats");
  assert.equal(run('nn(1,"year")'), "1 year");
  assert.equal(run('nn(-1,"point")'), "-1 point");
});
test("aAn picks a or an by how the next word is spoken", () => {
  for (const w of ["engineer", "electrician", "earthquake", "8", "11", "18", "85", "8.5"]) assert.equal(run(`aAn(${JSON.stringify(w)})`), "an", w);
  for (const w of ["teacher", "hurricane", "7", "12", "19", "30", "0.8"]) assert.equal(run(`aAn(${JSON.stringify(w)})`), "a", w);
});
test("capFirst raises only the first letter", () => {
  assert.equal(run('capFirst("cut sales tax by 1 point; add funds")'), "Cut sales tax by 1 point; add funds");
  assert.equal(run('capFirst("")'), "");
});

test("per-person budget amounts carry thousands separators", () => {
  const fs = require("fs"), path = require("path"), src = f => fs.readFileSync(path.join(__dirname, "..", "desktop-preview/src", f), "utf8");
  assert.doesNotMatch(src("economy.js") + src("econui.js"), /\$\$\{Math\.round\((rv|tot|h\.rv|h\.tot)\)\}/, "state budget money is formatted with pdl()");
  assert.match(src("economy.js"), /pdl=n=>Math\.round\(n\)\.toLocaleString\("en-US"\)/);
});

test("sg signs numbers with a true minus and never shows negative zero", () => {
  assert.equal(run('sg(1.2)'), "+1.2");
  assert.equal(run('sg(-0.4)'), "−0.4");
  assert.equal(run('sg(0)'), "0.0");
  assert.equal(run('sg(-0.04)'), "0.0");
  assert.equal(run('sg(0.04)'), "0.0");
  assert.equal(run('sg(1.2,0)'), "+1");
  assert.equal(run('sg(-0.4,0)'), "0");
});
