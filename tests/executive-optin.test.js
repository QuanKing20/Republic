// EXECUTIVE-L2-OPT-IN-INTEGRATION — the setting must be off by default, the shipped screen must come back, and the
// evidence must be the evidence of these exact files. These tests read the source and the runner's own evidence;
// they do not re-run a browser (the runner is the browser test and is run by hand and in CI).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const blob = f => {
  const b = Buffer.from(read(f).replace(/\r\n/g, "\n"));
  return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex");
};
const EV = "QA/screenshots/art-executive-optin/evidence.json";
const ev = () => JSON.parse(read(EV));

test("the preview is a setting that starts off and is loaded with the game", () => {
  const menu = read("src/menu.js");
  assert.match(menu, /const STD=\{[^}]*ex2:0[^}]*\}/, "the default settings do not carry ex2:0 — an existing save would get undefined");
  assert.match(menu, /Executive desk \(preview\)/, "Settings has no Executive desk row");
  assert.match(menu, /stSet\('ex2',/, "the row does not write the setting through stSet");
  const html = read("index.html");
  for (const f of ["src/exdesk.css", "src/exdesk.js", "src/exview.js"]) assert.ok(html.includes('"' + f + '"'), "index.html does not load " + f);
  const at = s => html.indexOf("src/" + s);
  assert.ok(at("exdesk.js") < at("exview.js") && at("exview.js") < at("main.js"), "the adapter must load after the desk and before the game starts");
});

test("the adapter only draws while the setting is on and the Executive tab is open", () => {
  const src = read("src/exview.js");
  assert.match(src, /ST\.ex2/, "the adapter does not read the setting");
  assert.match(src, /tab !== "Executive"/, "the adapter does not check which tab is open");
  assert.match(src, /try \{/, "a mount that fails is not caught");
  assert.match(src, /removeAttribute\("data-exp"\)/, "the fallback does not clear the preview's stylesheet flag");
  assert.match(src, /window\.render = function/, "the adapter does not wrap the shipped render");
  assert.doesNotMatch(src, /G\.[A-Za-z_$][\w$]*\s*=(?!=)/, "the adapter writes game state");
  assert.match(src, /\.focus\(\{ preventScroll: true \}\)/, "focus is not restored after a mount, or restoring it would move the column");
  assert.match(src, /scrollTop/, "the column's scroll position is not restored");
});

test("the shipped desk is a derived copy that names its source and carries the reconciling helper", () => {
  const desk = read("src/exdesk.js");
  assert.match(desk, /Derived from `tools\/qa\/art-director\/prototypes\/executive\.js`/, "the copy does not name the accepted source");
  assert.match(desk, /function xpSigRow\(b\)/, "the reconciling signature row is missing");
  assert.doesNotMatch(desk, /(?<![A-Za-z])sigRowH\(/, "the desk still calls the L2-lineage-only sigRowH");
  assert.match(desk, /window\.EXPROTO/, "the desk no longer exposes the renderer the adapter mounts");
  // One accepted design, not a fork of it: both copies must agree outside the documented reconciliation.
  assert.match(desk, /role-\$\{gov \? "gov" : "pres"\}/, "the role class is gone");
});

test("the four critic refinements are in the shipped copy", () => {
  const desk = read("src/exdesk.js"), css = read("src/exdesk.css");
  // The index is generated from the same list as the sections (so it cannot skip one); 04 is still in it.
  assert.match(desk, /\{ no: "04", t: "Vacancies and nominees",[^\n]*id: "xp-L2-appointments"/, "the desk index still skips 04 · Appointments");
  assert.match(desk, /secs\.map\(s => `<li><a href="#\$\{s\.id\}"/, "the desk index is not built from the section list");
  const jump = css.match(/\.xp-L2-jump b\{([^}]*)\}/)[1];
  assert.doesNotMatch(jump, /-webkit-line-clamp/, "queue titles are still clamped to an ellipsis");
  assert.match(css, /\.xp-L2-sheets\{[^}]*align-items:start/, "a short signature sheet still stretches to the taller one");
  assert.match(css, /@media\(min-width:1200px\)\{[^}]*\.xp-L2\.role-gov \.xp-L2-body\{grid-template-columns:minmax\(0,1fr\) 336px\}/s, "the Governor's queue is still below the first sheets at 1440");
});

test("the evidence was measured on this revision and names the files it measured", () => {
  const e = ev();
  assert.equal(e.schema, "federalis.art.executive-optin/1");
  assert.equal(e.base.branch, "chatgpt/integrated-alpha", "the candidate is not based on the integrated alpha");
  assert.match(e.base.revision, /^[0-9a-f]{40}$/);
  assert.equal(e.setting.key, "ex2");
  assert.equal(e.setting.default, 0);
  for (const [k, s] of Object.entries(e.source)) {
    assert.ok(fs.existsSync(path.join(ROOT, s.file)), k + ": " + s.file + " is missing");
    assert.equal(blob(s.file), s.gitBlob, k + ": " + s.file + " is not the file this evidence measured");
  }
  assert.deepEqual(e.rejects, [], "the runner rejected something: " + JSON.stringify(e.rejects));
  assert.deepEqual(e.errors, [], "the page raised errors: " + JSON.stringify(e.errors));
});

test("the default screen is the shipped one and the switch is a real switch", () => {
  const e = ev();
  assert.equal(e.gates.defaultOff.production, true, "the shipped screen was not what the player saw by default");
  assert.equal(e.gates.defaultOff.dir, null, "the preview drew with its setting off");
  assert.equal(e.gates.settingRow.role, "switch", "the setting is not a switch");
  assert.equal(e.gates.settingRow.checked, "false", "the switch does not read as off");
  assert.equal(e.gates.pointerEnable.stored, 1, "a real click did not persist the setting");
  assert.equal(e.gates.pointerEnable.mounted, true, "a real click did not mount the desk");
});

test("President, Governor and observer each get the right page, at both widths", () => {
  const e = ev();
  for (const role of ["pres", "gov", "obs"]) {
    for (const w of [1440, 1920]) {
      const m = e.roles[role][w];
      assert.ok(m, role + "@" + w + " was not measured");
      assert.equal(m.overflowX, 0, role + "@" + w + " scrolls sideways");
      assert.equal(m.lowContrast, 0, role + "@" + w + " has low-contrast text: " + JSON.stringify(m.lowSample));
      assert.equal(m.missingHandlers.length, 0, role + "@" + w + " names a handler that does not exist");
      assert.equal(m.hiddenControls, 0, role + "@" + w + " has a control with no box");
      if (role === "obs") {
        assert.equal(m.observer, true, "out of office is not the observer's dossier");
        assert.equal(m.board, false, "out of office was given the desk");
        assert.equal(m.dir, "LO", "the dossier is not drawn in the observer's stylesheet");
      } else {
        assert.equal(m.board, true, role + "@" + w + " did not draw the desk");
        assert.equal(m.dir, "L2");
        assert.match(m.roleClass, new RegExp("role-" + (role === "pres" ? "pres" : "gov")));
        assert.equal(m.railBesideDesk, true, role + "@" + w + ": the queue is not beside the desk");
        // The number on the rule, not a kicker above the title: the polish removed the second title line and the
        // repeated "The pen" label, and the index now reaches the programme.
        assert.deepEqual(m.overline, ["01", "02", "03", "04", "05", "06", "07"], role + "@" + w + ": the desk sections are not numbered in order");
        assert.deepEqual(m.deskLinks, ["02", "03", "04", "05", "06", "07"], role + "@" + w + ": the desk index skips a section");
        assert.ok(m.jumpClamped === "none" || m.jumpClamped === "", role + "@" + w + ": the queue still clamps a title");
      }
    }
  }
  assert.equal(e.roles.gov[1920].sheetHeights.length, 2, "the Governor's spread is not two sheets at 1920");
  assert.equal(e.roles.gov[1920].sheetAlign, "start", "a short sheet still stretches to the taller one");
});

test("the desk acts, the quarters move it, and the player can leave office and come back", () => {
  const e = ev();
  for (const [name, r] of Object.entries(e.interactions)) assert.equal(r.ok, true, "interaction " + name + " did not act: " + JSON.stringify(r));
  assert.ok(e.gates.focus.ok, "focus did not survive a re-render");
  assert.ok(e.gates.focus.wanted > 0, "the runner never scrolled the column, so the scroll check proves nothing");
  assert.equal(e.gates.focus.scroll, e.gates.focus.wanted, "the column jumped back to the top on a re-render");
  assert.equal(e.gates.navigation.away.board, false, "the desk stayed on another tab");
  assert.equal(e.gates.navigation.back.board, true, "the desk did not come back");
  assert.equal(e.gates.quarter.board, true, "the desk lost its mount after a quarter");
  assert.notEqual(e.gates.quarter.before, e.gates.quarter.after, "the desk's date did not follow the quarter");
  assert.equal(e.gates.transition.out.observer, true, "leaving office did not hand the tab to the dossier");
  assert.equal(e.gates.transition.out.board, false, "a former official still had the desk");
  assert.equal(e.gates.transition.back.board, true, "taking office again did not draw the desk");
});

test("the setting persists, a save round-trips, and the fallback is immediate", () => {
  const e = ev();
  assert.equal(e.gates.persistence.st, 1, "the setting did not survive a reload");
  assert.equal(e.gates.persistence.stored, 1, "the stored setting did not survive a reload");
  assert.equal(e.gates.persistence.recovered.ok, true, "the career did not load after a reload");
  assert.equal(e.gates.persistence.recovered.board, true, "the desk did not draw on the recovered career");
  assert.equal(e.gates.persistence.recovered.round, true, "the save changed when loaded and saved again");
  assert.equal(e.gates.fallback.off.board, false, "switching off left the desk on the page");
  assert.equal(e.gates.fallback.off.production, true, "switching off did not restore the shipped screen");
  assert.equal(e.gates.fallback.off.top, "", "the preview's header offset outlived the fallback");
  assert.equal(e.gates.fallback.back.board, true, "switching back on did not draw the desk");
});

test("the committed captures are the ones this evidence describes", () => {
  const e = ev();
  const entries = Object.entries(e.shots);
  assert.equal(entries.length, 13, "six views at two widths plus the scrolled signature spread were not captured");
  for (const [key, s] of entries) {
    const p = path.join(ROOT, s.file);
    assert.ok(fs.existsSync(p), key + " is missing");
    const b = fs.readFileSync(p);
    assert.equal(sha(b), s.sha256, key + " is not the capture the evidence describes");
    assert.equal(b.length, s.bytes, key + " size changed");
  }
  for (const role of ["pres", "gov", "obs"]) for (const w of [1440, 1920]) {
    assert.ok(e.shots[role + "@" + w], role + "@" + w + " has no preview capture");
    assert.ok(e.shots["production-" + role + "@" + w], role + "@" + w + " has no shipped capture to compare with");
  }
});

test("nothing in the shipped game was replaced and the accepted L2 files are untouched", () => {
  const desk = read("src/exdesk.js");
  // The accepted file remains the design of record; the copy must not have become a second, divergent direction set.
  assert.ok(!/X\.L2 = function/.test(read("tools/qa/art-director/prototypes/executive.js")) ? false : true, "the accepted prototype lost X.L2");
  assert.match(read("tools/qa/art-director/prototypes/executive.js"), /\$\{sigRowH\(b\)\}/, "the accepted prototype was edited (its signature call changed)");
  assert.equal(blob("tools/qa/art-director/prototypes/executive.js"), ev().source.accepted.gitBlob, "the accepted prototype is not the blob the evidence measured");
  assert.equal(blob("tools/qa/art-director/prototypes/executive-l2.css"), ev().source.acceptedStyles.gitBlob, "the accepted stylesheet is not the blob the evidence measured");
  // The shipped Executive screen itself is not rewritten by this branch.
  assert.doesNotMatch(read("src/govui.js"), /xp-L2/, "the shipped Executive renderer was made to reference the preview");
  assert.doesNotMatch(desk, /G\.S\[|G\.bills\.push|newGame\(/, "the desk writes the simulation");
});
