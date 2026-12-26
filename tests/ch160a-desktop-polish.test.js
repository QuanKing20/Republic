"use strict";
// CH160A — desktop graphics and interaction polish guards (presentation-only changes).
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");

test("CH160A stylesheet loads last and ui4 is no longer limited to >= 1000px", () => {
  const html = read("desktop-preview/index.html");
  const ui4 = html.match(/<link[^>]*href="src\/ui4\.css"[^>]*>/);
  assert.ok(ui4, "ui4.css link must exist");
  assert.doesNotMatch(ui4[0], /media=/, "ui4.css must apply at 200% browser zoom (no media min-width gate)");
  const focus = html.indexOf('href="src/ch151-focus.css"');
  const ch160a = html.indexOf('href="src/ch160a-desktop-polish.css"');
  assert.ok(focus > 0 && ch160a > focus, "ch160a polish CSS must load after ch151-focus.css");
  assert.doesNotMatch(html.slice(ch160a), /<link[^>]*rel="stylesheet"/, "ch160a polish CSS should be the last stylesheet");
});

test("Justice centrepiece spans the CH59 report columns and keeps stages in one flex row", () => {
  const css = read("desktop-preview/src/ch160a-desktop-polish.css");
  assert.match(css, /main\.view\[data-screen="Justice"\] \.economic-report > \.cp-justice\s*\{[^}]*column-span:\s*all/);
  assert.match(css, /main\.view\[data-screen="Justice"\] \.economic-report \.cpj-row\s*\{[^}]*display:\s*flex/);
  assert.match(css, /main\.view\[data-screen="Justice"\] \.economic-report \.cpj-row\s*\{[^}]*flex-wrap:\s*nowrap/);
  assert.match(css, /@media \(max-width: 1100px\)\s*\{[^}]*cpj-row\s*\{\s*flex-wrap:\s*wrap;/);
});

test("People header portraits are restored, sized as 50px circles and hidden on narrow windows", () => {
  const css = read("desktop-preview/src/ch160a-desktop-polish.css");
  assert.match(css, /data-screen="People"\] > header\.scene \.people-strip img\s*\{[^}]*display:\s*block !important/);
  assert.match(css, /data-screen="People"\] > header\.scene \.people-strip \.ps\s*\{[^}]*width:\s*50px[^}]*height:\s*50px/);
  assert.match(css, /@media \(max-width: 900px\)\s*\{[^}]*\.people-strip\s*\{\s*display:\s*none !important/);
});

test("Elections becomes a compact campaign screen without touching gameplay state", () => {
  const css = read("desktop-preview/src/ch160a-desktop-polish.css");
  const js = read("desktop-preview/src/raceview.js");
  const elections = read("desktop-preview/src/elections.js");
  assert.match(css, /\.rkv,\s*\n?html\[data-graphics-sprint="1"\] main\.view\[data-screen="Elections"\] \.rkv > \*\s*\{[^}]*min-width:\s*0/);
  assert.match(css, /\.cp\.cp-road\s*\{[^}]*min-width:\s*0[^}]*max-width:\s*100%/);
  assert.match(css, /@media \(max-width: 900px\)\s*\{[\s\S]*?html body \.cp-road table\s*\{\s*min-width:\s*560px/);
  assert.match(css, /\.rkv \.c \.usmap\s*\{[^}]*max-width:\s*360px/);
  assert.match(css, /details\.rk-file:not\(\[open\]\) \.rk-file-g\s*\{\s*display:\s*none/);
  assert.match(js, /const staff=d\.inR\?`<div class="c rk-hq">\$\{hqStaffH\(C\)\}<\/div>`:"";/);
  assert.match(js, /return`\$\{staff\}<details class="rk-file" aria-label="Campaign file"><summary><span class="rk-h">Campaign file<\/span>/);
  assert.match(js, /<div class="rk-file-g"><div>\$\{bits\.join\(""\)\}<\/div><div>\$\{rest\}<\/div><\/div><\/details>/);
  const branch = elections.slice(elections.indexOf('if (tab == "Elections") {'), elections.indexOf('let add = "";'));
  assert.ok(branch.includes('html.search(/<(?:section|details) class="rk-file"/)'), "active race inserts the roadmap before the campaign file");
  assert.match(branch, /if \(\/<div class="rkv \/\.test\(html\) && !\/class="rk-none"\/\.test\(html\)\)/);
  assert.match(branch, /return html\.slice\(0, j\) \+ e \+ html\.slice\(j\)/, "roadmap stays below the active campaign board");
  assert.match(branch, /return e \+ html;/, "no-race Elections still shows the roadmap first");
});

test("200% zoom guards cover Office timeline, Economy stacked bars and rank labels", () => {
  const css = read("desktop-preview/src/ch160a-desktop-polish.css");
  assert.match(css, /\.cp\.cp-career \.cp-tl\s*\{[^}]*display:\s*flex[^}]*flex-wrap:\s*wrap/);
  assert.match(css, /\.cp\.cp-career \.cp-tl li\s*\{[^}]*flex:\s*1 1 46%/);
  assert.match(css, /\.gv-stack\s*\{[^}]*flex-wrap:\s*wrap[^}]*height:\s*auto !important/);
  assert.match(css, /\.gv-stack span\s*\{[^}]*flex:\s*1 0 100% !important/);
  assert.match(css, /\.gv-stack span:not\(:has\(em\)\)::after\s*\{[^}]*content:\s*attr\(title\)/);
  assert.match(css, /\.gv-rank span\s*\{[^}]*white-space:\s*normal[^}]*overflow:\s*visible/);
});

test("CH160A packaged QA covers all 15 real screen keys, 125% scaling, 200% zoom, keyboard, panels and modals", () => {
  const file = "candidate-qa/ch160a-desktop-polish.cjs";
  cp.execFileSync(process.execPath, ["--check", path.join(root, file)]);
  const s = read(file);
  for (const key of ['key: "Office"', 'key: "Stories"', 'key: "People"', 'key: "Elections"', 'key: "Legislature"', 'key: "Draft"', 'key: "Laws"', 'key: "Executive"', 'key: "Courts"', 'key: "Justice"', 'key: "State"', 'key: "Economy"', 'key: "Energy"', 'key: "News"', 'key: "History"']) {
    assert.ok(s.includes(key), "missing real tab key " + key);
  }
  for (const needle of [
    'label: "1280x720-100"', 'label: "1280x720-125"', 'label: "1440x900-100"', 'label: "1440x900-125"', 'label: "1280x720-200zoom"',
    "document horizontal overflow", "clipped text during scroll", "broken visible images",
    "justice centrepiece split across CH59 columns", "header strip portraits hidden",
    "road ahead still above the active campaign", "campaign headquarters staff panel not visible",
    "campaign file is not a disclosure", "past-election map too wide",
    "Poll Watch", "Detailed analysis", "Broadcast", "Print", "first Tab has no visible focus ring",
    "keyboard walk problems", "does not fit viewport", "Escape did not close the dialog",
    "runtime errors", "tempInventoryMissing",
  ]) {
    assert.ok(s.includes(needle), "missing QA assertion/marker: " + needle);
  }
  assert.doesNotMatch(s, /writeFileSync\([^)]*tools\/runtime-profile/, "QA must not edit the shared runtime profile");
  assert.doesNotMatch(s, /readFileSync\([^)]*tools\/runtime-profile[^)]*\)[^;]*writeFileSync\(path\.join\(prof/, "QA must build a temp inventory copy only");
});

test("CH160A owner repin covers exact changed resources and launcher inventory hash", () => {
  const launcher = read("desktop-preview/tools/runtime-profile/launch.cjs");
  assert.match(launcher, /INVENTORY_SHA=/, "shared runtime launcher remains the single launcher");
  const raw = fs.readFileSync(path.join(root,"desktop-preview/tools/runtime-profile/inventory.json"));
  const hash = b => require("node:crypto").createHash("sha256").update(b).digest("hex");
  assert.equal(launcher.match(/INVENTORY_SHA="([a-f0-9]{64})"/)[1], hash(raw));
  const inv = JSON.parse(raw);
  assert.ok(inv && typeof inv === "object", "inventory is a hash map");
  for (const k of ["index.html", "src/ch160a-desktop-polish.css", "src/elections.js", "src/raceview.js"]) {
    assert.equal(inv[k], hash(fs.readFileSync(path.join(root,"desktop-preview",k))), "strict resource hash for " + k);
  }
  for (const [k, v] of Object.entries(inv)) {
    assert.equal(typeof v, "string", "inventory hash for " + k);
    assert.match(v, /^[a-f0-9]{64}$/, "inventory hash is sha256 for " + k);
  }
});
