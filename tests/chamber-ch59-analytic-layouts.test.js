"use strict";
// CH59 — differentiated analytic layouts and sparse-state contract tests (comparison overlay only).
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const dir = path.join(__dirname, "..", "tools/qa/comparison-v8_4_3");
const read = p => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const css = read(path.join(dir, "chamber-ch59.css")), js = read(path.join(dir, "chamber-ch59.js")), build = read(path.join(dir, "build.py"));

test("CH59 stylesheet is fully scoped to the default-off switch", () => {
  const sels = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*\{/g, "").split("}").map(b => b.split("{")[0].trim()).filter(Boolean);
  assert.ok(sels.length >= 40);
  const top = g => { const out = []; let d = 0, cur = ""; for (const ch of g) { if (ch === "(" || ch === "[") d++; if (ch === ")" || ch === "]") d--; if (ch === "," && !d) { out.push(cur); cur = ""; } else cur += ch; } out.push(cur); return out; };
  for (const g of sels) for (const s of top(g)) assert.match(s.trim(), /^html\[data-ch59="on"\](\[data-ch59v(="[AB]")?\])? /, "unscoped selector: " + s);
});
test("each analytic screen has its own composition rules", () => {
  for (const t of ["Justice", "Economy", "Energy", "History"]) assert.ok(css.includes(`[data-screen="${t}"]`), t);
  assert.ok(css.includes("grid-template-columns: 330px minmax(0, 1fr)"));
  assert.match(css, /\[data-screen="Economy"\] \.kpis \.kp \{[^}]*flex: 1 1 0/);
  assert.match(css, /\[data-screen="Energy"\] \.kpis \{[^}]*repeat\(auto-fit/);
  assert.match(css, /columns: 2/);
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

test("shell fixes: decision button name contains its visible text, landmarks named, Designs buttons dark on gold", () => {
  assert.match(js, /setAttribute\("aria-label", t\.trim\(\) \+ ", open your desk"\)/);
  assert.match(js, /b\.dataset\.n = b\.textContent/); assert.match(js, /Federalis sidebar/);
  assert.match(css, /dialog:has\(#designTitle\) button \{ color: #1b1204; \}/);
});
