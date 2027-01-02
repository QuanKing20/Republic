"use strict";
// EXECUTIVE-INDEPENDENT-REVIEW-CORRECTIONS — the comparison.
//
//   node tools/qa/art-director/executive-polish.js
//
// Reads the two runs `executive-parity.js` writes (`evidence-before.json` at the candidate, `evidence.json` at this
// revision), recomputes every goal from the measurements, and exits 1 if any goal is unmet. Every "visible" figure
// is measured against the dock and the ribbon (see the runner) — the earlier version counted 94px of ribbon as room
// and overstated the fold; the goals below are stated in what a player can actually see.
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
  visibleTitles: 2,       // matters whose title is fully above the dock (1440 and wider)
  visibleTitlesNarrow: 1, // the same at 1280x720, where the dock is 180px closer
  measureMin: 55,
  measureMinNarrow: 50,
  measureMax: 85,
  captureChange: 0.05,    // total capture bytes must move by this much, or the "after" is the "before"
};

const ROLES = ["pres", "gov", "obs", "em"], WIDTHS = [1280, 1440, 1920, 2560];
const pc = (a, b) => (b ? Math.round(((a - b) / b) * 1000) / 10 : null);

function compare(before, after) {
  const jobs = [], fails = [];
  const check = (ok, id, detail) => { jobs.push({ id, ok: !!ok, detail }); if (!ok) fails.push(id + ": " + detail); return ok; };

  check(before.role === "baseline", "evidence.before.role", "the baseline evidence is not marked as the baseline");
  check(after.role === "polished", "evidence.after.role", "the polished evidence is not marked as the polished run");
  check(!!before.base && !!after.base, "evidence.base", "an evidence file has no revision");
  check(Array.isArray(before.viewports) && JSON.stringify(before.viewports) === JSON.stringify(after.viewports), "evidence.viewports", "the two sides were not measured at the same sizes");
  let missing = false;
  for (const r of ROLES) for (const w of WIDTHS) {
    if (!(before.roles[r] && before.roles[r][w])) { missing = check(false, "evidence.before." + r + "@" + w, "the baseline was not measured for this role and width"); }
    if (!(after.roles[r] && after.roles[r][w])) { missing = check(false, "evidence.after." + r + "@" + w, "the polish was not measured for this role and width"); }
  }
  // Without both measurements there is nothing to subtract; every other goal is still reported.
  if (missing) return { jobs, fails, rows: [], capture: { beforeBytes: 0, afterBytes: 0, movedBytes: null, changed: 0 } };

  check(before.source.desk.gitBlob !== after.source.desk.gitBlob, "design.changed", "the desk source is byte-identical on both sides, so nothing was polished");
  // The corrected instrument must agree with the page: the fold is the scroller minus the ribbon and the dock.
  for (const r of ROLES) for (const w of WIDTHS) {
    const a = after.roles[r][w], b = before.roles[r][w];
    check(a.ribbon > 0, "instrument." + r + "@" + w + ".ribbon", "the ribbon above the view measured " + a.ribbon + "px");
    const usable = m => Math.round((m.dockTop - m.mainTop) - m.ribbon);
    check(a.fold === usable(a), "instrument." + r + "@" + w + ".fold", "the fold (" + a.fold + ") is not the visible column (" + usable(a) + ")");
    check(b.fold === usable(b), "instrument.before." + r + "@" + w + ".fold", "the baseline fold is not measured against the dock");
  }

  const rows = [];
  for (const r of ROLES) for (const w of WIDTHS) {
    const b = before.roles[r][w], a = after.roles[r][w];
    const row = {
      role: r, width: w,
      fold: [b.fold, a.fold],
      firstOptionY: [b.firstOptionY, a.firstOptionY, pc(a.firstOptionY, b.firstOptionY)],
      firstOptionInFold: [b.firstOptionInFold, a.firstOptionInFold],
      optionRowsVisible: [b.optionRowsVisible, a.optionRowsVisible],
      optionButtonsVisible: [b.optionButtonsVisible, a.optionButtonsVisible],
      partlyUnderDock: [b.partlyUnderDock, a.partlyUnderDock],
      visibleMemoTitles: [b.visibleMemoTitles, a.visibleMemoTitles],
      scrollHeight: [b.scrollHeight, a.scrollHeight, pc(a.scrollHeight, b.scrollHeight)],
      measureChars: [b.measureChars, a.measureChars],
      boardWidth: [b.boardWidth, a.boardWidth],
      emBannerTop: [b.emBannerTop, a.emBannerTop],
      emPanelTop: [b.emPanelTop, a.emPanelTop],
      duplicateSections: a.duplicateSectionNames,
      duplicateKickerWords: b.duplicateKickerWords,
      options: [b.modelOptions, a.modelOptions, a.optionCount],
    };
    rows.push(row);
    const key = r + "@" + w;
    if (r === "obs") {
      check(a.observer && !a.board, "obs." + key + ".isObserver", "someone out of office was not given the read-only dossier");
      check(a.bandHeight > 0 && a.bandImage, "obs." + key + ".atmosphere", "the dossier has no painted room behind its masthead");
      check(a.scrollHeight <= b.scrollHeight + a.bandHeight + 24, "obs." + key + ".height", "the dossier grew by more than its new band (" + b.scrollHeight + " → " + a.scrollHeight + ", band " + a.bandHeight + ")");
      check(a.optionCount === 0, "obs." + key + ".noPen", "the dossier offers decision options");
    } else if (r === "em") {
      // F-1: an emergency is a state of the office and must be readable where the reader arrives.
      check(a.emBannerTop != null, "em." + key + ".banner", "no emergency strip is rendered for an administration with emergency powers");
      check(a.emBannerInFold, "em." + key + ".bannerInFold", "the emergency strip is below the dock (" + a.emBannerTop + " of a " + a.fold + "px fold)");
      check(/emergency powers/i.test(a.emBannerText) && /Flood/i.test(a.emBannerText) && /until/i.test(a.emBannerText), "em." + key + ".bannerText", "the strip does not name the powers, the emergency and the quarter it runs to: " + a.emBannerText);
      check(a.emPanelTop != null, "em." + key + ".panel", "the declaration panel is missing");
      check(a.emPanelInFold, "em." + key + ".panelInFold", "the declaration is below the dock (" + a.emPanelTop + " of a " + a.fold + "px fold)");
      check(a.emPanelBeforeDecisions, "em." + key + ".panelFirst", "the declaration is not the first block of the desk");
      check(!a.emPanelAfterLastSection, "em." + key + ".panelLast", "the declaration is still after the last section");
      check(/emergency powers/i.test(a.recordText || ""), "em." + key + ".record", "the record does not name the emergency: " + a.recordText);
      check(a.board, "em." + key + ".drawn", "the desk did not draw");
      check(a.firstOptionInFold, "em." + key + ".optionInFold", "the first decision's options are below the dock with an emergency in force");
    } else {
      check(a.board, "desk." + key + ".drawn", "the desk did not draw");
      check(a.firstOptionInFold, "desk." + key + ".optionInFold", "the first decision's options are not fully above the dock (" + a.firstOptionY + " of a " + a.fold + "px fold)");
      check(a.firstOptionY != null && b.firstOptionY != null && a.firstOptionY <= b.firstOptionY * GOALS.firstOption, "desk." + key + ".firstOption", "the first option is not 25% closer to the top (" + b.firstOptionY + " → " + a.firstOptionY + ")");
      check(a.optionRowsVisible >= 1, "desk." + key + ".optionRows", "no option row clears the dock");
      const need = w === 1280 ? GOALS.visibleTitlesNarrow : GOALS.visibleTitles;
      check(a.visibleMemoTitles >= need, "desk." + key + ".titles", need + " matters are not named above the dock (" + a.visibleMemoTitles + ")");
      check(a.scrollHeight <= b.scrollHeight * GOALS.scrollHeight, "desk." + key + ".height", "the column is not 12% shorter (" + b.scrollHeight + " → " + a.scrollHeight + ")");
      // A 1280px window cannot hold a 60-character serif measure beside a 336px register; the floor is 50 there.
      const minChars = w === 1280 ? GOALS.measureMinNarrow : GOALS.measureMin;
      check(a.measureChars >= minChars && a.measureChars <= GOALS.measureMax, "desk." + key + ".measure", "the document is set to " + a.measureChars + " estimated characters per line");
      check(a.modelDecisions === b.modelDecisions, "desk." + key + ".decisions", "the page reports a different number of decisions than the baseline (" + b.modelDecisions + " → " + a.modelDecisions + ")");
      check(a.optionCount === a.modelOptions, "desk." + key + ".options", "the desk offers " + a.optionCount + " options for " + a.modelOptions + " in the model");
      check(a.memoCount === b.memoCount, "desk." + key + ".memos", "the desk renders a different number of matters (" + b.memoCount + " → " + a.memoCount + ")");
      check(a.containedOptions === a.optionCount, "desk." + key + ".noOverflow", (a.optionCount - a.containedOptions) + " option buttons are not inside the desk's own width");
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
  for (const w of WIDTHS) {
    const p = after.roles.pres[w], g = after.roles.gov[w];
    check(Math.abs(p.boardWidth - g.boardWidth) <= 2, "width.pres-gov@" + w, "the President's document is " + p.boardWidth + "px and the Governor's " + g.boardWidth + "px");
  }

  const shotRows = [];
  let beforeBytes = 0, afterBytes = 0, changed = 0;
  for (const r of ROLES) for (const w of WIDTHS) {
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
  check(changed === ROLES.length * WIDTHS.length, "capture.all", changed + " of " + ROLES.length * WIDTHS.length + " view captures changed");

  return { jobs, fails, rows, capture: { beforeBytes, afterBytes, movedBytes: beforeBytes ? pc(afterBytes, beforeBytes) : null, changed } };
}

function markdown(result, before, after) {
  const L = [];
  L.push("# Executive desk polish — before / after (corrected instrument)");
  L.push("");
  L.push("Runner: `node tools/qa/art-director/executive-parity.js` (baseline with `EX_TREE` + `EX_BASELINE=1`) ·");
  L.push("Comparison: `node tools/qa/art-director/executive-polish.js`");
  L.push("");
  L.push("- Baseline revision: `" + before.base + "` (role `" + before.role + "`)");
  L.push("- Polished revision: `" + after.base + "` (role `" + after.role + "`)");
  L.push("- Desk blob: `" + before.source.desk.gitBlob.slice(0, 12) + "` → `" + after.source.desk.gitBlob.slice(0, 12) + "`");
  L.push("- Fold = dock top − ribbon, in the same coordinates as every rectangle below. Viewports: " + JSON.stringify(after.viewports) + ".");
  L.push("");
  L.push("| role @ width | fold | first option y | first option fully visible | option rows fully visible | titles above the dock | column height | measure |");
  L.push("|---|---|---|---|---|---|---|---|");
  for (const r of result.rows) {
    L.push("| " + r.role + " @" + r.width + " | " + r.fold[1] + " | " + (r.firstOptionY[0] == null ? "—" : r.firstOptionY[0] + " → " + r.firstOptionY[1] + " (" + r.firstOptionY[2] + "%)") +
      " | " + (r.firstOptionInFold[0] ? "yes" : "no") + " → " + (r.firstOptionInFold[1] ? "yes" : "no") +
      " | " + r.optionRowsVisible[0] + " → " + r.optionRowsVisible[1] +
      " | " + r.visibleMemoTitles[0] + " → " + r.visibleMemoTitles[1] +
      " | " + r.scrollHeight[0] + " → " + r.scrollHeight[1] + " (" + r.scrollHeight[2] + "%)" +
      " | " + r.measureChars[1] + " |");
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
    schema: "federalis.art.executive-polish/2",
    at: new Date().toISOString(),
    instrument: "fold = dock top − ribbon (independent review F-2)",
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
