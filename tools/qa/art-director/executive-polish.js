"use strict";
// EXECUTIVE-COMBINED-POLISH — the comparison.
//
//   node tools/qa/art-director/executive-polish.js
//
// Reads the two runs `executive-parity.js` writes (`evidence-before.json` at the candidate revision,
// `evidence.json` at the polished one), recomputes every goal from the measurements, and exits 1 if any goal is
// unmet. It judges nothing the baseline was not measured on, so the accepted candidate is compared, not re-scored.
// Overrides exist for the test's negative control: EX_BEFORE, EX_AFTER, EX_OUT.
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..", "..");
const DIR = path.resolve(ROOT, "QA/screenshots/art-executive-polish");
const read = f => JSON.parse(fs.readFileSync(f, "utf8"));
const BEFORE = process.env.EX_BEFORE ? path.resolve(process.env.EX_BEFORE) : path.join(DIR, "evidence-before.json");
const AFTER = process.env.EX_AFTER ? path.resolve(process.env.EX_AFTER) : path.join(DIR, "evidence.json");
const OUT = process.env.EX_OUT ? path.resolve(process.env.EX_OUT) : DIR;

const GOALS = {
  firstOption: 0.75,      // the first option's distance from the top of the column, after/before
  scrollHeight: 0.88,     // the column's total height, after/before
  visibleTitles: 2,       // matters whose title is above the fold
  measureMin: 55,
  measureMax: 85,
  captureChange: 0.05,    // total capture bytes must move by this much, or the "after" is the "before"
};

const roles = ["pres", "gov", "obs"], widths = [1440, 1920];
const pc = (a, b) => (b ? Math.round(((a - b) / b) * 1000) / 10 : null);

function compare(before, after) {
  const jobs = [], fails = [];
  const check = (ok, id, detail) => { jobs.push({ id, ok: !!ok, detail }); if (!ok) fails.push(id + ": " + detail); return ok; };

  check(before.role === "baseline", "evidence.before.role", "the baseline evidence is not marked as the baseline");
  check(after.role === "polished", "evidence.after.role", "the polished evidence is not marked as the polished run");
  check(!!before.base && !!after.base, "evidence.base", "an evidence file has no revision");
  let missing = false;
  for (const r of roles) for (const w of widths) {
    if (!(before.roles[r] && before.roles[r][w])) { missing = check(false, "evidence.before." + r + "@" + w, "the baseline was not measured for this role and width"); }
    if (!(after.roles[r] && after.roles[r][w])) { missing = check(false, "evidence.after." + r + "@" + w, "the polish was not measured for this role and width"); }
  }
  // Without both measurements there is nothing to subtract; every other goal is still reported.
  if (missing) return { jobs, fails, rows: [], capture: { beforeBytes: 0, afterBytes: 0, movedBytes: null, changed: 0 } };

  check(before.source.desk.gitBlob !== after.source.desk.gitBlob, "design.changed", "the desk source is byte-identical on both sides, so nothing was polished");

  const rows = [];
  for (const r of roles) for (const w of widths) {
    const b = before.roles[r][w], a = after.roles[r][w];
    const row = {
      role: r, width: w,
      firstOptionY: [b.firstOptionY, a.firstOptionY, pc(a.firstOptionY, b.firstOptionY)],
      firstOptionInFold: [b.firstOptionInFold, a.firstOptionInFold],
      visibleMemoTitles: [b.visibleMemoTitles, a.visibleMemoTitles],
      scrollHeight: [b.scrollHeight, a.scrollHeight, pc(a.scrollHeight, b.scrollHeight)],
      measureChars: [b.measureChars, a.measureChars],
      boardWidth: [b.boardWidth, a.boardWidth],
      bandHeight: [b.bandHeight, a.bandHeight],
      sectionHeads: [b.sectionHeads.length, a.sectionHeads.length],
      duplicateSections: a.duplicateSectionNames,
      duplicateLabels: a.duplicateLabels,
      duplicateKickerWords: b.duplicateKickerWords,
      labelChars: [b.labelChars, a.labelChars],
      optionsInFold: [b.optionsInFold, a.optionsInFold],
      lowContrast: a.lowContrast, overflowX: a.overflowX, unnamed: a.unnamed,
      missingHandlers: a.missingHandlers,
      options: [b.modelOptions, a.modelOptions, a.optionCount],
    };
    rows.push(row);
    const key = r + "@" + w;
    if (r === "obs") {
      check(a.observer && !a.board, "obs." + w + ".isObserver", "someone out of office was not given the read-only dossier");
      check(a.bandHeight > 0 && a.bandImage, "obs." + w + ".atmosphere", "the dossier has no painted room behind its masthead");
      // The dossier gains a painted band, so it is allowed to grow by exactly that band and nothing else.
      check(a.scrollHeight <= b.scrollHeight + a.bandHeight + 24, "obs." + w + ".height", "the dossier grew by more than its new band (" + b.scrollHeight + " → " + a.scrollHeight + ", band " + a.bandHeight + ")");
    } else {
      check(a.board, "desk." + key + ".drawn", "the desk did not draw");
      check(a.firstOptionInFold, "desk." + key + ".optionInFold", "the first decision's options are below the fold (" + a.firstOptionY + " of " + a.fold + ")");
      check(a.firstOptionY != null && b.firstOptionY != null && a.firstOptionY <= b.firstOptionY * GOALS.firstOption, "desk." + key + ".firstOption", "the first option is not 25% closer to the top (" + b.firstOptionY + " → " + a.firstOptionY + ")");
      check(a.visibleMemoTitles >= GOALS.visibleTitles, "desk." + key + ".titles", "fewer than " + GOALS.visibleTitles + " matters are named above the fold (" + a.visibleMemoTitles + ")");
      check(a.optionsInFold >= 2 && a.optionsInFold >= b.optionsInFold, "desk." + key + ".optionsInFold", "options above the fold: " + b.optionsInFold + " → " + a.optionsInFold + " (two are required, and never fewer than the candidate)");
      if (w === 1440) check(a.optionsInFold >= b.optionsInFold + 1, "desk." + key + ".optionsInFoldGain", "the narrow screen shows " + a.optionsInFold + " option rows above the fold against the candidate's " + b.optionsInFold);
      check(a.scrollHeight <= b.scrollHeight * GOALS.scrollHeight, "desk." + key + ".height", "the column is not 12% shorter (" + b.scrollHeight + " → " + a.scrollHeight + ")");
      check(a.measureChars >= GOALS.measureMin && a.measureChars <= GOALS.measureMax, "desk." + key + ".measure", "the document is set to " + a.measureChars + " estimated characters per line");
      check(a.modelDecisions === b.modelDecisions, "desk." + key + ".decisions", "the page reports a different number of decisions than the baseline (" + b.modelDecisions + " → " + a.modelDecisions + ")");
      check(a.optionCount === a.modelOptions, "desk." + key + ".options", "the desk offers " + a.optionCount + " options for " + a.modelOptions + " in the model");
      check(a.memoCount === b.memoCount, "desk." + key + ".memos", "the desk renders a different number of matters (" + b.memoCount + " → " + a.memoCount + ")");
    }
    check(a.duplicateSectionNames.length === 0, "headings." + key + ".repeat", "two sections carry the same name: " + a.duplicateSectionNames.join(", "));
    check(a.duplicateLabels.length === 0, "labels." + key + ".repeat", "two section labels repeat: " + a.duplicateLabels.join(", "));
    check(a.duplicateKickerWords.length === 0, "labels." + key + ".repeatWords", "two sections are labelled with the same word: " + a.duplicateKickerWords.join(", "));
    if (r !== "obs") check(a.sectionLabels.length === a.sectionHeads.length, "labels." + key + ".count", "a section has a label but no name, or the reverse");
    check(a.lowContrast === 0, "a11y." + key + ".contrast", a.lowContrast + " text nodes are below AA " + JSON.stringify(a.lowSample));
    check(a.overflowX === 0, "a11y." + key + ".overflow", "the page scrolls sideways by " + a.overflowX + "px");
    check(a.unnamed === 0, "a11y." + key + ".names", a.unnamed + " controls have no accessible name");
    check(a.missingHandlers.length === 0, "a11y." + key + ".handlers", "handlers named on the page do not exist: " + a.missingHandlers.join(", "));
  }
  // The two offices are one design language: the Governor's document is not a wider or narrower page than the
  // President's. (Their compositions still differ — that is a rendered difference, not a width.)
  for (const w of widths) {
    const p = after.roles.pres[w], g = after.roles.gov[w];
    check(Math.abs(p.boardWidth - g.boardWidth) <= 2, "width.pres-gov@" + w, "the President's document is " + p.boardWidth + "px and the Governor's " + g.boardWidth + "px");
  }

  const shotRows = [];
  let beforeBytes = 0, afterBytes = 0, changed = 0;
  for (const r of roles) for (const w of widths) {
    const key = r + "@" + w;
    const b = before.shots[key], a = after.shots[key];
    if (!b || !a) { check(false, "capture." + key, "a capture is missing from one side"); continue; }
    beforeBytes += b.bytes; afterBytes += a.bytes;
    const diff = b.sha256 !== a.sha256;
    if (diff) changed++;
    shotRows.push({ key, before: b.file, after: a.file, beforeBytes: b.bytes, afterBytes: a.bytes, changed: diff });
    check(diff, "capture." + key + ".changed", "the before and after captures are the same image");
  }
  const moved = beforeBytes ? Math.abs(afterBytes - beforeBytes) / beforeBytes : 0;
  check(moved >= GOALS.captureChange, "capture.volume", "the captures moved by only " + Math.round(moved * 1000) / 10 + "% of their bytes");
  check(changed === roles.length * widths.length, "capture.all", changed + " of " + roles.length * widths.length + " view captures changed");

  return { jobs, fails, rows, capture: { beforeBytes, afterBytes, movedBytes: beforeBytes ? pc(afterBytes, beforeBytes) : null, changed } };
}

function markdown(result, before, after) {
  const L = [];
  L.push("# Executive desk polish — before / after");
  L.push("");
  L.push("Runner: `node tools/qa/art-director/executive-parity.js` (baseline with `EX_TREE` + `EX_BASELINE=1`) ·");
  L.push("Comparison: `node tools/qa/art-director/executive-polish.js`");
  L.push("");
  L.push("- Baseline revision: `" + before.base + "` (role `" + before.role + "`)");
  L.push("- Polished revision: `" + after.base + "` (role `" + after.role + "`)");
  L.push("- Desk blob: `" + before.source.desk.gitBlob.slice(0, 12) + "` → `" + after.source.desk.gitBlob.slice(0, 12) + "`");
  L.push("- Styles blob: `" + before.source.styles.gitBlob.slice(0, 12) + "` → `" + after.source.styles.gitBlob.slice(0, 12) + "`");
  L.push("");
  L.push("| role @ width | first option y | in fold | titles in fold | column height | measure (est. chars) | document width | duplicate section names |");
  L.push("|---|---|---|---|---|---|---|---|");
  for (const r of result.rows) {
    L.push("| " + r.role + " @" + r.width + " | " + (r.firstOptionY[0] == null ? "—" : r.firstOptionY[0] + " → " + r.firstOptionY[1] + " (" + r.firstOptionY[2] + "%)") +
      " | " + (r.firstOptionInFold[0] ? "yes" : "no") + " → " + (r.firstOptionInFold[1] ? "yes" : "no") +
      " | " + r.visibleMemoTitles[0] + " → " + r.visibleMemoTitles[1] +
      " | " + r.scrollHeight[0] + " → " + r.scrollHeight[1] + " (" + r.scrollHeight[2] + "%)" +
      " | " + r.measureChars[1] + " | " + r.boardWidth[0] + " → " + r.boardWidth[1] + " | " + (r.duplicateSections.length ? r.duplicateSections.join(", ") : "none") + " |");
  }
  L.push("");
  L.push("## Goals");
  L.push("");
  for (const j of result.jobs) L.push("- " + (j.ok ? "**pass**" : "**FAIL**") + " — `" + j.id + "`" + (!j.ok && j.detail ? ": " + j.detail : ""));
  L.push("");
  L.push("## Captures");
  L.push("");
  L.push("| view | before | after | bytes |");
  L.push("|---|---|---|---|");
  for (const s of result.captureRows) L.push("| " + s.key + " | `" + s.before + "` | `" + s.after + "` | " + s.beforeBytes + " → " + s.afterBytes + " |");
  L.push("");
  L.push("Every view capture differs, and the total capture volume moved " + result.capture.movedBytes + "%.");
  return L.join("\n") + "\n";
}

function main() {
  if (!fs.existsSync(BEFORE) || !fs.existsSync(AFTER)) {
    console.error("missing evidence: " + BEFORE + " / " + AFTER);
    process.exit(1);
  }
  const before = read(BEFORE), after = read(AFTER);
  const result = compare(before, after);
  result.captureRows = Object.entries(after.shots).filter(([k]) => !/-tall$|-signature$/.test(k)).map(([k, a]) => {
    const b = before.shots[k] || { file: "—", bytes: 0 };
    return { key: k, before: b.file, after: a.file, beforeBytes: b.bytes, afterBytes: a.bytes };
  });
  fs.mkdirSync(OUT, { recursive: true });
  const payload = {
    schema: "republic.art.executive-polish/1",
    at: new Date().toISOString(),
    before: { file: path.relative(ROOT, BEFORE).split(path.sep).join("/"), revision: before.base, desk: before.source.desk.gitBlob, styles: before.source.styles.gitBlob },
    after: { file: path.relative(ROOT, AFTER).split(path.sep).join("/"), revision: after.base, desk: after.source.desk.gitBlob, styles: after.source.styles.gitBlob },
    goals: GOALS,
    rows: result.rows,
    jobs: result.jobs,
    capture: result.capture,
    captures: result.captureRows,
    passes: result.jobs.filter(j => j.ok).length,
    fails: result.fails,
  };
  fs.writeFileSync(path.join(OUT, "polish.json"), JSON.stringify(payload, null, 1) + "\n");
  fs.writeFileSync(path.join(OUT, "polish.md"), markdown(result, before, after));
  console.log(JSON.stringify({ passes: payload.passes, total: result.jobs.length, fails: result.fails, capture: result.capture }, null, 1));
  if (result.fails.length) process.exitCode = 1;
}

main();
