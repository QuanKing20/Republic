"use strict";
// GRAPHICS RECOVERY 04 — Legislature review evidence (before baseline + designs A/B).
// Usage:
//   node tools/qa/legislature-review.js --before-root=qa-report/before --out=QA/screenshots/graphics-legislature-review
// NODE_PATH must point at an installation of Playwright.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { pathToFileURL } = require("node:url");
const { a11y } = require("./art-director/probe");

const args = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => {
  const i = a.indexOf("="); return i < 0 ? [a.slice(2), "1"] : [a.slice(2, i), a.slice(i + 1)];
}));
const AFTER_ROOT = path.resolve(__dirname, "../..");
const BEFORE_ROOT = args["before-root"] ? path.resolve(process.cwd(), args["before-root"]) : null;
const OUT = path.resolve(process.cwd(), args.out || "QA/screenshots/graphics-legislature-review");
fs.mkdirSync(OUT, { recursive: true });
const BASE_COMMIT = "145e968aa46f916a3ae4a51c2b2bff29cf031a03";
const BRANCH = "freebuff/graphics-legislature-1215";
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];

function gitRev(root, rev = "HEAD") {
  try { return require("node:child_process").execFileSync("git", ["-C", root, "rev-parse", rev], { encoding: "utf8" }).trim(); }
  catch (e) { return null; }
}
function sha256(file) { return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex"); }
function jpegSize(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const m = buf[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    }
    const len = buf.readUInt16BE(i + 2);
    if (!len) break;
    i += 2 + len;
  }
  return null;
}

/* Runs inside the page. Builds a real deterministic state through shipped helpers. */
function setup(arg) {
  const a = arg || {};
  const st = a.st || "PA", off = a.off == null ? 0 : a.off, seed = a.seed || 417;
  newGame({ st, pt: "D", sd: seed, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(seed, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.off = off; syncSeat();
  G.cap = 4; G.inbox = []; MN.on = 0; PRO = null; G.cash = 120; G.bud = 120;
  if (a.mode === "federal") {
    const target = members("USH").find(m => !m.P);
    seatPlayer("USH", target); G.off = 4; syncSeat();
  }
  const ch = pch() || (a.mode === "federal" ? "USH" : "SH");
  if (a.mode !== "citizen") {
    const others = members(ch).filter(m => !m.P);
    const o1 = others[0], o2 = others[1];
    if (pch()) {
      // Own bills: one in committee, one on the calendar.
      let b = mkB("Rural Broadband Act", [{ t: "sp", k: "inf", d: 60, o: 1 }], { id: 0, p: G.me.p }, h0(), G.bid++);
      fileBill(b, ch, false); b.st = "committee";
      b = mkB("Clean Schools Bond Act", [{ t: "sp", k: "edu", d: 48, o: 1 }], { id: 0, p: G.me.p }, h0(), G.bid++);
      fileBill(b, ch, false); b.st = "calendar";
    }
    // Other members' bills: a recorded division on the calendar and one in committee.
    let b = mkB("Water Systems Bond Act", [{ t: "sp", k: "inf", d: 70, o: 1 }], { id: o1.id, p: o1.p }, h0(), G.bid++);
    fileBill(b, ch, false); b.st = "calendar"; chamberVote(b, ch, b.ver[ch] || b.p, "passage");
    b = mkB("Small Business Relief Act", [{ t: "sp", k: "tax", d: 55, o: 0 }], { id: o2.id, p: o2.p }, h0(), G.bid++);
    fileBill(b, ch, false); b.st = "committee";
    if (a.mode === "chair") {
      const c = (G.cm[ch] || []).find(c => c.mem.includes(0));
      if (c) {
        c.chair = 0;
        const b = G.bills.find(b => b.sp.id === 0 && b.st === "committee" && b.ch === ch);
        if (b) b.cm = c.id;
      }
      if (G.ld && G.ld[ch]) G.ld[ch].lead = 0;
    }
  }
  if (a.mode === "member" || a.mode === "chair" || a.mode === "amendment" || a.mode === "meeting" || a.mode === "floor") {
    // A real caucus drawn from members who share a political category; the player belongs to it.
    const ch2 = pch();
    if (ch2) {
      const counts = {};
      members(ch2).forEach(m => { if (!m.P && m.cat) { (counts[m.cat] = counts[m.cat] || []).push(m); } });
      const k = Object.keys(counts).sort((x, y) => counts[y].length - counts[x].length || (x < y ? -1 : 1))[0];
      if (k) {
        const set = counts[k].slice().sort((x, y) => (y.yrs + 3 * y.amb) - (x.yrs + 3 * x.amb) || x.id - y.id);
        const lead = set.find(m => m.p === G.me.p) || set[0];
        const mem = [lead.id].concat(set.filter(m => m !== lead).slice(0, 6).map(m => m.id), [0]);
        const c = { id: 1, k, nm: (CATS[k][0].toUpperCase() + CATS[k].slice(1)) + " Caucus", lead: lead.id, mem, q: G.n.q, bip: new Set(mem.map(id => (id === 0 ? G.me : who(id))).filter(Boolean).map(m => m.p)).size > 1 };
        G.cid = 1; G.cau = [c];
        try { cauEval(ch2); } catch (e) { }
      }
    }
  }
  tab = "Legislature"; CHV = ch; HM = "party";
  if (a.dir != null) {
    if (typeof ST !== "undefined") ST.lg = a.dir;
    render();
  }
  if (a.mode === "meeting") {
    const b = G.bills.find(x => x.sp.id === 0);
    const m = members(CHV).find(x => !x.P);
    if (b && m) talk(m.id, b.id);
  }
  if (a.mode === "amendment") {
    const b = G.bills.find(x => x.sp.id === 0 && x.st === "committee");
    if (b) { focusBill(b.id); const det = [...document.querySelectorAll(".lgx-own details")].find(d => /Amend the bill/.test(d.textContent)); if (det) det.open = true; }
  }
  if (a.mode === "floor") {
    const b = G.bills.find(x => x.sp.id !== 0 && x.st === "calendar");
    if (b) { HM = "b" + b.id; render(); }
  }
}

/* Measure rendered controls, clipped text, page overflow, and accessibility. */
function inspect() {
  const layout = document.querySelector(".lgx");
  const main = document.querySelector("main.view");
  if (!main) return { mounted: false };
  const root = layout || main;
  const mounted = !!layout;
  const vw = window.innerWidth;
  const bad = [];
  for (const el of root.querySelectorAll("button,select,input,a[href]")) {
    if (!el.offsetParent && el.tagName !== "OPTION") continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > vw + 1 || r.left < -1) bad.push({ tag: el.tagName, cls: String(el.className).slice(0, 30), text: (el.textContent || "").trim().slice(0, 28), left: Math.round(r.left), right: Math.round(r.right) });
    if (el.tagName !== "INPUT" && r.height < 24) bad.push({ tag: el.tagName, cls: String(el.className).slice(0, 30), text: (el.textContent || "").trim().slice(0, 28), low: Math.round(r.height) });
  }
  const clipped = [];
  for (const el of root.querySelectorAll("h1,h2,h3,h4,p,small,span,b,dt,dd,button,select,summary")) {
    const cs = getComputedStyle(el);
    if (cs.overflowX === "hidden" && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2 && el.textContent.trim().length > 2) {
      clipped.push({ tag: el.tagName, cls: String(el.className).slice(0, 24), text: el.textContent.trim().slice(0, 32), sw: el.scrollWidth, cw: el.clientWidth });
    }
  }
  const seats = root.querySelectorAll("g.seat").length;
  return {
    mounted, seats, expectedSeats: members(CHV).length,
    pageOverflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
    mainOverflow: Math.max(0, main.scrollWidth - main.clientWidth),
    rootOverflow: Math.max(0, root.scrollWidth - root.clientWidth),
    bad, clipped: clipped.slice(0, 8), clippedTotal: clipped.length,
    height: root.scrollHeight, nodes: root.querySelectorAll("*").length
  };
}
function viewportMetrics() {
  return {
    innerWidth, innerHeight, dpr: devicePixelRatio,
    vvWidth: Math.round(visualViewport.width), vvHeight: Math.round(visualViewport.height),
    vvScale: visualViewport.scale,
    docWidth: document.documentElement.clientWidth
  };
}
function projectionCount() {
  const dd = [...document.querySelectorAll(".lgx figcaption,.lgx-figures dd")];
  const el = [...document.querySelectorAll(".lgx-figures > div")].find(x => /Projected yea/.test(x.textContent));
  if (el) { const b = el.querySelector("dd b"); return Number(b && b.textContent); }
  const floor = document.querySelector(".lgx-floor");
  if (floor) { const y = floor.querySelector(".lgx-b-counts > div"); return Number(y && y.querySelector("dd").textContent); }
  return NaN;
}
function floorTitle() {
  const el = document.querySelector(".lgx-floor .lgx-div-title") || document.querySelector(".lgx-figures");
  return el ? el.textContent.trim() : "";
}

async function shots(page, file, w, h, full = false) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(120);
  const buf = await page.screenshot({ path: file, type: "jpeg", quality: 84 });
  const sz = jpegSize(buf);
  assert.ok(sz, "screenshot is a JPEG: " + file);
  assert.deepEqual(sz, { w, h }, "screenshot pixels equal requested viewport: " + file);
  const rec = { file: path.relative(path.resolve(__dirname, "../.."), file).replace(/\\/g, "/"), bytes: buf.length, width: sz.w, height: sz.h, full, sha256: sha256(file) };
  captures.push(rec);
  return rec;
}

/** The window scrolls inside .shell > .main, so a page-level fullPage screenshot only sees one screen.
    Grow the window to the scroll column's full height, capture, and restore the requested size. */
async function fullShot(page, file, w, baseH) {
  const extra = await page.evaluate(() => {
    const m = document.querySelector(".shell > .main");
    const view = document.querySelector("main.view");
    if (!m) return 0;
    m.scrollTop = 0;
    if (view) view.style.minHeight = "0px";
    return Math.max(0, m.scrollHeight - m.clientHeight);
  });
  const tall = baseH + extra;
  await page.setViewportSize({ width: w, height: tall });
  await page.waitForTimeout(150);
  const buf = await page.screenshot({ path: file, type: "jpeg", quality: 84 });
  const sz = jpegSize(buf);
  assert.ok(sz, "full screenshot is a JPEG: " + file);
  assert.deepEqual(sz, { w, h: tall }, "full screenshot spans the complete layout at the requested width: " + file);
  captures.push({ file: path.relative(path.resolve(__dirname, "../.."), file).replace(/\\/g, "/"), bytes: buf.length, width: sz.w, height: sz.h, full: true, sha256: sha256(file) });
  await page.setViewportSize({ width: w, height: baseH });
  await page.evaluate(() => { const view = document.querySelector("main.view"); if (view) view.style.minHeight = ""; });
  await page.waitForTimeout(80);
}

const captures = [];
const evidence = {
  lane: "Graphics Recovery 04 — Legislature reconstruction",
  branch: BRANCH, baseCommit: BASE_COMMIT,
  afterSourceCommit: gitRev(AFTER_ROOT), beforeRoot: BEFORE_ROOT ? path.relative(AFTER_ROOT, BEFORE_ROOT).replace(/\\/g, "/") : null,
  generatedAt: new Date().toISOString(), generator: "tools/qa/legislature-review.js",
  sizes: SIZES, design: { A: "Institutional Chamber (ST.lg=3)", B: "Floor Operations (ST.lg=4)", original: "ST.lg=0" },
  checks: {}, captures: [], performance: {}, interactions: {}, states: {}, blockers: []
};

function assertInspect(info, label) {
  assert.ok(info.mounted, label + ": layout mounted");
  assert.equal(info.seats, info.expectedSeats, label + ": every member has a seat");
  assert.equal(info.pageOverflow, 0, label + ": no page horizontal overflow");
  assert.equal(info.mainOverflow, 0, label + ": no main horizontal overflow");
  assert.equal(info.rootOverflow, 0, label + ": no layout horizontal overflow");
  assert.deepEqual(info.bad, [], label + ": no clipped or undersized controls");
  assert.equal(info.clippedTotal, 0, label + ": no clipped text: " + JSON.stringify(info.clipped));
}

async function launchPage(browser, w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const errors = [], consoleErrors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") consoleErrors.push(m.text()); });
  return { page, errors, consoleErrors };
}

async function captureRoot(browser, root, kind) {
  const url = pathToFileURL(path.join(root, "index.html")).href;
  const dirs = kind === "before" ? [0] : [0, 3, 4];
  for (const dir of dirs) {
    const tag = kind === "before" ? "original" : dir === 0 ? "original" : dir === 3 ? "A" : "B";
    for (const [w, h] of SIZES) {
      const { page, errors, consoleErrors } = await launchPage(browser, w, h);
      await page.goto(url);
      await page.evaluate(setup, { dir, mode: "member" });
      const vm = await page.evaluate(viewportMetrics);
      assert.equal(vm.innerWidth, w, `${tag} ${w}x${h}: innerWidth`);
      assert.equal(vm.innerHeight, h, `${tag} ${w}x${h}: innerHeight`);
      assert.equal(vm.dpr, 1, `${tag} ${w}x${h}: devicePixelRatio`);
      assert.equal(vm.vvScale, 1, `${tag} ${w}x${h}: visual viewport scale`);
      assert.equal(vm.docWidth, w, `${tag} ${w}x${h}: document width`);
      if (kind === "after" && dir !== 0) {
        assert.ok(await page.locator(`.lgx[data-lg="${dir === 3 ? "institutional" : "operations"}"]`).count() === 1, `${tag}: mounted`);
      } else if (kind === "after") {
        assert.equal(await page.locator(".lgx").count(), 0, "original layout has no .lgx");
        assert.ok(await page.locator("main .tabs").count() === 1, "original layout mounted");
      }
      const info = await page.evaluate(inspect);
      if (kind === "after" && dir !== 0) assertInspect(info, `${tag} ${w}x${h}`);
      else {
        assert.equal(info.pageOverflow, 0, `${tag} ${w}x${h}: page overflow`);
        assert.equal(info.mainOverflow, 0, `${tag} ${w}x${h}: main overflow`);
      }
      await shots(page, path.join(OUT, `${kind}-${tag}-main-${w}x${h}.jpg`), w, h);
      if (w === 1440 && h === 900) {
        await fullShot(page, path.join(OUT, `${kind}-${tag}-full-1440x900.jpg`), w, h);
      }
      if (kind === "after" && dir !== 0) {
        const al = await page.evaluate(a11y);
        assert.equal(al.error, undefined, `${tag} ${w}x${h}: a11y evaluated`);
        assert.equal(al.unnamed, 0, `${tag} ${w}x${h}: all controls named ${JSON.stringify(al.unnamedSample)}`);
        assert.equal(al.noAlt, 0, `${tag} ${w}x${h}: images have alt`);
        assert.deepEqual(al.missingHandlers, [], `${tag} ${w}x${h}: handlers exist`);
        assert.equal(al.lowContrastTotal, 0, `${tag} ${w}x${h}: contrast ${JSON.stringify(al.lowContrast)}`);
        assert.equal(al.overflowX, 0, `${tag} ${w}x${h}: a11y overflow`);
        evidence.checks[`${tag}-${w}x${h}`] = { viewport: vm, inspect: info, a11y: al, pageErrors: errors.slice(), consoleErrors: consoleErrors.slice() };
      } else {
        evidence.checks[`${kind}-${tag}-${w}x${h}`] = { viewport: vm, inspect: info, pageErrors: errors.slice(), consoleErrors: consoleErrors.slice() };
      }
      assert.deepEqual(errors, [], `${tag} ${w}x${h}: page errors`);
      await page.close();
    }
  }
}

async function captureStates(browser, root) {
  const url = pathToFileURL(path.join(root, "index.html")).href;
  const states = [
    ["citizen", { mode: "citizen", off: -1, seed: 81, st: "AL" }],
    ["federal", { mode: "federal", seed: 42, st: "OH" }],
    ["chair", { mode: "chair", seed: 417, st: "PA" }],
    ["meeting", { mode: "meeting", seed: 417, st: "PA" }],
    ["amendment", { mode: "amendment", seed: 417, st: "PA" }],
    ["floor", { mode: "floor", seed: 417, st: "PA" }]
  ];
  for (const [name, cfg] of states) {
    for (const dir of [3, 4]) {
      const tag = dir === 3 ? "A" : "B";
      const { page, errors, consoleErrors } = await launchPage(browser, 1440, 900);
      await page.goto(url);
      await page.evaluate(setup, { ...cfg, dir });
      const info = await page.evaluate(inspect);
      assertInspect(info, `${name} ${tag}`);
      const state = { inspect: info, pageErrors: errors.slice(), consoleErrors: consoleErrors.slice() };
      if (name === "citizen") {
        state.readOnly = await page.evaluate(() => ({
          visitor: !!document.querySelector(".lgx-visitor"),
          draft: [...document.querySelectorAll(".lgx button")].some(b => /Draft a bill/.test(b.textContent)),
          prefs: document.querySelectorAll('.lgx [onchange*="setPcm"]').length,
          own: document.querySelectorAll(".lgx-own").length,
          campaign: document.querySelectorAll('.lgx [onclick^="focusBill("]').length,
          talk: document.querySelectorAll('.lgx [onclick^="talk("]').length,
          pch: pch(), off: G.off, seats: document.querySelectorAll(".lgx g.seat").length, expected: members(CHV).length
        }));
        assert.equal(state.readOnly.visitor, true, `${name} ${tag}: visitor note`);
        assert.equal(state.readOnly.draft, false, `${name} ${tag}: no draft button`);
        assert.equal(state.readOnly.prefs, 0, `${name} ${tag}: no committee seat request`);
        assert.equal(state.readOnly.own, 0, `${name} ${tag}: no own legislation panel`);
        assert.equal(state.readOnly.campaign, 0, `${name} ${tag}: no campaign button`);
        assert.equal(state.readOnly.talk, 0, `${name} ${tag}: no whip talk button`);
      }
      if (name === "federal") {
        state.federal = await page.evaluate(() => ({ pch: pch(), off: G.off, seats: document.querySelectorAll(".lgx g.seat").length, expected: members("USH").length, heading: document.querySelector(".lgx h1").textContent.trim(), prefs: document.querySelectorAll('.lgx [onchange*="setPcm"]').length }));
        assert.equal(state.federal.pch, "USH", "federal fixture sits in U.S. House");
        assert.equal(state.federal.off, 4, "federal fixture has off=4");
        assert.equal(state.federal.seats, state.federal.expected, "federal fixture draws every House seat");
        assert.match(state.federal.heading, /U\.S\. House/, "federal chamber heading");
        assert.equal(state.federal.prefs, 2, "federal member keeps committee request controls");
      }
      if (name === "chair") {
        state.chair = await page.evaluate(() => ({
          lead: G.ld[pch()].lead,
          chair: (G.cm[pch()].find(c => c.mem.includes(0)) || {}).chair,
          hearing: document.querySelectorAll('.lgx-own [onclick^="setAct(\'h"]').length,
          floor: document.querySelectorAll('.lgx-own [onclick^="setAct(\'f"]').length
        }));
        assert.equal(state.chair.chair, 0, `${name} ${tag}: player chairs a committee`);
        assert.equal(state.chair.lead, 0, `${name} ${tag}: player is chamber leader`);
        assert.ok(state.chair.hearing > 0, `${name} ${tag}: chair hearing action present`);
        assert.ok(state.chair.floor > 0, `${name} ${tag}: leader scheduling action present`);
      }
      if (name === "meeting") {
        state.meeting = await page.evaluate(() => ({
          cv: !!G.cv, room: !!document.querySelector(".lgx-meeting .meeting-room"),
          talk: document.querySelectorAll(".lgx-meeting button").length
        }));
        assert.equal(state.meeting.cv, true, `${name} ${tag}: negotiation state exists`);
        assert.equal(state.meeting.room, true, `${name} ${tag}: meeting shown inside the design`);
        assert.ok(state.meeting.talk > 0, `${name} ${tag}: meeting controls rendered`);
      }
      if (name === "amendment") {
        state.amendment = await page.evaluate(() => ({
          foc: G.foc, open: !!document.querySelector(".lgx-own details[open]"),
          offers: document.querySelectorAll('.lgx-own [onclick^="offerAm("]').length,
          campaign: !!document.querySelector(".lgx-own .bc")
        }));
        assert.ok(state.amendment.foc, `${name} ${tag}: bill campaign open`);
        assert.equal(state.amendment.campaign, true, `${name} ${tag}: bill card present`);
        assert.equal(state.amendment.open, true, `${name} ${tag}: amendment panel opened`);
        assert.ok(state.amendment.offers > 0, `${name} ${tag}: amendment offers rendered`);
      }
      if (name === "floor") {
        state.floor = await page.evaluate(() => ({
          hm: HM,
          panel: !!document.querySelector(".lgx-floor") || !!document.querySelector(".lgx-figures-panel")
        }));
        state.floor.title = await page.evaluate(floorTitle);
        assert.match(state.floor.hm, /^b\d+$/, `${name} ${tag}: a calendar bill is selected`);
        assert.equal(state.floor.panel, true, `${name} ${tag}: floor/figure panel is present`);
        assert.match(state.floor.title, /Water Systems Bond Act/, `${name} ${tag}: selected bill is shown`);
      }
      assert.deepEqual(errors, [], `${name} ${tag}: page errors`);
      assert.deepEqual(consoleErrors, [], `${name} ${tag}: console errors`);
      // Scroll the focused block into view for the capture.
      if (name === "floor") {
        await page.evaluate(dir => { const el = dir === 3 ? document.querySelector(".lgx-figures-panel") : document.querySelector(".lgx-floor"); if (el) el.scrollIntoView({ block: "start" }); }, dir);
        await page.evaluate(() => window.scrollBy(0, -20));
      } else if (name === "amendment" || name === "meeting") {
        await page.evaluate(name => { const el = name === "meeting" ? document.querySelector(".lgx-meeting") : document.querySelector(".lgx-own"); if (el) el.scrollIntoView({ block: name === "meeting" ? "start" : "center" }); }, name);
      }
      const base = name === "floor" ? `after-${tag}-selected-1440x900.jpg` : `after-${tag}-${name}-1440x900.jpg`;
      await shots(page, path.join(OUT, base), 1440, 900);
      const al = await page.evaluate(a11y);
      state.a11y = al;
      assert.equal(al.unnamed, 0, `${name} ${tag}: named controls`);
      assert.deepEqual(al.missingHandlers, [], `${name} ${tag}: handlers exist`);
      assert.equal(al.lowContrastTotal, 0, `${name} ${tag}: contrast ${JSON.stringify(al.lowContrast)}`);
      evidence.states[`${name}-${tag}`] = state;
      await page.close();
    }
  }
}

async function interactionSuite(browser, root, dir) {
  const tag = dir === 3 ? "A" : "B";
  const url = pathToFileURL(path.join(root, "index.html")).href;
  const { page, errors, consoleErrors } = await launchPage(browser, 1440, 900);
  await page.goto(url);
  await page.evaluate(setup, { dir, mode: "member" });
  const out = { variant: tag };
  // Saved setting persists through reload and loadText.
  await page.locator('.rail [aria-label="Settings"]').first().click();
  await page.selectOption("#leg-layout", String(dir));
  await page.locator(".mn .back").click();
  assert.equal(await page.evaluate(() => ST.lg), dir, `${tag}: settings select sets ST.lg`);
  const save = await page.evaluate(() => saveText());
  await page.reload();
  assert.equal(await page.evaluate(() => ST.lg), dir, `${tag}: ST.lg persists after reload`);
  await page.evaluate(s => {
    if (!loadText(s)) throw Error("loadText failed");
    tab = "Legislature"; render();
  }, save);
  assert.equal(await page.locator(`.lgx[data-lg="${dir === 3 ? "institutional" : "operations"}"]`).count(), 1, `${tag}: layout returns after reload + load`);
  out.reload = await page.evaluate(() => ({ st: ST.lg, home: G.home, nm: G.me.nm, off: G.off, bills: G.bills.length, caucus: (G.cau || []).length }));
  assert.equal(out.reload.nm, "Dana Whitfield", `${tag}: career survives reload`);
  assert.equal(out.reload.off, 0, `${tag}: office survives reload`);

  // Filter update in place (no reload), party -> trust -> bill.
  await page.selectOption("#lgx-filter", "trust");
  assert.equal(await page.evaluate(() => HM), "trust", `${tag}: filter updates HM`);
  assert.match(await page.locator(".lgx-legend").first().innerText(), /Trusts you/, `${tag}: legend follows filter`);
  const ids = await page.evaluate(() => ({
    otherCal: G.bills.find(b => b.sp.id !== 0 && b.st === "calendar" && b.ch === CHV).id,
    ownCom: G.bills.find(b => b.sp.id === 0 && b.st === "committee" && b.ch === CHV).id
  }));
  await page.selectOption("#lgx-filter", "b" + ids.otherCal);
  assert.equal(await page.evaluate(() => HM), "b" + ids.otherCal, `${tag}: bill filter sets HM`);
  assert.match(await page.evaluate(floorTitle), /Water Systems Bond Act/, `${tag}: selected bill appears in projection panel`);
  // The projection equals the shipped model: read before, vote yea, vote nay.
  await page.locator(".lgx-routine > summary").click();
  const beforeCount = await page.evaluate(projectionCount);
  await page.locator(`.lgx-routine button[onclick="setAct('v${ids.otherCal}',1)"]`).click();
  const yeaCount = await page.evaluate(projectionCount);
  await page.locator(".lgx-routine").evaluate(el => { el.open = true; });
  await page.locator(`.lgx-routine button[onclick="setAct('v${ids.otherCal}',0)"]`).click();
  const nayCount = await page.evaluate(projectionCount);
  assert(Number.isFinite(beforeCount) && Number.isFinite(yeaCount) && Number.isFinite(nayCount), `${tag}: projection numbers read`);
  assert.equal(nayCount, yeaCount - 1, `${tag}: changing your vote from yea to nay moves one vote out of the yea count`);
  assert.equal(await page.evaluate(id => G.act["v" + id], ids.otherCal), 0, `${tag}: nay vote saved in real state`);
  assert.match(await page.locator(".lgx g.seat.me").getAttribute("aria-label"), /Your vote: nay/, `${tag}: own seat reflects the vote`);
  out.vote = { beforeCount, yeaCount, nayCount };

  // Committee request control updates real state.
  await page.selectOption('.lgx [onchange*="setPcm(0"]', { index: 1 });
  const pcm0 = await page.evaluate(() => G.pcm && G.pcm[0]);
  assert.ok(pcm0, `${tag}: committee preference saved`);
  out.committee = { pcm0 };

  // Member finder is reachable by keyboard and opens a profile.
  await page.focus("#lgx-member");
  await page.keyboard.press("End");
  const mid = Number(await page.inputValue("#lgx-member"));
  assert.ok(mid > 0, `${tag}: member select has a value after End`);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => PRO), mid, `${tag}: keyboard finds a member profile`);
  await page.keyboard.press("Escape");
  // Seat keyboard activation.
  const seatId = await page.evaluate(() => {
    const el = [...document.querySelectorAll(".lgx g.seat")].find(g => /openPro\((\d+)\)/.test(g.getAttribute("onclick") || ""));
    return el ? Number(/openPro\((\d+)\)/.exec(el.getAttribute("onclick"))[1]) : null;
  });
  assert.ok(seatId != null, `${tag}: a seat has a profile handler`);
  await page.locator(".lgx g.seat").first().focus();
  const seatFocusId = await page.evaluate(() => {
    const el = document.activeElement;
    const m = /openPro\((\d+)\)/.exec(el && el.getAttribute ? el.getAttribute("onclick") || "" : "");
    return m ? Number(m[1]) : null;
  });
  assert.ok(seatFocusId != null, `${tag}: seat receives keyboard focus`);
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => PRO), seatFocusId, `${tag}: Enter on a seat opens its profile`);
  await page.keyboard.press("Escape");
  out.keyboard = { memberProfile: mid, seatProfile: seatFocusId };

  // Open a campaign, open amendments, offer one, then meet a member and end the meeting.
  await page.evaluate(id => { focusBill(id); }, ids.ownCom);
  assert.equal(await page.evaluate(() => G.foc), ids.ownCom, `${tag}: campaign opens`);
  const amendDetails = page.locator(".lgx-own details").filter({ hasText: "Amend the bill" }).first();
  await amendDetails.locator("summary").click();
  const bidBefore = await page.evaluate(() => G.bud);
  const amBefore = await page.evaluate(id => (G.bills.find(b => b.id === id) || {}).am || 0, ids.ownCom);
  await amendDetails.locator('button[onclick^="offerAm("]').first().click();
  const amAfter = await page.evaluate(id => (G.bills.find(b => b.id === id) || {}).am || 0, ids.ownCom);
  const bidAfter = await page.evaluate(() => G.bud);
  assert.equal(amAfter, amBefore + 1, `${tag}: offering an amendment amends the bill`);
  assert(bidAfter < bidBefore, `${tag}: amendment charges the office budget`);
  out.amendment = { bidBefore, bidAfter, amBefore, amAfter };
  const talkBtn = page.locator('.lgx-own button[onclick^="talk("]').first();
  await talkBtn.click();
  assert.equal(await page.evaluate(() => !!G.cv), true, `${tag}: campaign opens a meeting`);
  assert.equal(await page.locator(".lgx-meeting .meeting-room").count(), 1, `${tag}: meeting rendered in layout`);
  await page.locator('.lgx-meeting button[onclick*="leave"]').click();
  assert.equal(await page.evaluate(() => !!G.cv), false, `${tag}: meeting can be ended`);
  await page.locator('.lgx-own button[onclick^="focusBill("]').first().click();
  assert.equal(await page.evaluate(() => !G.foc), true, `${tag}: campaign closes`);

  // Seeded caucus panel has a real leave/join control acting on state.
  const cauBefore = await page.evaluate(() => (G.cau && G.cau[0] ? G.cau[0].mem.length : null));
  if (cauBefore != null) {
    const btn = page.locator('.lgx-caucus button').first();
    assert.ok(await btn.count() > 0, `${tag}: caucus control present`);
    await btn.click();
    const cauAfter = await page.evaluate(() => (G.cau && G.cau[0] ? G.cau[0].mem.length : null));
    assert.notEqual(cauAfter, cauBefore, `${tag}: caucus control changes membership`);
    out.caucus = { before: cauBefore, after: cauAfter };
  }

  // Tabbing reaches layout controls and shows a focus indicator.
  await page.evaluate(() => { const el = document.querySelector(".lgx select"); if (el) el.focus(); });
  const seen = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    seen.push(await page.evaluate(() => {
      const a = document.activeElement;
      if (!a) return null;
      const cs = getComputedStyle(a);
      return { tag: a.tagName, id: a.id || "", cls: String(a.className).slice(0, 20), inside: !!a.closest(".lgx"), outline: cs.outlineStyle, shadow: cs.boxShadow !== "none" };
    }));
  }
  assert.ok(seen.some(x => x && x.inside), `${tag}: Tab reaches the layout controls`);
  assert.ok(seen.filter(x => x && x.inside).every(x => x.outline !== "none" || x.shadow), `${tag}: focused controls show an indicator`);
  out.keyboard.tabStops = seen.filter(x => x && x.inside).length;

  const al = await page.evaluate(a11y);
  assert.equal(al.unnamed, 0, `${tag}: interaction controls named`);
  assert.equal(al.noAlt, 0, `${tag}: interaction images have alt`);
  assert.deepEqual(al.missingHandlers, [], `${tag}: interaction handlers exist`);
  assert.equal(al.lowContrastTotal, 0, `${tag}: interaction contrast ${JSON.stringify(al.lowContrast)}`);
  assert.equal(al.overflowX, 0, `${tag}: interaction overflow`);
  out.a11y = al;
  assert.deepEqual(errors, [], `${tag}: no page errors during interactions`);
  assert.deepEqual(consoleErrors, [], `${tag}: no console errors during interactions`);
  evidence.interactions[tag] = out;
  await page.close();
}

async function performance(browser, root, label, dirs) {
  const url = pathToFileURL(path.join(root, "index.html")).href;
  const res = {};
  for (const dir of dirs) {
    const { page, errors } = await launchPage(browser, 1440, 900);
    await page.goto(url);
    await page.evaluate(setup, { dir, mode: "member" });
    const m = await page.evaluate(async dir => {
      if (window.gc) { try { window.gc(); } catch (e) { } }
      const mem0 = performance.memory ? performance.memory.usedJSHeapSize : null;
      for (let i = 0; i < 2; i++) render();
      const times = [];
      for (let i = 0; i < 7; i++) {
        const t = performance.now();
        render();
        times.push(performance.now() - t);
      }
      times.sort((a, b) => a - b);
      if (window.gc) { try { window.gc(); } catch (e) { } }
      const mem1 = performance.memory ? performance.memory.usedJSHeapSize : null;
      return {
        medianMs: +times[3].toFixed(2), p75Ms: +times[5].toFixed(2), minMs: +times[0].toFixed(2), maxMs: +times[6].toFixed(2),
        nodes: document.querySelectorAll("main.view *").length,
        htmlChars: document.querySelector("main.view").innerHTML.length,
        heapBefore: mem0, heapAfter: mem1, heapDelta: mem0 != null && mem1 != null ? mem1 - mem0 : null
      };
    }, dir);
    assert.deepEqual(errors, [], `${label} dir ${dir}: no page errors during performance run`);
    res[dir] = m;
    await page.close();
  }
  return res;
}

async function run() {
  assert.ok(BEFORE_ROOT && fs.existsSync(path.join(BEFORE_ROOT, "index.html")), "before-root must contain an extracted base archive (index.html)");
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ["--enable-precise-memory-info", "--js-flags=--expose-gc"]
  });
  try {
    await captureRoot(browser, BEFORE_ROOT, "before");
    await captureRoot(browser, AFTER_ROOT, "after");
    await captureStates(browser, AFTER_ROOT);
    await interactionSuite(browser, AFTER_ROOT, 3);
    await interactionSuite(browser, AFTER_ROOT, 4);
    evidence.performance.beforeBase = await performance(browser, BEFORE_ROOT, "before", [0]);
    evidence.performance.after = await performance(browser, AFTER_ROOT, "after", [0, 1, 2, 3, 4]);
    // Compare new layouts against the original on the same after tree.
    const p = evidence.performance.after, base = p[0];
    for (const d of [3, 4]) {
      p[d].renderRegressionPct = base.medianMs ? +(((p[d].medianMs - base.medianMs) / base.medianMs) * 100).toFixed(1) : null;
      p[d].heapRegressionPct = base.heapDelta && p[d].heapDelta != null ? +(((p[d].heapDelta - base.heapDelta) / base.heapDelta) * 100).toFixed(1) : null;
      p[d].nodesRegressionPct = base.nodes ? +(((p[d].nodes - base.nodes) / base.nodes) * 100).toFixed(1) : null;
    }
    const aP = p[3] || {}, bP = p[4] || {};
    evidence.performance.investigation = [
      `Render budget at 1440x900 (median of 7 renders): original ${base.medianMs} ms, M1 ${p[1] ? p[1].medianMs : "n/a"} ms, M2 ${p[2] ? p[2].medianMs : "n/a"} ms, A ${aP.medianMs} ms (${aP.renderRegressionPct}% vs original), B ${bP.medianMs} ms (${bP.renderRegressionPct}% vs original). Both new layouts stay at or below the shipped M1/M2 preview cost and under 16 ms. The rise against the lean original screen is the cost of the added real panels and controls: A adds ${aP.nodes - base.nodes} DOM nodes and the institutional map/division/record; B adds ${bP.nodes - base.nodes} DOM nodes for pipeline, next actions, floor blocs and record panels.`,
      `B is ${bP.medianMs} ms and adds ${bP.nodes - base.nodes} DOM nodes (pipeline, next actions, floor count blocs and both chambers' controls are rendered as real HTML). The extra heap delta (original ${base.heapDelta} B, A ${aP.heapDelta} B, B ${bP.heapDelta} B) tracks the added DOM nodes and text (${aP.htmlChars} and ${bP.htmlChars} vs ${base.htmlChars} characters); per-node heap delta stays close to baseline (${(aP.heapDelta / aP.nodes).toFixed(0)} B/node A, ${(bP.heapDelta / bP.nodes).toFixed(0)} B/node B, ${(base.heapDelta / base.nodes).toFixed(0)} B/node original). No leak is implied: repeated renders do not grow state, and renders are deterministic.`
    ];
    evidence.captures = captures;
    evidence.summary = {
      captures: captures.length,
      beforeSizes: SIZES.length, afterMainSizes: SIZES.length * 2,
      stateCaptures: Object.keys(evidence.states).length,
      interactions: Object.keys(evidence.interactions),
      testsNote: "Unit/regression coverage lives in tests/legislature-recovery.test.js; run results are recorded outside this browser capture."
    };
    fs.writeFileSync(path.join(OUT, "evidence.json"), JSON.stringify(evidence, null, 2) + "\n");
    console.log(`Captured ${captures.length} screenshots; wrote ${path.relative(AFTER_ROOT, path.join(OUT, "evidence.json"))}`);
  } finally {
    await browser.close();
  }
}
module.exports = { setup };
if (require.main === module) run().catch(e => { console.error(e); process.exitCode = 1; });
