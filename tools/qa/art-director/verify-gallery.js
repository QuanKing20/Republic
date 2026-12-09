"use strict";
// A built gallery must be blind, complete and honest about what the owner actually did (#169, gallery round).
//
// The page is driven as the owner would drive it: star two designs, note a component, compare the finalists, finish,
// and export. The download is then read back through the importer, which is the same path a handed-back file takes.
//
//   node tools/qa/art-director/verify-gallery.js [--pack=qa-report/art-director/packs/executive/v4]
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { chromium } = require("playwright");
const S = require("./studio");

const ROOT = process.cwd();
const packArg = process.argv.find(a => a.startsWith("--pack="))?.slice(7);
function latest() {
  const base = path.join(ROOT, "qa-report/art-director/packs/executive");
  const vers = fs.existsSync(base) ? fs.readdirSync(base).filter(d => /^v\d+$/.test(d)).map(d => +d.slice(1)) : [];
  if (!vers.length) throw new Error("no gallery pack has been built");
  return path.join(base, "v" + Math.max(...vers));
}
const PACK = path.resolve(ROOT, packArg || latest());
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

(async () => {
  const built = JSON.parse(fs.readFileSync(path.join(PACK, "gallery.json"), "utf8"));
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, acceptDownloads: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const reqs = [], errors = [];
  page.on("request", r => reqs.push(r.url()));
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("file://" + path.join(PACK, "index.html").split(path.sep).join("/"));
  await page.waitForTimeout(400);

  const blind = await page.evaluate(() => {
    const text = document.body.innerText.toLowerCase();
    const dirs = ["direction a", "direction b", "direction c", "direction d", "direction e", "direction f", "direction g", "direction h", "direction i"];
    const leaks = dirs.concat(["current build", "as it ships", "baseline", "xp-", "triage board", "briefing book", "operations console"]).filter(w => text.includes(w));
    return { tiles: document.querySelectorAll(".tile").length, leaks, hasLightbox: !!document.getElementById("lb") };
  });

  // every design must be inspectable and every copied image must exist and match the digest the page holds
  const integrity = await page.evaluate(() => ({
    imgs: [...document.querySelectorAll(".tile img")].map(i => ({ src: i.getAttribute("src"), ok: i.complete && i.naturalWidth > 0 })),
  }));
  const missing = integrity.imgs.filter(i => !i.ok).length;
  const copies = built.candidates.flatMap(c => Object.values(c.paths || c.copies));
  const missingFiles = copies.filter(c => !fs.existsSync(path.resolve(ROOT, c)));
  const tampered = built.candidates.filter(c => Object.entries(c.sha256).some(([w, h]) => sha(fs.readFileSync(path.resolve(ROOT, (c.paths || c.copies)[w]))) !== h)).length;

  // --- behave like the owner -----------------------------------------------------------------------------------
  console.log("step: shortlist 1");
  await page.click('[data-fav]');                                            // shortlist design 1
  await page.click('#grid article:nth-child(2) [data-fav]');                 // shortlist design 2
  const shortlist = await page.evaluate(() => document.querySelectorAll(".chip").length);
  await page.click(".thumb");                                                // inspect design 1
  const lb = await page.evaluate(() => ({ open: document.getElementById("lb").classList.contains("on"), big: document.getElementById("lbImg").naturalWidth }));
  await page.click('.crow[data-comp="layout"] button[data-v="good"]');       // component note
  await page.click('#lbResBtn');                                             // switch to the 1920 render
  const resText = await page.textContent("#lbRes");
  await page.click("#lbClose");
  console.log("step: compare");
  await page.click("#compare");
  const pairShown = await page.evaluate(() => document.getElementById("finSub").textContent);
  await page.click("#finAbtn");
  await page.click("#finish");
  const tally = await page.textContent("#tally");

  console.log("step: save");
  await page.evaluate(() => { window.__saved = null; const old = URL.createObjectURL; URL.createObjectURL = b => { window.__savedBlob = b; return old(b); }; });
  await page.click("#save");
  await page.waitForTimeout(300);
  const text = await page.evaluate(async () => window.__savedBlob ? await window.__savedBlob.text() : null);
  console.log("step: exported", text ? text.length : 0);
  const doc = JSON.parse(text);
  const imported = S.importVerdicts(doc);
    await browser.close();

  const out = {
    pack: path.relative(ROOT, PACK).split(path.sep).join("/"),
    designs: blind.tiles, blindLeaks: blind.leaks, lightbox: blind.hasLightbox,
    imagesBroken: missing, missingCopies: missingFiles.length, tamperedCopies: tampered,
    shortlisted: shortlist, inspect: lb, otherResolution: resText, finals: pairShown, tally,
    export: {
      schema: doc.schema, favorites: (doc.favorites || []).length, finals: (doc.finals || []).length,
      components: Object.values(doc.decisions[0].components || {}).filter(Boolean).length,
      pairs: imported.pairs.length, voided: imported.voided.length, errors: imported.errors.length,
      hashesBound: (imported.pairs[0] || {}).a ? /^[a-f0-9]{64}$/.test(imported.pairs[0].a) : false,
    },
    network: { total: reqs.length, external: reqs.filter(u => !u.startsWith("file://")).length },
    pageErrors: errors,
  };
  console.log(JSON.stringify(out, null, 1));
  const bad = blind.leaks.length || !blind.hasLightbox || !blind.tiles || missing || missingFiles.length || tampered ||
    shortlist !== 2 || !lb.open || !lb.big || shortlist !== 2 || imported.errors.length || !imported.pairs.length ||
    out.network.external || errors.length;
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e.message); process.exitCode = 1; });
