"use strict";
// Independent browser + checker verification of the internal playtest kit (#261 / 53b5ec3b0).
// Targets an extracted kit tree so the verification-only campaign browser branch is not changed:
//
//   NODE_PATH=<playwright node_modules> node tools/qa/campaign-browser/playtest-kit-browser.js \
//     <kit-root> --package --tests
//
// Checks: consent gates, scores-only default, notes opt-in, export allowlist, the checker's refusal of
// private data and malformed files, local-only requests (no fetch/XHR/beacon/WebSocket), draft restore,
// the artwork review page, and (optional) package exclusion and the kit's own Node tests.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync, spawnSync } = require("child_process");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "QA", "screenshots", "campaign-browser-verification");
const args = process.argv.slice(2);
const flags = new Set(args.filter(a => a.startsWith("--")));
const pos = args.filter(a => !a.startsWith("--"));
const KIT = path.resolve(pos[0] || process.env.KIT_ROOT || "");
const WITH_PACKAGE = flags.has("--package");
const WITH_TESTS = flags.has("--tests");

if (!pos[0] && !process.env.KIT_ROOT) {
  console.error("usage: node tools/qa/campaign-browser/playtest-kit-browser.js <kit-root> [--package] [--tests]");
  process.exit(2);
}
const KIT_FEEDBACK = path.join(KIT, "QA", "playtest", "feedback.html");
const KIT_ART = path.join(KIT, "QA", "playtest", "art-review.html");
const KIT_CHECKER = path.join(KIT, "tools", "qa", "playtest", "feedback-export.js");
const KIT_MODEL = path.join(KIT, "QA", "playtest", "model.js");
const fileUrl = p => "file://" + p.split(path.sep).join("/");

function check(report, label, ok, expected, actual) {
  report.checks.push({ label, ok: !!ok, expected, actual });
}
const norm = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const PRIVATE_RX = /^(https?|wss?|ftp):/i;

let tmp = "";
function writeTmp(name, obj) {
  const f = path.join(tmp, name);
  fs.writeFileSync(f, JSON.stringify(obj, null, 2) + "\n");
  return f;
}
function runChecker(kind, doc, name) {
  const f = writeTmp(name, doc);
  const r = spawnSync(process.execPath, [KIT_CHECKER, "--kind=" + kind, "--check", f], { encoding: "utf8" });
  let parsed = null;
  try { parsed = JSON.parse((r.stdout || "").trim().split(/\r?\n/).pop()); } catch (e) {}
  return { status: r.status, stdout: (r.stdout || "").trim(), stderr: (r.stderr || "").trim(), parsed, file: name };
}

async function addNetProbe(ctx) {
  await ctx.addInitScript(() => {
    window.__netCalls = [];
    if (window.fetch) {
      const of = window.fetch;
      window.fetch = function (...a) { window.__netCalls.push(["fetch", String(a[0])]); return of.apply(this, a); };
    }
    const xo = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (m, u, ...r) { window.__netCalls.push(["xhr", String(u)]); return xo.call(this, m, u, ...r); };
    if (navigator.sendBeacon) {
      const b = navigator.sendBeacon.bind(navigator);
      navigator.sendBeacon = function (u, d) { window.__netCalls.push(["beacon", String(u)]); return b(u, d); };
    }
    if (window.WebSocket) {
      const W = window.WebSocket;
      window.WebSocket = function (u, ...r) { window.__netCalls.push(["ws", String(u)]); return new W(u, ...r); };
    }
    if (window.EventSource) {
      const E = window.EventSource;
      window.EventSource = function (u, ...r) { window.__netCalls.push(["es", String(u)]); return new E(u, ...r); };
    }
  });
}

function runPackageCheck(report) {
  const pkg = spawnSync(process.execPath, ["tools/package.js"], { cwd: KIT, encoding: "utf8" });
  const out = norm(pkg.stdout);
  const m = /^dist\/Republic\.zip (\d+) files$/.exec(out);
  const count = m ? Number(m[1]) : null;
  const relDir = path.join(KIT, "dist", "Republic");
  const files = fs.existsSync(relDir) ? fs.readdirSync(relDir, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => path.relative(relDir, path.join(e.parentPath, e.name)).split(path.sep).join("/")).sort() : [];
  const forbidden = files.filter(f => /^(QA|tests|tools|docs|art-critic-work)(\/|$)|(^|\/)(playtest|feedback-export|test)(\.|\/|$)/i.test(f));
  const unzip = spawnSync("unzip", ["-Z1", path.join(KIT, "dist", "Republic.zip")], { encoding: "utf8" });
  const rawEntries = unzip.status === 0 ? unzip.stdout.split(/\r?\n/).map(s => s.trim()).filter(Boolean) : [];
  const entries = rawEntries.map(s => s.replace(/^Republic\//, "")).sort();
  const zipForbidden = rawEntries.filter(f => /^(QA|tests|tools|docs|art-critic-work)(\/|$)|(^|\/)(playtest|feedback-export|test)(\.|\/|$)/i.test(f));
  const rootFiles = files.filter(f => !f.includes("/"));
  report.package = {
    exit: pkg.status,
    output: out,
    fileCount: count,
    explodedCount: files.length,
    zipCount: entries.length,
    explodedMatchesZip: JSON.stringify(files) === JSON.stringify(entries),
    rootFiles,
    hasIndex: files.includes("index.html"),
    hasHowTo: files.includes("HOW_TO_PLAY.txt"),
    forbidden,
    zipForbidden
  };
  const P = report.package;
  check(report, "package.js builds the distribution from the playtest kit", pkg.status === 0 && count > 0, "exit 0 and a file count", { exit: pkg.status, output: out, stderr: norm(pkg.stderr) });
  check(report, "the package contains no QA, tests, tools, docs or playtest files", P.forbidden.length === 0 && P.zipForbidden.length === 0, [], { exploded: P.forbidden, zip: P.zipForbidden });
  check(report, "the package ZIP matches the exploded distribution file for file", P.explodedMatchesZip && P.zipCount === count && P.explodedCount === count, { count, matches: true }, { count, explodedCount: P.explodedCount, zipCount: P.zipCount, matches: P.explodedMatchesZip });
  check(report, "the package contains the runtime entry points only at the root", P.hasIndex && P.hasHowTo && P.rootFiles.every(f => f === "index.html" || f === "HOW_TO_PLAY.txt"), ["HOW_TO_PLAY.txt", "index.html"], P.rootFiles);
}

async function verifyPackagedGame(browser, report) {
  const distDir = path.join(KIT, "dist", "Republic");
  const index = path.join(distDir, "index.html");
  if (!fs.existsSync(index)) {
    check(report, "the packaged game opens offline", false, "dist/Republic/index.html exists", "missing");
    return;
  }
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await addNetProbe(ctx);
  const page = await ctx.newPage();
  const requests = [], errors = [];
  page.on("request", r => requests.push(r.url()));
  page.on("pageerror", e => errors.push(String((e && e.message) || e).split("\n")[0]));
  page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200)); });
  await page.goto(fileUrl(index));
  await page.waitForFunction(() => typeof newGame === "function" && !!document.querySelector(".mn"), null, { timeout: 30000 });
  await page.waitForTimeout(300);
  const distUrl = "file:///" + distDir.split(path.sep).join("/").replace(/^\/+/, "");
  const smoke = {
    title: await page.title(),
    hasMenu: await page.locator(".mn").count(),
    bodyText: norm(await page.locator("body").innerText()).slice(0, 220),
    errors, netCalls: await page.evaluate(() => window.__netCalls || []),
    requestCount: requests.length,
    external: requests.filter(u => PRIVATE_RX.test(u)),
    outsideDist: requests.filter(u => !u.replace(/^file:\/\/+/i, "").toLowerCase().startsWith(distDir.split(path.sep).join("/").replace(/^\/+/, "").toLowerCase())).slice(0, 5)
  };
  check(report, "the packaged game opens offline from dist/Republic/index.html with only packaged files", smoke.hasMenu > 0 && smoke.errors.length === 0 && smoke.netCalls.length === 0 && smoke.external.length === 0 && smoke.outsideDist.length === 0 && /Republic/i.test(smoke.bodyText), { menu: true, errors: 0, external: 0, outsideDist: 0, bodyText: /Republic/ }, smoke);
  report.packagedGame = smoke;
  await ctx.close();
}

function runKitTests(report) {
  const r = spawnSync(process.execPath, ["--test", "tests/playtest-kit.test.js"], { cwd: KIT, encoding: "utf8", timeout: 120000 });
  const out = (r.stdout || "") + "\n" + (r.stderr || "");
  const pass = /(?:#|ℹ) pass (\d+)/.exec(out);
  const fail = /(?:#|ℹ) fail (\d+)/.exec(out);
  report.kitTests = { exit: r.status, pass: pass ? Number(pass[1]) : null, fail: fail ? Number(fail[1]) : null, outputTail: out.split(/\r?\n/).filter(Boolean).slice(-8) };
  check(report, "the playtest kit's own Node tests pass", r.status === 0 && report.kitTests.fail === 0 && report.kitTests.pass > 0, { exit: 0, fail: 0, pass: "> 0" }, report.kitTests);
}

async function verifyFeedback(browser, report) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  await addNetProbe(ctx);
  const page = await ctx.newPage();
  const requests = [];
  page.on("request", r => requests.push(r.url()));
  await page.goto(fileUrl(KIT_FEEDBACK));
  await page.waitForFunction(() => document.querySelectorAll("#areas .q").length === 18, null, { timeout: 10000 });
  const M = await page.evaluate(() => window.REPUBLIC_PLAYTEST);
  const statementIds = M.SECTIONS.flatMap(s => s.statements.map(st => st.id));
  const qCount = await page.locator("#areas .q").count();
  const buttonsPerQ = await page.locator("#areas .q").first().locator("button").count();
  const factsCount = await page.locator("#facts select").count();
  const noteCount = await page.locator("#notes textarea").count();
  const initial = {
    qCount, buttonsPerQ, factsCount, noteCount,
    exportDisabled: await page.locator("#export").isDisabled(),
    gate: norm(await page.locator("#gate").innerText()),
    status: norm(await page.locator("#status").innerText()),
    title: await page.title()
  };
  check(report, "feedback page builds 18 statements in 6 areas, 5 fixed session facts and 6 note boxes", qCount === 18 && factsCount === 5 && noteCount === 6 && buttonsPerQ === 6, { qCount: 18, buttonsPerQ: 6, factsCount: 5, noteCount: 6 }, initial);
  check(report, "export starts locked before consent and before answers", initial.exportDisabled && /locked until you agree to the consent statement/.test(initial.gate) && /^0 of 18 statements answered/.test(initial.status), "disabled + consent locked + 0 of 18 answered", initial);
  check(report, "the page says it collects no private data and works offline", /collects no private data/i.test(norm(await page.locator(".notice").innerText())) && /works offline and sends nothing/i.test(norm(await page.locator("header.top").innerText())), "privacy notice + offline statement", norm(await page.locator(".notice").innerText()).slice(0, 180));

  // Fill fixed facts, notes and answers through the real UI.
  await page.selectOption("#fact-screen", "1440p");
  await page.selectOption("#fact-zoom", "100%");
  await page.selectOption("#fact-minutes", "60");
  await page.selectOption("#fact-progress", "first election");
  await page.selectOption("#fact-input", "keyboard and mouse");
  await page.selectOption("#bigArea", "navigation");
  await page.selectOption("#bigSeverity", "annoys");
  const cleanBigNote = "Elections: the column below the banner was empty until the primary.";
  const cleanNote = "Graphics: the office header is readable.";
  await page.fill("#bigNote", cleanBigNote);
  await page.fill("#note-graphics", cleanNote);
  await page.fill("#note-navigation", "Navigation: the Elections tab is easy to find.");
  for (const id of statementIds) await page.locator(`button[data-q="${id}"][data-v="4"]`).click();
  const answeredLocked = {
    status: norm(await page.locator("#status").innerText()),
    exportDisabled: await page.locator("#export").isDisabled(),
    gate: norm(await page.locator("#gate").innerText()),
    consent: await page.locator("#consent").isChecked()
  };
  check(report, "all 18 statements can be answered, but export stays locked without consent", /18 of 18 statements answered/.test(answeredLocked.status) && answeredLocked.exportDisabled && /locked until you agree/.test(answeredLocked.gate) && !answeredLocked.consent, { status: "18 of 18 statements answered", exportDisabled: true, gate: /locked/ }, answeredLocked);
  await page.screenshot({ path: path.join(OUT, "kit-feedback-consent-locked.png"), animations: "disabled" });
  report.screenshots = report.screenshots || [];
  report.screenshots.push("kit-feedback-consent-locked.png");

  // Preview before consent and with notes unticked.
  await page.click("#preview");
  const beforeConsent = JSON.parse(await page.locator("#out").innerText());
  check(report, "preview before consent carries consent:false and no notes when notes are unticked", beforeConsent.consent === false && beforeConsent.notes === null && beforeConsent.biggest.note === null && beforeConsent.biggest.area === "navigation" && beforeConsent.biggest.severity === "annoys", { consent: false, notes: null, biggest: { area: "navigation", severity: "annoys", note: null } }, { consent: beforeConsent.consent, notes: beforeConsent.notes, biggest: beforeConsent.biggest });

  // Consent unlocks export.
  await page.check("#consent");
  const ready = {
    gate: norm(await page.locator("#gate").innerText()),
    exportDisabled: await page.locator("#export").isDisabled()
  };
  check(report, "consent unlocks export with a scores-only gate message", !ready.exportDisabled && /Ready\. The file holds your scores only\./.test(ready.gate), "enabled + scores only", ready);
  await page.screenshot({ path: path.join(OUT, "kit-feedback-ready.png"), animations: "disabled" });
  report.screenshots.push("kit-feedback-ready.png");
  await page.click("#preview");
  const scoreDoc = JSON.parse(await page.locator("#out").innerText());
  const topKeys = Object.keys(scoreDoc).sort();
  const sessionIds = M.SESSION.map(f => f.id);
  const areasOk = M.SECTIONS.every(s => Array.isArray(scoreDoc.areas[s.id]) && scoreDoc.areas[s.id].length === s.statements.length && scoreDoc.areas[s.id].every(row => Object.keys(row).sort().join(",") === "id,v" && s.statements.some(st => st.id === row.id) && row.v === 4));
  check(report, "the default export has only the allowlisted top-level keys", JSON.stringify(topKeys) === JSON.stringify([...M.FEEDBACK_SCHEMA.top].sort()), [...M.FEEDBACK_SCHEMA.top].sort(), topKeys);
  check(report, "the default export keeps notes and the biggest-problem note out even though they were typed", scoreDoc.notes === null && scoreDoc.biggest.note === null, { notes: null, biggestNote: null }, { notes: scoreDoc.notes, biggest: scoreDoc.biggest });
  check(report, "the export holds all 18 statement scores, the six areas and only fixed session choices", areasOk && scoreDoc.consent === true && scoreDoc.schema === "republic.playtest.feedback/1" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(scoreDoc.at) && sessionIds.every(id => scoreDoc.session[id] === ({ screen: "1440p", zoom: "100%", minutes: "60", progress: "first election", input: "keyboard and mouse" })[id]), { schema: "republic.playtest.feedback/1", consent: true, areasOk: true, session: { screen: "1440p", zoom: "100%", minutes: "60", progress: "first election", input: "keyboard and mouse" } }, { schema: scoreDoc.schema, consent: scoreDoc.consent, areasOk, session: scoreDoc.session, at: scoreDoc.at });

  // Actual download + checker accepts.
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#export")]);
  const dlName = dl.suggestedFilename();
  const dlPath = path.join(tmp, dlName);
  await dl.saveAs(dlPath);
  const dlText = fs.readFileSync(dlPath, "utf8");
  const dlDoc = JSON.parse(dlText);
  const chkClean = spawnSync(process.execPath, [KIT_CHECKER, "--kind=feedback", "--check", dlPath], { encoding: "utf8" });
  let chkCleanParsed = null;
  try { chkCleanParsed = JSON.parse(chkClean.stdout.trim()); } catch (e) {}
  check(report, "Export the file downloads republic-feedback-<stamp>.json", /^republic-feedback-\d{14}\.json$/.test(dlName), "republic-feedback-<14 digits>.json", dlName);
  check(report, "the downloaded file matches the preview and the checker accepts it", chkClean.status === 0 && chkCleanParsed && chkCleanParsed.ok === true && JSON.stringify(dlDoc) === JSON.stringify(scoreDoc), { exit: 0, ok: true, matchesPreview: true }, { exit: chkClean.status, parsed: chkCleanParsed, matchesPreview: JSON.stringify(dlDoc) === JSON.stringify(scoreDoc) });

  // Notes opt-in: clean notes exported and accepted.
  await page.check("#includeNotes");
  await page.click("#preview");
  const withNotes = JSON.parse(await page.locator("#out").innerText());
  const cleanNotesOk = withNotes.notes && withNotes.notes.graphics === cleanNote && withNotes.biggest.note === cleanBigNote && withNotes.notes.immersion === null;
  check(report, "ticking Include the notes adds the typed notes to the preview", cleanNotesOk, { graphics: cleanNote, biggestNote: cleanBigNote, otherArea: null }, { graphics: withNotes.notes && withNotes.notes.graphics, biggest: withNotes.biggest, immersion: withNotes.notes && withNotes.notes.immersion });
  const chkNotes = runChecker("feedback", withNotes, "feedback-clean-notes.json");
  check(report, "the checker accepts a consented file whose clean notes are included", chkNotes.status === 0 && chkNotes.parsed && chkNotes.parsed.ok === true, { exit: 0, ok: true }, chkNotes);

  // Private-data probes typed through the feedback page, checked by the checker.
  const privateCases = [
    ["email", "Contact me at tester@example.org about this.", /private data \(email\)/],
    ["home-path", "Saved in C:\\Users\\Tester\\Desktop\\save.json", /private data \(home-path\)/],
    ["long-number", "Call me on 555 123 4567 about the save.", /private data \(long-number\)/],
    ["url-query", "Opened https://example.org/play?user=1 in my browser.", /private data \(url-query\)/]
  ];
  report.privateProbes = [];
  for (const [id, text, rx] of privateCases) {
    await page.fill("#note-graphics", text);
    await page.click("#preview");
    const doc = JSON.parse(await page.locator("#out").innerText());
    const r = runChecker("feedback", doc, "feedback-private-" + id + ".json");
    const rejected = r.status !== 0 && r.parsed && r.parsed.ok === false && r.parsed.errors.some(e => rx.test(e));
    report.privateProbes.push({ id, rejected, errors: r.parsed ? r.parsed.errors : r.stderr });
    check(report, "the checker refuses a note that looks like private data: " + id, rejected, String(rx), r.parsed || r.stderr);
  }
  // Restore a clean note before draft reload.
  await page.fill("#note-graphics", cleanNote);

  // Synthetic malformed files against the same checker.
  const synthetic = [
    ["unconsented file", { ...scoreDoc, consent: false }, /consent must be true/],
    ["extra top-level field", { ...scoreDoc, privateEmail: "tester@example.org" }, /export\.privateEmail is not an allowed field/],
    ["missing statement", (() => { const d = JSON.parse(JSON.stringify(scoreDoc)); d.areas.graphics = d.areas.graphics.filter(x => x.id !== "G1"); return d; })(), /areas\.graphics is missing G1/],
    ["out-of-range score", (() => { const d = JSON.parse(JSON.stringify(scoreDoc)); d.areas.graphics[0].v = 9; return d; })(), /must be a whole number from 0/],
    ["string score", (() => { const d = JSON.parse(JSON.stringify(scoreDoc)); d.areas.graphics[0].v = "4"; return d; })(), /must be a whole number from 0/],
    ["unknown session choice", (() => { const d = JSON.parse(JSON.stringify(scoreDoc)); d.session.screen = "browser-detected"; return d; })(), /session\.screen must be one of/]
  ];
  report.syntheticFeedback = [];
  for (const [label, doc, rx] of synthetic) {
    const r = runChecker("feedback", doc, "feedback-bad-" + label.replace(/\W+/g, "-") + ".json");
    const rejected = (r.status !== 0 || (r.parsed && r.parsed.ok === false)) && r.parsed && r.parsed.ok === false && r.parsed.errors.some(e => rx.test(e));
    report.syntheticFeedback.push({ label, rejected, errors: r.parsed ? r.parsed.errors : r.stderr });
    check(report, "the checker refuses " + label, rejected, String(rx), r.parsed || r.stderr);
  }

  // Reload restores the local draft (consent, answers, facts, notes), and no network calls happened.
  await page.reload();
  await page.waitForFunction(() => document.querySelectorAll("#areas .q").length === 18, null, { timeout: 10000 });
  const restored = {
    consent: await page.locator("#consent").isChecked(),
    includeNotes: await page.locator("#includeNotes").isChecked(),
    status: norm(await page.locator("#status").innerText()),
    note: await page.locator("#note-graphics").inputValue(),
    screenFact: await page.locator("#fact-screen").inputValue(),
    exportDisabled: await page.locator("#export").isDisabled()
  };
  check(report, "reloading the feedback page restores the local draft without resubmitting", restored.consent && restored.includeNotes && /18 of 18 statements answered/.test(restored.status) && restored.note === cleanNote && restored.screenFact === "1440p" && !restored.exportDisabled, { consent: true, includeNotes: true, status: "18 of 18 statements answered", note: cleanNote, screenFact: "1440p", exportDisabled: false }, restored);
  const netCalls = await page.evaluate(() => window.__netCalls || []);
  const external = requests.filter(u => PRIVATE_RX.test(u));
  check(report, "the feedback page makes no network API calls and only loads local files", netCalls.length === 0 && external.length === 0 && requests.every(u => u.startsWith("file://") || u.startsWith("blob:") || u.startsWith("data:")), { apiCalls: 0, external: 0, localOnly: true }, { apiCalls: netCalls, external, requestCount: requests.length, sample: requests.slice(0, 4) });
  report.feedback = { initial, answeredLocked, ready, topKeys, sections: qCount, facts: factsCount, notesBoxes: noteCount, requestCount: requests.length, netCalls, downloadName: dlName, checkerClean: chkCleanParsed, privateProbes: report.privateProbes, synthetic: report.syntheticFeedback, restored };
  await ctx.close();
}

async function verifyArt(browser, report) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  await addNetProbe(ctx);
  const page = await ctx.newPage();
  const requests = [];
  page.on("request", r => requests.push(r.url()));
  await page.goto(fileUrl(KIT_ART));
  await page.waitForFunction(() => document.querySelectorAll("#rows .panel").length === 7, null, { timeout: 10000 });
  const M = await page.evaluate(() => window.REPUBLIC_PLAYTEST);
  await page.waitForTimeout(600);
  const initial = {
    rows: await page.locator("#rows .panel").count(),
    exportDisabled: await page.locator("#export").isDisabled(),
    images: await page.evaluate(() => [...document.querySelectorAll("#rows img")].map(img => ({ alt: img.alt, ok: img.complete && img.naturalWidth > 0, w: img.naturalWidth })))
  };
  const brokenImgs = initial.images.filter(x => !x.ok);
  check(report, "art review builds 7 rows and its local captures load", initial.rows === 7 && initial.images.length > 0 && brokenImgs.length === 0, { rows: 7, imagesLoaded: initial.images.length, broken: 0 }, { rows: initial.rows, imagesLoaded: initial.images.length, broken: brokenImgs });
  check(report, "art review export starts locked", initial.exportDisabled, true, initial.exportDisabled);
  const captures = M.CAPTURES;
  for (let i = 0; i < captures.length; i++) {
    await page.locator(`button[data-screen="${captures[i].screen}"][data-verdict="${i === 0 ? "hold" : "keep"}"]`).click();
  }
  const reviewed = { status: norm(await page.locator("#status").innerText()), exportDisabled: await page.locator("#export").isDisabled() };
  check(report, "ranking all 7 pictures still locks export until consent", /7 of 7 reviewed\./.test(reviewed.status) && reviewed.exportDisabled, { status: "7 of 7 reviewed.", exportDisabled: true }, reviewed);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(OUT, "kit-art-review-pending.png"), animations: "disabled" });
  report.screenshots.push("kit-art-review-pending.png");
  await page.check("#consent");
  await page.locator("#rows textarea").first().fill("Hold: the office header crop needs one more look.");
  await page.click("#preview");
  const artDoc = JSON.parse(await page.locator("#out").innerText());
  const artKeys = Object.keys(artDoc).sort();
  const verdictRowsOk = Array.isArray(artDoc.verdicts) && artDoc.verdicts.length === 7 && artDoc.verdicts.every(r => Object.keys(r).sort().join(",") === "asset,note,scene,screen,verdict" && captures.some(c => c.screen === r.screen && (c.scene || null) === r.scene && (c.asset || null) === r.asset) && ["keep", "hold", "new"].includes(r.verdict));
  check(report, "art review export uses only the allowlisted keys for 7 verdict rows", JSON.stringify(artKeys) === JSON.stringify([...M.ART_SCHEMA.top].sort()) && artDoc.schema === "republic.playtest.art-review/1" && artDoc.consent === true && verdictRowsOk, { keys: [...M.ART_SCHEMA.top].sort(), schema: "republic.playtest.art-review/1", consent: true, verdicts: 7 }, { keys: artKeys, schema: artDoc.schema, consent: artDoc.consent, verdicts: artDoc.verdicts });
  const artCheck = runChecker("art", artDoc, "art-clean.json");
  check(report, "the checker accepts the clean art review", artCheck.status === 0 && artCheck.parsed && artCheck.parsed.ok === true, { exit: 0, ok: true }, artCheck);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#export")]);
  const dlName = dl.suggestedFilename();
  const dlPath = path.join(tmp, dlName);
  await dl.saveAs(dlPath);
  const dlDoc = JSON.parse(fs.readFileSync(dlPath, "utf8"));
  const dlCheck = spawnSync(process.execPath, [KIT_CHECKER, "--kind=art", "--check", dlPath], { encoding: "utf8" });
  let dlParsed = null;
  try { dlParsed = JSON.parse(dlCheck.stdout.trim()); } catch (e) {}
  check(report, "Export the review downloads republic-art-review-YYYY-MM-DD.json and the checker accepts it", /^republic-art-review-\d{4}-\d{2}-\d{2}\.json$/.test(dlName) && dlCheck.status === 0 && dlParsed && dlParsed.ok === true && JSON.stringify(dlDoc.verdicts) === JSON.stringify(artDoc.verdicts), { name: "republic-art-review-YYYY-MM-DD.json", exit: 0, ok: true, verdictsMatch: true }, { name: dlName, exit: dlCheck.status, parsed: dlParsed, verdictsMatch: JSON.stringify(dlDoc.verdicts) === JSON.stringify(artDoc.verdicts) });

  // A private note typed in the art page is refused by the checker.
  await page.locator("#rows textarea").first().fill("Contact me at tester@example.org about the art.");
  await page.click("#preview");
  const badArt = JSON.parse(await page.locator("#out").innerText());
  const badArtCheck = runChecker("art", badArt, "art-private-email.json");
  check(report, "the art checker refuses a note that looks like an email address", badArtCheck.status !== 0 && badArtCheck.parsed && badArtCheck.parsed.ok === false && badArtCheck.parsed.errors.some(e => /private data \(email\)/.test(e)), "rejected: private data (email)", badArtCheck.parsed || badArtCheck.stderr);

  const artSynthetic = [
    ["unconsented art file", { ...artDoc, consent: false }, /consent must be true/],
    ["unknown art verdict", (() => { const d = JSON.parse(JSON.stringify(artDoc)); d.verdicts[0].verdict = "approve"; return d; })(), /verdict must be keep, hold or new/],
    ["unknown screen", (() => { const d = JSON.parse(JSON.stringify(artDoc)); d.verdicts[0].screen = "made-up"; return d; })(), /screen is not one of the reviewed screens/],
    ["extra art field", (() => { const d = JSON.parse(JSON.stringify(artDoc)); d.verdicts[0].browser = "detected"; return d; })(), /is not an allowed field/]
  ];
  report.syntheticArt = [];
  for (const [label, doc, rx] of artSynthetic) {
    const r = runChecker("art", doc, "art-bad-" + label.replace(/\W+/g, "-") + ".json");
    const rejected = r.parsed && r.parsed.ok === false && r.parsed.errors.some(e => rx.test(e));
    report.syntheticArt.push({ label, rejected, errors: r.parsed ? r.parsed.errors : r.stderr });
    check(report, "the art checker refuses " + label, rejected, String(rx), r.parsed || r.stderr);
  }

  const netCalls = await page.evaluate(() => window.__netCalls || []);
  const external = requests.filter(u => PRIVATE_RX.test(u));
  check(report, "the art review page makes no network API calls and only loads local files", netCalls.length === 0 && external.length === 0 && requests.every(u => u.startsWith("file://") || u.startsWith("blob:") || u.startsWith("data:")), { apiCalls: 0, external: 0, localOnly: true }, { apiCalls: netCalls, external, requestCount: requests.length, sample: requests.slice(0, 4) });
  // Move to the footer with the review ready for evidence.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(OUT, "kit-art-review-ready.png"), animations: "disabled" });
  report.screenshots.push("kit-art-review-ready.png");
  report.art = { initial: { rows: initial.rows, imageCount: initial.images.length, broken: brokenImgs }, reviewed, keys: artKeys, verdicts: artDoc.verdicts, requestCount: requests.length, netCalls, downloadName: dlName, checker: dlParsed, privateEmail: badArtCheck.parsed, synthetic: report.syntheticArt };
  await ctx.close();
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "republic-kit-check-"));
  const report = {
    schema: "republic.playtest-kit-browser/1",
    at: new Date().toISOString(),
    kitLabel: path.basename(KIT),
    checks: [],
    screenshots: [],
    ok: false
  };
  assertKit(report);
  const browser = await chromium.launch({ headless: true, args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  report.browser = "Chromium " + browser.version();
  try {
    await verifyFeedback(browser, report);
    await verifyArt(browser, report);
    if (WITH_PACKAGE) {
      runPackageCheck(report);
      await verifyPackagedGame(browser, report);
    }
  } finally {
    await browser.close();
  }
  const cmd = path.join(KIT, "Play Republic.cmd");
  const cmdText = fs.existsSync(cmd) ? fs.readFileSync(cmd, "utf8") : "";
  report.launcher = { exists: fs.existsSync(cmd), runsPackage: /tools\\package\.js/.test(cmdText), opensDist: /dist\\Republic\\index\.html/.test(cmdText) };
  check(report, "Play Republic.cmd exists and builds then opens dist/Republic/index.html", report.launcher.exists && report.launcher.runsPackage && report.launcher.opensDist, { exists: true, runsPackage: true, opensDist: true }, report.launcher);
  // Static privacy scan of the kit pages/scripts.
  const kitFiles = ["QA/playtest/feedback.js", "QA/playtest/art-review.js", "QA/playtest/model.js", "QA/playtest/feedback.html", "QA/playtest/art-review.html"];
  const hits = [];
  for (const rel of kitFiles) {
    const text = fs.readFileSync(path.join(KIT, rel), "utf8");
    for (const rx of [/\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /new\s+WebSocket/, /navigator\.(?:userAgent|geolocation|language)/, /screen\.(?:width|height)|innerWidth|outerWidth/, /<input[^>]+type=["']?(?:email|password|tel)/i]) {
      const m = text.match(rx);
      if (m) hits.push({ file: rel, match: m[0] });
    }
  }
  report.staticPrivacy = { filesScanned: kitFiles.length, hits };
  check(report, "kit pages and scripts contain no network API, browser fingerprint or private input collection code", hits.length === 0, [], hits);
  if (WITH_TESTS) runKitTests(report);
  report.ok = report.checks.every(c => c.ok);
  report.summary = { checksPassed: report.checks.filter(c => c.ok).length, checksFailed: report.checks.filter(c => !c.ok).length };
  const file = path.join(OUT, "playtest-kit-browser.json");
  fs.writeFileSync(file, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ ok: report.ok, written: path.relative(ROOT, file), kitLabel: report.kitLabel, summary: report.summary, failed: report.checks.filter(c => !c.ok).map(c => c.label + " :: " + JSON.stringify(c.actual)) }, null, 2));
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {}
  if (!report.ok) process.exitCode = 1;
}

function assertKit(report) {
  const missing = [KIT_FEEDBACK, KIT_ART, KIT_CHECKER, KIT_MODEL].filter(f => !fs.existsSync(f));
  if (missing.length) {
    console.error("kit files missing: " + missing.map(f => path.relative(KIT, f)).join(", "));
    process.exit(2);
  }
}

main().catch(e => { console.error(e); try { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} process.exit(1); });
