"use strict";
// EXECUTIVE-L2-INTEGRATION-PREFLIGHT. The candidate must be opt-in, must not touch the shipped renderer, and must
// pass PR #187's common gates for the Executive workspace at both desktop resolutions — judged by the contract
// itself, not by a local re-implementation of it.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const { COMMON_GATES, DESKTOP, L_REFERENCE, workspaceSpec, functionalGate } = require("../tools/qa/institutional-design/contract.js");
const RUNNER = fs.readFileSync(path.join(ROOT, "tools/qa/art-director/integration.js"), "utf8");
const ADAPTER = fs.readFileSync(path.join(ROOT, "tools/qa/art-director/integration-adapter.js"), "utf8");
const EVIDENCE = path.join(ROOT, "QA/screenshots/art-executive-integration/evidence.json");
const blob = f => { const b = Buffer.from(fs.readFileSync(f).toString("utf8").replace(/\r\n/g, "\n")); return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex"); };

test("the contract is PR #187's, and it is the Executive workspace it describes", () => {
  assert.equal(L_REFERENCE, "19174101fe83857dac30255a86d7ffe95a994fb4", "the immutable L is the reference");
  assert.deepEqual([...DESKTOP], ["1440x900", "1920x1080"]);
  assert.equal(COMMON_GATES.length, 12, "all twelve common gates are required");
  const spec = workspaceSpec("Executive");
  assert.equal(spec.family, "executive");
  assert.equal(spec.purpose, "authority and accountability");
  assert.match(spec.materials, /walnut, brass and selective parchment/);
  assert.equal(spec.composition, "decision desk and cabinet");
});

test("the integration is opt-in and the shipped renderer carries no reference to it", () => {
  assert.match(ADAPTER, /on: false/, "the adapter starts off");
  assert.match(ADAPTER, /const base = window\.render/, "it wraps the game's own render instead of replacing a screen");
  assert.match(ADAPTER, /if \(!ADAPTER\.on \|\| tab !== \"Executive\"/, "it only draws the Executive tab, only while on");
  assert.match(ADAPTER, /removeAttribute\(\"data-exp\"\)/, "switching it off leaves production styling");
  assert.doesNotMatch(ADAPTER, /G\.\w+\s*=[^=]/, "the adapter writes no game state");
  for (const f of ["src/govui.js", "src/screens.js", "src/exec.js"]) {
    const src = fs.readFileSync(path.join(ROOT, f), "utf8");
    assert.doesNotMatch(src, /EXL2|EXPROTO|exec-l2|xp-L2/, f + " is untouched by the candidate");
  }
});

test("the candidate is judged with its own stylesheet, not the prototype's test styles", () => {
  assert.match(RUNNER, /await page\.addStyleTag\(\{ path: L2CSS \}\)/, "L2's stylesheet is injected");
  assert.doesNotMatch(RUNNER, /executive-l\.css/, "L's stylesheet is not a dependency");
  assert.doesNotMatch(RUNNER, /prototypes", "executive\.css/, "the material stylesheet is not a dependency");
  assert.match(RUNNER, /functionalGate\(receipts\)/, "the verdict is the contract's, not the runner's");
});

test("every common gate has a receipt at both desktop viewports, and the contract passes", () => {
  const ev = JSON.parse(fs.readFileSync(EVIDENCE, "utf8"));
  assert.deepEqual(Object.keys(ev.receipts).sort(), [...DESKTOP].sort(), "both viewports are measured");
  for (const vp of DESKTOP) {
    assert.deepEqual(Object.keys(ev.receipts[vp]).sort(), [...COMMON_GATES].sort(), vp + " has a receipt for every gate");
    for (const g of COMMON_GATES) {
      const r = ev.receipts[vp][g];
      assert.equal(r.status, "pass", vp + ":" + g + " — " + r.evidence);
      assert.ok(typeof r.evidence === "string" && r.evidence.trim().length > 8, vp + ":" + g + " names its evidence");
    }
  }
  assert.equal(functionalGate(ev.receipts).status, "pass", "PR #187's own gate function passes the receipts");
  assert.deepEqual(ev.verdict, { status: "pass", failed: [], missing: [] });
});

test("production and the candidate are the same state, and the adapter survives play", () => {
  const ev = JSON.parse(fs.readFileSync(EVIDENCE, "utf8"));
  assert.equal(ev.state.q, 6);
  assert.ok(ev.state.decisions >= 1, "there is a decision on the desk");
  assert.equal(ev.gameplay.pass, true, "decision answered, quarter advanced, tabs switched, adapter off");
  assert.equal(ev.gameplay.focus.ok, true, "focus follows a remount");
  const steps = ev.gameplay.transcript.map(t => t.step);
  assert.ok(steps.includes("quarter advanced") && steps.includes("adapter off"));
  assert.equal(ev.save.same, true, "mounting does not change the saved game");
  assert.equal(ev.save.people, true, "mounting creates no person");
  assert.equal(ev.save.loaded, true, "the same save reloads");
  assert.equal(ev.save.version, 11);
});

test("the conflicts are named with a measured resolution", () => {
  const ev = JSON.parse(fs.readFileSync(EVIDENCE, "utf8"));
  const ids = ev.conflicts.map(c => c.id);
  for (const id of ["shipped-ink-on-parchment", "header-height", "handler-rerender", "focus-loss", "portrait-crop", "prototype-styles"]) {
    assert.ok(ids.includes(id), id + " is recorded");
  }
  const ink = ev.conflicts.find(c => c.id === "shipped-ink-on-parchment").measured;
  assert.ok(ink.ok && ink.ratio >= 4.5, "the paper's ink clears AA on the shipped row");
  const header = ev.conflicts.find(c => c.id === "header-height").measured;
  assert.ok(header.header > 0 && header.registerTop.endsWith("px"), "the register offset is derived from the header");
});

test("the published images are the files the tree holds, drawn by the recorded sources", () => {
  const ev = JSON.parse(fs.readFileSync(EVIDENCE, "utf8"));
  assert.deepEqual(ev.rejects, []);
  for (const [k, img] of Object.entries(ev.shots)) {
    const file = path.join(ROOT, img.file);
    assert.ok(fs.existsSync(file), k + " exists");
    assert.equal(crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex"), img.sha256, k + " is the captured image");
  }
  for (const w of ["1440", "1920"]) {
    assert.ok(ev.shots["production@" + w + "x" + (w === "1440" ? "900" : "1080")], "production captured at " + w);
    assert.ok(ev.shots["l2@" + w + "x" + (w === "1440" ? "900" : "1080")], "candidate captured at " + w);
  }
  for (const key of ["directions", "styles", "adapter"]) {
    assert.equal(ev.source[key].gitBlob, blob(path.join(ROOT, ev.source[key].file)), key + " is the captured source");
  }
  assert.equal(ev.source.production.govui, blob(path.join(ROOT, "src/govui.js")), "the shipped Executive screen is unchanged");
  assert.equal(ev.source.production.screens, blob(path.join(ROOT, "src/screens.js")), "the shipped screens are unchanged");
});
