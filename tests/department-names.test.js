// Federal departments carry their real names.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
test("federal cabinet titles and department names are the real ones", () => {
  const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:24,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  const T = JSON.parse(g.run("JSON.stringify(AGT.F)"));
  assert.equal(T.hlt, "Secretary of Health and Human Services"); assert.equal(T.hou, "Secretary of Housing and Urban Development"); assert.equal(T.wel, "Secretary of Labor");
  assert.equal(g.run("agNm('F','hlt')"), "Department of Health and Human Services"); assert.equal(g.run("agNm('F','hou')"), "Department of Housing and Urban Development");
  assert.equal(g.run("agNm('F','wel')"), "Department of Labor"); assert.equal(g.run("agNm('F','jus')"), "Department of Justice");
});
test("state agencies are not given federal-only names", () => {
  const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:24,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  assert.equal(g.run("agNm('S','hou')"), "State Department of Housing"); assert.equal(JSON.parse(g.run("JSON.stringify(AGT.S)")).wel, "Labor Commissioner");
});
test("no player-facing text still calls an agency 'Labor and Welfare'", () => {
  const fs = require("fs"), path = require("path"), dir = path.join(__dirname, "..", "desktop-preview", "src");
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".js"))) assert.ok(!/Labor and Welfare/.test(fs.readFileSync(path.join(dir, f), "utf8")), f);
});
