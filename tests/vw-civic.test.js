// V9 civic overlay (Elections, Office, Press): scoped stylesheet, overlay script, untouched pinned sources.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), cp = require("child_process");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"), D = "tools/combined/v9-civic/";
test("overlay changes no production source and leaves index.html alone", () => {
  assert.doesNotMatch(read("index.html"), /vw-civic/);
  for (const f of ["src/scenes.js", "src/hq.js"]) assert.doesNotMatch(read(f), /pressPlateH|hqFactsH|map-legend|vw-civic/, f);
  assert.ok(!fs.existsSync(path.join(root, "src/vw-civic.css")) && !fs.existsSync(path.join(root, "src/vw-civic.js")));
});
test("every stylesheet selector is scoped to Elections, Office or Press", () => {
  const css = read(D + "vw-civic.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const sels = css.split("}").map(b => b.split("{")[0].trim()).filter(s => s && !s.startsWith("@"));
  assert.ok(sels.length > 40);
  for (const sel of sels) for (const part of sel.split(",")) assert.match(part.trim(), /data-screen=|data-k="(hq|press)"|^\.hq-facts/, "unscoped selector: " + part.trim());
});
test("overlay script parses, replaces sceneH, draws a newsprint plate and never touches rnd or the news-room painting", () => {
  const js = read(D + "vw-civic.js"), code = js.replace(/\/\/.*$/gm, "");
  new Function(js);
  assert.match(js, /sceneH=function\(kind,kick,title,text,who,seed\)/);
  assert.match(js, /function pressPlateH\(/);
  assert.match(js, /function hqFactsH\(/);
  assert.doesNotMatch(code, /rnd\(|Math\.random|news-room/);
  assert.match(read(D + "vw-civic.css"), /Republican Democratic/);
});
test("build-v9 is syntactically valid and only adds the two overlay files plus the index hook", () => {
  const py = read("tools/combined/build-v9.py");
  assert.match(py, /vw-civic\.css/); assert.match(py, /vw-civic\.js/);
  const r = cp.spawnSync("python3", ["-c", "import ast,sys;ast.parse(open(sys.argv[1]).read())", path.join(root, "tools/combined/build-v9.py")]);
  assert.equal(r.status, 0, String(r.stderr));
});
