// EXECUTIVE-OPTIN-RESILIENCE — the opt-in preview must never leave half a desk behind, must draw on seeds, states
// and roles the design was not built on, must actually make law, and must be readable and recoverable. These tests
// read the source and the runner's own evidence (the runner is the browser test, run by hand and in CI).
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
const EV = "QA/screenshots/art-executive-optin/resilience.json";
const ev = () => JSON.parse(read(EV));

test("a failed preview puts the shipped screen back and leaves none of its flags", () => {
  const src = read("src/exview.js");
  assert.match(src, /const backup = view\.innerHTML/, "the shipped markup is not snapshotted before the swap");
  assert.match(src, /restore\(view, backup,/, "a failure does not restore the snapshot");
  assert.match(src, /view\.innerHTML = backup/, "the snapshot is not written back");
  assert.match(src, /\.xp-L2-board\"\) && !view\.querySelector\(\"\.xp-LO\"\)/, "the swapped markup is not checked for a preview root");
  assert.match(src, /restores\+\+/, "restorations are not counted");
  assert.match(src, /errors\+\+/, "failures are not counted");
  assert.match(src, /hooks: \{ before\(\) \{\}, after\(\) \{\} \}/, "there is no instrumentation seam to inject a failure through");
  assert.match(src, /self\.hooks\.after\(\)/, "the after-swap seam is never called");
  // The preview must not write the simulation, spend randomness, or reach for a test-only backdoor.
  assert.doesNotMatch(src, /G\.[A-Za-z_$][\w$]*\s*=(?!=)/, "the adapter writes game state");
  assert.doesNotMatch(src, /rnd\(/, "the adapter consumes the seeded random stream");
});

test("the runner injects real failures and measures real pixels", () => {
  const src = read("tools/qa/art-director/optin-resilience.js");
  assert.match(src, /EXPROTO\.renderString = \(\) => \{ throw new Error\("injected: the desk could not be built"\)/, "no failure is injected before the build");
  assert.match(src, /EXVIEW\.hooks\.after = \(\) => \{ throw new Error\("injected: a step after the swap failed"\)/, "no failure is injected after the swap");
  assert.match(src, /require\("\.\.\/visual\/png\.js"\)/, "contrast is not measured from decoded pixels");
  assert.match(src, /sc\.scrollTop \+=/, "the contrast pass relies on an animated scroll and would read stale rectangles");
  assert.match(src, /el\.setAttribute\("data-painted-idx"/, "the boxes measured are not the ones the ink was hidden on");
  assert.match(src, /for \(const seed of \[21, 7, 55\]\)/, "the matrix is not run over three seeds");
  assert.match(src, /for \(const state of \["OH", "TX", "NE"\]\)/, "the matrix is not run over three states");
  assert.match(src, /tick\(1\); G\.en = null/, "legislation is never advanced past the vote");
});

test("the evidence was measured on this revision and names the files it measured", () => {
  const e = ev();
  assert.equal(e.schema, "federalis.art.executive-optin-resilience/1");
  assert.equal(e.base.branch, "chatgpt/integrated-alpha", "the candidate is not based on the integrated alpha");
  assert.match(e.base.revision, /^[0-9a-f]{40}$/);
  assert.match(e.head, /^[0-9a-f]{40}$/);
  for (const [k, s] of Object.entries(e.source)) {
    assert.ok(fs.existsSync(path.join(ROOT, s.file)), k + ": " + s.file + " is missing");
    assert.equal(blob(s.file), s.gitBlob, k + ": " + s.file + " is not the file this evidence measured");
  }
  assert.deepEqual(e.rejects, [], "the runner rejected something: " + JSON.stringify(e.rejects));
  assert.deepEqual(e.errors, [], "the page raised errors: " + JSON.stringify(e.errors));
});

test("all five injected failures end on the shipped screen with its flags cleared", () => {
  const e = ev();
  const kinds = Object.keys(e.failures).sort();
  assert.deepEqual(kinds, ["after", "build", "empty", "swap", "throwinswap"], "a failure mode is not covered");
  for (const [kind, r] of Object.entries(e.failures)) {
    assert.equal(r.production, true, kind + ": the shipped screen is not what came back");
    assert.equal(r.board, false, kind + ": half the preview stayed on the page");
    assert.equal(r.observer, false, kind + ": an observer dossier appeared for an officeholder");
    assert.equal(r.dir, null, kind + ": the preview stylesheet flag survived");
    assert.equal(r.top, "", kind + ": the preview header offset survived");
    assert.ok(r.restores >= 1, kind + ": the restoration was not counted");
    assert.deepEqual(r.deadHandlers, [], kind + ": the restored screen names handlers that do not exist");
    assert.ok(r.controls > 5, kind + ": the restored screen has no controls to use");
    assert.equal(e.restoration[kind], true, kind + ": the runner's own conclusion disagrees");
  }
  assert.equal(e.failures.build.errors, 1, "a thrown build was not recorded as an error");
  assert.equal(e.failures.swap.errors, 1, "markup without a root was not recorded as an error");
  assert.equal(e.failures.after.errors, 1, "a post-swap failure was not recorded as an error");
});

test("the desk draws on three seeds, three states and three roles", () => {
  const e = ev();
  assert.equal(e.matrix.length, 27, "the matrix did not run every combination");
  assert.deepEqual([...new Set(e.matrix.map(r => r.seed))].sort(), [21, 55, 7], "not three seeds");
  assert.deepEqual([...new Set(e.matrix.map(r => r.state))].sort(), ["NE", "OH", "TX"], "not three states");
  assert.deepEqual([...new Set(e.matrix.map(r => r.role))].sort(), ["gov", "obs", "pres"], "not three roles");
  assert.deepEqual(e.matrixSummary, { rows: 27, mounted: 27, overflow: 0, deadHandlers: 0, boxless: 0 },
    "a combination did not mount cleanly: " + JSON.stringify(e.matrixSummary));
  for (const r of e.matrix) {
    const where = r.seed + "/" + r.state + "/" + r.role;
    if (r.role === "obs") {
      assert.equal(r.observer, true, where + ": out of office is not the dossier");
      assert.equal(r.board, false, where + ": out of office was given the desk");
    } else {
      assert.equal(r.board, true, where + ": the desk did not draw");
      assert.equal(r.observer, false, where + ": an officeholder got the observer's dossier");
    }
  }
});

test("signing and vetoing change the law book and the bill after the quarter advances", () => {
  const e = ev();
  for (const role of ["pres", "gov"]) {
    const r = e.legislation[role];
    assert.ok(r && r.ok, role + ": legislation was not exercised");
    assert.notEqual(r.sid, r.vid, role + ": the same bill was signed and vetoed");
    assert.equal(r.recorded.signed, 1, role + ": the signature was not recorded");
    assert.equal(r.recorded.vetoed, 0, role + ": the veto was not recorded");
    assert.equal(r.signedState, "law", role + ": the signed bill did not become law");
    assert.equal(r.signedInLaws, true, role + ": the signed bill is not in the law book");
    const overridden = r.vetoChron.includes("override");
    assert.ok(r.vetoChron.length > 0, role + ": the veto left no record in the bill's history");
    assert.equal(r.vetoState, overridden ? "law" : "dead", role + ": a vetoed bill ended as " + r.vetoState);
    assert.equal(r.vetoInLaws, overridden, role + ": the law book disagrees with the override outcome");
    assert.ok(r.lawCount >= 1, role + ": no law exists after the quarter");
    assert.ok(r.q >= 4, role + ": the quarter did not advance");
  }
});

test("text over painted plates and gradients is readable, measured from pixels", () => {
  const e = ev();
  for (const [key, v] of Object.entries(e.painted)) {
    assert.ok(v.samples >= 30, key + ": only " + v.samples + " painted text nodes were photographed");
    assert.ok(v.skipped <= 6, key + ": " + v.skipped + " painted nodes could not be photographed");
    assert.ok(v.min >= 3, key + ": the worst measured contrast is " + v.min);
    assert.deepEqual(v.below, [], key + ": text below AA: " + JSON.stringify(v.below));
  }
});

test("the keyboard reaches the desk and its controls act when pressed", () => {
  const e = ev();
  assert.ok(e.keyboard.tabReachedDesk >= 4, "Tab did not walk into the desk");
  assert.ok(e.keyboard.withVisibleFocus >= 4, "focused desk controls draw no visible focus");
  assert.equal(e.keyboard.budgetByEnter.changed, true, "Enter on a budget step did not change the budget");
  assert.equal(e.keyboard.budgetByEnter.board, true, "the desk was lost after a keyboard action");
  assert.equal(e.keyboard.queueByEnter.ok, true, "there was no queue entry to activate");
  assert.equal(e.keyboard.queueByEnter.hash, e.keyboard.queueByEnter.href, "Enter on the queue entry did not follow its link");
});

test("the switch, the save and the law survive a reload without the preview's help", () => {
  const e = ev();
  assert.equal(e.persistence.switch.stored, 0, "the switch did not persist being turned off");
  assert.equal(e.persistence.afterReload.set, 1, "the setting did not survive a reload");
  assert.equal(e.persistence.afterReload.ok, true, "the career did not load after a reload");
  assert.equal(e.persistence.afterReload.board, true, "the desk did not draw on the recovered career");
  assert.equal(e.persistence.afterReload.round, true, "the save changed when loaded and saved again");
  assert.equal(e.persistence.lawAfterReload.ok, true, "the post-legislation save did not load");
  assert.equal(e.persistence.lawAfterReload.round, true, "the law save changed when loaded and saved again");
  assert.equal(e.persistence.governorRound.preview, e.persistence.governorRound.shipped,
    "the governor save behaves differently with the preview on and off");
});

test("the committed captures are the ones this evidence describes", () => {
  const e = ev();
  const entries = Object.entries(e.shots);
  assert.ok(entries.length >= 7, "the restoration, matrix and painted captures were not taken");
  for (const [key, s] of entries) {
    const p = path.join(ROOT, s.file);
    assert.ok(fs.existsSync(p), key + " is missing");
    const b = fs.readFileSync(p);
    assert.equal(sha(b), s.sha256, key + " is not the capture the evidence describes");
    assert.equal(b.length, s.bytes, key + " size changed");
  }
  assert.ok(e.shots["restored-after-failure"], "no capture of the screen after an injected failure");
});

test("the shipped game is untouched by the resilience work", () => {
  assert.doesNotMatch(read("src/govui.js"), /xp-L2/, "the shipped Executive renderer was made to reference the preview");
  const original = JSON.parse(read("QA/screenshots/art-executive-optin/evidence.json"));
  assert.equal(blob("tools/qa/art-director/prototypes/executive.js"), original.source.accepted.gitBlob,
    "the accepted prototype is not the blob the original evidence measured");
  const menu = read("src/menu.js");
  assert.match(menu, /ex2:0/, "the preview no longer defaults to off");
});
