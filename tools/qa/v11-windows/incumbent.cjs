#!/usr/bin/env node
"use strict";
/*
 * Actual-package Windows reproduction of the House/Senate incumbent race-label mismatch.
 *
 * Starts the exact extracted owner-downloaded V11 package with START-REPUBLIC.cmd, uses a fresh
 * disposable Chromium profile per scenario, seats the new citizen as an incumbent through the
 * package's own seatPlayer()/syncSeat()/ensureCamp() functions (no source edits, no forced win),
 * saves through the real Save & Load UI, reloads with Continue, advances through the real
 * election engine to election night, saves/reloads the outcome, and records campaign kind,
 * chamber, election-night title/winner and office outcome before and after each reload.
 *
 * Usage (Git Bash on Windows):
 *   NODE_PATH=/c/Users/dquan/Projects/Republic/node_modules \
 *   CHROMIUM_EXECUTABLE=.../chrome.exe \
 *   node tools/qa/v11-windows/incumbent.cjs D:/Downloads/Republic-CH110-V11-Playtest.zip \
 *     /tmp/republic-v11-extract-145939 docs/verification/v11-windows/raw
 */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const cp = require("node:child_process");
const crypto = require("node:crypto");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const ZIP = path.resolve(process.argv[2] || "");
const ROOT = path.resolve(process.argv[3] || "");
const OUT = path.resolve(process.argv[4] || "docs/verification/v11-windows/raw");
const ORIGIN = "http://127.0.0.1:47725";
const EXPECTED = {
  zipBytes: 18597365,
  zipSha256: "42ed61df5948400361fcb4e48db66b1029560a50252429fac9d9de999b525f7c",
  snapshotFiles: 852,
  snapshotHash: "e5d676fbe57f67e441eb3174ce30c0a6ca5735ea2586697ff621ce22b7e57a0e",
};
const screenshots = path.join(OUT, "screenshots");
fs.mkdirSync(screenshots, { recursive: true });
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const shaFile = p => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const sleep = ms => new Promise(r => setTimeout(r, ms));

const report = {
  schema: "republic.windows-v11-incumbent/1",
  startedAt: new Date().toISOString(),
  zipPath: ZIP,
  extractedRoot: ROOT,
  expected: EXPECTED,
  platform: process.platform,
  node: process.version,
  browserExecutable: process.env.CHROMIUM_EXECUTABLE || chromium.executablePath(),
  scenarios: [],
  completed: false,
};

let child = null;
let context = null;
let activeProfile = null;
let scenarioErrors = null;

function childEnv() {
  const e = { ...process.env };
  for (const k of Object.keys(e)) if (k.toLowerCase() === "nodefaultcurrentdirectoryinexepath") delete e[k];
  return e;
}

function verifyPackage() {
  assert.ok(fs.existsSync(ZIP), "Missing owner-downloaded V11 ZIP: " + ZIP);
  const { snapshot } = require(path.join(ROOT, "tools", "runtime-profile", "launch.cjs"));
  const snap = snapshot(ROOT, path.join(ROOT, "tools", "runtime-profile"));
  report.build = {
    zipBytes: fs.statSync(ZIP).size,
    zipSha256: shaFile(ZIP),
    snapshotFiles: snap.receipt.files,
    snapshotHash: snap.receipt.hash,
    launcherSha256: shaFile(path.join(ROOT, "tools", "runtime-profile", "launch.cjs")),
  };
  assert.equal(report.build.zipBytes, EXPECTED.zipBytes);
  assert.equal(report.build.zipSha256, EXPECTED.zipSha256);
  assert.equal(report.build.snapshotFiles, EXPECTED.snapshotFiles);
  assert.equal(report.build.snapshotHash, EXPECTED.snapshotHash);
}

async function start() {
  const p = cp.spawn("cmd.exe", ["/d", "/s", "/c", "START-REPUBLIC.cmd --no-open"], {
    cwd: ROOT,
    env: childEnv(),
    windowsVerbatimArguments: true,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  child = p;
  let stdout = "", stderr = "";
  p.stdout.on("data", b => (stdout += b));
  p.stderr.on("data", b => (stderr += b));
  p.on("error", e => (stderr += String(e)));
  const deadline = Date.now() + 45000;
  while (!stdout.includes("Snapshot ")) {
    if (p.exitCode !== null || stderr || Date.now() > deadline) throw Error("Launcher failed: " + stdout + stderr);
    await sleep(100);
  }
  return {
    at: new Date().toISOString(),
    entry: "START-REPUBLIC.cmd --no-open",
    snapshot: (stdout.match(/Snapshot ([a-f0-9]{64})/) || [])[1],
    files: (stdout.match(/\((\d+) files\)/) || [])[1],
    log: stdout.trim(),
  };
}

async function stop() {
  if (!child) return;
  const p = child;
  child = null;
  if (p.exitCode === null && p.signalCode === null) {
    const exited = new Promise(resolve => p.once("exit", resolve));
    try { cp.execFileSync("taskkill.exe", ["/pid", String(p.pid), "/t", "/f"], { stdio: "ignore" }); } catch {}
    try { await Promise.race([exited, sleep(10000)]); } catch {}
  }
  for (let i = 0; i < 40; i++) {
    try {
      await fetch(ORIGIN + "/", { redirect: "manual", signal: AbortSignal.timeout(400) });
      await sleep(100);
    } catch { return; }
  }
  throw Error("Fixed origin still occupied after stop");
}

function attach(page) {
  page.on("console", m => {
    if (m.type() === "error") scenarioErrors.console.push({ at: new Date().toISOString(), text: m.text(), location: m.location() });
  });
  page.on("pageerror", e => scenarioErrors.page.push({ at: new Date().toISOString(), text: String(e.message || e).slice(0, 300) }));
  page.on("response", r => {
    if (new URL(r.url()).origin === ORIGIN && r.status() >= 400) {
      scenarioErrors.http.push({ at: new Date().toISOString(), url: r.url(), status: r.status() });
    }
  });
}

async function idle(page) {
  await page.waitForFunction(
    () => typeof SB === "undefined" || !SB.enabled || (SB.ready && !SB.busy && !SB.pending),
    { timeout: 20000 }
  );
  await page.waitForTimeout(100);
}

async function open(profileDir) {
  const opts = { viewport: { width: 1440, height: 900 }, args: ["--enable-precise-memory-info"] };
  if (process.env.CHROMIUM_EXECUTABLE) opts.executablePath = process.env.CHROMIUM_EXECUTABLE;
  context = await chromium.launchPersistentContext(profileDir, opts);
  const page = context.pages()[0] || (await context.newPage());
  attach(page);
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  cdp.on("Network.responseReceived", e => {
    if (e.response.url.startsWith(ORIGIN) && e.response.status >= 400) {
      scenarioErrors.http.push({ at: new Date().toISOString(), source: "cdp", url: e.response.url, status: e.response.status });
    }
  });
  await page.goto(ORIGIN + "/index.html");
  await page.clock.setFixedTime(new Date("2026-12-20T18:00:00Z"));
  await idle(page);
  return page;
}

async function closeBrowser() {
  if (context) {
    const c = context;
    context = null;
    await c.close();
  }
}

async function wizard(page, name, state) {
  const steps = [
    ["click", 'button[onclick="mnNew()"]', null],
    ["click", 'button[data-g="pid"][data-v="new09"]', null],
    ["click", "#wnext", null],
    ["fill", "#ng-nm", name],
    ["fill", "#ng-age", "45"],
    ["click", "#wnext", null],
    ["click", "#wnext", null],
    ["click", "#wnext", null],
    ["click", 'button[data-g="start"][data-v="citizen"]', null],
    ["select", "#ng-st", state],
    ["click", "#wnext", null],
    ["fill", "#ng-sd", "110"],
    ["click", "#wnext", null],
  ];
  for (const [kind, sel, value] of steps) {
    const l = page.locator(sel).first();
    if (kind === "click") await l.click({ timeout: 8000 });
    else if (kind === "fill") await l.fill(String(value));
    else if (kind === "select") await l.selectOption(String(value));
    await page.waitForTimeout(70);
  }
  await page.waitForFunction(() => typeof G !== "undefined" && G && !MN.on, { timeout: 15000 });
  await idle(page);
}

async function shoot(page, name) {
  await page.waitForTimeout(300);
  const file = path.join(screenshots, name + ".png");
  await page.screenshot({ path: file });
  return path.basename(file);
}

async function capture(page, label) {
  const raw = await page.evaluate((label) => {
    const C = G.camp, en = G.en, p = pch();
    const full = saveText();
    const text = (document.querySelector("#main-content") || document.body).innerText || "";
    const picked = text.split("\n").map(x => x.trim()).filter(Boolean).filter(x => /election|seat|house|senate|representative|senator|campaign|office|ballot|democrat|republican|state/i.test(x)).slice(0, 35);
    return {
      values: {
        at: label,
        q: G.n.q,
        currentYear: Y0(),
        nextElectionYear: NEXTY(),
        home: G.home,
        name: G.me.nm,
        office: OFF(),
        off: G.off,
        run: G.run,
        officeChamber: p,
        officeChamberLabel: p ? CHN[p] : null,
        campaignChamber: C ? C.ch : null,
        campaignChamberLabel: C && C.ch ? CHN[C.ch] : null,
        campaignKind: C ? C.k : null,
        campaignKindShort: C ? kn(C.k) : null,
        campaignKindKnownLabel: C ? KN[C.k] : null,
        campaignYear: C ? C.yr : null,
        campaignPhase: C ? C.ph : null,
        campaignFiled: C ? !!C.fl : null,
        campaignSeat: C && C.seat ? { nm: C.seat.nm, st: C.seat.st || null, dist: C.seat.dist || null, cls: C.seat.cls ?? null } : null,
        electionNight: en ? { yr: en.yr, k: en.k, title: en.title, w: en.w, wp: en.wp, mine: en.mine, seen: en.seen, noResult: !!en.none, myShare: en.myShare ?? null, cons: en.cons || null } : null,
        eventLog: (G.E || []).map(x => Array.isArray(x) ? { headline: x[0], detail: x[1] } : x),
        ui: {
          screen: typeof tab !== "undefined" ? tab : null,
          title: document.title,
          lines: picked,
          mentionsLegislativeSeat: /legislative seat/i.test(text),
          mentionsUSHouse: /U\.S\. House|U\.S\. Representative/i.test(text),
          mentionsUSSenate: /U\.S\. Senate|U\.S\. Senator/i.test(text),
        },
      },
      full,
    };
  }, label);
  const hash = sha(raw.full);
  const result = { hash, ...raw.values };
  Object.defineProperty(result, "_full", { value: raw.full, enumerable: false });
  return result;
}

function diffSave(a, b) {
  const out = [];
  let A, B;
  try { A = JSON.parse(a); B = JSON.parse(b); } catch (e) { return { parseError: String(e.message || e) }; }
  for (const key of ["app", "v", "G", "R"]) {
    if (JSON.stringify(A[key]) !== JSON.stringify(B[key])) out.push({ key, aType: typeof A[key], bType: typeof B[key] });
  }
  if (A.G && B.G) {
    const keys = new Set([...Object.keys(A.G), ...Object.keys(B.G)]);
    for (const k of keys) {
      const x = JSON.stringify(A.G[k]), y = JSON.stringify(B.G[k]);
      if (x !== y) {
        let sampleA = x ? x.slice(0, 180) : String(x), sampleB = y ? y.slice(0, 180) : String(y);
        let at = 0;
        if (x && y) while (at < x.length && at < y.length && x[at] === y[at]) at++;
        if (x && y) { sampleA = x.slice(Math.max(0, at - 60), at + 120); sampleB = y.slice(Math.max(0, at - 60), at + 120); }
        out.push({ key: "G." + k, aLen: x ? x.length : null, bLen: y ? y.length : null, at, sampleA, sampleB });
      }
    }
  }
  return out;
}

async function uiSaveSlot1(page) {
  await page.locator('button[aria-label="Save and load"]').first().click();
  await page.waitForTimeout(100);
  await page.locator("#sl").selectOption("1");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await idle(page);
  const drawer = page.locator(".drawer:visible").first();
  if (await drawer.count()) {
    await drawer.locator("button.x").first().click();
    await idle(page);
  }
}

async function reloadContinue(page) {
  await page.reload();
  await page.waitForTimeout(400);
  const cont = page.getByRole("button", { name: /^Continue/ }).first();
  await cont.waitFor({ state: "visible", timeout: 15000 });
  await cont.click();
  await page.waitForFunction(() => typeof G !== "undefined" && G && !MN.on, { timeout: 15000 });
  await idle(page);
}

async function runScenario(cfg) {
  const scenario = {
    id: cfg.id,
    name: cfg.name,
    state: cfg.state,
    chamber: cfg.chamber,
    expectedOffice: cfg.expectedOffice,
    profileIsolated: true,
    steps: [],
    errors: { console: [], page: [], http: [] },
    passed: false,
  };
  scenarioErrors = scenario.errors;
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "republic-v11-incumbent-"));
  activeProfile = profileDir;
  try {
    scenario.launch = await start();
    let page = await open(profileDir);
    await wizard(page, cfg.name, cfg.state);

    const setup = await page.evaluate(({ chamber, off, expectedClass }) => {
      const M = members(chamber);
      let target;
      if (chamber === "USS") {
        target = M.find(m => m.st === G.home && m.cls === clsOf(NEXTY()) && !m.P);
        if (!target) return { error: "No U.S. Senate seat for " + G.home + " in class " + clsOf(NEXTY()) };
      } else {
        target = M.find(m => m.st === G.home && !m.P);
        if (!target) return { error: "No U.S. House seat for " + G.home };
      }
      const before = { code: pch(), off: G.off, name: G.me.nm };
      seatPlayer(chamber, target);
      G.off = off;
      G.run = "seat";
      G.camp = null;
      G.cst = {};
      G.me.held = 1;
      syncSeat();
      G.cap = slotMax();
      ensureCamp(1);
      render();
      return {
        before,
        target: { nm: target.nm, st: target.st, dist: target.dist ?? null, cls: target.cls ?? null, dl: target.dl },
        after: { code: pch(), off: G.off, run: G.run, office: OFF(), chamber: G.camp && G.camp.ch, kind: G.camp && G.camp.k, year: G.camp && G.camp.yr, filed: !!(G.camp && G.camp.fl) },
      };
    }, { chamber: cfg.chamber, off: cfg.off });
    assert.ok(!setup.error, setup.error || "incumbent setup failed");
    scenario.setup = setup;
    await idle(page);

    // Put the real Elections screen on display and capture the mismatch.
    await page.evaluate(() => { tab = "Elections"; PRO = null; render(); });
    await idle(page);
    const preElection = await capture(page, "pre-election");
    scenario.preElection = preElection;
    scenario.screenshots = [await shoot(page, cfg.id + "-pre-election-elections")];

    // Save through the actual UI, reload the page and Continue from the persisted slot.
    await uiSaveSlot1(page);
    const preElectionAfterSave = await capture(page, "pre-election-after-save");
    await reloadContinue(page);
    await page.evaluate(() => { tab = "Elections"; PRO = null; render(); });
    await idle(page);
    const preElectionReloaded = await capture(page, "pre-election-reloaded");
    scenario.preElectionAfterSave = preElectionAfterSave;
    scenario.preElectionReloaded = preElectionReloaded;
    scenario.preElectionSaveStable = preElectionAfterSave.hash === preElection.hash;
    scenario.preElectionReloadExact = preElectionReloaded.hash === preElectionAfterSave.hash;
    if (preElectionReloaded.hash !== preElectionAfterSave.hash) {
      scenario.preElectionReloadDiff = diffSave(preElectionAfterSave._full, preElectionReloaded._full);
    }
    if (preElectionAfterSave.hash !== preElection.hash) {
      scenario.preElectionSaveDiff = diffSave(preElection._full, preElectionAfterSave._full);
    }
    const leafDiff = Array.isArray(scenario.preElectionReloadDiff) ? scenario.preElectionReloadDiff.filter(d => /^G\./.test(d.key)) : [];
    scenario.preElectionReloadPortraitCacheOnlyDiff = scenario.preElectionReloadExact ||
      (leafDiff.length > 0 && leafDiff.every(d => d.key === "G.pf75"));
    if (scenario.preElectionReloadPortraitCacheOnlyDiff && !scenario.preElectionReloadExact) {
      scenario.preElectionReloadDiffNote = "Pre-election full save hash differs only in derived portrait cache G.pf75; campaign kind, chamber, year, office and off persist exactly.";
    }
    scenario.campaignPersistedThroughReload =
      preElectionReloaded.campaignKind === preElection.campaignKind &&
      preElectionReloaded.campaignChamber === preElection.campaignChamber &&
      preElectionReloaded.campaignYear === preElection.campaignYear &&
      preElectionReloaded.off === preElection.off;
    scenario.screenshots.push(await shoot(page, cfg.id + "-pre-election-reloaded"));

    // Advance the actual engine quarter by quarter to the campaign's election year.
    const advance = await page.evaluate(() => {
      const target = G.camp ? G.camp.yr : NEXTY();
      let steps = 0;
      while (steps < 16 && !(G.en && G.en.yr >= target)) {
        tick(1);
        steps++;
      }
      const en = G.en;
      render();
      return {
        target,
        steps,
        en: en ? { yr: en.yr, k: en.k, title: en.title, w: en.w, wp: en.wp, mine: en.mine, noResult: !!en.none, myShare: en.myShare ?? null, cons: en.cons || null } : null,
        offAfter: G.off,
        officeAfter: OFF(),
        eventLog: (G.E || []).map(x => Array.isArray(x) ? { headline: x[0], detail: x[1] } : x),
      };
    });
    scenario.advance = advance;
    await page.waitForTimeout(500);
    const nightUI = await page.evaluate(() => {
      const n = document.querySelector(".night[role='dialog']");
      return {
        visible: !!(n && n.offsetParent !== null),
        title: n ? (n.querySelector("h2")?.innerText || "") : "",
        text: n ? (n.innerText || "").slice(0, 1600) : "",
        hasSkip: !!document.querySelector("#election-skip"),
        hasContinue: !!document.querySelector(".night[role='dialog'] button[onclick='enClose()']"),
      };
    });
    scenario.nightUI = nightUI;
    scenario.screenshots.push(await shoot(page, cfg.id + "-election-night"));
    if (nightUI.hasSkip) {
      await page.locator("#election-skip").click();
      await page.waitForTimeout(400);
      await idle(page);
    }
    const resultUI = await page.evaluate(() => {
      const n = document.querySelector(".night[role='dialog']");
      const win = document.querySelector("#broadcast-winner");
      return { winnerHeading: win ? win.innerText : (n ? (n.innerText || "").slice(0, 800) : ""), hasContinue: !!document.querySelector(".night[role='dialog'] button[onclick='enClose()']") };
    });
    scenario.resultUI = resultUI;
    scenario.screenshots.push(await shoot(page, cfg.id + "-election-result"));
    if (resultUI.hasContinue) {
      await page.locator('.night[role="dialog"] button[onclick="enClose()"]').first().click();
      await page.waitForTimeout(300);
      await idle(page);
    }
    const postElection = await capture(page, "post-election");
    scenario.postElection = postElection;

    // Save the outcome through the UI, reload, Continue, and confirm the outcome survives.
    await uiSaveSlot1(page);
    await reloadContinue(page);
    const outcomeReloaded = await capture(page, "outcome-reloaded");
    scenario.outcomeReloaded = outcomeReloaded;
    scenario.outcomeReloadExact = outcomeReloaded.hash === postElection.hash;
    scenario.screenshots.push(await shoot(page, cfg.id + "-outcome-reloaded"));

    scenario.bugReproduced = preElection.campaignKind === "seat" &&
      preElection.campaignChamber === cfg.chamber &&
      advance.en && advance.en.k === "seat" &&
      /State legislative seat election/i.test(advance.en.title || "");
    scenario.checks = {
      seatedInExpectedChamber: preElection.officeChamber === cfg.chamber && preElection.campaignChamber === cfg.chamber,
      officeMatchesExpected: new RegExp(cfg.expectedOffice, "i").test(preElection.office || ""),
      preElectionSaveStable: scenario.preElectionSaveStable,
      preElectionReloadPortraitCacheOnlyDiff: scenario.preElectionReloadPortraitCacheOnlyDiff,
      campaignPersistedThroughReload: scenario.campaignPersistedThroughReload,
      electionNightReached: !!advance.en && advance.en.yr === advance.target && !advance.en.noResult,
      electionTitleShowsLegislativeSeatMismatch: /State legislative seat election/i.test(advance.en?.title || ""),
      outcomeReloadExact: scenario.outcomeReloadExact,
      outcomePersistedThroughReload: outcomeReloaded.electionNight?.title === postElection.electionNight?.title &&
        outcomeReloaded.electionNight?.w === postElection.electionNight?.w &&
        outcomeReloaded.off === postElection.off,
      pageErrorsZero: scenario.errors.page.length === 0,
      consoleErrorsZero: scenario.errors.console.length === 0,
      httpErrorsZero: scenario.errors.http.length === 0,
    };
    scenario.passed = Object.values(scenario.checks).every(Boolean);
    await closeBrowser();
    await stop();
  } catch (e) {
    scenario.failure = String((e && e.stack) || e);
    scenario.passed = false;
    try { await closeBrowser(); } catch {}
    try { await stop(); } catch {}
  } finally {
    if (activeProfile && activeProfile.startsWith(os.tmpdir())) {
      try { fs.rmSync(activeProfile, { recursive: true, force: true }); } catch {}
    }
    activeProfile = null;
    report.scenarios.push(scenario);
  }
  return scenario;
}

(async () => {
  try {
    verifyPackage();
    const only = process.env.V11_INCUMBENT_ONLY;
    if (!only || only === "house") await runScenario({ id: "house", name: "V11 House Incumbent", state: "OH", chamber: "USH", off: 4, expectedOffice: "U\\.S\\. (Representative|House)" });
    if (!only || only === "senate") await runScenario({ id: "senate", name: "V11 Senate Incumbent", state: "TX", chamber: "USS", off: 5, expectedOffice: "U\\.S\\. (Senator|Senate)" });
    report.summary = report.scenarios.map(s => ({
      id: s.id,
      chamber: s.chamber,
      passed: s.passed,
      failure: s.failure || null,
      preElection: s.preElection ? {
        office: s.preElection.office,
        off: s.preElection.off,
        campaignKind: s.preElection.campaignKind,
        campaignKindShort: s.preElection.campaignKindShort,
        campaignKindKnownLabel: s.preElection.campaignKindKnownLabel,
        campaignChamber: s.preElection.campaignChamber,
        campaignChamberLabel: s.preElection.campaignChamberLabel,
        campaignYear: s.preElection.campaignYear,
        campaignPhase: s.preElection.campaignPhase,
        hash: s.preElection.hash,
      } : null,
      preElectionReloaded: s.preElectionReloaded ? {
        campaignKind: s.preElectionReloaded.campaignKind,
        campaignChamber: s.preElectionReloaded.campaignChamber,
        hash: s.preElectionReloaded.hash,
        exact: s.preElectionReloadExact,
        portraitCacheOnlyDiff: s.preElectionReloadPortraitCacheOnlyDiff,
        diff: s.preElectionReloadDiff || null,
      } : null,
      electionNight: s.advance?.en || null,
      outcome: s.postElection ? {
        off: s.postElection.off,
        office: s.postElection.office,
        electionNight: s.postElection.electionNight,
        eventLog: s.postElection.eventLog,
        hash: s.postElection.hash,
      } : null,
      outcomeReloaded: s.outcomeReloaded ? {
        off: s.outcomeReloaded.off,
        office: s.outcomeReloaded.office,
        electionNight: s.outcomeReloaded.electionNight,
        eventLog: s.outcomeReloaded.eventLog,
        hash: s.outcomeReloaded.hash,
      } : null,
      bugReproduced: s.bugReproduced,
      checks: s.checks || null,
      errors: s.errors,
    }));
    report.completed = report.scenarios.length === (only ? 1 : 2) && report.scenarios.every(s => s.passed);
  } catch (e) {
    report.failure = String((e && e.stack) || e);
    report.completed = false;
  } finally {
    await closeBrowser().catch(() => {});
    await stop().catch(() => {});
    report.finishedAt = new Date().toISOString();
    const outFile = path.join(OUT, "incumbent.json");
    fs.writeFileSync(outFile, JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ ok: report.completed, failure: report.failure || null, summary: report.summary || null, report: outFile }, null, 2));
    if (!report.completed) process.exitCode = 1;
  }
})();
