// EXECUTIVE-INDEPENDENT-REVIEW-CORRECTIONS — the comparison must be a real comparison, measured where a player
// can actually see.
//
// These tests read the two runs the measurement runner wrote and the comparison it produced; they do not re-run a
// browser (that is the runner, run by hand and in CI). They cover the three defects the independent review confirmed
// on #196: an emergency that was invisible until the bottom of the page, visibility figures measured 94px too high,
// and the Governor's controls at 1280x720. The last test is a negative control: the same comparison, pointed at the
// polished evidence on both sides, must fail — otherwise the goals could never fail at all.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const DIR = "QA/screenshots/art-executive-polish";
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const json = f => JSON.parse(read(f));
const blob = f => {
  const b = Buffer.from(read(f).replace(/\r\n/g, "\n"));
  return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex");
};
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const ROLES = ["pres", "gov", "obs", "em"], WIDTHS = [1280, 1440, 1920, 2560];

test("the comparison ran, and every goal it states passed", () => {
  const p = json(DIR + "/polish.json");
  assert.equal(p.schema, "federalis.art.executive-polish/2");
  assert.deepEqual(p.fails, [], "the comparison has unmet goals: " + JSON.stringify(p.fails));
  assert.equal(p.passes, p.jobs.length, "a job is neither pass nor fail");
  assert.ok(p.jobs.length >= 300, "the comparison is too small to mean anything: " + p.jobs.length + " jobs");
  for (const id of ["desk.pres@1280.firstOption", "desk.gov@1280.optionInFold", "em.em@1440.bannerInFold", "em.em@1280.panelFirst", "instrument.pres@2560.fold", "capture.volume"]) {
    assert.ok(p.jobs.some(j => j.id === id), "the comparison no longer checks " + id);
  }
});

test("the evidence names the exact files each side measured, at every desktop size", () => {
  const p = json(DIR + "/polish.json");
  assert.equal(p.after.desk, blob("src/exdesk.js"), "the polished evidence is not the desk on this revision");
  assert.equal(p.after.styles, blob("src/exdesk.css"), "the polished evidence is not the stylesheet on this revision");
  assert.notEqual(p.before.desk, p.after.desk, "both sides measured the same desk");
  const before = json(DIR + "/evidence-before.json"), after = json(DIR + "/evidence.json");
  assert.equal(before.role, "baseline");
  assert.equal(after.role, "polished");
  assert.deepEqual(after.viewports, [[1280, 720], [1440, 900], [1920, 1080], [2560, 1440]], "the desktop range under test changed");
  assert.deepEqual(before.viewports, after.viewports, "the two sides were not measured at the same sizes");
  assert.equal(before.source.desk.gitBlob, p.before.desk);
  assert.equal(after.source.desk.gitBlob, p.after.desk);
});

test("visibility is measured against the dock, not from the scroller's top", () => {
  const e = json(DIR + "/evidence.json"), b = json(DIR + "/evidence-before.json");
  for (const side of [b, e]) for (const role of ROLES) for (const w of WIDTHS) {
    const m = side.roles[role][w];
    assert.ok(m.ribbon > 0, role + "@" + w + " has no ribbon above the view");
    // The defect: fold was main.clientHeight while every rectangle started 94px lower, so the fold counted the
    // ribbon as room. It is now the dock's own edge minus the ribbon.
    assert.equal(m.fold, m.dockTop - m.mainTop - m.ribbon, role + "@" + w + " (" + side.role + "): the fold is not the visible column");
    assert.ok(m.fold < m.dockTop, role + "@" + w + " (" + side.role + "): the fold is not inside the dock");
  }
});

test("the first decision's own controls clear the dock in both offices, at every size", () => {
  const e = json(DIR + "/evidence.json"), b = json(DIR + "/evidence-before.json");
  for (const role of ["pres", "gov"]) for (const w of WIDTHS) {
    const a = e.roles[role][w];
    assert.equal(a.firstOptionInFold, true, role + "@" + w + ": the first option is not fully above the dock (" + a.firstOptionY + " + its height in a " + a.fold + "px fold)");
    assert.ok(a.optionRowsVisible >= 1, role + "@" + w + ": no option row clears the dock");
    assert.ok(a.firstOptionY <= b.roles[role][w].firstOptionY * 0.75, role + "@" + w + ": the first option did not move 25% closer to the top");
    const need = w === 1280 ? 1 : 2;
    assert.ok(a.visibleMemoTitles >= need, role + "@" + w + ": " + a.visibleMemoTitles + " matters are named above the dock, " + need + " required");
  }
  // F-3: the Governor at 1280x720 is the case the review measured half-under the dock. It must be fully clear.
  const g = e.roles.gov[1280], gb = b.roles.gov[1280];
  // The fold is the dock's edge minus the ribbon above the view, so it moves with the shell (it was 558 with a 91px
  // ribbon on #196 alone, 545 with the 104px ribbon of the combined candidate). It is not a constant of the desk:
  // the invariant is that the room is real and the first controls clear it, asserted below.
  assert.equal(g.fold, g.dockTop - g.mainTop - g.ribbon);
  assert.ok(g.fold >= 500, "the Governor's visible column at 1280x720 is only " + g.fold + "px");
  assert.equal(gb.firstOptionInFold, false, "the candidate cleared the dock at 1280x720, so the fix proves nothing");
  assert.equal(g.firstOptionInFold, true, "the Governor's first controls are still under the dock at 1280x720");
  assert.ok(g.firstOptionY + 24 < g.fold, "the Governor's first option is inside the dock but not clear of it");
});

test("an emergency in force is stated where the reader arrives, in every office view", () => {
  const e = json(DIR + "/evidence.json"), b = json(DIR + "/evidence-before.json");
  for (const w of WIDTHS) {
    const a = e.roles.em[w], base = b.roles.em[w];
    // F-1: the candidate rendered the declaration after section 08 and named it nowhere at the top.
    assert.equal(base.emBannerTop, null, "the candidate had an emergency strip, so the fix proves nothing");
    assert.equal(base.emPanelTop, null, "the candidate placed the declaration first, so the fix proves nothing");
    assert.ok(a.emBannerTop != null, w + ": no emergency strip");
    assert.equal(a.emBannerInFold, true, w + ": the emergency strip is below the dock (" + a.emBannerTop + " of " + a.fold + ")");
    assert.match(a.emBannerText, /emergency powers/i, w + ": the strip does not say what the powers are");
    assert.match(a.emBannerText, /Flood/ , w + ": the strip does not name the emergency");
    assert.match(a.emBannerText, /until/i, w + ": the strip does not say when it ends");
    assert.equal(a.emPanelInFold, true, w + ": the declaration anchor is below the dock");
    assert.equal(a.emPanelBeforeDecisions, true, w + ": the declaration is not the first block of the desk");
    assert.equal(a.emPanelAfterLastSection, false, w + ": the declaration is still after the last section");
    assert.match(a.recordText, /emergency powers/i, w + ": the record does not name the emergency");
    assert.equal(a.firstOptionInFold, true, w + ": the first decision's options are pushed below the dock by the emergency");
  }
});

test("the page is shorter, the measure is a document's, and nothing repeats itself", () => {
  const e = json(DIR + "/evidence.json"), b = json(DIR + "/evidence-before.json");
  for (const role of ["pres", "gov"]) for (const w of WIDTHS) {
    const a = e.roles[role][w];
    assert.ok(a.scrollHeight <= b.roles[role][w].scrollHeight * 0.88, role + "@" + w + ": the column is not 12% shorter (" + b.roles[role][w].scrollHeight + " → " + a.scrollHeight + ")");
    const min = w === 1280 ? 50 : 55;
    assert.ok(a.measureChars >= min && a.measureChars <= 85, role + "@" + w + ": the document is set to " + a.measureChars + " characters per line");
    assert.deepEqual(a.duplicateSectionNames, [], role + "@" + w + ": two sections carry the same name");
    assert.deepEqual(a.duplicateKickerWords, [], role + "@" + w + ": two sections are labelled with the same word");
    assert.deepEqual(a.sectionLabels, ["01", "02", "03", "04", "05", "06", "07"], role + "@" + w + ": the sections are not numbered 01–07");
  }
  // The candidate's own repetition is what the check above can catch: if it never saw a repeat, it proves nothing.
  assert.ok(b.roles.pres[1440].duplicateKickerWords.length > 0, "the baseline had no repeated section label, so the check is vacuous");
});

test("the two offices are one design language and two different papers", () => {
  const e = json(DIR + "/evidence.json");
  for (const w of WIDTHS) {
    assert.ok(Math.abs(e.roles.pres[w].boardWidth - e.roles.gov[w].boardWidth) <= 2,
      "pres and gov documents are " + e.roles.pres[w].boardWidth + " and " + e.roles.gov[w].boardWidth + " wide at " + w);
  }
  assert.equal(e.roles.pres[1440].bandImage && e.roles.gov[1440].bandImage, true, "an office page has no painted room");
  assert.match(e.roles.gov[1440].kicker, /GOVERNOR’S WORKING PAPERS/, "the Governor's page lost its state letterhead");
  assert.match(e.roles.pres[1440].kicker, /PRESIDENT’S MORNING BRIEF/, "the President's page lost its letterhead");
});

test("the observer keeps the read-only dossier and gains no pen", () => {
  const e = json(DIR + "/evidence.json"), b = json(DIR + "/evidence-before.json");
  for (const w of WIDTHS) {
    const a = e.roles.obs[w];
    assert.equal(a.observer, true, "out of office is not the dossier");
    assert.equal(a.board, false, "out of office was given the desk");
    assert.equal(a.optionCount, 0, "the dossier offers decision options");
    assert.ok(a.bandHeight > 0 && a.bandImage, "the dossier has no painted room");
    assert.ok(a.scrollHeight <= b.roles.obs[w].scrollHeight + a.bandHeight + 24, "the dossier grew by more than its new band");
  }
});

test("every page is accessible at every desktop size", () => {
  const e = json(DIR + "/evidence.json");
  for (const role of ROLES) for (const w of WIDTHS) {
    const a = e.roles[role][w];
    assert.equal(a.lowContrast, 0, role + "@" + w + " has text below AA: " + JSON.stringify(a.lowSample));
    assert.equal(a.overflowX, 0, role + "@" + w + " scrolls sideways");
    assert.equal(a.unnamed, 0, role + "@" + w + " has an unnamed control");
    assert.deepEqual(a.missingHandlers, [], role + "@" + w + " names a handler that does not exist");
  }
});

test("the desk offers exactly the model's options, and no fewer matters", () => {
  const e = json(DIR + "/evidence.json"), b = json(DIR + "/evidence-before.json");
  for (const role of ["pres", "gov", "em"]) for (const w of WIDTHS) {
    const a = e.roles[role][w];
    assert.equal(a.optionCount, a.modelOptions, role + "@" + w + ": " + a.optionCount + " buttons for " + a.modelOptions + " options");
    assert.equal(a.containedOptions, a.optionCount, role + "@" + w + ": an option button is outside the desk's own width");
    assert.equal(a.modelDecisions, b.roles[role][w].modelDecisions, role + "@" + w + ": the two sides were not looking at the same desk");
    assert.equal(a.memoCount, b.roles[role][w].memoCount, role + "@" + w + ": a matter was dropped or duplicated");
  }
});

test("the committed captures are the ones the evidence describes, on both sides", () => {
  const e = json(DIR + "/evidence.json"), b = json(DIR + "/evidence-before.json");
  for (const side of [e, b]) {
    for (const role of ROLES) for (const w of WIDTHS) {
      const s = side.shots[role + "@" + w];
      assert.ok(s, role + "@" + w + " has no capture on the " + side.role + " side");
      const file = path.join(ROOT, s.file);
      assert.ok(fs.existsSync(file), s.file + " is missing");
      const bytes = fs.readFileSync(file);
      assert.equal(sha(bytes), s.sha256, s.file + " is not the capture the evidence describes");
      assert.equal(bytes.length, s.bytes);
    }
  }
  for (const role of ROLES) for (const w of WIDTHS) {
    const key = role + "@" + w;
    assert.notEqual(e.shots[key].sha256, b.shots[key].sha256, key + " is the same image on both sides");
  }
});

test("the design carries the repairs, not only the measurements", () => {
  const desk = read("src/exdesk.js"), css = read("src/exdesk.css");
  assert.match(desk, /xp-L2-shead/, "the section head is gone");
  assert.doesNotMatch(desk, /xp-L2-overline">\d\d · /, "a section still prints a kicker above its name");
  assert.match(css, /\.xp-L2\.role-gov\{max-width:1240px\}/, "the Governor's document width is not the President's");
  assert.match(css, /@media\(min-width:1500px\)\{[\s\S]*\.xp-L2-sheets\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/, "the pen section is not a spread at 1920");
  // The emergency is a strip above the desk, not a panel after section 08.
  assert.match(desk, /id="xp-L2-emergency"/, "the emergency block has no anchor");
  assert.ok(desk.indexOf("${emBanner}") < desk.indexOf('<div class="xp-L2-body">'), "the emergency strip is not above the desk");
  assert.doesNotMatch(desk, /xp-L2-instruments">/, "an empty instruments wrapper was left behind");
  // The desk reads state and acts through the game's handlers: no people, no random numbers, no writes.
  assert.doesNotMatch(desk, /Math\.random/, "the desk consumes Math.random");
  assert.doesNotMatch(desk, /G\.[A-Za-z_$][\w$]*\s*=(?!=)/, "the desk writes game state");
});

test("the comparison can fail: pointing it at one side twice is rejected", t => {
  const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "federalis-polish-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const out = path.join(dir, "polish-negative");
  const r = spawnSync(process.execPath, [path.join(ROOT, "tools/qa/art-director/executive-polish.js")], {
    cwd: ROOT,
    env: Object.assign({}, process.env, {
      EX_BEFORE: path.join(ROOT, DIR, "evidence.json"),
      EX_AFTER: path.join(ROOT, DIR, "evidence.json"),
      EX_OUT: out,
    }),
    encoding: "utf8",
  });
  assert.notEqual(r.status, 0, "comparing the polished run with itself passed — the goals cannot fail");
  assert.match(r.stdout, /design\.changed/, "the failure does not name the missing change");
  assert.match(r.stdout, /firstOption/, "the failure does not name the first-screen goal");

  // And the emergency goal must be load-bearing: take the real polished evidence, remove the emergency block from
  // it, and the comparison has to refuse it. This is a doctored copy in a scratch directory, never the evidence.
  const doc = json(DIR + "/evidence.json");
  for (const w of WIDTHS) Object.assign(doc.roles.em[w], { emBannerTop: null, emBannerInFold: false, emBannerText: "", emPanelTop: null, emPanelInFold: false, emPanelBeforeDecisions: false, emPanelAfterLastSection: true, recordText: "" });
  const scratch = path.join(dir, "polish-doctor");
  fs.mkdirSync(scratch, { recursive: true });
  fs.writeFileSync(path.join(scratch, "evidence-noem.json"), JSON.stringify(doc));
  const r2 = spawnSync(process.execPath, [path.join(ROOT, "tools/qa/art-director/executive-polish.js")], {
    cwd: ROOT,
    env: Object.assign({}, process.env, {
      EX_AFTER: path.join(scratch, "evidence-noem.json"),
      EX_OUT: path.join(scratch, "out"),
    }),
    encoding: "utf8",
  });
  assert.notEqual(r2.status, 0, "an administration with emergency powers but no emergency block passed the comparison");
  assert.match(r2.stdout, /em\.em@1440\.banner/, "the failure does not name the missing emergency strip");
  assert.match(r2.stdout, /em\.em@1920\.panelFirst/, "the failure does not name the declaration's position");
});
