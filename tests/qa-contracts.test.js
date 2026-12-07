"use strict";
// The contract laboratory's own logic (tools/qa/contracts): the gate, the report and the injected-defect machinery. These tests need no browser; the contracts themselves run in
// Playwright (node tools/qa/qa.js contracts). Every test here can fail: the gate must refuse each unsafe input, and a mutant must be rejected when its source has drifted.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), os = require("os");
const G = require("../tools/qa/contracts/gate"), R = require("../tools/qa/contracts/report"), { MUTANTS, patch } = require("../tools/qa/contracts/lib/mutants");
const Rep = require("../tools/qa/contracts/lib/ledger-reporter");

const row = (id, status, over = {}) => ({ id, feature: "gallery", expectation: "x", axis: "semantic", status, executed: ["gallery:pick"], ...over });
const ledger = (rows, over = {}) => ({ schema: 1, rows, total: rows.length, verified: rows.filter(r => r.status === "verified").length, failed: rows.filter(r => r.status === "failed").length, blocked: rows.filter(r => r.status === "blocked").length, runStatus: "passed", ...over });
const mut = (results) => ({ results, total: results.length, killed: results.filter(r => r.status === "KILLED").length, root: "/x" });

test("gate: a missing ledger (no browser run happened) fails; it is never a pass", () => {
  const v = G.evaluate(null); assert.equal(v.pass, false); assert.match(v.reasons[0], /did not complete/);
  assert.equal(G.evaluate(ledger([])).pass, false, "an empty ledger verified nothing");
});
test("gate: all verified passes; one failed, blocked or unrun contract fails and names its id", () => {
  assert.equal(G.evaluate(ledger([row("CR-1", "verified"), row("CR-2", "verified")])).pass, true);
  for (const s of ["failed", "blocked", "untested"]) { const v = G.evaluate(ledger([row("CR-1", "verified"), row("CR-2", s, { blocked: "no browser" })])); assert.equal(v.pass, false, s); assert.ok(v.reasons.some(x => x.includes("CR-2")), s); }
});
test("gate: --allow-red accepts a named red contract visibly, and only that one", () => {
  const l = ledger([row("CR-1", "failed"), row("CR-2", "failed")]); const v = G.evaluate(l, { allowRed: ["CR-1"] });
  assert.equal(v.pass, false); assert.ok(v.reasons.some(x => x.includes("CR-2")) && !v.reasons.some(x => x.includes("CR-1")) && v.notes.some(x => x.includes("CR-1") && /ACCEPTED/.test(x)));
  assert.equal(G.evaluate(l, { allowRed: ["CR-1", "CR-2"] }).pass, true);
});
test("gate: a green contract that executed no control is rejected (clicking nothing verifies nothing)", () => {
  const v = G.evaluate(ledger([row("CR-1", "verified", { executed: [] })])); assert.equal(v.pass, false); assert.match(v.reasons.join(), /executed/);
  assert.equal(G.evaluate(ledger([row("CR-1", "verified", { executed: [], axis: "visual" })])).pass, true, "a screenshot contract records its comparison, not clicks");
});
test("gate: a ledger from a mutated game, or an interrupted run, cannot gate the real game", () => {
  assert.equal(G.evaluate(ledger([row("CR-1", "verified")], { mutant: "x" })).pass, false);
  assert.equal(G.evaluate(ledger([row("CR-1", "verified")], { runStatus: "interrupted" })).pass, false);
});
test("gate: the mutation proof is required when asked, and a surviving, broken or errored injected defect fails", () => {
  const l = ledger([row("CR-1", "verified")]);
  assert.equal(G.evaluate(l, { requireMutation: true }).pass, false);
  assert.equal(G.evaluate(l, { mutation: mut([{ id: "a", status: "KILLED" }]), requireMutation: true }).pass, true);
  for (const s of ["SURVIVED", "BROKEN", "ERROR"]) { const v = G.evaluate(l, { mutation: mut([{ id: "a", status: "KILLED" }, { id: "b", status: s }]) }); assert.equal(v.pass, false, s); assert.ok(v.reasons.some(x => x.includes(" b ")), s); }
  assert.equal(G.evaluate(l, { mutation: mut([]) }).pass, false, "a proof that injected nothing proves nothing");
});
test("gate: required visual comparison fails when no visual contract ran or a baseline is missing", () => {
  const l = ledger([row("CR-1", "verified")]); assert.equal(G.evaluate(l, { requireVisual: true }).pass, false);
  const v = G.evaluate(ledger([row("CR-9", "failed", { axis: "visual", error: "A snapshot doesn't exist at x.png, writing actual." })]), { requireVisual: true });
  assert.equal(v.pass, false); assert.ok(v.reasons.some(x => /baseline/.test(x)));
});
test("report: per-feature denominators are explicit and failures carry their error and evidence", () => {
  const l = ledger([row("CR-1", "verified"), row("CR-2", "failed", { feature: "age", error: "expected 62 got 65", evidence: ["a.png"] }), row("CR-3", "blocked", { feature: "age", blocked: "no font" })]);
  const md = R.build(l, null); assert.match(md, /\| gallery \| 1 \| 1 \| 0 \| 0 \|/); assert.match(md, /\| age \| 2 \| 0 \| 1 \| 1 \|/); assert.match(md, /expected 62 got 65/); assert.match(md, /a\.png/); assert.match(md, /gate \*\*FAIL\*\*/);
  assert.match(md, /No visual-regression contracts ran/);
});
test("injected defects: every mutant names one file, has a reason and a distinct correct text; patch is exact and refuses drift", () => {
  const ids = Object.keys(MUTANTS); assert.ok(ids.length >= 20, "the proof needs a meaningful set of defects: " + ids.length);
  for (const id of ids) { const m = MUTANTS[id]; assert.ok(m.file && m.why && m.from && typeof m.to === "string", id); assert.notEqual(m.from, m.to, id + " changes nothing"); }
  const m = MUTANTS["gallery-page-size-11"]; const text = "a\n" + m.from + "\nb";
  assert.equal(patch("gallery-page-size-11", m.file, text), "a\n" + m.to + "\nb"); assert.equal(patch("gallery-page-size-11", "other.js", text), text, "other files are untouched");
  assert.throws(() => patch("gallery-page-size-11", m.file, "nothing here"), /BROKEN/); assert.throws(() => patch("gallery-page-size-11", m.file, text + text), /BROKEN/);
  assert.throws(() => patch("no-such-mutant", "x", ""), /unknown/);
});
test("injected defects still apply to this checkout, or are reported as not applicable (they are written for the portrait-first creator)", () => {
  const root = path.join(__dirname, ".."); const has = fs.existsSync(path.join(root, "src/pface.js")) && /PF_PAGE=12/.test(fs.readFileSync(path.join(root, "src/menu.js"), "utf8"));
  if (!has) return; // this revision predates PR #52: the proof must be run on a revision that has the portrait-first creator
  const { applies } = require("../tools/qa/contracts/lib/mutants"); const bad = Object.keys(MUTANTS).filter(id => !applies(id, root).ok);
  assert.deepEqual(bad, [], "mutants that no longer apply: " + bad.join(", "));
});
test("ledger reporter: parses titles, statuses, annotations and blocked reasons into the three axes", () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "ledger-")), r = new Rep({ out });
  const t = (title, ann = []) => ({ title, annotations: ann, parent: { project: () => ({ name: "chromium" }) } });
  r.onTestEnd(t("[CR-001] gallery: shows 12 per page @semantic", [{ type: "control", description: "gallery:next" }, { type: "control", description: "gallery:next" }]), { status: "passed", duration: 5, errors: [], attachments: [] });
  r.onTestEnd(t("[CR-002] layout: no overflow @visual"), { status: "failed", duration: 5, errors: [{ message: "\u001b[31mboom\u001b[0m\nline2" }], attachments: [] });
  r.onTestEnd(t("[CR-003] save: needs fonts @semantic", [{ type: "blocked", description: "fonts missing" }]), { status: "skipped", duration: 1, errors: [], attachments: [] });
  r.onEnd({ status: "failed" }); const d = JSON.parse(fs.readFileSync(path.join(out, "ledger.json"), "utf8"));
  assert.equal(d.total, 3); assert.equal(d.verified, 1); assert.equal(d.failed, 1); assert.equal(d.blocked, 1);
  const by = Object.fromEntries(d.rows.map(x => [x.id, x])); assert.deepEqual(by["CR-001"].executed, ["gallery:next"], "controls are de-duplicated"); assert.equal(by["CR-002"].axis, "visual"); assert.equal(by["CR-002"].error, "boom\nline2", "colour codes are stripped"); assert.equal(by["CR-003"].blocked, "fonts missing");
  fs.rmSync(out, { recursive: true, force: true });
});

test("missions: a verified claim needs evidenced steps; unexpected, repeated and unknown entries are reported, not counted", () => {
  const M = require("../tools/qa/contracts/missions"), ok = n => ({ n, control: "Next", expect: "page 2", saw: "page " + n, before: "a" + n, after: "b" + n, matched: true });
  const full = { mission: "M-001", status: "verified", steps: [ok(1), ok(2), ok(3)] };
  let s = M.score({ missions: [full] }); assert.equal(s.verified, 1); assert.equal(s.untried, M.MISSIONS.length - 1);
  s = M.score({ missions: [{ mission: "M-001", status: "verified", steps: [ok(1), { ...ok(2), expect: "" }, ok(3)] }] }); assert.equal(s.verified, 0, "a step without an expectation scores nothing, so the claim falls"); assert.ok(s.problems.some(p => /claims verified/.test(p)));
  const same = { control: "Save", expect: "saved", saw: "nothing", before: "a", after: "b" };
  s = M.score({ missions: [{ mission: "M-001", status: "verified", steps: [same, same, same, same] }] }); assert.equal(s.stuck, 1); assert.equal(s.verified, 0);
  s = M.score({ missions: [{ mission: "M-999", status: "verified", steps: [] }] }); assert.ok(s.problems.some(p => /unknown mission/.test(p)));
  s = M.score({ missions: [full] }, { exists: p => p !== "b2" }); assert.equal(s.verified, 0, "a screenshot that does not exist is not evidence");
  s = M.score(null); assert.equal(s.untried, M.MISSIONS.length);
});
test("missions: every contract a mission claims as covering it exists in the contract specs", () => {
  const M = require("../tools/qa/contracts/missions"), dir = path.join(__dirname, "..", "tools", "qa", "contracts"), src = fs.readdirSync(dir).filter(f => f.endsWith(".spec.js")).map(f => fs.readFileSync(path.join(dir, f), "utf8")).join("\n");
  for (const m of M.MISSIONS) for (const id of m.covered_by) assert.ok(src.includes(`[${id}]`), `${m.id} cites ${id}, which no spec defines`);
});

test("ledger reporter: an interrupted test is its own status, never counted as a failure that 'caught' a defect", () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "ledger-")), r = new Rep({ out }), t = title => ({ title, annotations: [], parent: { project: () => ({ name: "chromium" }) } });
  r.onTestEnd(t("[CR-001] a: x @semantic"), { status: "interrupted", duration: 1, errors: [], attachments: [] }); r.onTestEnd(t("[CR-002] a: y @semantic"), { status: "timedOut", duration: 1, errors: [], attachments: [] }); r.onEnd({ status: "interrupted" });
  const d = JSON.parse(fs.readFileSync(path.join(out, "ledger.json"), "utf8")); assert.equal(d.interrupted, 1); assert.equal(d.failed, 1, "a timeout is a failure"); assert.equal(G.evaluate(d).pass, false); fs.rmSync(out, { recursive: true, force: true });
});

test("baselines: an image is trusted only after a named person approved exactly those bytes; edits, additions and deletions are reported", () => {
  const B = require("../tools/qa/contracts/lib/baselines"), dir = fs.mkdtempSync(path.join(os.tmpdir(), "bl-"));
  fs.mkdirSync(path.join(dir, "s")); fs.writeFileSync(path.join(dir, "s", "a.png"), "one"); fs.writeFileSync(path.join(dir, "s", "b.png"), "two");
  assert.deepEqual(B.status(dir).unapproved, ["s/a.png", "s/b.png"]);
  assert.throws(() => B.approve(["s/a.png"], "", dir), /name/);
  B.approve(["s/a.png"], "A. Person", dir); let st = B.status(dir); assert.deepEqual(st.unapproved, ["s/b.png"]); assert.deepEqual(st.changed, []);
  fs.writeFileSync(path.join(dir, "s", "a.png"), "edited"); st = B.status(dir); assert.deepEqual(st.changed, ["s/a.png"]);
  B.approve(["s/a.png", "s/b.png"], "A. Person", dir); fs.rmSync(path.join(dir, "s", "b.png")); assert.deepEqual(B.status(dir).stale, ["s/b.png"]);
  const l = ledger([row("CR-1", "verified"), row("CR-2", "verified", { axis: "visual", executed: [] })]);
  assert.equal(G.evaluate(l, { requireVisual: true, baselines: { unapproved: ["x.png"], changed: [], stale: [] } }).pass, false);
  assert.equal(G.evaluate(l, { requireVisual: true, baselines: { unapproved: [], changed: ["x.png"], stale: [] } }).pass, false);
  assert.equal(G.evaluate(l, { requireVisual: true, baselines: { unapproved: [], changed: [], stale: [] } }).pass, true);
  fs.rmSync(dir, { recursive: true, force: true });
});
