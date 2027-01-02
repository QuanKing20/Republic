"use strict";
// Runs against the actual packaged runtime. All comparisons reuse one naturally
// advanced Q1 save. No resources, NPCs, laws, election results or history are injected.
const path = require("node:path"), fs = require("node:fs"), crypto = require("node:crypto");
const assert = require("node:assert/strict"), { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "desktop-preview");
const receiptPath = path.resolve(process.argv[3] || "graphics-review.json");
const shotsPath = path.resolve(process.env.FEDERALIS_SHOTS || path.join(path.dirname(receiptPath), "graphics-frames"));
const tabs = ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"];
const shown = ["Office", "Executive", "People", "Courts", "Economy", "Energy"];
const configurations = [[1280, 800, 100, 100], [1440, 900, 125, 120], [1920, 1080, 100, 100]];
const report = { source: "same saved OH/D/45123 natural Q1", frames: [], extraFrames: [], tabs: [], parity: [], interactions: [], errors: [], httpErrors: [] };
const digest = value => crypto.createHash("sha256").update(value).digest("hex");
const server = require(path.join(root, "tools/runtime-profile/launch.cjs")).start(root, { desktop: true, testPort: 47996 });

function differentKeys(a, b) {
  a = JSON.parse(a); b = JSON.parse(b);
  const out = [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (k === "G") {
      for (const f of new Set([...Object.keys(a.G || {}), ...Object.keys(b.G || {})])) {
        if (JSON.stringify(a.G?.[f]) !== JSON.stringify(b.G?.[f])) out.push("G." + f);
      }
    } else if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) out.push(k);
  }
  return out;
}

(async () => {
  fs.mkdirSync(shotsPath, { recursive: true });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ["--no-sandbox"] });
  const settle = async p => {
    await p.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    await p.waitForTimeout(100);
  };
  const open = async (mode, width, height, saved) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const p = await context.newPage();
    p.setDefaultTimeout(12000);
    p.on("pageerror", error => report.errors.push({ mode, width, error: String(error) }));
    p.on("response", response => { if (response.status() >= 400) report.httpErrors.push({ mode, status: response.status(), url: response.url() }); });
    const target = new URL(server.url);
    if (mode === "before") target.searchParams.set("graphics", "off");
    await p.goto(target.href);
    await p.waitForFunction(() => typeof newGame === "function" && (typeof SB === "undefined" || !SB.enabled || (SB.ready && !SB.pending && !SB.busy)));
    assert.equal(await p.evaluate(()=>document.documentElement.dataset.graphicsSprint||"off"),mode==="before"?"off":"1","Launcher must retain the requested comparison mode before any capture");
    if (saved) {
      const loaded = await p.evaluate(raw => { const ok = loadText(raw); MN.on = 0; tab = "Office"; render(); return ok; }, saved);
      assert.ok(loaded, "Fixture save must load in both presentation modes");
    }
    await settle(p);
    return { context, p };
  };
  const go = async (p, screen) => {
    await p.locator("nav button.nv").nth(tabs.indexOf(screen)).click();
    await p.locator('main.view[data-screen="' + screen + '"]').waitFor();
    await p.evaluate(() => {
      window.scrollTo(0, 0);
      for (const e of document.querySelectorAll("main.view,.shell>main")) e.scrollTop = 0;
    });
    await settle(p);
  };
  const snapshot = async p => p.evaluate(() => ({ raw: saveText(), rng: R, quarter: G.n.q }));
  const recordParity = async (p, start, label) => {
    const end = await snapshot(p);
    const row = { label, start: digest(start.raw), end: digest(end.raw), exactSave: end.raw === start.raw, exactRng: end.rng === start.rng, quarter: end.quarter, changedKeys: differentKeys(start.raw, end.raw) };
    report.parity.push(row); console.log("PARITY " + JSON.stringify(row));
  };
  const measure = async p => p.evaluate(async () => {
    const v = document.querySelector("main.view"), vr = v.getBoundingClientRect();
    const visible = e => {
      const r = e.getBoundingClientRect(), s = getComputedStyle(e);
      if (!r.width || !r.height || s.display === "none" || s.visibility === "hidden") return false;
      if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
      for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
        const q = a.getBoundingClientRect(), z = getComputedStyle(a);
        if (/(auto|scroll|hidden|clip)/.test(z.overflowY) && (r.bottom <= q.top || r.top >= q.bottom)) return false;
      }
      return true;
    };
    const allowedXScroller = e => {
      for (let a = e.parentElement; a && a !== v; a = a.parentElement) {
        if (/^(auto|scroll)$/.test(getComputedStyle(a).overflowX) && a.scrollWidth > a.clientWidth + 3) return true;
      }
      return false;
    };
    const label = e => ({ tag: e.tagName.toLowerCase(), cls: String(e.className).slice(0, 130), text: (e.innerText || e.getAttribute("aria-label") || e.value || "").trim().replace(/\s+/g, " ").slice(0, 100), width: Math.round(e.getBoundingClientRect().width), scrollWidth: e.scrollWidth, clientWidth: e.clientWidth });
    const controls = [...v.querySelectorAll("button,select,input,textarea")].filter(visible);
    const clipped = [], intentionalScroll = [];
    for (const e of controls) {
      const r = e.getBoundingClientRect();
      // Text entry fields intentionally pan their value; their outer box still
      // must fit. Buttons and selects must fit their actual rendered labels.
      const textClipped = !/^(INPUT|TEXTAREA)$/.test(e.tagName) && e.scrollWidth > e.clientWidth + 3;
      const outOfViewport = r.left < -2 || r.right > innerWidth + 2;
      if (!textClipped && !outOfViewport) continue;
      (allowedXScroller(e) ? intentionalScroll : clipped).push(label(e));
    }
    const images = [...v.querySelectorAll("img")].filter(i => i.getAttribute("src"));
    const failedImages = [];
    for (let n = 0; n < images.length; n += 16) {
      await Promise.all(images.slice(n, n + 16).map(async img => {
        try { img.loading = "eager"; await img.decode(); if (!img.naturalWidth || !img.naturalHeight) throw Error("zero dimensions"); }
        catch (e) { failedImages.push({ src: img.getAttribute("src"), alt: img.alt, error: String(e) }); }
      }));
    }
    const portraitList = [...v.querySelectorAll("img.pt.pf,.profile-portrait img,.judicial-bench img,.r80-face img")].filter(visible);
    const seen = new Set();
    const portraits = portraitList.filter(i => !seen.has(i) && seen.add(i)).map(i => {
      const r = i.getBoundingClientRect(); return { width: +r.width.toFixed(1), height: +r.height.toFixed(1), naturalWidth: i.naturalWidth, naturalHeight: i.naturalHeight, alt: i.alt };
    });
    const textSample = selector => [...v.querySelectorAll(selector)].filter(visible).slice(0, 16).map(e => {
      const s = getComputedStyle(e); return { text: e.textContent.trim().replace(/\s+/g, " ").slice(0, 65), font: s.fontFamily, size: parseFloat(s.fontSize), lineHeight: s.lineHeight, weight: s.fontWeight };
    });
    const fontFaces = [...document.fonts].filter(f => /Federalis/.test(f.family)).map(f => ({ family: f.family, weight: f.weight, status: f.status }));
    const h = v.querySelector("h2");
    const typography = selector => { const e = v.querySelector(selector); if (!e) return null; const s = getComputedStyle(e); return {font:s.fontFamily,size:parseFloat(s.fontSize),weight:s.fontWeight,transform:s.textTransform,decoration:s.textDecorationLine}; };
    const graphics = {
      courtHeading: typography(".judicial-bench > h3"), courtName: typography(".jus h4 .lnk"),
      energyPlotTops: v.dataset.screen === "Energy" ? [...v.querySelectorAll(".ch76-energy > .ch76-trend > svg")].map(e=>+e.getBoundingClientRect().top.toFixed(1)) : [],
      consolidatedReadings: v.querySelectorAll(".gd-context-kpi").length,
      collapsedHistory: [...v.querySelectorAll(".gd-history")].map(e=>({label:e.querySelector("summary").textContent.trim(),svgCount:e.querySelectorAll("svg").length,open:e.open}))
    };
    return {
      screen: v.dataset.screen, mode: document.documentElement.dataset.graphicsSprint || "off", textLength: v.innerText.length,
      rootOverflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth), mainOverflow: Math.max(0, v.scrollWidth - v.clientWidth),
      mainWidth: v.clientWidth, bounds: [Math.round(vr.width), Math.round(vr.height)], visibleControls: controls.length, clipped, intentionalScroll,
      images: images.length, decoded: images.length - failedImages.length, failedImages,
      portraits, bodySamples: textSample("p,.dk-body,.dk-read p,.xintro p,.r80-who small,.ch76-trend p"), labelSamples: textSample(".r80-who b,.kp small,.ch76-head h3,.xg-sh h3"),
      heading: h ? { text: h.textContent.trim(), font: getComputedStyle(h).fontFamily, size: parseFloat(getComputedStyle(h).fontSize) } : null,
      fontsReady: document.fonts.status === "loaded", sansReady: document.fonts.check('400 14px "Federalis Sans"'), serifReady: document.fonts.check('400 20px "Federalis Serif"'), fontFaces, graphics
    };
  });
  const frame = async (p, screen, mode, extra = false) => {
    const metrics = await measure(p);
    const filename = screen + "-" + mode + ".jpg";
    const bytes = await p.screenshot({ path: path.join(shotsPath, filename), type: "jpeg", quality: 86, fullPage: false, animations: "disabled" });
    const row = { screen, mode, filename, ...p.viewportSize(), bytes: bytes.length, sha256: digest(bytes), metrics };
    (extra ? report.extraFrames : report.frames).push(row); console.log("FRAME_METRICS " + JSON.stringify(row));
    if (process.env.FEDERALIS_FRAME_LOG === "1") {
      const chunks = bytes.toString("base64").match(/.{1,4500}/g);
      for (let n = 0; n < chunks.length; n++) console.log("FRAME " + screen + "-" + mode + " " + n + "/" + chunks.length + " " + chunks[n]);
    }
  };

  try {
    const fixture = await open("before", 1440, 1000);
    let raw;
    try {
      await fixture.p.evaluate(() => {
        newGame({ st: "OH", pt: "D", sd: 45123, ix: -40, se: "comp", nm: "Avery Reed", start: "office", pri: ["edu", "hlt"] });
        G.intro = 0; MN.on = 0; tab = "Office"; render();
      });
      await fixture.p.getByRole("button", { name: /Advance a quarter/ }).click();
      await fixture.p.waitForFunction(() => G.n.q === 1);
      await settle(fixture.p);
      raw = (await snapshot(fixture.p)).raw;
      report.fixture = { sha256: digest(raw), quarter: JSON.parse(raw).G.n.q, rng: JSON.parse(raw).R, name: JSON.parse(raw).G.me.nm };
    } finally { await fixture.context.close(); }

    // Capture all pairs before checking acceptance, so a visual failure still
    // leaves real render evidence available for the next correction.
    for (const mode of ["before", "after"]) {
      const { context, p } = await open(mode, 1440, 1000, raw);
      try {
        const start = await snapshot(p);
        report.parity.push({ label: mode + " imported fixture", exactSave: start.raw === raw, exactRng: start.rng === JSON.parse(raw).R, changedKeys: differentKeys(raw, start.raw), start: digest(raw), end: digest(start.raw) });
        for (const screen of shown) { await go(p, screen); await frame(p, screen, mode); }
        await recordParity(p, start, mode + " six screenshot tabs");
      } finally { await context.close(); }
    }

    for (const [width, height, scale, textScale] of configurations) {
      const { context, p } = await open("after", width, height, raw);
      try {
        await p.evaluate(([sc, ts]) => { stSet("sc", sc, true); stSet("ts", ts, true); }, [scale, textScale]);
        await settle(p);
        const start = await snapshot(p);
        for (const screen of tabs) {
          await go(p, screen);
          const metrics = await measure(p);
          const row = { width, height, scale, textScale, ...metrics };
          report.tabs.push(row); console.log("TAB_REVIEW " + JSON.stringify(row));
          if (scale === 125 && ["Executive", "Courts", "Energy"].includes(screen)) await frame(p, screen, "scaled", true);
        }
        await recordParity(p, start, width + "x" + height + " UI " + scale + " text " + textScale + " all tabs");

        if (scale === 125) {
          await go(p, "People");
          const beforeDossier = await snapshot(p);
          await p.locator(".r80-row").first().click();
          await p.locator(".r80-doss .drawer .x").waitFor(); await settle(p);
          const selected = await p.evaluate(() => {
            const panel = document.querySelector(".r80-doss"), button = panel.querySelector(".drawer .x"), r = panel.getBoundingClientRect(), b = button.getBoundingClientRect();
            return { selected: document.querySelector('.r80-row[aria-pressed="true"]')?.textContent.trim().slice(0, 100), mode: panel.querySelector(".r80-dossbody").dataset.mode, visible: r.top < innerHeight && r.bottom > 0, closeContained: b.left >= r.left - 2 && b.right <= r.right + 2 && b.top >= r.top - 2 && b.bottom <= r.bottom + 2 };
          });
          await frame(p, "People", "dossier-scaled", true);
          await p.locator(".r80-doss .drawer .x").click(); await settle(p);
          const closed = await p.evaluate(() => PRO === null && !document.querySelector(".r80-doss .drawer"));
          report.interactions.push({ action: "Select painted colleague, inspect and close dossier", ...selected, closed });
          console.log("INTERACTION " + JSON.stringify(report.interactions.at(-1)));
          await recordParity(p, beforeDossier, "Portrait dossier selection and close");
          const interactionState = await snapshot(p);
          for (const [screen, destination, back, destinationKey, backKey] of [["Economy", "Your state", "The nation", "st", "ov"], ["Energy", "Policy", "Your grid", "law", "st"]]) {
            const selection = async (name, expected) => p.locator("main.view .subnav").getByRole("button", { name, exact: true }).evaluate((button, opts) => {
              const state = opts.screen === "Economy" ? ESUB : ENSUB;
              const aria = button.getAttribute("aria-pressed");
              const active = button.classList.contains("on");
              const soleActive = [...button.parentElement.querySelectorAll("button.on")].length === 1;
              return { state, expected: opts.expected, aria, active, soleActive, valid: state === opts.expected && active && soleActive && (aria === null || aria === "true") };
            }, { screen, expected });
            await go(p, screen);
            await p.locator("main.view .subnav").getByRole("button", { name: destination, exact: true }).click(); await settle(p);
            const section = await selection(destination, destinationKey);
            const subMetrics = await measure(p);
            await p.locator("main.view .subnav").getByRole("button", { name: back, exact: true }).click(); await settle(p);
            const returned = await selection(back, backKey);
            report.interactions.push({ action: screen + " " + destination + " and return", section: section.valid, returned: returned.valid, selection: section, returnSelection: returned, clipped: subMetrics.clipped, mainOverflow: subMetrics.mainOverflow, failedImages: subMetrics.failedImages });
            console.log("INTERACTION " + JSON.stringify(report.interactions.at(-1)));
            const history = p.locator("main.view .gd-history").first();
            if (await history.count()) {
              const original = await history.evaluate(e=>({body:e.querySelector(".gd-history-body").innerHTML,svgCount:e.querySelectorAll("svg").length}));
              await history.locator("summary").click(); await settle(p);
              const expanded = await history.evaluate(e=>({open:e.open,body:e.querySelector(".gd-history-body").innerHTML,svgCount:e.querySelectorAll("svg").length,visible:e.querySelector(".gd-history-body").getBoundingClientRect().height>0}));
              await history.locator("summary").click(); await settle(p);
              const retained = expanded.open && expanded.visible && original.body===expanded.body && original.svgCount===expanded.svgCount;
              report.interactions.push({action:screen+" longer history expands and preserves original contents",section:retained,returned:!(await history.evaluate(e=>e.open)),clipped:[],mainOverflow:0,failedImages:[],svgCount:original.svgCount});
              console.log("INTERACTION "+JSON.stringify(report.interactions.at(-1)));
            }
          }
          await recordParity(p, interactionState, "Economy/Energy subtab navigation");
        }
      } finally { await context.close(); }
    }
  } finally {
    await browser.close();
    await new Promise(resolve => server.server.close(resolve));
    report.summary = {
      frames: report.frames.length, pairs: report.frames.length / 2, tabCases: report.tabs.length,
      controlsExamined: report.tabs.reduce((sum, t) => sum + t.visibleControls, 0), decodedImages: report.tabs.reduce((sum, t) => sum + t.decoded, 0),
      clipCases: report.tabs.filter(t => t.clipped.length).map(t => ({ screen: t.screen, width: t.width, scale: t.scale, controls: t.clipped })),
      overflowCases: report.tabs.filter(t => t.rootOverflow > 3 || t.mainOverflow > 3).map(t => ({ screen: t.screen, width: t.width, root: t.rootOverflow, main: t.mainOverflow })),
      brokenImages: report.tabs.flatMap(t => t.failedImages), parityFailures: report.parity.filter(t => !t.exactSave || !t.exactRng),
      fontFailures: report.tabs.filter(t => !t.fontsReady || !t.sansReady || !t.serifReady).map(t => [t.screen, t.width]),
      errors: report.errors, httpErrors: report.httpErrors
    };
    fs.mkdirSync(path.dirname(receiptPath), { recursive: true });
    fs.writeFileSync(receiptPath, JSON.stringify(report, null, 2) + "\n");
    console.log("GRAPHICS_SUMMARY " + JSON.stringify(report.summary));
  }
  assert.equal(report.frames.length, 12, "Six actual before/after frame pairs");
  assert.equal(report.tabs.length, 45, "Fifteen tabs at three desktop configurations");
  assert.deepEqual(report.summary.errors, [], "Uncaught page errors");
  assert.deepEqual(report.summary.httpErrors, [], "Failed runtime asset requests");
  assert.deepEqual(report.summary.brokenImages, [], "Every inspected image must decode");
  assert.deepEqual(report.summary.clipCases, [], "Visible interactive controls must fit");
  assert.deepEqual(report.summary.overflowCases, [], "Desktop main panel must not overflow horizontally");
  assert.deepEqual(report.summary.fontFailures, [], "Packaged fonts must load");
  assert.deepEqual(report.summary.parityFailures, [], "Tab presentation must preserve save and RNG exactly");
  assert.ok(report.frames.filter(f => f.mode === "after").every(f => f.metrics.mode === "1"), "After frames must use the new graphics");
  assert.ok(report.frames.filter(f => f.mode === "before").every(f => f.metrics.mode === "off"), "Before frames must disable the new graphics");
  for (const screen of shown) assert.notEqual(report.frames.find(f=>f.screen===screen&&f.mode==="before").sha256,report.frames.find(f=>f.screen===screen&&f.mode==="after").sha256,screen+" must show an actual visual change");
  for (const row of report.tabs.filter(t=>t.screen==="Courts")) {
    const h=row.graphics.courtHeading,n=row.graphics.courtName;
    assert.ok(h&&n&&h.font.includes("Federalis Serif")&&n.font.includes("Federalis Serif")&&h.weight==="400"&&n.weight==="400"&&h.transform==="none"&&n.decoration.includes("underline"),"Courts must use the intended readable typography and link affordance");
  }
  for (const row of report.tabs.filter(t=>t.screen==="Energy")) {
    const tops=row.graphics.energyPlotTops;
    assert.ok(tops.length===3&&Math.max(...tops)-Math.min(...tops)<=2,"Energy plot baselines must align");
  }
  const dossier = report.interactions[0];
  assert.ok(dossier.selected && dossier.mode === "drawer" && dossier.visible && dossier.closeContained && dossier.closed, "Dossier must select, display and close correctly");
  for (const flow of report.interactions.slice(1)) assert.ok(flow.section && flow.returned && !flow.clipped.length && !flow.failedImages.length && flow.mainOverflow <= 3, flow.action);
  console.log("GRAPHICS PASS: 6 native screenshot pairs; 45 tab/config cases; portrait dossier; economy and energy subtabs; exact save/RNG parity");
})().catch(error => { console.error(error); try { server.server.close(); } catch {} process.exitCode = 1; });
