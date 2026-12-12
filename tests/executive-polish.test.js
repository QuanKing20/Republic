// EXECUTIVE-COMBINED-POLISH — the comparison must be a real comparison.
//
// These tests read the two runs the measurement runner wrote and the comparison it produced; they do not re-run a
// browser (that is the runner, run by hand and in CI). The last test is a negative control: the same comparison,
// pointed at the polished evidence on both sides, must fail — otherwise the goals could never fail at all.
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
const ROLES = ["pres", "gov", "obs"], WIDTHS = [1440, 1920];

test("the comparison ran, and every goal it states passed", () => {
  const p = json(DIR + "/polish.json");
  assert.equal(p.schema, "republic.art.executive-polish/1");
  assert.deepEqual(p.fails, [], "the comparison has unmet goals: " + JSON.stringify(p.fails));
  assert.equal(p.passes, p.jobs.length, "a job is neither pass nor fail");
  assert.ok(p.jobs.length >= 100, "the comparison is too small to mean anything: " + p.jobs.length + " jobs");
  assert.equal(p.jobs.filter(j => !j.ok).length, 0);
  for (const id of ["desk.pres@1440.firstOption", "desk.gov@1440.firstOption", "desk.gov@1920.optionsInFold", "labels.pres@1920.repeatWords", "capture.volume"]) {
    assert.ok(p.jobs.some(j => j.id === id), "the comparison no longer checks " + id);
  }
});

test("the evidence names the exact files each side measured", () => {
  const p = json(DIR + "/polish.json");
  assert.equal(p.after.desk, blob("src/exdesk.js"), "the polished evidence is not the desk on this revision");
  assert.equal(p.after.styles, blob("src/exdesk.css"), "the polished evidence is not the stylesheet on this revision");
  assert.notEqual(p.before.desk, p.after.desk, "both sides measured the same desk");
  assert.notEqual(p.before.styles, p.after.styles, "both sides measured the same stylesheet");
  const before = json(DIR + "/evidence-before.json"), after = json(DIR + "/evidence.json");
  assert.equal(before.role, "baseline");
  assert.equal(after.role, "polished");
  assert.equal(before.source.desk.gitBlob, p.before.desk);
  assert.equal(after.source.desk.gitBlob, p.after.desk);
  assert.match(after.base, /^[0-9a-f]{40}$/);
});

test("the decisions and their options are on the first screen in both offices", () => {
  const e = json(DIR + "/evidence.json"), b = json(DIR + "/evidence-before.json");
  for (const role of ["pres", "gov"]) for (const w of WIDTHS) {
    const a = e.roles[role][w];
    assert.equal(a.firstOptionInFold, true, role + "@" + w + ": the first option is below the fold (" + a.firstOptionY + " of " + a.fold + ")");
    assert.ok(a.firstOptionY <= b.roles[role][w].firstOptionY * 0.75, role + "@" + w + ": the first option did not move 25% closer to the top");
    assert.ok(a.optionsInFold >= 2, role + "@" + w + ": only " + a.optionsInFold + " option rows are above the fold");
    assert.ok(a.optionsInFold >= b.roles[role][w].optionsInFold, role + "@" + w + ": fewer option rows are reachable than in the candidate");
    assert.ok(a.visibleMemoTitles >= 2, role + "@" + w + ": " + a.visibleMemoTitles + " matters are named above the fold");
  }
});

test("the page is shorter, the measure is a document's, and nothing repeats itself", () => {
  const e = json(DIR + "/evidence.json"), b = json(DIR + "/evidence-before.json");
  for (const role of ["pres", "gov"]) for (const w of WIDTHS) {
    const a = e.roles[role][w];
    assert.ok(a.scrollHeight <= b.roles[role][w].scrollHeight * 0.88, role + "@" + w + ": the column is not 12% shorter (" + b.roles[role][w].scrollHeight + " → " + a.scrollHeight + ")");
    assert.ok(a.measureChars >= 55 && a.measureChars <= 85, role + "@" + w + ": the document is set to " + a.measureChars + " characters per line");
    assert.deepEqual(a.duplicateSectionNames, [], role + "@" + w + ": two sections carry the same name");
    assert.deepEqual(a.duplicateKickerWords, [], role + "@" + w + ": two sections are labelled with the same word");
    assert.equal(a.sectionLabels.length, a.sectionHeads.length, role + "@" + w + ": a section has a label but no name");
    assert.deepEqual(a.sectionLabels, ["01", "02", "03", "04", "05", "06", "07"], role + "@" + w + ": the sections are not numbered 01–07");
  }
  // The candidate's own repetition is what the check above can catch: if it never saw a repeat, it proves nothing.
  assert.ok(b.roles.pres[1440].duplicateKickerWords.length > 0, "the baseline had no repeated section label, so the check is vacuous");
});

test("the two offices are one design language and two different papers", () => {
  const e = json(DIR + "/evidence.json");
  for (const w of WIDTHS) {
    assert.ok(Math.abs(e.roles.pres[w].boardWidth - e.roles.gov[w].boardWidth) <= 2,
      "pres and gov documents are " + e.roles.pres[w].boardWidth + " and " + e.roles.gov[w].boardWidth + " wide");
  }
  assert.equal(e.roles.pres[1440].bandImage && e.roles.gov[1440].bandImage, true, "an office page has no painted room");
  assert.match(e.roles.gov[1440].kicker, /GOVERNOR’S WORKING PAPERS/, "the Governor's page lost its state letterhead");
  assert.match(e.roles.pres[1440].kicker, /PRESIDENT’S MORNING BRIEF/, "the President's page lost its letterhead");
});

test("the observer keeps the read-only dossier, gets the room, and gains no pen", () => {
  const e = json(DIR + "/evidence.json");
  for (const w of WIDTHS) {
    const a = e.roles.obs[w];
    assert.equal(a.observer, true, "out of office is not the dossier");
    assert.equal(a.board, false, "out of office was given the desk");
    assert.equal(a.optionCount, 0, "the dossier offers decision options");
    assert.ok(a.bandHeight > 0 && a.bandImage, "the dossier has no painted room");
    assert.ok(a.scrollHeight <= json(DIR + "/evidence-before.json").roles.obs[w].scrollHeight + a.bandHeight + 24, "the dossier grew by more than its new band");
  }
});

test("every page is accessible and every control is a real one", () => {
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
  for (const role of ["pres", "gov"]) for (const w of WIDTHS) {
    const a = e.roles[role][w];
    assert.equal(a.optionCount, a.modelOptions, role + "@" + w + ": " + a.optionCount + " buttons for " + a.modelOptions + " options");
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
  // one head per section: a number and the section's own name, no second label above the title
  assert.match(desk, /xp-L2-shead/, "the section head is gone");
  assert.doesNotMatch(desk, /xp-L2-overline">\d\d · /, "a section still prints a kicker above its name");
  // a Governor is not a wider copy of the President's page
  assert.match(css, /\.xp-L2\.role-gov\{max-width:1240px\}/, "the Governor's document width is not the President's");
  // two bills are a spread at wide screens, with the consequences under each bill
  assert.match(css, /@media\(min-width:1500px\)\{[\s\S]*\.xp-L2-sheets\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/, "the pen section is not a spread at 1920");
  // the desk reads state and acts through the game's handlers: no people, no random numbers, no writes
  assert.doesNotMatch(desk, /Math\.random/, "the desk consumes Math.random");
  assert.doesNotMatch(desk, /G\.[A-Za-z_$][\w$]*\s*=(?!=)/, "the desk writes game state");
});

test("the comparison can fail: pointing it at one side twice is rejected", () => {
  const out = path.join(ROOT, ".visual", "polish-negative");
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
});
