#!/usr/bin/env node
"use strict";
/*
 * Independent Windows qualification of the exact owner-downloaded Republic CH110 V11 Playtest ZIP.
 * Verifies the ZIP hash and 852-file snapshot before launching the extracted package with the real
 * START-REPUBLIC.cmd fixed-origin launcher, a dedicated disposable browser profile, real wizard and
 * UI controls, real save/export/import/rollback/restart, favicon and missing-file controls.
 * No source file is edited and no owner save/profile is used.
 *
 * Usage (Git Bash on Windows):
 *   NODE_PATH=/c/Users/dquan/Projects/Republic/node_modules \
 *   CHROMIUM_EXECUTABLE=.../chrome.exe \
 *   node tools/qa/v11-windows/qualify.cjs D:/Downloads/Republic-CH110-V11-Playtest.zip \
 *     /tmp/republic-v11-extract-145939 docs/verification/v11-windows/raw 6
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
const QUARTERS = +(process.argv[5] || 6);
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
  schema: "republic.windows-v11-qualification/1",
  startedAt: new Date().toISOString(),
  zipPath: ZIP,
  extractedRoot: ROOT,
  expected: EXPECTED,
  quartersRequested: QUARTERS,
  platform: process.platform,
  node: process.version,
  browserExecutable: process.env.CHROMIUM_EXECUTABLE || chromium.executablePath(),
  launches: [],
  faviconRequests: [],
  httpControls: null,
  tamperControl: null,
  timeline: [],
  actions: [],
  decisions: [],
  errors: { http: [], console: [], page: [], requestFailed: [] },
  metrics: { quarterMs: [], renderMs: [], memory: [] },
  saves: {},
  completed: false,
};

function verifyPackage() {
  assert.ok(fs.existsSync(ZIP), "Missing owner-downloaded V11 ZIP: " + ZIP);
  assert.ok(fs.existsSync(path.join(ROOT, "tools", "runtime-profile", "launch.cjs")), "Missing extracted V11 package: " + ROOT);
  const { snapshot } = require(path.join(ROOT, "tools", "runtime-profile", "launch.cjs"));
  const snap = snapshot(ROOT, path.join(ROOT, "tools", "runtime-profile"));
  const launchPath = path.join(ROOT, "tools", "runtime-profile", "launch.cjs");
  const build = {
    zipPath: ZIP,
    zipBytes: fs.statSync(ZIP).size,
    zipSha256: shaFile(ZIP),
    extractedRoot: ROOT,
    snapshotFiles: snap.receipt.files,
    snapshotHash: snap.receipt.hash,
    launcherSha256: shaFile(launchPath),
    launcherHasFavicon204: fs.readFileSync(launchPath, "utf8").includes('if(p==="/favicon.ico"){res.writeHead(204,security);res.end();return}'),
    startCmdSha256: shaFile(path.join(ROOT, "START-REPUBLIC.cmd")),
    rollbackCmdSha256: shaFile(path.join(ROOT, "ROLLBACK.cmd")),
    rollbackCmdText: fs.readFileSync(path.join(ROOT, "ROLLBACK.cmd"), "utf8").trim(),
  };
  report.build = build;
  assert.equal(build.zipBytes, EXPECTED.zipBytes, "Unexpected V11 ZIP byte size");
  assert.equal(build.zipSha256, EXPECTED.zipSha256, "Unexpected V11 ZIP SHA256");
  assert.equal(build.snapshotFiles, EXPECTED.snapshotFiles, "Unexpected V11 snapshot file count");
  assert.equal(build.snapshotHash, EXPECTED.snapshotHash, "Unexpected V11 snapshot hash");
  assert.equal(build.launcherHasFavicon204, true, "V11 launch.cjs missing favicon 204 handler");
}

async function httpControls() {
  const rec = [];
  for (const [method, tail] of [["GET", "/"], ["GET", "/favicon.ico"], ["HEAD", "/favicon.ico"], ["GET", "/missing.ico"], ["HEAD", "/missing.ico"], ["GET", "/missing-file.js"]]) {
    const res = await fetch(ORIGIN + tail, { method, redirect: "manual", signal: AbortSignal.timeout(5000) });
    const body = method === "GET" && tail !== "/" ? await res.text() : "";
    rec.push({ method, path: tail, status: res.status, location: res.headers.get("location"), contentType: res.headers.get("content-type"), bodyBytes: Buffer.byteLength(body) });
  }
  report.httpControls = rec;
  return rec;
}

function runTamperControl() {
  const attempt = (label, mutate, accept) => {
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), "republic-v11-tamper-"));
    const copy = path.join(parent, "Game");
    fs.cpSync(ROOT, copy, { recursive: true });
    mutate(copy);
    const res = cp.spawnSync("cmd.exe", ["/d", "/s", "/c", "START-REPUBLIC.cmd --no-open"], {
      cwd: copy,
      env: childEnv(),
      windowsVerbatimArguments: true,
      windowsHide: true,
      encoding: "utf8",
      input: "",
      timeout: 25000,
    });
    const text = (res.stdout || "") + (res.stderr || "");
    const rec = {
      kind: label,
      entry: "START-REPUBLIC.cmd --no-open",
      exitCode: res.status,
      signal: res.signal,
      error: res.error ? String(res.error) : null,
      stdout: (res.stdout || "").trim().slice(0, 800),
      stderr: (res.stderr || "").trim().slice(0, 800),
      rejected: res.status !== 0 && accept(text),
      noServerStarted: !/Snapshot [a-f0-9]{64}/.test(text),
    };
    rec.passed = rec.rejected && rec.noServerStarted;
    try { fs.rmSync(parent, { recursive: true, force: true }); } catch {}
    return rec;
  };
  const missingFile = attempt(
    "disposable-copy missing runtime file control",
    copy => fs.rmSync(path.join(copy, "src", "sim.js")),
    text => /ENOENT[^\n]*sim\.js|Missing or changed package file: src[\\/]sim\.js/.test(text)
  );
  missingFile.removedFile = "src/sim.js";
  const modifiedFile = attempt(
    "disposable-copy modified runtime file control",
    copy => fs.appendFileSync(path.join(copy, "index.html"), "\n<!-- tampered V11 control -->\n"),
    text => /Missing or changed package file: index\.html/.test(text)
  );
  modifiedFile.modifiedFile = "index.html";
  report.tamperControl = { missingFile, modifiedFile, passed: missingFile.passed && modifiedFile.passed };
  return report.tamperControl;
}

function childEnv() {
  const e = { ...process.env };
  for (const k of Object.keys(e)) if (k.toLowerCase() === "nodefaultcurrentdirectoryinexepath") delete e[k];
  return e;
}

function pidsMemory(profileDir) {
  const base = path.basename(profileDir);
  const ps = `$s=Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object {$_.CommandLine -like '*runtime-profile*desktop.cjs*'} | Select-Object -First 1; $c=Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object {$_.CommandLine -like '*${base}*'}; [pscustomobject]@{serverPid=if($s){$s.ProcessId}else{$null};serverWS_MB=if($s){[math]::Round($s.WorkingSetSize/1MB,1)}else{$null};chromeWS_MB=if($c){[math]::Round((($c|Measure-Object WorkingSetSize -Sum).Sum)/1MB,1)}else{0};chromeCount=@($c).Count}|ConvertTo-Json -Compress`;
  try {
    const out = cp.execFileSync("powershell.exe", ["-NoProfile", "-Command", ps], { encoding: "utf8", timeout: 15000 }).trim();
    return JSON.parse(out);
  } catch (e) {
    return { error: String(e.message || e).slice(0, 160) };
  }
}

let child = null;
let context = null;
let profileDir = null;

async function start(rollback) {
  const args = ["--no-open", ...(rollback ? ["--rollback"] : [])];
  const p = cp.spawn("cmd.exe", ["/d", "/s", "/c", "START-REPUBLIC.cmd " + args.join(" ")], {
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
  const launch = {
    at: new Date().toISOString(),
    entry: "START-REPUBLIC.cmd",
    rollback,
    snapshot: (stdout.match(/Snapshot ([a-f0-9]{64})/) || [])[1],
    files: (stdout.match(/\((\d+) files\)/) || [])[1],
    log: stdout.trim(),
  };
  for (const tail of ["/", "/index.html"]) {
    const res = await fetch(ORIGIN + tail, { redirect: "manual" });
    const loc = res.headers.get("location");
    launch.redirects = launch.redirects || [];
    launch.redirects.push({ tail, status: res.status, location: loc });
  }
  report.launches.push(launch);
  return p;
}

async function stop() {
  if (!child) return;
  const p = child;
  child = null;
  if (p.exitCode === null && p.signalCode === null) {
    const exited = new Promise(resolve => p.once("exit", resolve));
    try {
      cp.execFileSync("taskkill.exe", ["/pid", String(p.pid), "/t", "/f"], { stdio: "ignore" });
    } catch {}
    try {
      await Promise.race([exited, sleep(10000)]);
    } catch {}
  }
  let occupied = true;
  for (let i = 0; i < 40 && occupied; i++) {
    try {
      await fetch(ORIGIN + "/", { redirect: "manual", signal: AbortSignal.timeout(400) });
      await sleep(100);
    } catch {
      occupied = false;
    }
  }
  if (occupied) throw Error("Fixed origin still occupied after stop");
}

function attach(page) {
  page.on("console", m => {
    if (m.type() === "error") report.errors.console.push({ at: new Date().toISOString(), text: m.text(), location: m.location() });
  });
  page.on("pageerror", e => report.errors.page.push({ at: new Date().toISOString(), text: String(e.message || e).slice(0, 300) }));
  page.on("response", r => {
    if (new URL(r.url()).origin === ORIGIN && r.status() >= 400) {
      report.errors.http.push({ at: new Date().toISOString(), url: r.url(), status: r.status() });
    }
  });
  page.on("requestfailed", r => {
    if (new URL(r.url()).origin === ORIGIN) {
      report.errors.requestFailed.push({ at: new Date().toISOString(), url: r.url(), failure: r.failure()?.errorText });
    }
  });
}

async function open(useProfile) {
  profileDir = useProfile || fs.mkdtempSync(path.join(os.tmpdir(), "republic-v11-profile-"));
  const opts = {
    viewport: { width: 1440, height: 900 },
    args: ["--enable-precise-memory-info"],
  };
  if (process.env.CHROMIUM_EXECUTABLE) opts.executablePath = process.env.CHROMIUM_EXECUTABLE;
  context = await chromium.launchPersistentContext(profileDir, opts);
  const page = context.pages()[0] || (await context.newPage());
  attach(page);
  // Chromium fetches /favicon.ico outside the page network events; CDP sees that request.
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  cdp.on("Network.responseReceived", e => {
    if (e.response.url.startsWith(ORIGIN) && new URL(e.response.url).pathname === "/favicon.ico") {
      report.faviconRequests.push({ at: new Date().toISOString(), source: "cdp", url: e.response.url, status: e.response.status });
    }
    if (e.response.url.startsWith(ORIGIN) && e.response.status >= 400) {
      report.errors.http.push({ at: new Date().toISOString(), source: "cdp", url: e.response.url, status: e.response.status });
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

async function idle(page) {
  await page.waitForFunction(
    () => typeof SB === "undefined" || !SB.enabled || (SB.ready && !SB.busy && !SB.pending),
    { timeout: 20000 }
  );
  await page.waitForTimeout(80);
}

async function flags(page, rollback) {
  return await page.evaluate(() => ({
    idb: typeof SB !== "undefined" ? SB.enabled : null,
    worker: typeof saveWorkerEnabled === "function" ? saveWorkerEnabled() : null,
    ui: typeof TF_UI_ON !== "undefined" ? TF_UI_ON : null,
    power: typeof TN_POWER_MODE !== "undefined" ? TN_POWER_MODE || "off" : null,
  }));
}

async function wizard(page) {
  const steps = [
    ["click", 'button[onclick="mnNew()"]', null],
    ["click", 'button[data-g="pid"][data-v="new09"]', null],
    ["click", "#wnext", null],
    ["fill", "#ng-nm", "V11 Citizen"],
    ["fill", "#ng-age", "35"],
    ["click", "#wnext", null],
    ["click", "#wnext", null],
    ["click", "#wnext", null],
    ["click", 'button[data-g="start"][data-v="citizen"]', null],
    ["select", "#ng-st", "OH"],
    ["click", "#wnext", null],
    ["fill", "#ng-sd", "401"],
    ["click", "#wnext", null],
  ];
  for (const [kind, sel, value] of steps) {
    const l = page.locator(sel).first();
    if (kind === "click") await l.click({ timeout: 8000 });
    else if (kind === "fill") await l.fill(String(value));
    else if (kind === "select") await l.selectOption(String(value));
    await page.waitForTimeout(60);
  }
  await page.waitForFunction(() => typeof G !== "undefined" && G && !MN.on, { timeout: 15000 });
  await idle(page);
}

async function getState(page) {
  const s = await page.evaluate(() => ({
    q: G.n.q,
    off: G.off,
    office: typeof OFF === "function" ? OFF() : String(G.off),
    home: G.home,
    name: G.me.nm,
    age: G.me.age,
    system: G.me.cit === 2 ? "organizer" : G.me.cit === 1 ? "citizen" : "office",
    cash: Math.round(G.cash),
    cap: G.cap,
    bills: G.bills.filter(b => b.sp && b.sp.id === 0).length,
    laws: typeof G.me.acc !== "undefined" && Array.isArray(G.me.acc) ? G.me.acc.length : null,
    full: saveText(),
  }));
  return { ...s, hash: sha(s.full), full: undefined };
}

async function clickVisible(page, selector, max = 1) {
  const loc = page.locator(selector);
  const n = Math.min(max, await loc.count());
  let clicks = 0;
  for (let i = 0; i < n; i++) {
    const el = loc.nth(i);
    if ((await el.isVisible().catch(() => false)) && (await el.isEnabled().catch(() => false))) {
      const text = ((await el.textContent().catch(() => "")) || "").trim().slice(0, 80);
      const onclick = await el.getAttribute("onclick");
      await el.click({ timeout: 5000 });
      await page.waitForTimeout(40);
      await idle(page);
      report.actions.push({ at: new Date().toISOString(), selector, onclick, text });
      clicks++;
    }
  }
  return clicks;
}

async function resolveDesk(page) {
  for (let i = 0; i < 15; i++) {
    const storyOpen = page.locator('button[onclick*="SXV="]:visible').first();
    if (await storyOpen.count()) {
      const onclick = await storyOpen.getAttribute("onclick");
      const text = ((await storyOpen.textContent()) || "").trim().slice(0, 80);
      await storyOpen.click({ timeout: 5000 });
      await page.waitForTimeout(50);
      await idle(page);
      const opt = page.locator(".opts button.av:not([disabled]):visible").first();
      if (await opt.count()) {
        const otext = ((await opt.textContent()) || "").trim().slice(0, 100);
        const oonclick = await opt.getAttribute("onclick");
        await opt.click({ timeout: 5000 });
        await page.waitForTimeout(50);
        await idle(page);
        report.decisions.push({ at: new Date().toISOString(), kind: "story", trigger: { onclick, text }, choice: { onclick: oonclick, text: otext } });
        continue;
      }
    }
    const opt = page.locator(".opts button.av:not([disabled]):visible").first();
    if (await opt.count()) {
      const oonclick = await opt.getAttribute("onclick");
      const otext = ((await opt.textContent()) || "").trim().slice(0, 100);
      await opt.click({ timeout: 5000 });
      await page.waitForTimeout(50);
      await idle(page);
      report.decisions.push({ at: new Date().toISOString(), kind: "story-option", choice: { onclick: oonclick, text: otext } });
      continue;
    }
    const inbox = page.locator('button[onclick^="inboxAct("]:visible').first();
    if (await inbox.count()) {
      const oonclick = await inbox.getAttribute("onclick");
      const otext = ((await inbox.textContent()) || "").trim().slice(0, 100);
      await inbox.click({ timeout: 5000 });
      await page.waitForTimeout(50);
      await idle(page);
      report.decisions.push({ at: new Date().toISOString(), kind: "inbox", choice: { onclick: oonclick, text: otext } });
      continue;
    }
    break;
  }
}

async function citizenWork(page) {
  for (const sel of ['button[onclick*="balDrive"]', 'button[onclick="fund()"]', 'button[onclick*="grPetition"]']) {
    const loc = page.locator(sel).first();
    if ((await loc.count()) && (await loc.isVisible().catch(() => false))) {
      if (await loc.isEnabled().catch(() => false)) {
        const attr = await loc.getAttribute("onclick");
        const text = ((await loc.textContent()) || "").trim().slice(0, 100);
        await loc.click({ timeout: 5000 });
        await page.waitForTimeout(50);
        await idle(page);
        report.actions.push({ at: new Date().toISOString(), selector: sel, onclick: attr, text });
        return;
      }
    }
  }
}

async function measureRender(page, onclick) {
  return await page.evaluate(async onclick => {
    const b = [...document.querySelectorAll("button")].find(x => x.getAttribute("onclick") === onclick);
    if (!b) return null;
    const t0 = performance.now();
    b.click();
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return +(performance.now() - t0).toFixed(2);
  }, onclick);
}

async function clearOverlay(page, where) {
  try {
    const night = page.locator('.night[role="dialog"]:visible').first();
    if (await night.count()) {
      const text = ((await night.innerText().catch(() => "")) || "").replace(/\s+/g, " ").slice(0, 360);
      report.timeline.push({ type: "election-night-modal", where, text, at: new Date().toISOString() });
      const skip = night.locator('button[onclick="enSkip()"]').first();
      if (await skip.count()) {
        await skip.click({ timeout: 4000 });
        await page.waitForTimeout(300);
        await idle(page);
      }
      const cont = page.locator('.night[role="dialog"]:visible button[onclick="enClose()"]').first();
      if (await cont.count()) {
        await cont.click({ timeout: 4000 });
        await page.waitForTimeout(150);
        await idle(page);
      } else {
        const step = page.locator('.night[role="dialog"]:visible button').first();
        if (await step.count()) {
          await step.click({ timeout: 4000 });
          await page.waitForTimeout(150);
          await idle(page);
        }
      }
      return;
    }
    const drawer = page.locator(".drawer:visible").first();
    if (await drawer.count()) {
      const label = await drawer.getAttribute("aria-label").catch(() => null);
      report.timeline.push({ type: "overlay-dismissed", where, label, at: new Date().toISOString() });
      await drawer.locator("button.x").first().click({ timeout: 3000 });
      await idle(page);
    }
  } catch {}
}

async function renderSamples(page, label) {
  const tabs = [
    "tab='People';PRO=null;render()",
    "tab='Elections';PRO=null;render()",
    "tab='Stories';PRO=null;render()",
    "tab='State';PRO=null;render()",
    "tab='Office';PRO=null;render()",
  ];
  const row = { at: label, q: null, ms: [] };
  row.q = await page.evaluate(() => G.n.q);
  for (const t of tabs) {
    await clearOverlay(page, "renderSamples:" + label);
    const ms = await measureRender(page, t);
    if (ms != null) {
      row.ms.push({ tab: t.split("'")[1], ms });
      report.metrics.renderMs.push(ms);
    }
    await page.waitForTimeout(30);
  }
  await idle(page);
  report.timeline.push({ type: "render-samples", ...row });
}

async function memorySample(page, label) {
  let js = null;
  try {
    const s = await context.newCDPSession(page);
    await s.send("Performance.enable");
    const m = Object.fromEntries((await s.send("Performance.getMetrics")).metrics.map(x => [x.name, x.value]));
    js = {
      usedJSHeapMB: +(m.JSHeapUsedSize / 1048576).toFixed(2),
      totalJSHeapMB: +(m.JSHeapTotalSize / 1048576).toFixed(2),
      nodes: m.Nodes,
      documents: m.Documents,
      frames: m.Frames,
    };
    await s.detach();
  } catch (e) {
    js = { error: String(e.message || e).slice(0, 120) };
  }
  const proc = pidsMemory(profileDir);
  report.metrics.memory.push({ at: label, q: await page.evaluate(() => G.n.q), js, proc });
}

async function shoot(page, name) {
  await page.waitForTimeout(360);
  const file = path.join(screenshots, name + ".png");
  await page.screenshot({ path: file });
  return file;
}

async function saveLoad(page, label) {
}

(async () => {
  try {
    verifyPackage();
    await start(false);
    await httpControls();
    let page = await open(null);
    report.launches[0].flags = await flags(page, false);
    await wizard(page);
    const q0 = await getState(page);
    report.initial = q0;
    await memorySample(page, "q0");
    await shoot(page, "q0-citizen-office");
    await renderSamples(page, "q0");

    let slotSnapshot = null, slotQ = null, exportedPath = null, exportedHash = null;

    for (let i = 0; i < QUARTERS; i++) {
      await clearOverlay(page, "loop-start:" + (i + 1));
      await page.locator('button[onclick="tab=\'Office\';PRO=null;render()"]').first().click();
      await idle(page);
      await resolveDesk(page);
      await clearOverlay(page, "after-desk:" + (i + 1));
      await citizenWork(page);
      await clearOverlay(page, "after-citizen:" + (i + 1));
      await page.locator('button[onclick="tab=\'Office\';PRO=null;render()"]').first().click();
      await idle(page);
      await clearOverlay(page, "before-nq:" + (i + 1));
      const before = await page.evaluate(() => ({ q: G.n.q, cap: G.cap, cash: Math.round(G.cash), off: G.off }));
      const t0 = Date.now();
      await page.locator('button[onclick="nq(1)"]').first().click();
      await idle(page);
      const ms = Date.now() - t0;
      report.metrics.quarterMs.push(ms);
      const st = await getState(page);
      report.timeline.push({ type: "quarter", at: new Date().toISOString(), index: i + 1, quarterMs: ms, before, state: st });

      if (i === 0) await shoot(page, "q1-after-advance");
      if (i === Math.floor(QUARTERS / 2)) {
        await renderSamples(page, "q" + st.q);
        await memorySample(page, "q" + st.q);
        await shoot(page, "q" + st.q + "-mid");
      }
      if (i === 2 || (QUARTERS < 4 && i === QUARTERS - 1)) {
        // UI save into slot 1 through the Save & Load drawer.
        await page.locator('button[aria-label="Save and load"]').first().click();
        await page.waitForTimeout(60);
        await page.locator("#sl").selectOption("1");
        await page.getByRole("button", { name: "Save", exact: true }).click();
        await idle(page);
        slotQ = st.q;
        slotSnapshot = await getState(page);
        report.saves["slot1"] = { q: slotQ, hash: slotSnapshot.hash };
        // Export via the real UI download button.
        const dlPromise = page.waitForEvent("download");
        await page.getByRole("button", { name: "Export file", exact: true }).click();
        const dl = await dlPromise;
        exportedPath = path.join(OUT, "exported-career.json");
        await dl.saveAs(exportedPath);
        const expText = fs.readFileSync(exportedPath, "utf8");
        exportedHash = sha(expText);
        report.saves.export = { q: slotQ, bytes: fs.statSync(exportedPath).size, hash: exportedHash, matchesCurrent: exportedHash === slotSnapshot.hash };
        // Advance another quarter, then import the exported file through the real file picker + confirmation.
        await page.locator(".drawer button.x").click();
        await idle(page);
        await page.locator('button[onclick="tab=\'Office\';PRO=null;render()"]').first().click();
        await idle(page);
        await page.locator('button[onclick="nq(1)"]').first().click();
        await idle(page);
        const changed = await getState(page);
        await page.locator('button[aria-label="Save and load"]').first().click();
        await page.waitForTimeout(60);
        await page.setInputFiles("#imp", exportedPath);
        await page.waitForFunction(() => MN.on && MN.v === "ask" && MN.ask === "imp", { timeout: 10000 });
        await page.locator('button[onclick="proceed()"]').click();
        await page.waitForFunction(() => !MN.on && G, { timeout: 10000 });
        await idle(page);
        const imported = await getState(page);
        report.saves.import = {
          sourceQ: slotQ,
          beforeImportQ: changed.q,
          importedQ: imported.q,
          exportedHash,
          importedHash: imported.hash,
          exact: imported.hash === exportedHash,
          confirmation: "Import this file without saving",
        };
        await shoot(page, "imported-q" + imported.q);
      }
    }

    const finalState = await getState(page);
    report.final = finalState;
    await memorySample(page, "final");
    await renderSamples(page, "final");
    await shoot(page, "final-q" + finalState.q);

    // Save a known career to slot 1 for process restart/rollback checks.
    if (!slotSnapshot) {
      await page.locator('button[aria-label="Save and load"]').first().click();
      await page.waitForTimeout(60);
      await page.locator("#sl").selectOption("1");
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await idle(page);
      slotSnapshot = await getState(page);
      slotQ = slotSnapshot.q;
      report.saves["slot1"] = { q: slotQ, hash: slotSnapshot.hash };
      await page.locator(".drawer button.x").click();
      await idle(page);
    }

    // Actual process restart: close browser, stop server, start rollback on same profile, Continue.
    await closeBrowser();
    await stop();
    await start(true);
    page = await open(profileDir);
    report.launches.at(-1).flags = await flags(page, true);
    await page.getByRole("button", { name: /^Continue/ }).first().click();
    await idle(page);
    const rollbackState = await getState(page);
    report.saves.rollbackContinue = { q: rollbackState.q, hash: rollbackState.hash, exact: rollbackState.hash === finalState.hash };
    await shoot(page, "rollback-continue-q" + rollbackState.q);
    await closeBrowser();
    await stop();

    // Return to default profile, Continue exact, advance one quarter, restart again, Continue exact.
    await start(false);
    page = await open(profileDir);
    report.launches.at(-1).flags = await flags(page, false);
    await page.getByRole("button", { name: /^Continue/ }).first().click();
    await idle(page);
    const defaultContinue = await getState(page);
    report.saves.defaultContinue = { q: defaultContinue.q, hash: defaultContinue.hash, exact: defaultContinue.hash === finalState.hash };
    const tq = Date.now();
    await page.locator('button[onclick="nq(1)"]').first().click();
    await idle(page);
    report.metrics.quarterMs.push(Date.now() - tq);
    const afterQ = await getState(page);
    await closeBrowser();
    await stop();
    await start(false);
    page = await open(profileDir);
    report.launches.at(-1).flags = await flags(page, false);
    await page.getByRole("button", { name: /^Continue/ }).first().click();
    await idle(page);
    const afterRestart = await getState(page);
    report.saves.restartContinue = { q: afterRestart.q, hash: afterRestart.hash, expectedQ: afterQ.q, exact: afterRestart.hash === afterQ.hash };
    await closeBrowser();
    await stop();

    // Missing/modified runtime-file controls: disposable copies must be rejected by START-REPUBLIC.cmd before binding.
    runTamperControl();
    assert.equal(report.tamperControl.passed, true, "Package missing/modified-file control failed");

    const pct = (a, p) => {
      if (!a.length) return null;
      const s = [...a].sort((x, y) => x - y);
      return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)];
    };
    report.summary = {
      quarterMs: { n: report.metrics.quarterMs.length, p50: pct(report.metrics.quarterMs, 50), p95: pct(report.metrics.quarterMs, 95), min: Math.min(...report.metrics.quarterMs), max: Math.max(...report.metrics.quarterMs) },
      renderMs: { n: report.metrics.renderMs.length, p50: pct(report.metrics.renderMs, 50), p95: pct(report.metrics.renderMs, 95) },
      httpErrors: report.errors.http.length,
      consoleErrors: report.errors.console.length,
      pageErrors: report.errors.page.length,
      requestFailed: report.errors.requestFailed.length,
      distinctHttpErrorUrls: [...new Set(report.errors.http.map(e => e.url + " " + e.status))],
      savesExact: {
        exportMatches: report.saves.export?.matchesCurrent === true,
        importExact: report.saves.import?.exact === true,
        rollbackContinueExact: report.saves.rollbackContinue?.exact === true,
        defaultContinueExact: report.saves.defaultContinue?.exact === true,
        restartContinueExact: report.saves.restartContinue?.exact === true,
      },
      completedQuarters: finalState.q,
      finalOffice: finalState.office,
      faviconRequests: report.faviconRequests.map(x => ({ source: x.source, status: x.status, url: x.url })),
      faviconAll204: report.faviconRequests.length > 0 && report.faviconRequests.every(x => x.status === 204),
      httpControls: report.httpControls,
      tamperControlPassed: report.tamperControl?.passed === true,
    };
    report.completed = true;
  } catch (e) {
    report.failure = String((e && e.stack) || e);
    report.completed = false;
  } finally {
    await closeBrowser().catch(() => {});
    await stop().catch(() => {});
    report.finishedAt = new Date().toISOString();
    fs.writeFileSync(path.join(OUT, "qualification.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ ok: report.completed, failure: report.failure || null, summary: report.summary || null, report: path.join(OUT, "qualification.json") }, null, 2));
    if (profileDir && profileDir.startsWith(os.tmpdir())) {
      try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
    }
    if (!report.completed) process.exitCode = 1;
  }
})();
