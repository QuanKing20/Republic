"use strict";
// Multi-state portrait rendering and save-round-trip probe for an actual game source tree.
// Serves the tree on localhost, drives 8 seeded careers x Q0/Q1 in installed Chrome and checks:
// painted portraits decoded, no procedural fallback among rendered cards, no repeated face identity,
// metadata compatibility, and save -> fresh page load round-trip.
// Usage: node tools/qa/portraits/multistate.cjs --root . --out qa-report/portraits/multistate-after.json [--shots dir] [--label after]
const fs = require("fs"), path = require("path"), http = require("http"), crypto = require("crypto");
const { chromium } = require("playwright");
const CHROME = process.env.CHROMIUM_EXECUTABLE || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const CASES = [["OH", "D", 7], ["OH", "R", 19], ["TX", "R", 43], ["TX", "D", 55], ["CA", "D", 17], ["CA", "R", 71], ["NE", "R", 43], ["AL", "D", 95]];
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff" };
function arg(name, def) { const i = process.argv.indexOf("--" + name); return i > 0 ? process.argv[i + 1] : def; }
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
function serve(root) {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      try {
        const u = new URL(req.url, "http://127.0.0.1");
        let rel = decodeURIComponent(u.pathname); if (rel === "/") rel = "/index.html";
        const file = path.resolve(root, "." + rel);
        if (!file.startsWith(path.resolve(root) + path.sep)) { res.writeHead(403); return res.end(); }
        if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
        res.writeHead(200, { "content-type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" });
        fs.createReadStream(file).pipe(res);
      } catch (e) { res.writeHead(500); res.end(String(e)); }
    });
    srv.listen(0, "127.0.0.1", () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}/index.html` }));
  });
}
async function readPage(p) {
  return p.evaluate(async () => {
    const cards = [...document.querySelectorAll(".person-card")];
    const paintedCards = cards.filter(c => c.querySelector(".person-art img.pf"));
    const fallbackCards = cards.filter(c => c.querySelector(".person-art svg.pt") && !c.querySelector(".person-art img.pf"));
    const imgs = paintedCards.map(c => c.querySelector(".person-art img.pf"));
    await Promise.all(imgs.map(async im => { try { im.loading = "eager"; await Promise.race([im.decode(), new Promise((_, rej) => setTimeout(() => rej(Error("decode timeout")), 5000))]); } catch (e) { } }));
    const files = imgs.map(im => im.getAttribute("src"));
    const assignment = cards.map(c => {
      const id = +c.dataset.person, m = who(id), e = m ? pfPick(m) : null;
      return { id, face: e?.i || null, compatible: e ? pfCompatible(lookOf(m), e) : false, file: e ? pfFile(m) : null, fallback: !e };
    });
    const faces = assignment.filter(a => a.face).map(a => a.face);
    const duplicateFiles = files.length - new Set(files).size;
    const sharedFaces = faces.length - new Set(faces).size;
    return {
      q: G.n.q, cards: cards.length, painted: paintedCards.length, fallback: fallbackCards.length,
      decoded: imgs.filter(im => im.complete && im.naturalWidth > 0 && im.naturalHeight > 0).length,
      duplicateFiles, sharedFaces, assigned: faces.length,
      metadataIncompatible: assignment.filter(a => a.face && !a.compatible).map(a => ({ id: a.id, face: a.face })),
      player: { pid: G.me?.app?.pid || null, face: G.me && pfOn() ? pfPick({ P: 1, id: 0, app: G.me.app, agx: ageFor({ P: 1, app: G.me.app, age0: G.me.age0, age: G.me.age, id: 0 }) })?.i || null : null },
      library: typeof PFL !== "undefined" ? PFL.length : 0,
      pfRecords: G.pf ? Object.keys(G.pf).length : 0
    };
  });
}
(async () => {
  const root = path.resolve(process.cwd(), arg("root", "."));
  const outPath = path.resolve(arg("out", "qa-report/portraits/multistate.json"));
  const shots = arg("shots", "") ? path.resolve(arg("shots", "")) : null;
  const label = arg("label", "session");
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const { srv, url } = await serve(root);
  const b = await chromium.launch({ executablePath: CHROME, args: ["--disable-gpu", "--force-color-profile=srgb", "--font-render-hinting=none", "--disable-background-timer-throttling"] });
  const rows = [], errors = [];
  try {
    for (const [st, pt, sd] of CASES) {
      let result = [];
      for (let q = 0; q < 2; q++) {
        const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
        const p = await c.newPage();
        p.on("pageerror", e => errors.push(`${st}/${sd}/Q${q} pageerror ${String(e)}`));
        p.on("requestfailed", r => errors.push(`${st}/${sd}/Q${q} requestfailed ${r.url()}`));
        await p.goto(url);
        await p.waitForFunction(() => typeof newGame === "function" && (typeof SB === "undefined" || !SB.enabled || (SB.ready && !SB.pending && !SB.busy)));
        await p.evaluate(cfg => { newGame({ ...cfg, ix: -40, se: "comp", nm: "Portrait audit fixture", start: "office", pri: ["edu", "hlt"] }); G.intro = 0; MN.on = 0; tab = "Office"; render(); }, { st, pt, sd });
        if (q > 0) {
          await p.locator("nav button.nv").filter({ hasText: "Office" }).first().click();
          await p.getByRole("button", { name: /Advance a quarter/ }).click();
          await p.waitForFunction(() => typeof SB === "undefined" || !SB.enabled || (!SB.pending && !SB.busy));
          await p.waitForTimeout(150);
        }
        await p.locator("nav button.nv").filter({ hasText: "People" }).first().click();
        await p.waitForSelector(".person-card");
        await p.waitForTimeout(250);
        const data = await readPage(p);
        if (shots && ((st === "TX" && pt === "R" && sd === 43) || (st === "OH" && pt === "D" && sd === 7) || (st === "CA" && pt === "D" && sd === 17))) {
          await p.evaluate(() => { const m = document.querySelector("main.view"); if (m) m.scrollTop = 0; window.scrollTo(0, 0); });
          await p.waitForTimeout(100);
          await p.screenshot({ path: path.join(shots, `${label}-${st}-${pt}-Q${q}.png`) });
        }
        // Save round-trip: saveText -> fresh page in same context -> loadText; compare exact saved text and portrait records.
        const saved = await p.evaluate(() => saveText());
        const before = await p.evaluate(() => ({ pf: JSON.stringify(G.pf || {}), pid: JSON.stringify(G.me?.app?.pid ?? null), q: G.n.q }));
        const p2 = await c.newPage();
        p2.on("pageerror", e => errors.push(`${st}/${sd}/Q${q} reload pageerror ${String(e)}`));
        await p2.goto(url);
        await p2.waitForFunction(() => typeof loadText === "function" && (typeof SB === "undefined" || !SB.enabled || (SB.ready && !SB.pending && !SB.busy)));
        const loaded = await p2.evaluate(t => { const ok = loadText(t); if (ok) { G.intro = 0; MN.on = 0; tab = "People"; render(); } return ok; }, saved);
        let after = null, savedHash = sha(saved), reloadedText = null;
        if (loaded) {
          after = await p2.evaluate(() => ({ pf: JSON.stringify(G.pf || {}), pid: JSON.stringify(G.me?.app?.pid ?? null), q: G.n.q }));
          reloadedText = await p2.evaluate(() => saveText());
        }
        const exact = loaded && reloadedText === saved;
        const recordsKept = loaded && before.pf === after.pf && before.pid === after.pid && before.q === after.q;
        result.push({ ...data, saveRoundTrip: { loaded, exactText: exact, savedHash, reloadedHash: reloadedText ? sha(reloadedText) : null, recordsKept } });
        await p2.close(); await c.close();
      }
      rows.push({ st, pt, sd, q0: result[0], q1: result[1] });
      console.log(label, st, pt, sd, "Q0", result[0].painted, "/", result[0].cards, "fallback", result[0].fallback, "dup", result[0].duplicateFiles, "shared", result[0].sharedFaces, "rt", result[0].saveRoundTrip.exactText && result[0].saveRoundTrip.recordsKept, "| Q1", result[1].painted, "/", result[1].cards, "fallback", result[1].fallback, "dup", result[1].duplicateFiles, "shared", result[1].sharedFaces, "rt", result[1].saveRoundTrip.exactText && result[1].saveRoundTrip.recordsKept);
    }
  } finally { await b.close(); await new Promise(r => srv.close(r)); }
  const flat = rows.flatMap(r => [r.q0, r.q1]);
  // Render/save gate required by the assignment: every visible card has a painted, decoded portrait with
  // a compatible identity and exact save round-trip in all 16 cases. Unique allocation is reported separately:
  // the base source tree has no unique allocator; the emitted V8 package adds one in CH102/pid75.
  const renderSavePass = flat.every(x => x.cards > 0 && x.painted === x.cards && x.decoded === x.cards && x.fallback === 0 && x.metadataIncompatible.length === 0 && x.saveRoundTrip.loaded && x.saveRoundTrip.exactText && x.saveRoundTrip.recordsKept) && errors.length === 0;
  const uniqueAllocationDisplayed = flat.every(x => x.duplicateFiles === 0 && x.sharedFaces === 0);
  const summary = { label, root, created: new Date().toISOString(), renderSavePass, uniqueAllocationDisplayed, cases: rows.length, observations: flat.length, rows: flat.reduce((a, x) => a + x.cards, 0), painted: flat.reduce((a, x) => a + x.painted, 0), decoded: flat.reduce((a, x) => a + x.decoded, 0), fallback: flat.reduce((a, x) => a + x.fallback, 0), duplicateFiles: flat.reduce((a, x) => a + x.duplicateFiles, 0), sharedFaces: flat.reduce((a, x) => a + x.sharedFaces, 0), metadataIncompatible: flat.reduce((a, x) => a + x.metadataIncompatible.length, 0), saveRoundTripPass: flat.filter(x => x.saveRoundTrip.loaded && x.saveRoundTrip.exactText && x.saveRoundTrip.recordsKept).length, library: flat[0]?.library || 0, errors };
  fs.mkdirSync(path.dirname(outPath), { recursive: true }); fs.writeFileSync(outPath, JSON.stringify({ summary, rows, errors }, null, 2) + "\n");
  console.log(JSON.stringify(summary, null, 2));
  if (!renderSavePass) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
