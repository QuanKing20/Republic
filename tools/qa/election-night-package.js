#!/usr/bin/env node
"use strict";
// GRAPHICS RECOVERY 07 — single-extraction offline preview ZIP.
//
//   NODE_PATH=<playwright node_modules> node tools/qa/election-night-package.js
//
// Assembles one top-level folder (ElectionNight-1215/) with:
//   • the comparison gallery, 40 real before/after PNGs, evidence.json, manifest.json, report
//   • play.html — offline interactive player for A, B and the shipped default, driven by real saved
//     simulation fixtures embedded in preview-fixtures.js (no server, no network, file:// works)
//   • the normal playable game files (index.html, src, assets) so play.html is a full game page
// Writes QA/packages/election-night-1215/Republic-ElectionNight-Preview.zip + package-report.json.
// Verifies ZIP structure, hashes, one-folder extraction with the Windows extractor, and offline
// Chromium rendering of the gallery and live alternatives.
const fs = require("fs");
const os = require("os");
const path = require("path");
const zlib = require("zlib");
const crypto = require("crypto");
const cp = require("child_process");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..", "..");
const EVID = path.join(ROOT, "QA", "screenshots", "election-night-1215");
const OUTDIR = path.join(ROOT, "QA", "packages", "election-night-1215");
const ZIPNAME = "Republic-ElectionNight-Preview.zip";
const TOP = "ElectionNight-1215";
const REPORT_DOC = path.join(ROOT, "docs", "research", "election-night-1215.md");

function sha256(data) { return crypto.createHash("sha256").update(data).digest("hex"); }
function sha256File(file) { return sha256(fs.readFileSync(file)); }
function mkdirp(dir) { fs.mkdirSync(dir, { recursive: true }); }
function write(file, data) { mkdirp(path.dirname(file)); fs.writeFileSync(file, data); }
function copyRuntime(source, dest) {
  const stat = fs.lstatSync(source);
  if (stat.isDirectory()) return true;
  const rel = path.relative(ROOT, source).split(path.sep).join("/");
  if (!stat.isFile() || !/^(?:src\/.+\.(?:css|js)|assets\/.+\.webp|assets\/(?:portraits|scenes)\/index\.js|assets\/scenes\/candidate-provenance\.json)$/.test(rel)) {
    throw Error("Unexpected package input " + rel);
  }
  return true;
}
function buildZip(sourceRoot, zipPath) {
  const files = fs.readdirSync(sourceRoot, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile())
    .map(e => path.relative(sourceRoot, path.join(e.parentPath, e.name)).split(path.sep).join("/"))
    .sort();
  if (files.length >= 0xffff) throw Error("Too many files for ZIP32");
  const local = [], central = [];
  let offset = 0;
  for (const rel of files) {
    const name = Buffer.from(rel, "utf8");
    const data = fs.readFileSync(path.join(sourceRoot, rel));
    const compressed = zlib.deflateRawSync(data);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(0x800, 6);
    header.writeUInt16LE(8, 8);
    header.writeUInt16LE(33, 12);
    header.writeUInt32LE(zlib.crc32(data), 14);
    header.writeUInt32LE(compressed.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(name.length, 26);
    local.push(header, name, compressed);
    const record = Buffer.alloc(46);
    record.writeUInt32LE(0x02014b50, 0);
    record.writeUInt16LE(20, 4);
    header.copy(record, 6, 4);
    record.writeUInt32LE(offset, 42);
    central.push(record, name);
    offset += header.length + name.length + compressed.length;
  }
  const directory = Buffer.concat(central);
  if (offset + directory.length >= 0xffffffff) throw Error("Build exceeds ZIP32 limit");
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  mkdirp(path.dirname(zipPath));
  fs.rmSync(zipPath, { force: true });
  fs.writeFileSync(zipPath, Buffer.concat([...local, directory, end]), { flag: "wx" });
  return { files, bytes: fs.statSync(zipPath).size };
}

const playBoot = `
<script src="preview-fixtures.js"></script>
<script>
(function(){
  var q=new URLSearchParams(location.search);
  var variant=q.get("variant")||"A"; if(["baseline","A","B"].indexOf(variant)<0) variant="A";
  var scenario=q.get("scenario")||"house-win";
  var step=q.get("step")||""; var pause=q.get("pause")==="1";
  window.__NIGHT_VARIANT__=variant==="baseline"?"base":variant;
  try{localStorage.removeItem("rpsSet");}catch(e){}
  var fixtures=window.__EN_FIXTURES__||{};
  if(!Object.prototype.hasOwnProperty.call(fixtures,scenario)) scenario="house-win";
  var r0=render; render=function(){};
  try{
    if(pause){ ST.rm=1; try{stApply();}catch(e){} }
    var ok=loadText(fixtures[scenario]);
    if(!ok) throw Error("loadText rejected fixture");
    if(G.en){ G.en.seen=0;
      if(step==="final"||step==="99") G.en.t=99;
      else if(step!==""){ var n=Number(step); if(Number.isFinite(n)) G.en.t=Math.max(0,Math.min(n,(G.en.fr||[]).length)); }
    }
    tab="Elections"; PRO=null; HLP=0; MNU=0; MN.on=0;
  } finally { render=r0; }
  render();
  if(pause && typeof ENT!=="undefined" && ENT){ try{clearInterval(ENT);}catch(e){} }
  window.__EN_READY__=true;
})();
</script>`;

async function verifyOffline(extractedRoot, manifest) {
  const browser = await chromium.launch({ headless: true });
  const errors = [], external = [], checks = {};
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
    const page = await context.newPage();
    page.on("pageerror", e => errors.push("pageerror: " + String(e)));
    page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });
    page.on("request", r => { if (/^https?:/i.test(r.url())) external.push(r.url()); });
    const galleryUrl = pathToFileURL(path.join(extractedRoot, "gallery.html")).href;
    await page.goto(galleryUrl, { waitUntil: "load" });
    checks.galleryTitle = await page.title();
    checks.galleryImages = await page.evaluate(() => document.images.length);
    checks.screenshotFiles = manifest.files.filter(f => /\.png$/i.test(f.file)).length;
    await page.evaluate(() => { document.querySelectorAll("img").forEach(i => { i.loading = "eager"; }); });
    await page.waitForTimeout(400);
    checks.imagesLoaded = await page.evaluate(() => Array.from(document.images).every(i => i.complete && i.naturalWidth > 0));
    checks.galleryImageCount = await page.evaluate(() => Array.from(document.images).filter(i => i.naturalWidth > 0).length);
    checks.iframeInitial = await page.evaluate(() => document.getElementById("liveframe").getAttribute("src"));

    const frameFor = async () => {
      for (let i = 0; i < 80; i++) {
        const f = page.frames().find(x => /play\.html\?variant=/.test(x.url()));
        if (f) {
          try { await f.waitForFunction(() => window.__EN_READY__ === true, { timeout: 3000 }); return f; } catch (e) {}
        }
        await page.waitForTimeout(100);
      }
      throw Error("play.html frame did not become ready");
    };
    let f = await frameFor();
    checks.offlineA = await f.evaluate(() => {
      const n = document.querySelector(".night");
      const bar = n && n.querySelector('[role="progressbar"]');
      return { variant: n && n.getAttribute("data-night-variant"), title: (n && (n.querySelector("h2") || {}).textContent) || null,
        progressNow: bar && bar.getAttribute("aria-valuenow"), buttons: Array.from((n || document).querySelectorAll("button")).map(b => b.textContent.trim()) };
    });
    const beforeNow = checks.offlineA.progressNow;
    // The gallery iframe is taller than the outer viewport; bring it into view and click the real button.
    await page.locator("#liveframe").scrollIntoViewIfNeeded();
    await f.evaluate(() => { const b = document.getElementById("election-step"); if (!b) throw Error("Next report button missing"); b.click(); });
    await f.waitForTimeout(150);
    checks.offlineAStep = await f.evaluate(() => {
      const bar = document.querySelector('.night [role="progressbar"]');
      return { progressNow: bar && bar.getAttribute("aria-valuenow"), t: (typeof G !== "undefined" && G.en) ? G.en.t : null };
    });
    checks.offlineAStepAdvanced = checks.offlineAStep.progressNow !== beforeNow || checks.offlineAStep.t === 1;

    // Drive the gallery controls: B dossier, presidential final (paused), then the shipped default.
    await page.selectOption("#variant", "B");
    await page.selectOption("#scenario", "pres-win");
    await page.selectOption("#step", "final");
    await page.waitForFunction(() => document.getElementById("liveframe").getAttribute("src").includes("variant=B"), null, { timeout: 3000 });
    f = await frameFor();
    checks.offlineB = await f.evaluate(() => {
      const n = document.querySelector(".night");
      return { variant: n && n.getAttribute("data-night-variant"), title: (n && (n.querySelector("h2") || {}).textContent) || null,
        resultHeading: (n && (n.querySelector(".broadcast-result h3") || {}).textContent) || null,
        buttons: Array.from((n || document).querySelectorAll("button")).map(b => b.textContent.trim()) };
    });
    await page.selectOption("#variant", "baseline");
    await page.selectOption("#scenario", "house-win");
    await page.selectOption("#step", "final");
    await page.waitForFunction(() => document.getElementById("liveframe").getAttribute("src").includes("variant=baseline"), null, { timeout: 3000 });
    f = await frameFor();
    checks.offlineBaseline = await f.evaluate(() => {
      const n = document.querySelector(".night");
      return { nightClass: n && n.className, title: (n && (n.querySelector("h2") || {}).textContent) || null,
        resultHeading: (n && (n.querySelector(".broadcast-result h3") || {}).textContent) || null };
    });

    // The direct play.html entry point also works from file://.
    const page2 = await context.newPage();
    page2.on("pageerror", e => errors.push("play pageerror: " + String(e)));
    page2.on("console", m => { if (m.type() === "error") errors.push("play console: " + m.text()); });
    page2.on("request", r => { if (/^https?:/i.test(r.url())) external.push(r.url()); });
    await page2.goto(pathToFileURL(path.join(extractedRoot, "play.html")).href + "?variant=A&scenario=primary-loss&step=final&pause=1", { waitUntil: "load" });
    await page2.waitForFunction(() => window.__EN_READY__ === true, null, { timeout: 8000 });
    checks.directPlay = await page2.evaluate(() => {
      const n = document.querySelector(".night");
      return { variant: n && n.getAttribute("data-night-variant"), resultHeading: (n && (n.querySelector(".broadcast-result h3") || {}).textContent) || null,
        primaryNotOnBallot: !!(n && /not on the November ballot/i.test(n.textContent)), hasContinue: !!(n && n.querySelector(".broadcast-result button")) };
    });
    await page2.locator(".night .broadcast-result button").click();
    await page2.waitForTimeout(120);
    checks.directPlayClosed = await page2.evaluate(() => ({ nightClosed: !document.querySelector(".night"), seen: (typeof G !== "undefined" && G.en) ? G.en.seen : null, tab: typeof tab !== "undefined" ? tab : null }));
    await page2.close();
    checks.errors = errors;
    checks.externalRequests = external;
    checks.manifestMatches = manifest.files.every(f => sha256File(path.join(extractedRoot, f.file)) === f.sha256);
    await context.close();
  } finally {
    await browser.close();
  }
  return checks;
}

(async () => {
  const preview = require("./election-night-preview.js");
  const fixtures = preview.allFixtures();
  const evidence = JSON.parse(fs.readFileSync(path.join(EVID, "evidence.json"), "utf8"));
  const fixtureMeta = Object.fromEntries(Object.entries(fixtures).map(([slug, d]) => [slug, { label: d.label, seed: d.seed, state: d.state, office: d.office, effort: d.effort, info: d.info }]));

  const tempBase = fs.mkdtempSync(path.join(os.tmpdir(), "republic-election-night-pkg-"));
  const staging = path.join(tempBase, "staging");
  const topDir = path.join(staging, TOP);
  mkdirp(topDir);
  try {
    // 1. Evidence, gallery, report.
    for (const f of fs.readdirSync(EVID)) {
      const p = path.join(EVID, f);
      if (!fs.statSync(p).isFile()) continue;
      if (f === "manifest.json" || f.endsWith(".zip")) continue;
      fs.copyFileSync(p, path.join(topDir, f));
    }
    fs.copyFileSync(path.join(EVID, "manifest.json"), path.join(topDir, "manifest.json"));
    if (fs.existsSync(REPORT_DOC)) fs.copyFileSync(REPORT_DOC, path.join(topDir, "REPORT.md"));
    // 2. Runtime game files (the same allowlist as tools/package.js).
    fs.copyFileSync(path.join(ROOT, "index.html"), path.join(topDir, "index.html"));
    fs.cpSync(path.join(ROOT, "src"), path.join(topDir, "src"), { recursive: true, filter: s => copyRuntime(s, path.join(topDir, "src")) });
    if (fs.existsSync(path.join(ROOT, "assets"))) {
      fs.cpSync(path.join(ROOT, "assets"), path.join(topDir, "assets"), {
        recursive: true,
        filter: s => s !== path.join(ROOT, "assets", "portraits_wip") && copyRuntime(s, path.join(topDir, "assets"))
      });
    }
    // 3. Offline interactive player and embedded real simulation fixtures.
    const fixturesJs = "window.__EN_FIXTURES__=" + JSON.stringify(Object.fromEntries(Object.entries(fixtures).map(([k, v]) => [k, v.save]))) + ";\n";
    write(path.join(topDir, "preview-fixtures.js"), fixturesJs);
    const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    if (!indexHtml.includes("</body>")) throw Error("index.html has no closing body");
    write(path.join(topDir, "play.html"), indexHtml.replace("</body>", playBoot + "\n</body>"));
    write(path.join(topDir, "START-HERE.txt"),
      "REPUBLIC — ELECTION NIGHT RECONSTRUCTION (GRAPHICS RECOVERY 07)\n" +
      "Branch: freebuff/graphics-election-night-1215   Base: 145e968aa46f916a3ae4a51c2b2bff29cf031a03\n\n" +
      "1. Extract this ZIP once (all files are inside the folder ElectionNight-1215).\n" +
      "2. Double-click gallery.html for the 40 real before/after captures and the live controls.\n" +
      "3. In the Live interactive alternatives box choose A (broadcast), B (dossier) or Default,\n" +
      "   a real scenario and a reporting step. The iframe runs offline through play.html.\n" +
      "4. To play an alternative directly, double-click play.html. It opens A - U.S. House live count.\n" +
      "   Use Next report / Skip to results / Continue inside the game. Add ?variant=B&scenario=pres-win&step=final&pause=1\n" +
      "   to the file URL to open another state, or just use the gallery controls.\n" +
      "5. index.html is the normal shipped game. No server, no install and no internet are required.\n\n" +
      "Data: every result, vote share, state call, candidate, reporting note, consequence and career entry\n" +
      "comes from the game's own simulation via real saved fixtures. Nothing is projected or fabricated.\n" +
      "The saved fixtures are synthetic seeded test careers generated for this preview, not personal saves.\n" +
      "The default renderer is untouched. See REPORT.md, evidence.json and manifest.json.\n");
    // 4. Package manifest (payload hashes).
    const payloadFiles = [];
    (function walk(dir) {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name !== "PACKAGE-MANIFEST.json") payloadFiles.push(path.relative(topDir, p).split(path.sep).join("/"));
      }
    })(topDir);
    payloadFiles.sort();
    const manifest = {
      package: "Republic Election Night — GRAPHICS RECOVERY 07 single-extraction preview",
      branch: "freebuff/graphics-election-night-1215",
      baseCommit: "145e968aa46f916a3ae4a51c2b2bff29cf031a03",
      builtAt: new Date().toISOString(),
      topFolder: TOP,
      gallery: "gallery.html",
      offlinePlayer: "play.html",
      scenarios: fixtureMeta,
      screenshots: evidence.screenshots.length,
      files: payloadFiles.map(file => ({ file, bytes: fs.statSync(path.join(topDir, file)).size, sha256: sha256File(path.join(topDir, file)) }))
    };
    write(path.join(topDir, "PACKAGE-MANIFEST.json"), JSON.stringify(manifest, null, 2));

    // 5. Build ZIP (single top folder).
    mkdirp(OUTDIR);
    const zipPath = path.join(OUTDIR, ZIPNAME);
    // buildZip expects sourceRoot's children to include TOP; create entries with TOP prefix.
    const zipSource = path.join(tempBase, "ziproot");
    mkdirp(zipSource);
    fs.cpSync(topDir, path.join(zipSource, TOP), { recursive: true });
    const zip = buildZip(zipSource, zipPath);
    const zipSha = sha256File(zipPath);

    // 6. Single extraction with Windows PowerShell, then verify hashes and offline browser behavior.
    const extractDir = path.join(tempBase, "extract");
    mkdirp(extractDir);
    const ps = `Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${extractDir.replace(/'/g, "''")}' -Force`;
    cp.execFileSync("powershell.exe", ["-NoProfile", "-Command", ps], { stdio: "pipe" });
    const topEntries = fs.readdirSync(extractDir);
    if (topEntries.length !== 1 || topEntries[0] !== TOP) throw Error("Expected single top folder, got " + JSON.stringify(topEntries));
    const extractedRoot = path.join(extractDir, TOP);
    const extractedFiles = fs.readdirSync(extractedRoot, { recursive: true, withFileTypes: true }).filter(e => e.isFile());
    const manifestCheck = { files: manifest.files.length, extractedFiles: extractedFiles.length, hashesMatch: payloadFiles.every(f => sha256File(path.join(extractedRoot, f)) === sha256File(path.join(topDir, f))) };
    if (!manifestCheck.hashesMatch) throw Error("Extracted payload hashes differ from staging");
    const offline = await verifyOffline(extractedRoot, manifest);
    if (offline.errors.length || offline.externalRequests.length) throw Error("Offline browser check had errors/external requests: " + JSON.stringify({ errors: offline.errors, external: offline.externalRequests }));
    if (!offline.imagesLoaded || offline.galleryImageCount < 30 || offline.screenshotFiles !== 40) throw Error("Not all gallery images loaded offline: " + JSON.stringify(offline));
    if (offline.offlineA.variant !== "A" || offline.offlineA.title !== "2028 U.S. House election" || !offline.offlineAStepAdvanced) throw Error("Offline A check failed: " + JSON.stringify(offline.offlineA) + " " + JSON.stringify(offline.offlineAStep));
    if (offline.offlineB.variant !== "B" || !/Tester wins/.test(offline.offlineB.resultHeading || "") || offline.offlineB.title !== "2028 President election") throw Error("Offline B check failed: " + JSON.stringify(offline.offlineB));
    if (!/broadcast-night/.test(offline.offlineBaseline.nightClass || "") || /nv-a|nv-b/.test(offline.offlineBaseline.nightClass || "")) throw Error("Offline default check failed: " + JSON.stringify(offline.offlineBaseline));
    if (offline.directPlay.variant !== "A" || !/Primary defeat|Kofi Lindqvist wins/.test(offline.directPlay.resultHeading || "") || !offline.directPlay.primaryNotOnBallot || !offline.directPlay.hasContinue) throw Error("Direct play.html check failed: " + JSON.stringify(offline.directPlay));
    if (!offline.directPlayClosed.nightClosed || offline.directPlayClosed.seen !== 1) throw Error("Direct play.html close failed: " + JSON.stringify(offline.directPlayClosed));

    const report = {
      generatedAt: new Date().toISOString(),
      zip: { path: path.relative(ROOT, zipPath).split(path.sep).join("/"), bytes: zip.bytes, sha256: zipSha, entries: zip.files.length, topFolder: TOP },
      singleExtraction: { topFolders: 1, extractedFiles: extractedFiles.length, payloadFiles: manifestCheck.files, hashesMatch: manifestCheck.hashesMatch, extractor: "Windows PowerShell Expand-Archive" },
      offlineBrowser: offline,
      fixtures: fixtureMeta,
      note: "Single extraction verified with the operating-system extractor; gallery and play.html verified offline in Chromium from file:// with no external requests. No server or Node is needed to view the extracted package."
    };
    write(path.join(OUTDIR, "package-report.json"), JSON.stringify(report, null, 2));
    fs.copyFileSync(path.join(topDir, "PACKAGE-MANIFEST.json"), path.join(OUTDIR, "PACKAGE-MANIFEST.json"));
    console.log(JSON.stringify({ zip: report.zip, singleExtraction: report.singleExtraction, offlineA: offline.offlineA, offlineAStep: offline.offlineAStep, offlineB: offline.offlineB, offlineBaseline: offline.offlineBaseline, directPlay: offline.directPlay, directPlayClosed: offline.directPlayClosed, errors: offline.errors, externalRequests: offline.externalRequests }, null, 2));
  } finally {
    try { fs.rmSync(tempBase, { recursive: true, force: true, maxRetries: 4, retryDelay: 250 }); } catch (e) { console.error("temp cleanup skipped: " + e.message); }
  }
})().catch(e => { console.error(e); process.exit(1); });
