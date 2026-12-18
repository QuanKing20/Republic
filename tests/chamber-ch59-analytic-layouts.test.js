"use strict";
// CH59 — differentiated analytic layouts and sparse-state contract tests (comparison overlay only).
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const dir = path.join(__dirname, "..", "tools/qa/comparison-v8_4_3");
const read = p => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const css = read(path.join(dir, "chamber-ch59.css")), js = read(path.join(dir, "chamber-ch59.js")), build = read(path.join(dir, "build.py"));

test("CH59 stylesheet is fully scoped to the default-off switch", () => {
  const sels = css.replace(/\/\*[\s\S]*?\*\//g, "").split("}").map(b => b.split("{")[0].trim()).filter(Boolean);
  assert.ok(sels.length >= 40);
  for (const g of sels) for (const s of g.split(",")) assert.match(s.trim(), /^html\[data-ch59="on"\] /, "unscoped selector: " + s);
});
test("each analytic screen has its own composition rules", () => {
  for (const t of ["Justice", "Economy", "Energy", "History"]) assert.ok(css.includes(`[data-screen="${t}"] .economic-report { grid-template-columns`), t);
  const cols = ["330px minmax(0, 1fr) minmax(0, 1fr)", "minmax(0, 1.7fr) minmax(0, 1fr)", "minmax(0, 1.5fr) minmax(280px, 1fr)", "minmax(0, 1.4fr) minmax(0, 1fr)"];
  assert.equal(new Set(cols.map(c => css.includes(c))).size, 1); assert.ok(cols.every(c => css.includes(c)));
});
test("CH59 script is post-render, read-only, text-only and default off", () => {
  assert.doesNotMatch(strip(js), /Math\.random|\brnd\(|innerHTML|insertAdjacentHTML|\bG\.\w+(\.\w+)*\s*=[^=]|\bNG\.\w+\s*=[^=]|localStorage/);
  assert.match(js, /set\(q === "on"\)/); assert.match(js, /KeyG/); assert.match(js, /textContent/);
});
test("sparse states state only facts read from the game and link to real tabs", () => {
  assert.match(js, /G\.bills/); for (const t of ["Legislature", "Draft", "People"]) assert.ok(js.includes(`"${t}"`));
  assert.doesNotMatch(strip(js), /Q[1-4] 20\d\d/);
});
test("energy shared-constraint note dedupes only identical text and hides nothing else", () => {
  assert.match(js, /n >= 2/); assert.match(js, /s\.textContent === txt/);
});
test("build layers over V8.4.2 and leaves earlier files alone", () => {
  assert.match(build, /dist\/ChamberV842/); assert.match(build, /ChamberV843/); assert.match(build, /ch58\.css/);
  assert.doesNotMatch(build, /src\/(sim|ui)\.js/);
});
