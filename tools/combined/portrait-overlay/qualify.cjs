"use strict";
// Portrait overlay qualification on an extracted V11 package.
// Runs the #420 eight-career x Q0/Q1 panel (16 cases) through the real package launcher
// with its default pid75=1 / CH102 / CH57 query, checks painted + decoded cards,
// identity compatibility, fallback and repeated-face counts, and save round-trips.
// Usage: node tools/combined/portrait-overlay/qualify.cjs --root <pkg> --out <json> --label after
//        [--archive <zip>] [--shots <dir>] [--port 47996]
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { chromium } = require("playwright");
const CHROME = process.env.CHROMIUM_EXECUTABLE || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const CASES = [["OH", "D", 7], ["OH", "R", 19], ["TX", "R", 43], ["TX", "D", 55], ["CA", "D", 17], ["CA", "R", 71], ["NE", "R", 43], ["AL", "D", 95]];
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
function arg(name, def) { const i = process.argv.indexOf("--" + name); return i > 0 ? process.argv[i + 1] : def; }
async function readPage(p) {
  return p.evaluate(async () => {
    const all = [...document.querySelectorAll(".r80-row")];
    const painted = all.filter(e => e.querySelector(".r80-face")?.dataset.r80Face === "painted");
    const imgs = painted.map(e => e.querySelector("img")).filter(Boolean);
    const decoded = await Promise.all(imgs.map(async im => {
      try { im.loading = "eager"; await Promise.race([im.decode(), new Promise((_, reject) => setTimeout(() => reject(Error("decode timeout")), 5000))]); return im.naturalWidth > 0 && im.naturalHeight > 0; } catch (e) { return false; }
    }));
    const files = imgs.map(im => im.getAttribute("src") || "");
    const overlayIds = new Set(window.PORTRAIT_OVERLAY?.ids || []);
    const idOfFile = f => { const m = /^(?:.*\/)?([A-Za-z0-9_-]+?)[abcde]\.webp$/.exec(f); return m ? m[1] : null; };
    const roster = pid75Roster().map(([tier, id, m]) => {
      const e = pfPick(m);
      return { id, face: e?.i || null, compatible: e ? pfCompatible(lookOf(m), e) : false, tier, overlay: !!(e && overlayIds.has(e.i)) };
    });
    const stats = {"pid75Stats": null};
    let p75 = null;
    try { p75 = {"pid75Stats": null}; } catch (e) {}
    let st = null;
    try { st = pid75Stats(); } catch (e) { st = { "error": String(e) }; }
    const visibleIds = new Set(files.map(idOfFile).filter(Boolean));
    return {
      q: G.n.q,
      library: typeof PFL !== "undefined" ? PFL.length : 0,
      pid75: typeof p75On === "function" && p75On(),
      cat102: G.cat102 ?? null,
      catV: G.catV ?? null,
      overlayLoaded: window.PORTRAIT_OVERLAY ? window.PORTRAIT_OVERLAY.entries : 0,
      overlayIds: window.PORTRAIT_OVERLAY ? window.PORTRAIT_OVERLAY.ids.length : 0,
      rows: all.length,
      painted: painted.length,
      decoded: decoded.filter(Boolean).length,
      fallback: all.length - painted.length,
      fallbackVisible: all.length - painted.length,
      duplicateFiles: files.length - new Set(files).size,
      sharedPeople: st && Number.isInteger(st.sharedPeople) ? st.sharedPeople : 0,
      sharedGroups: st && Number.isInteger(st.sharedGroups) ? st.sharedGroups : 0,
      rosterSize: roster.length,
      assigned: roster.filter(x => x.face).length,
      fallbackRoster: roster.filter(x => !x.face).length,
      metadataIncompatible: roster.filter(x => x.face && !x.compatible).map(x => ({ id: x.id, face: x.face, tier: x.tier })),
      overlayAssigned: roster.filter(x => x.overlay).length,
      overlayUsedVisible: [...visibleIds].filter(id => overlayIds.has(id)).length,
      player: {
        pid: G.me?.app?.pid || null,
        face: (() => { try { const e = pfPick({ P: 1, id: 0, app: G.me.app, agx: ageFor({ P: 1, app: G.me.app, age0: G.me.age0, age: G.me.age, id: 0 }) }); return e?.i || null; } catch (e) { return null; } })()
      },
      rosterSample: roster.slice(0, 3).map(x => ({ id: x.id, face: x.face, compatible: x.compatible, tier: x.tier, overlay: x.overlay }))
    };
  });
}
(async () => {
  const root = path.resolve(arg("root", "."));
  const outPath = path.resolve(arg("out", "qa-report/portrait-overlay/qualify.json"));
  const label = arg("label", "session");
  const archive = arg("archive", "");
  const shots = arg("shots", "") ? path.resolve(arg("shots", "")) : null;
  const port = Number(arg("port", process.env.PORT || 47996));
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const { start, snapshot } = require(path.join(root, "tools/runtime-profile/launch.cjs"));
  const receipt = snapshot(root, path.join(root, "tools/runtime-profile")).receipt;
  const game = start(root, { desktop: true, testPort: port });
  const browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox", "--disable-gpu", "--force-color-profile=srgb", "--font-render-hinting=none"] });
  const rows = [], errors = [];
  try {
    await game.listen();
    for (const [st, pt, sd] of CASES) {
      let result = [];
      for (let q = 0; q < 2; q++) {
        const c = await browser.newContext({ viewport: { width: 1440, height: 900 } });
        const p = await c.newPage();
        p.setDefaultTimeout(15000);
        p.on("pageerror", e => errors.push(`${st}/${pt}/${sd}/Q${q} pageerror ${String(e)}`));
        p.on("requestfailed", r => errors.push(`${st}/${pt}/${sd}/Q${q} requestfailed ${r.url()}`));
        await c.route("**/*", r => r.request().url().startsWith(new URL(game.url).origin + "/") ? r.continue() : r.abort());
        await p.goto(game.url);
        await p.waitForFunction(() => typeof newGame === "function" && (typeof SB === "undefined" || !SB.enabled || (SB.ready && !SB.pending && !SB.busy)));
        await p.evaluate(cfg => { newGame({ ...cfg, ix: -40, se: "comp", nm: "Portrait overlay audit fixture", start: "office", pri: ["edu", "hlt"] }); G.intro = 0; MN.on = 0; tab = "Office"; render(); }, { st, pt, sd });
        if (q > 0) {
          await p.locator("nav button.nv").filter({ hasText: "Office" }).first().click();
          await p.getByRole("button", { name: /Advance a quarter/ }).click();
          await p.waitForFunction(() => typeof SB === "undefined" || !SB.enabled || (!SB.pending && !SB.busy));
          await p.waitForTimeout(150);
        }
        await p.locator("nav button.nv").filter({ hasText: "People" }).first().click();
        await p.waitForSelector(".r80-row");
        await p.waitForTimeout(200);
        const data = await readPage(p);
        if (shots && ((st === "TX" && pt === "R" && sd === 43) || (st === "OH" && pt === "D" && sd === 7) || (st === "CA" && pt === "D" && sd === 17))) {
          await p.evaluate(() => { const m = document.querySelector("main.view"); if (m) m.scrollTop = 0; window.scrollTo(0, 0); });
          await p.waitForTimeout(100);
          await p.screenshot({ path: path.join(shots, `${label}-${st}-${pt}-Q${q}.png`) });
        }
        const saved = await p.evaluate(() => saveText());
        const before = await p.evaluate(() => ({ pf: JSON.stringify(G.pf || {}), pid: JSON.stringify(G.me?.app?.pid ?? null), pf75: JSON.stringify(G.pf75 || {}), cat102: G.cat102 ?? null, q: G.n.q }));
        const p2 = await c.newPage();
        p2.on("pageerror", e => errors.push(`${st}/${pt}/${sd}/Q${q} reload pageerror ${String(e)}`));
        await p2.goto(game.url);
        await p2.waitForFunction(() => typeof loadText === "function" && (typeof SB === "undefined" || !SB.enabled || (SB.ready && !SB.pending && !SB.busy)));
        const loaded = await p2.evaluate(t => { const ok = loadText(t); if (ok) { G.intro = 0; MN.on = 0; tab = "People"; render(); } return ok; }, saved);
        let after = null, reloaded = null;
        if (loaded) {
          after = await p2.evaluate(() => ({ pf: JSON.stringify(G.pf || {}), pid: JSON.stringify(G.me?.app?.pid ?? null), pf75: JSON.stringify(G.pf75 || {}), cat102: G.cat102 ?? null, q: G.n.q }));
          reloaded = await p2.evaluate(() => saveText());
        }
        const saveRoundTrip = {
          loaded,
          exactText: !!loaded && reloaded === saved,
          savedHash: sha(saved),
          reloadedHash: reloaded ? sha(reloaded) : null,
          recordsKept: !!loaded && before.pf === after.pf && before.pid === after.pid && before.pf75 === after.pf75 && before.cat102 === after.cat102 && before.q === after.q,
          before, after
        };
        result.push({ ...data, saveRoundTrip });
        await p2.close(); await c.close();
      }
      rows.push({ ...result[0], st, pt, sd, q: 0 });
      rows.push({ ...result[1], st, pt, sd, q: 1 });
      console.log(label, st, pt, sd, "Q0", result[0].painted + "/" + result[0].rows, "fb", result[0].fallbackVisible, "dup", result[0].duplicateFiles, "shared", result[0].sharedPeople, "lib", result[0].library, "rt", result[0].saveRoundTrip.exactText && result[0].saveRoundTrip.recordsKept, "| Q1", result[1].painted + "/" + result[1].rows, "fb", result[1].fallbackVisible, "dup", result[1].duplicateFiles, "shared", result[1].sharedPeople, "lib", result[1].library, "rt", result[1].saveRoundTrip.exactText && result[1].saveRoundTrip.recordsKept);
    }
  } finally { await browser.close(); await new Promise(r => game.server.close(r)); }
  const flat = rows;
  const summary = {
    label, root, created: new Date().toISOString(), archiveSha256: archive ? sha(fs.readFileSync(archive)) : null, packageReceipt: receipt,
    cases: flat.length, observations: flat.length,
    visibleRows: flat.reduce((a, x) => a + x.rows, 0), painted: flat.reduce((a, x) => a + x.painted, 0), decoded: flat.reduce((a, x) => a + x.decoded, 0),
    fallbackVisible: flat.reduce((a, x) => a + x.fallbackVisible, 0), fallbackRoster: flat.reduce((a, x) => a + x.fallbackRoster, 0),
    duplicateFiles: flat.reduce((a, x) => a + x.duplicateFiles, 0), sharedPeople: flat.reduce((a, x) => a + x.sharedPeople, 0),
    metadataIncompatible: flat.reduce((a, x) => a + x.metadataIncompatible.length, 0),
    overlayLoadedCases: flat.filter(x => x.overlayLoaded === 36).length,
    overlayAssigned: flat.reduce((a, x) => a + x.overlayAssigned, 0),
    overlayUsedVisible: flat.reduce((a, x) => a + x.overlayUsedVisible, 0),
    saveRoundTripExact: flat.filter(x => x.saveRoundTrip.loaded && x.saveRoundTrip.exactText).length,
    saveRoundTripRecords: flat.filter(x => x.saveRoundTrip.recordsKept).length,
    libraries: [...new Set(flat.map(x => x.library))],
    pid75AllActive: flat.every(x => x.pid75 === true),
    errors
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify({ schema: "republic.portrait-overlay.qualify/1", summary, rows: flat, errors }, null, 2) + "\n");
  console.log(JSON.stringify(summary, null, 2));
  if (errors.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
