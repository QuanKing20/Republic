"use strict";
// tools/lib/open-career.js clicks through the real new-career wizard for the older playtest scripts. When the wizard changes, the scripts used to time out at the opening and verify
// nothing (the legacy tool census). This test fails the day a selector the opener uses stops existing in src/menu.js, and keeps the opening code in one place.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const ROOT = path.join(__dirname, ".."), menu = fs.readFileSync(path.join(ROOT, "src/menu.js"), "utf8"), opener = fs.readFileSync(path.join(ROOT, "tools/lib/open-career.js"), "utf8");
const { PARTY, SEAT, PRI } = require("../tools/lib/open-career");

test("open-career: every selector the opener clicks or fills exists in the wizard", () => {
  for (const id of ["ng-nm", "ng-st", "ng-sd", "wnext", "pfg"]) { assert.ok(menu.includes(`id="${id}"`) || menu.includes(`id=${id}`) || new RegExp(`\\b${id}\\b`).test(menu), "#" + id + " is gone from src/menu.js"); assert.ok(opener.includes("#" + id), "the opener no longer uses #" + id); }
  for (const g of ["pa", "pri", "start", "se"]) { assert.ok(menu.includes(`data-g="${g}"`), `data-g="${g}" is gone from src/menu.js`); assert.ok(opener.includes(`data-g="${g}"`) || opener.includes(`[data-g=\\"${g}\\"]`), `the opener no longer uses data-g=${g}`); }
  assert.ok(menu.includes("startFresh()"), "startFresh() is gone: the opener's blank-page button");
  assert.ok(menu.includes('class="pfo') || menu.includes("pfo"), "the portrait gallery option class pfo is gone");
});
test("open-career: party, seat and priority names map to the values the wizard uses", () => {
  assert.deepEqual([PARTY.Democrat, PARTY.Republican, PARTY.Independent], ["D", "R", "I"]);
  assert.deepEqual([SEAT.Safe, SEAT.Competitive, SEAT.Uphill], ["safe", "comp", "up"]);
  for (const v of Object.values(PRI)) assert.ok(menu.includes(`"${v}"`) || fs.readFileSync(path.join(ROOT, "src/data.js"), "utf8").includes(v), "priority id " + v + " is not in the game");
});
test("open-career: the playtest scripts that were stale at the opening use the shared opener, and no old opening remains", () => {
  const ported = ["playtest-m6", "playtest-m7", "playtest-m7-exec", "playtest-m8", "playtest-m8-econ", "playtest-m8-exec", "playtest-m9", "playtest-m10", "playtest-m11"];
  for (const f of ported) { const s = fs.readFileSync(path.join(ROOT, "tools", f + ".js"), "utf8"); assert.match(s, /openCareer\(p,/, f + " opens through the shared opener"); assert.ok(!/\.usmap path\[data-id/.test(s) && !/Begin your career/.test(s), f + " still has the old one-page opening"); }
});
test("open-career: a playtest script that sees a page error exits non-zero instead of printing it and passing", () => {
  for (const f of ["playtest-m6", "playtest-m7", "playtest-m7-exec", "playtest-m8", "playtest-m8-econ", "playtest-m8-exec", "playtest-m9", "playtest-m10", "playtest-m11"])
    assert.match(fs.readFileSync(path.join(ROOT, "tools", f + ".js"), "utf8"), /if \(errs\.length\) process\.exitCode = 1/, f + " must fail on page errors");
});
