// index.html opened by double-click is the same game as PLAY-FEDERALIS: one list of settings, the same 15 pages, and careers begun there
// before the settings existed keep their faces. "?plain=1" is that older page.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("node:path"), fs = require("node:fs"), os = require("node:os");
const { pathToFileURL } = require("node:url");
let chromium; try { ({ chromium } = require("playwright")); } catch (e) { }
const root = path.join(__dirname, "../desktop-preview"), FILE = pathToFileURL(path.join(root, "index.html")).href;
const { start } = require("../desktop-preview/tools/runtime-profile/launch.cjs"), { PLAY_SETTINGS } = require("../desktop-preview/src/play-settings.js");
const ready = p => p.waitForFunction(() => typeof SB === "undefined" || !SB.enabled || SB.ready && !SB.busy && !SB.pending);
const open = async (c, url, errs) => { const p = await c.newPage(); p.on("pageerror", e => errs.push(e.message)); await p.goto(url); await ready(p); return p; };
const begin = (p, cfg, n) => p.evaluate(([cfg, n]) => {
  MN.on = 0; startFresh(); newGame({ se: "comp", age: 40, bg: "teacher", pri: ["edu", "hlt"], start: "office", ...cfg }); G.intro = 0;
  for (let i = 0; i < n; i++) { if (G.en) enClose(); G.inbox = []; tick(1); }
  if (G.en) enClose(); G.mm = []; render();
}, [cfg, n]);
const faces = p => p.evaluate(() => {
  const o = {}; for (const m of [G.me, ...CHALL.flatMap(members), G.gov, G.prs].filter(Boolean)) { const h = portrait(m, 64), x = /src="([^"]+)"/.exec(h); o[m.id] = x ? x[1].split("/").pop() : /<svg|<canvas/.test(h) ? "drawn" : "plate"; }
  return o;
});

test("PLAY-FEDERALIS and index.html read the same list of settings, and the list is loaded before every other script", () => {
  const url = new URL(start(root, { desktop: true, testPort: 28161 }).url);
  assert.equal(url.search, "?" + PLAY_SETTINGS);
  assert.ok(new URLSearchParams(PLAY_SETTINGS).size > 30);
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.equal(/<script[^>]*>/.exec(html)[0], '<script src="src/play-settings.js">');
  assert.ok(!/storage=idb&/.test(fs.readFileSync(path.join(root, "tools/runtime-profile/launch.cjs"), "utf8")), "the launcher holds a second copy of the list");
});

test("a career moved from PLAY-FEDERALIS by Export and Import shows the same 15 pages in index.html", { skip: !chromium }, async () => {
  const g = start(root, { desktop: true, testPort: 28162 }); await g.listen(); const b = await chromium.launch(), errs = [];
  try {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }), L = await open(c, g.url, errs), F = await open(c, FILE, errs);
    assert.equal(await L.locator(".op-unopened").count(), 0);
    const note = await F.locator(".op-unopened").innerText();
    for (const words of ["No career is saved here yet", "your careers are safe there", "Save & load", "Export career to file", "Load career", "Import save file"]) assert.ok(note.includes(words), words);
    await begin(L, { st: "OH", pt: "D", sd: 5, nm: "Dana Whitfield" }, 5);
    // exactly the steps the notice gives
    await L.getByRole("button", { name: "Main menu" }).first().click(); await L.getByRole("button", { name: /^Save & load/ }).first().click();
    const [d] = await Promise.all([L.waitForEvent("download"), L.getByRole("button", { name: "Export career to file" }).click()]);
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "rp-move-")), "career.json"); await d.saveAs(file);
    await F.getByRole("button", { name: /^Load career/ }).first().click();
    const [ch] = await Promise.all([F.waitForEvent("filechooser"), F.getByRole("button", { name: "Import save file" }).click()]); await ch.setFiles(file);
    await F.waitForFunction(() => typeof G !== "undefined" && G && G.me.nm === "Dana Whitfield");
    assert.deepEqual(await faces(F), await faces(L));
    const page = async (p, t) => {
      await p.evaluate(t => { G.mm = []; MN.on = 0; if (typeof qrClose === "function") qrClose(); msg = ""; tab = t; render(); }, t); await p.waitForTimeout(400);
      // rows not drawn yet stand in at a guessed height (ch80.css), so the page's height depends on timing: draw them all in both pages
      await p.addStyleTag({ content: "main.view * { content-visibility: visible !important; }" });
      // a decision card fills in what each answer would do a moment after it is drawn (choices.js); compare the finished page
      // the other open cards are read ahead while the player is idle: let both pages finish that, then draw once more
      if (t === "Office" || t === "Stories") { await p.waitForFunction(() => chxAheadKeys().every(k => (CXC.get(k) || {}).out), null, { timeout: 60000 }); await p.evaluate(() => render()); await p.waitForTimeout(400); }
      // the mouse rests where the last button was, which differs between the two pages: a card under it is lifted
      await p.mouse.move(0, 0); await p.waitForTimeout(250);
      // small drawn pictures are painted a moment after they are drawn (handpaint.js): compare the finished page
      await p.waitForFunction(() => typeof hpBusy === "undefined" || !hpBusy, null, { timeout: 30000 });
      await p.waitForFunction(() => [...document.querySelectorAll("[data-chx]")].every(e => e.dataset.done || !e.offsetParent), null, { timeout: 30000 });
      // an answer filled in within half a second of the mouse moving keeps its old height until the mouse has been still for a moment (chxKeep, choices.js).
      // That hold must end by itself once the mouse rests away from the cards; the finished page is what is compared, in full
      await p.waitForFunction(() => !document.querySelector("main.view [data-held]"), null, { timeout: 30000 });
      return p.evaluate(async () => {
        // the game can draw the page again by itself (the automatic save does), and several pages are then rebuilt just before the next frame:
        // read after two frames, and only once two readings in a row agree, so that half-built page is never compared
        const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30))));
        let was = null; for (let i = 0; i < 100; i++) { await frames(); const now = document.querySelector("main.view").innerHTML; if (now === was) break; was = now; if (i === 99) throw new Error("the page never came to rest"); }
        const v = document.querySelector("main.view");
        return { html: v.innerHTML.replace(/ chx-r"/g, '"')/* room kept for an answer not read yet when drawn: a matter of time, not of build */.replace(/\b(id|for|aria-labelledby|aria-describedby)="[^"]*"/g, "").replace(/(http|file):\/\/[^"')]*?\/(assets|src)/g, "$2").replace(/blob:[^"]*/g, "blob")/* the coast is a picture made on the page: its address is new each time */.replace(/url\([^)]*\)/g, ""),
          data: Object.entries(document.documentElement.dataset).sort().join(" "), boxes: [...v.querySelectorAll("*")].slice(0, 80).map(e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); }).join(" ") };
      });
    };
    const tabs = await L.evaluate(() => TABS.map(t => t[0])); assert.equal(tabs.length, 15);
    for (const t of tabs) { const [x, y] = [await page(L, t), await page(F, t)]; assert.ok(x.html.length > 500, t + " is empty"); for (const k of ["html", "data", "boxes"]) { if (x[k] === y[k]) continue; let i = 0; while (x[k][i] === y[k][i]) i++; const near = s => s.slice(Math.max(0, i - 40), i + 70)/* short, because the online log keeps only the first 300 letters */; assert.fail(`${t}: ${k} differs between PLAY-FEDERALIS and index.html. PLAY-FEDERALIS: ${near(x[k])} ||| index.html: ${near(y[k])}`); } }
    assert.deepEqual(errs, []);
  } finally { await b.close(); g.server.close(); g.server.closeAllConnections(); }
});

// 2027-01-02: online, one of the two pages marked the small words of the Stories heading just before the heading was put away, the other just after.
test("words in the heading that Stories puts away end unmarked, whichever came first", { skip: !chromium }, async () => {
  const b = await chromium.launch(), errs = [];
  try {
    const p = await open(await b.newContext({ viewport: { width: 1440, height: 900 } }), FILE, errs); await begin(p, { st: "OH", pt: "D", sd: 5, nm: "Dana Whitfield" }, 5);
    await p.evaluate(() => { tab = "Stories"; render(); }); await p.waitForSelector("main.view .ch67-orig .story-command-stats small", { state: "attached" });
    const left = await p.evaluate(async () => {
      const o = document.querySelector(".ch67-orig"), m = o.parentElement, s = o.querySelector(".story-command-stats small"); s.classList.add("ch79-readable", "ch79-sans"); o.remove(); m.append(o);
      for (let i = 0; i < 6; i++) await new Promise(r => requestAnimationFrame(r)); return [o.hidden, s.getAttribute("class"), o.isConnected];
    });
    assert.deepEqual(left, [true, null, true]); assert.deepEqual(errs, []);
  } finally { await b.close(); }
});

test("a career begun in the older index.html keeps every face, and a new career there is cast", { skip: !chromium }, async () => {
  const c = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "rp-old-")), { viewport: { width: 1440, height: 900 } }), errs = [];
  try {
    let p = await open(c, FILE + "?plain=1", errs); await begin(p, { st: "OH", pt: "D", sd: 5, nm: "Old Page" }, 4);
    await p.evaluate(() => sv("A")); const before = await faces(p); await p.close();
    p = await open(c, FILE, errs); await p.getByRole("button", { name: /^Continue/ }).first().click(); await p.waitForFunction(() => typeof G !== "undefined" && G && !SB.busy);
    assert.equal(await p.evaluate(() => G.me.nm), "Old Page"); assert.deepEqual(await faces(p), before);
    await p.evaluate(async () => { G.inbox = []; tick(1); await saveBrowserWrite("A", true); }); const played = await faces(p); await p.close();
    p = await open(c, FILE, errs); await p.getByRole("button", { name: /^Continue/ }).first().click(); await p.waitForFunction(() => typeof G !== "undefined" && G && !SB.busy);
    assert.deepEqual(await faces(p), played); assert.deepEqual(Object.keys(before).filter(k => played[k] && played[k] !== before[k]), []);
    await begin(p, { st: "VT", pt: "D", sd: 3, nm: "New Page" }, 1);
    assert.ok(await p.evaluate(() => !G.pf0 && G.cast && !G.cast.off && Object.keys(G.cast.f).length > 20), "a new career is not cast");
    assert.deepEqual(errs, []);
  } finally { await c.close(); }
});
