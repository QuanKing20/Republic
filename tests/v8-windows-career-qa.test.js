"use strict";
// QA artifact integrity checks for the independent Republic V8 Windows qualification.
// This test does not launch a browser or change game state; it validates the committed
// evidence produced by tools/qa/v8-windows-career/qualify.cjs and the #456/#460 record.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const cp = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const DIR = path.join(ROOT, "docs", "verification", "v8-windows-career-1220");
const readJson = p => JSON.parse(fs.readFileSync(p, "utf8"));
const report = readJson(path.join(DIR, "raw", "qualification.json"));

test("Windows qualification harness parses and uses the real PR #461 launcher", () => {
  const check = cp.spawnSync(process.execPath, ["--check", path.join(ROOT, "tools", "qa", "v8-windows-career", "qualify.cjs")], { encoding: "utf8" });
  assert.equal(check.status, 0, check.stderr);
  const src = fs.readFileSync(path.join(ROOT, "tools", "qa", "v8-windows-career", "qualify.cjs"), "utf8");
  assert.match(src, /START-REPUBLIC\.cmd/);
  assert.match(src, /--rollback/);
  assert.match(src, /Network\.responseReceived/);
});

test("qualification recorded the exact PR #461 head, snapshot and all four launcher starts", () => {
  assert.equal(report.schema, "republic.windows-v8-qualification/1");
  assert.equal(report.completed, true);
  assert.equal(report.head, "9b2d954c7b536f57abd108f98ad9130c85fb8052");
  assert.equal(report.launches.length, 4);
  for (const launch of report.launches) {
    assert.equal(launch.entry, "START-REPUBLIC.cmd");
    assert.equal(launch.snapshot, "c3f27501799933f90a78aaa963c32072276bc878753fc5819ae47cef7000b8c2");
    assert.equal(launch.files, "609");
  }
  const [defaultLaunch, rollbackLaunch] = report.launches;
  assert.match(defaultLaunch.redirects[0].location, /storage=idb&saveworker=1&tfui=1$/);
  assert.equal(rollbackLaunch.rollback, true);
  assert.match(rollbackLaunch.redirects[0].location, /storage=idb&saveworker=0$/);
  assert.equal(rollbackLaunch.flags.worker, false);
  assert.equal(rollbackLaunch.flags.ui, false);
  assert.equal(defaultLaunch.flags.worker, true);
  assert.equal(defaultLaunch.flags.ui, true);
});

test("Windows save, export, import, rollback and restart are hash-exact", () => {
  const s = report.saves;
  assert.equal(s.export.matchesCurrent, true);
  assert.equal(s.import.exact, true);
  assert.equal(s.import.importedQ, s.import.sourceQ);
  assert.equal(s.import.importedHash, s.export.hash);
  assert.equal(s.import.exportedHash, s.export.hash);
  assert.equal(s.rollbackContinue.exact, true);
  assert.equal(s.defaultContinue.exact, true);
  assert.equal(s.restartContinue.exact, true);
  assert.equal(report.summary.savesExact.importExact, true);
  assert.equal(report.summary.savesExact.rollbackContinueExact, true);
  assert.equal(report.summary.savesExact.defaultContinueExact, true);
  assert.equal(report.summary.savesExact.restartContinueExact, true);
});

test("the favicon 404 is recorded with its URL and no page errors occurred", () => {
  assert.equal(report.errors.http.length, 4);
  assert.deepEqual(report.summary.distinctHttpErrorUrls, ["http://127.0.0.1:47725/favicon.ico 404"]);
  assert.equal(report.errors.console.length, 4);
  assert.ok(report.errors.console.every(e => e.text.includes("404") && e.location.url.endsWith("/favicon.ico")));
  assert.equal(report.errors.page.length, 0);
  assert.equal(report.errors.requestFailed.length, 0);
  assert.match(fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), /<title>Republic: Political Sandbox<\/title>/);
  assert.ok(!fs.readFileSync(path.join(ROOT, "index.html"), "utf8").includes("favicon"));
});

test("measured responsiveness, memory and screenshots are present", () => {
  assert.equal(report.metrics.quarterMs.length, 13);
  assert.equal(report.metrics.renderMs.length, 15);
  assert.ok(report.summary.quarterMs.p50 > 0 && report.summary.quarterMs.p50 < 5000);
  assert.ok(report.summary.renderMs.p50 > 0 && report.summary.renderMs.p95 < 5000);
  const mem = report.metrics.memory;
  assert.equal(mem.length, 3);
  assert.ok(mem.every(m => m.js.usedJSHeapMB > 0 && m.proc.serverWS_MB > 0 && m.proc.chromeWS_MB > 0 && m.proc.chromeCount >= 1));
  const shots = fs.readdirSync(path.join(DIR, "raw", "screenshots")).filter(f => f.endsWith(".png"));
  for (const expected of ["q0-citizen-office.png", "q1-after-advance.png", "q7-mid.png", "imported-q3.png", "final-q12.png", "rollback-continue-q12.png"]) {
    assert.ok(shots.includes(expected), "missing screenshot " + expected);
  }
  assert.ok(shots.every(f => fs.statSync(path.join(DIR, "raw", "screenshots", f)).size > 10000));
});

test("natural career records cover 48-quarter and 80-quarter citizen starts", () => {
  const s48 = readJson(path.join(DIR, "raw", "natural-strategist-48q.json"));
  const p80 = readJson(path.join(DIR, "raw", "natural-planner-80q.json"));
  assert.equal(s48.quarters, 48);
  assert.equal(s48.results.length, 2);
  assert.ok(s48.results.every(r => r.findingCount === 0));
  assert.ok(s48.results.every(r => r.metrics.office[0].off === -1 && r.metrics.office.some(o => o.off === 0)));
  assert.equal(p80.quarters, 80);
  assert.equal(p80.results.length, 2);
  assert.ok(p80.results.every(r => r.findingCount === 0));
  const ca = p80.results.find(r => r.label.includes("/CA/"));
  assert.ok(ca.metrics.office.some(o => o.name === "Governor"));
  assert.ok(ca.metrics.office.some(o => o.name === "U.S. Senate"));
  const oh = p80.results.find(r => r.label.includes("/OH/"));
  assert.ok(oh.metrics.office.some(o => o.name === "U.S. House"));
});

test("#456 and #460 reproduction records and logs are preserved", () => {
  for (const file of ["pr456-reproduction.md", "pr460-reproduction.md", "README.md"]) {
    const text = fs.readFileSync(path.join(DIR, file), "utf8");
    assert.ok(text.length > 500, file + " is too short");
  }
  const d456 = fs.readFileSync(path.join(DIR, "pr456-reproduction.md"), "utf8");
  assert.match(d456, /204d07db76e36b5bef0cee787696a864fe91e1d1/);
  assert.match(d456, /unexpected production change beyond CH66 \+ CH69\/CH74: src\/campaign\.js/);
  assert.match(d456, /45b33e0c6af280d23ee626cbd0dc54c6085543a6/);
  assert.match(d456, /3e717c91fbe1b42b921bcbd95f0d3e0f6f05eaf6/);
  const d460 = fs.readFileSync(path.join(DIR, "pr460-reproduction.md"), "utf8");
  assert.match(d460, /34f7958dda5d565b43e7bcceaa30ddb7b1c249fb/);
  assert.match(d460, /runtime blob differs from donor: src\/stories\.js/);
  assert.match(d460, /6d981b153dbfad67596620b105758e7a98884567143900da9f838faa4417ad6a/);
  assert.match(d460, /394c2c94869be35cb7170cdd0706fd51bd8ed53af0b2784164a7ff292dc06e19/);
  const logs = fs.readdirSync(path.join(DIR, "repro-logs"));
  assert.ok(logs.includes("repro456-chamber-ch65-consolidated.log"));
  assert.ok(logs.includes("repro456-chamber-ch70-desktop.log"));
  assert.ok(logs.includes("repro456-chamber-ch71-combined.log"));
  assert.ok(logs.includes("repro456-chamber-ch73.log"));
  assert.ok(logs.includes("repro456-save-gov-integrity.log"));
  assert.ok(logs.includes("repro460-ch76pin.log"));
});
