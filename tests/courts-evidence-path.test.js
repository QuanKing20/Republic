"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
test("Courts capture and review use the same tracked QA directory", () => {
  const root = path.resolve(__dirname, "..");
  const tools = path.join(root, "tools/qa/courts-justice");
  const out = path.join(root, "QA/screenshots/courts-justice");
  const comment = cp.execFileSync(process.execPath, [path.join(tools,"comment.js")], {
    encoding:"utf8", env:{...process.env, FEDERALIS_SHA:"test-sha"}
  });
  const after = JSON.parse(fs.readFileSync(path.join(out,"after/manifest.json")));
  for (const shot of after.shots) {
    for (const name of [shot.shot, shot.full]) {
      assert.ok(fs.existsSync(path.join(out,name)));
      assert.ok(comment.includes("/test-sha/QA/screenshots/courts-justice/" + name));
    }
  }
  if (!fs.existsSync(path.join(out,"before/manifest.json"))) assert.ok(!comment.includes("/before/"));
  assert.ok(fs.readFileSync(path.join(tools,"publish.js"), "utf8").includes('path.join(REPO, "QA", "screenshots", "courts-justice")'));
});
