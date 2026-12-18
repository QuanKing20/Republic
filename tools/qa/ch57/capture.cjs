"use strict";
// CH57 matched People captures: 4 desktop sizes x 2 fixture states (sparse Q0 OH42, experienced net22) x baseline + A/B/C.
// Baseline = untouched V8.4 Game; A/B/C = default-off overlay candidate with ?ch57=A|B|C. Author-collected Playwright.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "..", "..", "..");
const baseGame = path.join(root, "dist", "ChamberV84", "Game");
const candGame = path.join(root, "dist", "ChamberV84PeopleCh57", "Game");
const outDir = path.join(root, "docs", "ch57"), shotDir = path.join(outDir, "screenshots");
const fixtureNet22 = path.join(__dirname, "fixture-net22.json");
const sizes = [[1280, 720, "1280x720"], [1440, 900, "1440x900"], [1920, 1080, "1920x1080"], [2560, 1600, "2560x1600"]];
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const url = (dir, q) => pathToFileURL(path.join(dir, "index.html")).href + (q || "");
const sparseSetup = `newGame({st:"OH",pt:"D",sd:42,ix:-40,se:"comp",nm:"Tester",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;MN.on=0;PCH="SH";PPF="all";PRF="all";PSORT="role";PQ="";tab="People";render();`;
async function dismiss(page) {
  for (let i = 0; i < 16; i++) {
    const mb = page.locator(".mm button.big").first();
    if (!(await mb.count())) break;
    try { await mb.click({ timeout: 1500 }); } catch (e) { break; }
    await page.waitForTimeout(100);
  }
}
async function setup(page, state) {
  if (state === "rich") {
    const txt = fs.readFileSync(fixtureNet22, "utf8");
    await page.evaluate(t => { const r0 = render; render = () => {}; loadText(t); render = r0; G.intro = 0; MN.on = 0; PCH = "SH"; PPF = "all"; PRF = "all"; PSORT = "role"; PQ = ""; tab = "People"; render(); }, txt);
    await page.waitForTimeout(250); await dismiss(page); await page.waitForTimeout(200);
  } else {
    await page.evaluate(sparseSetup); await page.waitForTimeout(300);
  }
}
async function resetScroll(page) {
  await page.evaluate(() => { window.scrollTo(0, 0); const m = document.querySelector(".main"); if (m) m.scrollTop = 0; const v = document.querySelector("main.view"); if (v) v.scrollTop = 0; });
  await page.waitForTimeout(80);
}
async function metrics(page, mode, state, size) {
  return await page.evaluate(({ mode, state, size }) => {
    const main = document.querySelector("main.view[data-screen='People']"), ws = main && main.querySelector(".ch57-ws"), doc = document.documentElement;
    const visible = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && cs.display !== "none" && cs.visibility !== "hidden"; };
    const roster = ws ? [...ws.querySelectorAll(".ch57-card[data-person], .ch57-mrow[data-ch57-mrow], .ch57-tr[data-ch57-row]")] : [];
    const painted = ws ? [...ws.querySelectorAll('.ch57-facebox[data-ch57-face="painted"]')].filter(e => !e.closest(".profile-identity")).map(e => e.getAttribute("data-ch57-idn")).filter(Boolean) : [];
    const initials = ws ? ws.querySelectorAll('.ch57-ws .ch57-mono[data-ch57-face="initials"]').length : 0;
    const imgCount = ws ? [...ws.querySelectorAll(".ch57-card .pt, .ch57-mrow .pt, .ch57-tr .pt")].length : 0;
    const snap = window.CH57 && CH57.snapshot ? CH57.snapshot() : null;
    const panels = ws ? [...ws.querySelectorAll(".ch57-toolbar, .people-summary, .ch57-grid > *, .ch57-context > *")].map(e => { const r = e.getBoundingClientRect(); return { cls: String(e.className || "").split(" ").slice(0, 2).join(" "), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }) : [];
    const clipped = [];
    if (ws) for (const e of ws.querySelectorAll("button, input, select")) {
      if (!visible(e)) continue;
      const r = e.getBoundingClientRect();
      let sc = e.parentElement, scroll = false;
      while (sc && sc !== ws) { const x = getComputedStyle(sc); if (/(auto|scroll)/.test(x.overflowX)) { scroll = true; break; } sc = sc.parentElement; }
      if (!scroll && (r.right > innerWidth + 1 || r.left < -1)) clipped.push((e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 24));
    }
    const sel = snap && snap.selected != null ? who(snap.selected) : null;
    return {
      state, mode, size, overlay: !!ws, docOverflow: Math.max(0, doc.scrollWidth - innerWidth), mainOverflow: main ? Math.max(0, main.scrollWidth - main.clientWidth) : 0, clipped: clipped.slice(0, 6),
      rosterRendered: roster.length, rosterPainted: painted.length, uniquePainted: new Set(painted).size, rosterInitials: initials, imgCount,
      prepass: snap && snap.plan ? { shown: snap.shown, paintedOwners: snap.plan.paintedOwners, fallback: snap.plan.fallback.length, paintedInView: snap.view ? snap.view.paintedInView : null, fallbackInView: snap.view ? snap.view.fallbackInView : null } : null,
      selected: sel ? { id: sel.id, name: sel.nm } : null, cluster: snap ? snap.cluster : null,
      inlineDrawer: ws ? !!ws.querySelector(".ch57-dossierbody .drawer, .ch57-detailbody .drawer") : false,
      modalDrawer: !!document.querySelector("#app > .drawer"), drawerPerson: (() => { const d = ws && ws.querySelector(".ch57-dossierbody .drawer .profile-identity, .ch57-detailbody .drawer .profile-identity"); return d ? Number(d.dataset.ch57Person) : null; })(),
      visibleRoster: roster.filter(visible).length, visibleInitials: ws ? [...ws.querySelectorAll('.ch57-mono[data-ch57-face="initials"]')].filter(e => visible(e) && !e.closest(".profile-identity")).length : 0,
      panels, headings: ws ? [...ws.querySelectorAll(".ch57-panelhead h3, .ch57-rosterhead .ch57-status")].slice(0, 5).map(e => e.textContent.trim().slice(0, 80)) : []
    };
  }, { mode, state, size });
}
(async () => {
  fs.mkdirSync(shotDir, { recursive: true });
  const manifest = { schema: "republic-ch57-people-captures/1", baseGame, candGame, generated: new Date().toISOString(), sizes, states: ["sparse", "rich"], modes: ["baseline", "A", "B", "C"], captures: [], extras: [], failures: 0, errors: [], limitations: ["Author-collected Playwright Chromium on one Windows machine; fixture states; not an independent visual review or human approval.", "Baseline is base V8.4 Game; A/B/C use candidate ?ch57= mode. At 1440x900 extra empty and Former screens are included."] };
  const fail = m => { manifest.failures++; manifest.errors.push(m); };
  const browser = await chromium.launch({ headless: true, args: ["--disable-gpu"] });
  try {
    for (const state of ["sparse", "rich"]) {
      for (const [w, h, label] of sizes) {
        for (const mode of ["baseline", "A", "B", "C"]) {
          const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, offline: true });
          const p = await ctx.newPage(); p.setDefaultTimeout(25000);
          const errs = []; p.on("pageerror", e => errs.push(e.message));
          await p.goto(url(mode === "baseline" ? baseGame : candGame, mode === "baseline" ? "" : "?ch57=" + mode));
          await p.waitForFunction(() => typeof newGame === "function");
          await setup(p, state);
          if (mode === "A" || mode === "C") {
            const sel = mode === "A" ? ".ch57-card" : ".ch57-rowbtn";
            await p.locator(sel).first().click(); await p.waitForTimeout(420);
          } else if (mode === "B") {
            const caus = p.locator('[data-ch57-cluster="cau"]').first();
            if (await caus.count()) await caus.click(); else await p.locator('[data-ch57-cluster="cm"]').first().click();
            await p.waitForTimeout(420);
          }
          await dismiss(p);
          await resetScroll(p);
          await p.mouse.move(w - 4, h - 4); await p.waitForTimeout(160);
          const name = `${state}-${mode}-${label}.jpg`;
          const file = path.join(shotDir, name);
          await p.screenshot({ path: file, type: "jpeg", quality: 84, animations: "disabled" });
          const m = await metrics(p, mode, state, label);
          const row = { ...m, file: path.relative(root, file).replace(/\\/g, "/"), bytes: fs.statSync(file).size, sha256: sha(fs.readFileSync(file)), pageErrors: errs.slice() };
          manifest.captures.push(row);
          if (errs.length) fail(`${name}: ${errs.join(" | ")}`);
          if (m.docOverflow > 0 || m.mainOverflow > 0 || m.clipped.length) fail(`${name}: overflow/clipped ${JSON.stringify({ doc: m.docOverflow, main: m.mainOverflow, clip: m.clipped })}`);
          if (mode !== "baseline") {
            if (!m.overlay) fail(`${name}: overlay workspace missing`);
            if (m.rosterPainted !== m.uniquePainted) fail(`${name}: painted repeat ${m.rosterPainted}/${m.uniquePainted}`);
            if (m.prepass) {
              const expInit = mode === "B" ? m.prepass.fallbackInView : m.prepass.fallback;
              const expPaint = mode === "B" ? m.prepass.paintedInView : m.prepass.paintedOwners;
              if (m.rosterInitials !== expInit || m.rosterPainted !== expPaint) fail(`${name}: prepass/rendered fallback mismatch ${m.rosterInitials}/${expInit} painted ${m.rosterPainted}/${expPaint}`);
            }
            if ((mode === "A" || mode === "C") && !m.inlineDrawer) fail(`${name}: inline dossier missing`);
            if (mode === "A" || mode === "C") if (!m.selected || m.drawerPerson !== m.selected.id) fail(`${name}: pinned dossier person mismatch ${JSON.stringify({ sel: m.selected, drawer: m.drawerPerson })}`);
          } else {
            if (m.overlay) fail(`${name}: overlay present on baseline`);
          }
          await ctx.close();
        }
      }
    }
    // Extras at 1440x900: empty states, former subview, modal dossier on rich
    const extras = [
      ["sparse", "A", "empty"], ["sparse", "B", "empty"], ["sparse", "C", "empty"], ["rich", "A", "empty"], ["rich", "C", "empty"],
      ["rich", "baseline", "former"], ["rich", "A", "former"], ["rich", "C", "former"],
      ["rich", "B", "modal"]
    ];
    for (const [state, mode, kind] of extras) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(25000);
      const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.goto(url(mode === "baseline" ? baseGame : candGame, mode === "baseline" ? "" : "?ch57=" + mode));
      await p.waitForFunction(() => typeof newGame === "function");
      await setup(p, state);
      if (kind === "former") {
        if (mode === "baseline") await p.evaluate(() => { PCH = "FORMER"; render(); });
        else await p.locator(".ch57-toolbar .people-tabs > button", { hasText: "Former & candidates" }).click();
        await p.waitForTimeout(450);
      } else if (kind === "modal") {
        await p.locator(".ch57-mrow").first().click(); await p.waitForTimeout(450);
      }
      await dismiss(p); await resetScroll(p);
      await p.mouse.move(1436, 896); await p.waitForTimeout(160);
      const name = `${state}-${mode}-${kind}-1440x900.jpg`;
      const file = path.join(shotDir, name);
      await p.screenshot({ path: file, type: "jpeg", quality: 84, animations: "disabled" });
      const info = await p.evaluate(({ mode, kind }) => {
        const main = document.querySelector("main.view[data-screen='People']");
        const ws = main && main.querySelector(".ch57-ws");
        const fg = main ? [...main.querySelectorAll(".former-grid .person-card[data-person]")] : [];
        const fp = main ? [...main.querySelectorAll('.former-grid .person-art[data-ch57-face="painted"] .pt')].map(i => i.getAttribute("src")) : [];
        const fi = main ? main.querySelectorAll('.former-grid .person-art[data-ch57-face="initials"] .ch57-mono').length : 0;
        return { mode, kind, overlay: !!ws, emptyQuick: ws ? ws.querySelectorAll(".ch57-quickbtn").length : 0, emptyText: ws ? (ws.querySelector(".ch57-empty p")?.textContent || "").slice(0, 90) : null, formerCards: fg.length, formerPainted: fp.length, formerUnique: new Set(fp).size, formerInitials: fi, modal: !!document.querySelector("#app > .drawer"), docOverflow: Math.max(0, document.documentElement.scrollWidth - innerWidth), mainOverflow: main ? Math.max(0, main.scrollWidth - main.clientWidth) : 0 };
      }, { mode, kind });
      manifest.extras.push({ ...info, file: path.relative(root, file).replace(/\\/g, "/"), bytes: fs.statSync(file).size, sha256: sha(fs.readFileSync(file)), pageErrors: errs.slice() });
      if (errs.length) fail(`${name}: ${errs.join(" | ")}`);
      if (info.docOverflow > 0 || info.mainOverflow > 0) fail(`${name}: overflow`);
      if (kind === "former") {
        if (info.formerPainted !== info.formerUnique) fail(`${name}: former painted repeat ${info.formerPainted}/${info.formerUnique}`);
        if (mode === "baseline" && info.formerInitials) fail(`${name}: baseline unexpectedly has overlay initials`);
        if (mode !== "baseline" && info.overlay) fail(`${name}: overlay should not replace Former layout`);
      }
      if (kind === "modal" && !info.modal) fail(`${name}: modal dossier missing`);
      await ctx.close();
    }
  } catch (e) { fail("capture exception: " + (e && e.stack || e)); } finally { await browser.close(); }
  manifest.generatedEnd = new Date().toISOString();
  manifest.pass = manifest.failures === 0;
  fs.writeFileSync(path.join(outDir, "captures.json"), JSON.stringify(manifest, null, 2));
  console.log(JSON.stringify({ pass: manifest.pass, failures: manifest.failures, errors: manifest.errors.slice(0, 6), captures: manifest.captures.length, extras: manifest.extras.length, sample: manifest.captures.filter(c => c.size === "1440x900").map(c => ({ state: c.state, mode: c.mode, painted: c.rosterPainted, initials: c.rosterInitials, shown: c.prepass && c.prepass.shown, selected: c.selected && c.selected.name, cluster: c.cluster && c.cluster.id, overflow: [c.docOverflow, c.mainOverflow] })) }, null, 2));
  if (!manifest.pass) process.exitCode = 1;
})();
