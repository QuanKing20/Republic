"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const root = path.resolve(__dirname, "..");

test("root launcher loads election-night script and scoped styles exactly once", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m => m[1]);
  const styles = [...html.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"/g)].map(m => m[1]);
  const har = fs.readFileSync(path.join(root, "tests/harness.js"), "utf8");
  const order = JSON.parse("[" + har.match(/ORDER = \[([^\]]*)\]/)[1] + "]");
  assert.equal(scripts.filter(s => s === "src/nightview.js").length, 1);
  assert.equal(scripts.indexOf("src/nightview.js"), scripts.indexOf("src/hq.js") + 1);
  assert.ok(scripts.indexOf("src/nightview.js") < scripts.indexOf("src/story.js"));
  assert.equal(order.indexOf("nightview"), order.indexOf("hq") + 1);
  assert.equal(styles.filter(s => s === "src/night.css").length, 1);
  for (const file of ["src/nightview.js", "src/night.css"]) assert.ok(fs.statSync(path.join(root, file)).isFile());
});
