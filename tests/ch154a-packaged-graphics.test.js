"use strict";
// CH154A — packaged graphics recovery guards (presentation-only changes).
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");

test("CH67 moves the Laws/Stories overview out of the hidden original view into the active workspace", () => {
  const js = read("desktop-preview/src/chamber-ch67.js");
  assert.match(js, /function mount\(main, fn\)/);
  assert.match(js, /if \(main\.querySelector\(":scope > \.ch67-ws"\)\) return;/);
  assert.match(js, /const overview = orig\.querySelector\("\.cp-laws, \.cp-stories"\);/);
  assert.match(js, /const bar = ws\.querySelector\("\.ch67-bar"\);\s*\n\s*if \(bar\) bar\.after\(overview\); else ws\.prepend\(overview\);/);
  const move = js.indexOf('const overview = orig.querySelector(".cp-laws, .cp-stories");');
  const append = js.indexOf("main.append(ws, orig);", move);
  assert.ok(move > 0 && append > move, "overview must move before the workspace and original view are appended");
  assert.doesNotMatch(js.slice(move, append), /appendChild\(overview\)|orig\.append\(overview\)/, "overview must leave .ch67-orig, not be cloned or duplicated");
});

test("desktop command bar keeps a clear gap for the Open your desk decision button", () => {
  const css = read("desktop-preview/src/ch146-desktop-polish.css");
  assert.doesNotMatch(css, /body\[data-shell="a"\] #bar\.cmd \{ gap: 5px;/);
  const m = css.match(/body\[data-shell="a"\] #bar\.cmd \{ gap: (\d+)px (\d+)px;/);
  assert.ok(m, "the narrow desktop bar gap must be explicit");
  assert.ok(+m[2] >= 10, "column gap must keep the decision button clear of the next-election label");
});

test("centerpiece and compact People CSS do not clip names, titles or chart labels", () => {
  const ui4 = read("desktop-preview/src/ui4.css");
  assert.doesNotMatch(ui4, /\.cp \.cp-ag-t b\{[^}]*white-space:nowrap;overflow:hidden/);
  assert.doesNotMatch(ui4, /\.cp \.cp-ag-t small\{[^}]*white-space:nowrap;overflow:hidden/);
  assert.doesNotMatch(ui4, /\.cps-card b\{[^}]*-webkit-line-clamp:2/);
  assert.doesNotMatch(ui4, /\.gv-stack em\{[^}]*white-space:nowrap;overflow:hidden/);
  const pid = read("desktop-preview/src/pid75.css");
  assert.match(pid, /header\.scene\[data-k="people"\] \.scene-paint,html\.pid75-compact header\.scene\[data-k="people"\] \.people-strip,html\.pid75-compact header\.scene\[data-k="people"\] img\{display:none\}/);
});

test("packaged launcher visual regression script checks visibility, duplicates, errors, overflow and Open your desk", () => {
  const file = "candidate-qa/ch154a-packaged-graphics.cjs";
  cp.execFileSync(process.execPath, ["--check", path.join(root, file)]);
  const s = read(file);
  for (const needle of [
    "centerpiece not visible in active view",
    "centerpiece still inside hidden .ch67-orig",
    "expected one .cp-laws directly in .ch67-ws",
    "expected one .cp-stories directly in .ch67-ws",
    "duplicate/hidden/lost centerpiece",
    "document horizontal overflow",
    "runtime errors",
    "Open your desk button is too close to next-election text",
    "command bar overlaps the content column",
    "1280x720-125",
    "1440x900-125",
    "tempInventoryMissing",
  ]) assert.ok(s.includes(needle), "missing QA assertion/marker: " + needle);
  assert.doesNotMatch(s, /writeFileSync\([^)]*tools\/runtime-profile/, "QA must not edit the shared runtime profile");
});
