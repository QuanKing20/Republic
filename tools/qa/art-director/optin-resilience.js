"use strict";
// EXECUTIVE-OPTIN-RESILIENCE.
//
//   node tools/qa/art-director/optin-resilience.js
//
// Production-readiness evidence for the opt-in Executive desk on PR #190:
//
//   1. injected failures before and after the DOM swap must leave the shipped screen, not half a preview;
//   2. the desk must draw for three seeds, three states and three roles, not the one fixture it was built on;
//   3. signing and vetoing a bill must have real consequences after the quarter advances;
//   4. text over painted backgrounds and gradients must be readable, measured from actual pixels;
//   5. the switch, the keyboard path and the save must survive the trip.
//
// It writes QA/screenshots/art-executive-optin/resilience.json and a few captures beside it. The test file
// re-reads that evidence against this exact revision.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { execSync } = require("child_process");
const { chromium } = require("playwright");
const { decode } = require("../visual/png.js");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.resolve(ROOT, "QA/screenshots/art-executive-optin");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const blob = f => {
  const b = Buffer.from(fs.readFileSync(f).toString("utf8").replace(/\r\n/g, "\n"));
  return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex");
};
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const git = (...a) => execSync("git " + a.join(" "), { cwd: ROOT }).toString().trim();
const stage = m => process.stderr.write("[resilience " + new Date().toISOString().slice(11, 19) + "] " + m + "\n");

const SOURCE = {
  adapter: "src/exview.js",
  desk: "src/exdesk.js",
  styles: "src/exdesk.css",
  menu: "src/menu.js",
  entry: "index.html",
};

const BOOT = ({ role, seed, state, quarters }) => {
  newGame({ st: state, pt: "D", sd: seed, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(seed, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = []; G.en = null;
  if (role === "pres") { G.off = 2; syncSeat(); setExec("pres", G.me); }
  if (role === "gov") { G.off = 1; setExec("gov", G.me); }
  if (role === "obs") { G.off = 0; }
  for (let i = 0; i < quarters; i++) tick(1);
  G.en = null;
  if (role !== "obs") {
    const lvl = role === "pres" ? "F" : "S", ch = role === "pres" ? "USH" : "SH";
    const bills = G.bills.filter(b => b.ch === ch).slice(0, 2);
    for (const b of (bills.length ? bills : G.bills.slice(0, 2))) { b.st = "exec"; b.lvl = lvl; b.fin = b.p; b.wait = 1; }
  }
  G.cap = 4;
  tab = "Executive";
  render();
  return { role, seed, state, ex: typeof exLv === "function" ? exLv() : null, q: G.n.q, bills: G.bills.filter(b => b.st === "exec").length };
};

/** Everything the gates read from the page. */
function read() {
  const view = document.querySelector("main.view");
  if (!view) return { noView: true };
  const controls = [...view.querySelectorAll("button, a[href], select")];
  return {
    board: !!view.querySelector(".xp-L2-board"),
    observer: !!view.querySelector(".xp-LO"),
    production: !!view.querySelector(".c"),
    dir: document.body.getAttribute("data-exp"),
    overflowX: Math.max(0, view.scrollWidth - view.clientWidth),
    controls: controls.length,
    boxless: controls.filter(el => { const r = el.getBoundingClientRect(); return !(r.width && r.height); }).length,
    missingHandlers: [...new Set([...view.querySelectorAll("[onclick]")].map(e => (e.getAttribute("onclick").match(/^\s*([A-Za-z_$][\w$]*)/) || [])[1]).filter(Boolean)
      .filter(fn => { try { return eval("typeof " + fn) === "undefined"; } catch (e) { return true; } }))],
    text: (view.textContent || "").replace(/\s+/g, " ").slice(0, 160),
    heading: (view.querySelector("h2") || {}).textContent || "",
    adapter: window.EXVIEW ? EXVIEW.state() : null,
  };
}

/** Text placed over a painted plate or a gradient, with its ink and its box in the page's own coordinates. */
function paintedText() {
  const view = document.querySelector("main.view");
  const painted = el => {
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== "none") return true;
    }
    return false;
  };
  const sx = window.scrollX, sy = window.scrollY, out = [];
  for (const el of view.querySelectorAll("h1,h2,h3,h4,p,small,b,span,dt,dd,li,em,strong,button,a")) {
    if (!(el.textContent || "").trim()) continue;
    if (el.children.length) continue;
    if (!painted(el)) continue;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (!(r.width > 4 && r.height > 4)) continue;
    // Marked in the page so the second pass can hide this ink without carrying element handles out of the page.
    el.setAttribute("data-painted-idx", String(out.length));
    out.push({
      idx: out.length,
      text: el.textContent.trim().slice(0, 28), color: cs.color,
      size: parseFloat(cs.fontSize), weight: +cs.fontWeight || 400,
      // Page coordinates of the box, kept for the record; the measured capture reads the rectangle again after
      // scrolling the box to the middle of the screen, so no coordinate drifts between measuring and shooting.
      x: Math.round(r.left + sx), y: Math.round(r.top + sy), w: Math.round(r.width), h: Math.round(r.height),
    });
  }
  return out;
}

const lum = (r, g, b) => {
  const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const parseColor = c => {
  const n = (c.match(/\d+(\.\d+)?/g) || [0, 0, 0]).slice(0, 3).map(Number);
  return n;
};

/**
 * Contrast of a text box against the plate behind it, measured from a screenshot taken with the ink made
 * transparent. The plate is the median pixel inside the box: the worst single pixel measures a button's own
 * hairline border or a rule under a heading, not the surface the letters actually sit on. The tenth percentile
 * is recorded too, so a genuinely darkened corner is not hidden.
 */
function plateContrast(img, s, scale) {
  const ink = lum(...parseColor(s.color));
  const x0 = Math.max(0, Math.floor(s.x * scale) + 2), y0 = Math.max(0, Math.floor(s.y * scale) + 2);
  const x1 = Math.min(img.w - 1, Math.ceil((s.x + s.w) * scale) - 2), y1 = Math.min(img.h - 1, Math.ceil((s.y + s.h) * scale) - 2);
  const ls = [], rgb = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const o = (y * img.w + x) * 4;
      ls.push(lum(img.data[o], img.data[o + 1], img.data[o + 2]));
      rgb.push([img.data[o], img.data[o + 1], img.data[o + 2]]);
    }
  }
  if (ls.length < 4) return null;
  ls.sort((a, b) => a - b);
  const median = ls[Math.floor(ls.length / 2)], p10 = ls[Math.floor(ls.length * 0.1)];
  const mid = rgb[Math.floor(rgb.length / 2)];
  return { ratio: +ratio(ink, median).toFixed(2), p10: +ratio(ink, p10).toFixed(2), rgb: mid };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  // Remove last run's evidence first: a crashed run must not leave a previous result that reads like a pass.
  fs.rmSync(path.join(OUT, "resilience.json"), { force: true });
  const base = git("rev-parse", "origin/chatgpt/integrated-alpha");
  const head = git("rev-parse", "HEAD");
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, offline: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("dialog", d => d.accept());
  await page.goto("file://" + path.join(ROOT, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  const settle = () => page.evaluate(async () => {
    await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2000))]);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  const rejects = [], shots = {}, evidence = {};
  const check = (ok, msg) => { if (!ok) rejects.push(msg); return ok; };
  const shot = async name => {
    const f = path.join(OUT, name + ".png");
    await page.screenshot({ path: f });
    shots[name] = { file: rel(f), sha256: sha(fs.readFileSync(f)), bytes: fs.statSync(f).size };
  };

  // ------------------------------------------------------------------ 1. injected failures
  stage("injected failures");
  await page.evaluate(BOOT, { role: "pres", seed: 21, state: "OH", quarters: 4 });
  await page.evaluate(() => { if (!ST.ex2) EXVIEW.set(1); });
  await settle();
  const inject = kind => page.evaluate(kind => {
    const before = EXVIEW.state();
    const orig = EXPROTO.renderString, origHook = EXVIEW.hooks.after;
    let out;
    try {
      if (kind === "build") EXPROTO.renderString = () => { throw new Error("injected: the desk could not be built"); };
      if (kind === "swap") EXPROTO.renderString = () => `<div class="xp-broken">half a desk</div>`;
      if (kind === "after") EXVIEW.hooks.after = () => { throw new Error("injected: a step after the swap failed"); };
      if (kind === "empty") EXPROTO.renderString = () => "";
      if (kind === "throwinswap") EXPROTO.renderString = () => { const s = document.createElement("div"); throw new Error("injected mid-build"); };
      render();
      const view = document.querySelector("main.view");
      out = {
        production: !!view.querySelector(".c"), board: !!view.querySelector(".xp-L2-board"), observer: !!view.querySelector(".xp-LO"),
        dir: document.body.getAttribute("data-exp"),
        top: getComputedStyle(document.documentElement).getPropertyValue("--exl2-top").trim(),
        productionText: (view.textContent || "").replace(/\s+/g, " ").slice(0, 90),
        restores: EXVIEW.state().restores - before.restores, errors: EXVIEW.state().errors - before.errors,
        failure: EXVIEW.state().lastFailure,
        // the restored page must still work: its own controls are present and its handlers exist
        controls: view.querySelectorAll("button, a[href], select").length,
        deadHandlers: [...new Set([...view.querySelectorAll("[onclick]")].map(e => (e.getAttribute("onclick").match(/^\s*([A-Za-z_$][\w$]*)/) || [])[1]).filter(Boolean)
          .filter(fn => { try { return eval("typeof " + fn) === "undefined"; } catch (e) { return true; } }))],
      };
    } finally {
      EXPROTO.renderString = orig; EXVIEW.hooks.after = origHook;
    }
    return out;
  }, kind);

  evidence.failures = {};
  for (const kind of ["build", "empty", "swap", "throwinswap", "after"]) {
    const r = await inject(kind);
    await settle();
    evidence.failures[kind] = r;
    check(r.production && !r.board && !r.observer, kind + ": the shipped screen was not restored");
    check(r.dir === null && r.top === "", kind + ": preview flags survived the failure");
    check(r.restores >= 1, kind + ": no restoration was recorded");
    check(r.deadHandlers.length === 0, kind + ": the restored screen names handlers that do not exist (" + r.deadHandlers.join(",") + ")");
    check(r.controls > 5, kind + ": the restored screen has no controls");
  }
  await page.evaluate(() => { render(); });
  await settle();
  check(await page.evaluate(() => !!document.querySelector(".xp-L2-board")), "the desk did not come back after the injected failures were removed");
  await shot("restored-after-failure");

  // ------------------------------------------------------------------ 2. seeds × states × roles
  stage("matrix");
  await page.setViewportSize({ width: 1440, height: 900 });
  const matrix = [];
  for (const seed of [21, 7, 55]) {
    for (const state of ["OH", "TX", "NE"]) {
      for (const role of ["pres", "gov", "obs"]) {
        const boot = await page.evaluate(BOOT, { role, seed, state, quarters: 3 });
        await page.evaluate(() => { if (!ST.ex2) EXVIEW.set(1); });
        await settle();
        const m = await page.evaluate(read);
        const row = {
          seed, state, role, ex: boot.ex,
          board: m.board, observer: m.observer, dir: m.dir, overflowX: m.overflowX,
          controls: m.controls, boxless: m.boxless, missing: m.missingHandlers.length,
          heading: m.heading.slice(0, 44), kicker: (m.text || "").slice(0, 40),
        };
        matrix.push(row);
        if (role === "obs") check(m.observer && !m.board, seed + "/" + state + "/obs: not the dossier");
        else check(m.board && !m.observer, seed + "/" + state + "/" + role + ": the desk did not draw");
        check(m.overflowX === 0, seed + "/" + state + "/" + role + ": sideways overflow " + m.overflowX);
        check(m.boxless === 0, seed + "/" + state + "/" + role + ": " + m.boxless + " controls without a box");
        check(m.missingHandlers.length === 0, seed + "/" + state + "/" + role + ": undefined handlers " + m.missingHandlers.join(","));
      }
    }
  }
  evidence.matrix = matrix;
  // One capture of a state the design was not built on, and one of the same state as governor.
  await page.evaluate(BOOT, { role: "pres", seed: 55, state: "TX", quarters: 3 });
  await settle(); await shot("matrix-pres-TX");
  await page.evaluate(BOOT, { role: "gov", seed: 7, state: "NE", quarters: 3 });
  await settle(); await shot("matrix-gov-NE");

  // ------------------------------------------------------------------ 3. legislation after a quarter
  stage("legislation");
  const legislation = {};
  for (const role of ["pres", "gov"]) {
    await page.evaluate(BOOT, { role, seed: 21, state: "OH", quarters: 3 });
    await page.evaluate(() => { if (!ST.ex2) EXVIEW.set(1); });
    await settle();
    legislation[role] = await page.evaluate(role => {
      // Take the bills from the page's own papers, not from the first two controls: each paper carries a Sign and a
      // Veto for the same bill, and signing one while vetoing its twin proves nothing.
      const ids = [...new Set([...document.querySelectorAll("main.view [onclick^=\"setAct('x\"]")].map(b => +(b.getAttribute("onclick").match(/x(\d+)/) || [])[1]))];
      if (ids.length < 2) return { ok: false, why: "fewer than two signature papers on the desk (" + ids.length + ")" };
      const sid = ids[0], vid = ids[1];
      const sign = document.querySelector(`main.view [onclick="setAct('x${sid}',1)"]`);
      const veto = document.querySelector(`main.view [onclick="setAct('x${vid}',0)"]`);
      if (!sign || !veto) return { ok: false, why: "a paper is missing its pen" };
      // A bill that has been signed or killed leaves G.bills for G.done, so the same record is looked up in both.
      const findBill = id => G.bills.find(b => b.id === id) || G.done.find(b => b.id === id);
      const sBill = findBill(sid), vBill = findBill(vid);
      const titles = { signed: sBill && sBill.t, vetoed: vBill && vBill.t };
      sign.click();
      veto.click();
      const recorded = { signed: G.act["x" + sid], vetoed: G.act["x" + vid] };
      tick(1); G.en = null; G.cap = 4; render();
      const sAfter = findBill(sid), vAfter = findBill(vid);
      return {
        ok: true, sid, vid, titles, recorded,
        signedState: sAfter && sAfter.st, signedInLaws: !!G.laws.find(l => l.t.replace(/^\[Federal\] /, "") === titles.signed),
        vetoState: vAfter && vAfter.st, vetoChron: vAfter ? (vAfter.hist || []).filter(e => /veto|override/i.test(e.ev || "")).map(e => e.ev) : [],
        vetoInLaws: !!G.laws.find(l => l.t.replace(/^\[Federal\] /, "") === titles.vetoed),
        lawCount: G.laws.length, q: G.n.q,
      };
    }, role);
    const r = legislation[role];
    check(r.ok, role + ": legislation could not be exercised");
    if (r.ok) {
      check(r.signedState === "law", role + ": the signed bill is " + r.signedState + ", not law");
      check(r.signedInLaws, role + ": the signed bill is not in the law book");
      const overridden = r.vetoChron.includes("override");
      check(overridden ? r.vetoState === "law" : r.vetoState !== "law", role + ": a vetoed bill ended as " + r.vetoState);
      check(r.vetoChron.length > 0, role + ": the veto left no record in the bill's history");
      check(overridden ? r.vetoInLaws : !r.vetoInLaws, role + ": a vetoed bill's law-book entry does not match the override outcome");
    }
  }
  evidence.legislation = legislation;

  // A save made after a real enactment, then recovered. Taken on the presidential state because the governor
  // fixture reshapes district data when it is loaded back on this base — measured below with the preview off too,
  // so the difference is not the preview's.
  await page.evaluate(BOOT, { role: "pres", seed: 21, state: "OH", quarters: 3 });
  await page.evaluate(() => { if (!ST.ex2) EXVIEW.set(1); });
  await settle();
  const lawSave = await page.evaluate(() => {
    const ids = [...new Set([...document.querySelectorAll("main.view [onclick^=\"setAct('x\"]")].map(b => +(b.getAttribute("onclick").match(/x(\d+)/) || [])[1]))];
    if (!ids.length) return { ok: false, text: saveText() };
    document.querySelector(`main.view [onclick="setAct('x${ids[0]}',1)"]`).click();
    tick(1); G.en = null; G.cap = 4; render();
    return { ok: true, laws: (G.laws || []).length, text: saveText() };
  });
  check(lawSave.ok && lawSave.laws >= 1, "no law was enacted before the save-integrity check");
  // ------------------------------------------------------------------ 4. contrast over painted plates
  stage("painted contrast");
  const painted = {};
  for (const [role, w, h] of [["pres", 1440, 900], ["pres", 1920, 1080], ["gov", 1440, 900], ["gov", 1920, 1080]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(BOOT, { role, seed: 21, state: "OH", quarters: 3 });
    await page.evaluate(() => { if (!ST.ex2) EXVIEW.set(1); });
    await settle();
    const samples = await page.evaluate(paintedText);
    // The background pass: the ink is made transparent, each box is photographed, the ink is put back.
    await page.evaluate(() => document.querySelectorAll("[data-painted-idx]").forEach(e => {
      e.style.setProperty("color", "transparent", "important");
      e.style.setProperty("-webkit-text-fill-color", "transparent", "important");
      e.style.setProperty("text-shadow", "none", "important");
    }));
    // One viewport capture per text box. The box is scrolled to the middle of the screen and its rectangle is read
    // again after the scroll, so the pixels sampled are provably the ones under the letters; a hit test at the box
    // centre rejects anything covered by another layer. Earlier passes measured page coordinates taken before a
    // scroll and reported a cream memorandum as 1:1 against dark navy.
    const geo = await page.evaluate(() => ({ vw: window.innerWidth, vh: window.innerHeight, startY: window.scrollY }));
    let skipped = 0;
    const measured = [], why = [];
    // Forty-eight boxes per frame, spread evenly down the desk: the hero plate, the sheets and the rail.
    const step = Math.max(1, Math.ceil(samples.length / 48));
    const pick = samples.filter((_, i) => i % step === 0);
    for (const s of pick) {
      const at = await page.evaluate(i => {
        const el = document.querySelector('[data-painted-idx="' + i + '"]');
        if (!el) return null;
        // The desk scrolls smoothly, so scrollIntoView animates and the rectangle is still off-screen when it is
        // read. Setting the scroller's scrollTop directly is synchronous and cannot be animated away.
        const sc = (() => { for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight) return n; } return null; })();
        const r0 = el.getBoundingClientRect();
        if (sc) sc.scrollTop += r0.top + r0.height / 2 - sc.clientHeight / 2;
        else window.scrollTo(0, window.scrollY + r0.top + r0.height / 2 - window.innerHeight / 2);
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { x: r.left, y: r.top, w: r.width, h: r.height, scroller: !!sc,
          hit: !!hit && (hit === el || el.contains(hit) || hit.contains(el)), hitTag: hit ? hit.tagName + "." + (hit.className || "") : "none" };
      }, s.idx);
      if (!at || !at.hit || !(at.w > 4 && at.h > 4) || at.h > geo.vh * 0.6) { skipped++; why.push({ text: s.text.slice(0, 20), at: at && { y: Math.round(at.y), h: Math.round(at.h), tag: at.hitTag, scroller: at.scroller } }); continue; }
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      const img = decode(await page.screenshot());
      const scale = img.w / geo.vw;
      const c = plateContrast(img, { ...at, color: s.color }, scale);
      if (!c) { skipped++; continue; }
      measured.push({ text: s.text, size: s.size, weight: s.weight, ratio: c.ratio, p10: c.p10, bg: c.rgb });
    }
    await page.evaluate(y => window.scrollTo(0, y), geo.startY);
    await page.evaluate(() => document.querySelectorAll("[data-painted-idx]").forEach(e => {
      e.style.removeProperty("color"); e.style.removeProperty("-webkit-text-fill-color");
      e.style.removeProperty("text-shadow"); e.removeAttribute("data-painted-idx");
    }));
    const below = measured.filter(s => s.ratio < (s.size >= 24 || (s.size >= 18.7 && s.weight >= 700) ? 3 : 4.5));
    painted[role + "@" + w] = { candidates: samples.length, samples: measured.length, skipped, why: why.slice(0, 4), min: measured.length ? Math.min(...measured.map(s => s.ratio)) : null, below: below.slice(0, 8) };
    await shot("painted-" + role + "-" + w);
    check(measured.length >= 30, role + "@" + w + ": only " + measured.length + " painted text nodes were photographed");
    check(skipped <= 6, role + "@" + w + ": " + skipped + " painted nodes could not be photographed");
    check(below.length === 0, role + "@" + w + ": " + below.length + " painted text nodes below AA " + JSON.stringify(below.slice(0, 3)));
  }
  evidence.painted = painted;

  // ------------------------------------------------------------------ 5. keyboard, switch persistence, save recovery
  stage("keyboard and saves");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(BOOT, { role: "pres", seed: 21, state: "OH", quarters: 3 });
  await page.evaluate(() => { if (!ST.ex2) EXVIEW.set(1); });
  await settle();
  const keyboard = {};
  // Tab into the page from the top of the document and reach the desk's own controls.
  await page.evaluate(() => { document.body.focus(); window.scrollTo(0, 0); });
  let reached = 0, outlines = 0;
  for (let i = 0; i < 40 && reached < 6; i++) {
    await page.keyboard.press("Tab");
    const f = await page.evaluate(() => {
      const a = document.activeElement, view = document.querySelector("main.view");
      if (!a || !view || !view.contains(a)) return null;
      const cs = getComputedStyle(a);
      return { tag: a.tagName.toLowerCase(), outline: cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0, shadow: cs.boxShadow !== "none", text: (a.textContent || "").trim().slice(0, 30) };
    });
    if (f) { reached++; if (f.outline || f.shadow) outlines++; }
  }
  keyboard.tabReachedDesk = reached;
  keyboard.withVisibleFocus = outlines;
  check(reached >= 4, "Tab did not reach the desk's controls (" + reached + ")");
  check(outlines >= Math.min(reached, 4), "focused desk controls have no visible focus (" + outlines + "/" + reached + ")");

  // Activate a budget step with Enter and a queue entry with Enter.
  const keyBudget = await page.evaluate(() => {
    const b = document.querySelector("main.view [onclick^=\"bSet(\"]");
    if (!b) return { ok: false, why: "no budget step" };
    const before = JSON.stringify(G.ex.bud.req);
    b.focus();
    return { ok: true, selector: b.getAttribute("onclick"), before };
  });
  await page.keyboard.press("Enter");
  await settle();
  const keyResult = await page.evaluate(before => ({
    changed: JSON.stringify(G.ex.bud.req) !== before,
    board: !!document.querySelector(".xp-L2-board"),
    focused: (document.activeElement && document.activeElement.getAttribute("onclick")) || "",
  }), keyBudget.before);
  keyboard.budgetByEnter = keyResult;
  check(keyBudget.ok && keyResult.changed, "Enter on a budget step did not change the budget");
  check(keyResult.board, "the desk was lost after a keyboard action");

  const keyJump = await page.evaluate(() => {
    const a = document.querySelector("main.view .xp-L2-jump[href^=\"#xp-L2\"]");
    if (!a) return { ok: false };
    a.focus();
    return { ok: true, href: a.getAttribute("href") };
  });
  await page.keyboard.press("Enter");
  const jumpedTo = await page.evaluate(() => ({ active: document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("href"), hash: location.hash }));
  keyboard.queueByEnter = { ...keyJump, ...jumpedTo };
  check(jumpedTo.hash === keyJump.href, "Enter on the queue entry did not follow its link");
  check(keyJump.ok, "no queue entry to activate by keyboard");

  // The switch from the settings screen, then persistence across a reload and a save made after legislation.
  await page.evaluate(() => mnGo("set"));
  const switchBox = await page.$('[aria-label="Executive desk (preview)"]');
  check(!!switchBox, "the settings switch is missing");
  if (switchBox) await switchBox.click();
  const offState = await page.evaluate(() => ({ stored: JSON.parse(localStorage.getItem("rpsSet") || "{}").ex2, checked: document.querySelector('[aria-label="Executive desk (preview)"]').getAttribute("aria-checked") }));
  keyboard.switchOff = offState;
  check(offState.stored === 0 && offState.checked === "false", "the switch did not turn the preview off");
  await page.evaluate(() => { mnClose(); tab = "Executive"; render(); });
  await settle();
  check(await page.evaluate(() => !document.querySelector(".xp-L2-board") && !!document.querySelector("main.view .c")), "turning the switch off did not restore the shipped screen");
  await page.evaluate(() => EXVIEW.set(1));
  await settle();
  check(await page.evaluate(() => !!document.querySelector(".xp-L2-board")), "turning the switch back on did not draw the desk");

  const saveBefore = await page.evaluate(() => saveText());
  await page.reload();
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  const afterReload = await page.evaluate(t => {
    const set = JSON.parse(localStorage.getItem("rpsSet") || "{}").ex2;
    const ok = loadText(t);
    tab = "Executive"; render();
    return { set, ok, board: !!document.querySelector(".xp-L2-board"), round: saveText() === t };
  }, saveBefore);
  const lawAfterReload = await page.evaluate(t => {
    const ok = loadText(t);
    const now = saveText();
    let at = -1;
    for (let i = 0; i < Math.min(now.length, t.length); i++) if (now[i] !== t[i]) { at = i; break; }
    return { ok, laws: (G.laws || []).length, round: now === t, at, lenA: t.length, lenB: now.length,
      around: at >= 0 ? [t.slice(Math.max(0, at - 50), at + 50), now.slice(Math.max(0, at - 50), at + 50)] : null };
  }, lawSave.text);
  // Paired control: the governor state's load reshapes districts on this base whether the preview is on or off.
  const governorRound = await page.evaluate(BOOT => {
    const result = {};
    for (const on of [0, 1]) {
      eval("(" + BOOT + ")")({ role: "gov", seed: 21, state: "OH", quarters: 3 });
      EXVIEW.set(on); render();
      const t = saveText(); loadText(t); result[on ? "preview" : "shipped"] = saveText() === t;
    }
    return result;
  }, BOOT.toString());    
  evidence.persistence = { switch: keyboard.switchOff, afterReload, lawAfterReload, governorRound, saveBytes: Buffer.byteLength(saveBefore, "utf8") };
  check(afterReload.set === 1 && afterReload.ok && afterReload.board && afterReload.round, "the setting or the save did not survive a reload");
  check(lawAfterReload.ok && lawAfterReload.round, "the post-legislation save did not round-trip: " + JSON.stringify(lawAfterReload.around || null));
  check(governorRound.preview === governorRound.shipped, "the governor save behaves differently with the preview on and off");

  await browser.close();

  // ------------------------------------------------------------------ evidence
  const source = Object.fromEntries(Object.entries(SOURCE).map(([k, f]) => [k, { file: f, gitBlob: blob(path.join(ROOT, f)) }]));
  const conclusions = Object.fromEntries(Object.entries(evidence.failures).map(([k, r]) => [k, r.production && !r.board && r.dir === null && r.restores >= 1]));
  const out = {
    schema: "federalis.art.executive-optin-resilience/1",
    at: new Date().toISOString(),
    screen: "Executive", candidate: "L2 behind ST.ex2", base: { branch: "chatgpt/integrated-alpha", revision: base }, head,
    source, failures: evidence.failures, restoration: conclusions, matrix: evidence.matrix,
    matrixSummary: {
      rows: evidence.matrix.length,
      mounted: evidence.matrix.filter(r => r.board || r.observer).length,
      overflow: evidence.matrix.filter(r => r.overflowX !== 0).length,
      deadHandlers: evidence.matrix.filter(r => r.missing !== 0).length,
      boxless: evidence.matrix.filter(r => r.boxless !== 0).length,
    },
    legislation: evidence.legislation, painted: evidence.painted, keyboard, persistence: evidence.persistence,
    shots, errors: errors.slice(0, 10), rejects,
  };
  fs.writeFileSync(path.join(OUT, "resilience.json"), JSON.stringify(out, null, 1) + "\n");
  if (errors.length) rejects.push("page errors: " + errors.slice(0, 3).join(" | "));
  console.log(JSON.stringify({
    head, failures: conclusions, matrix: out.matrixSummary, legislation: evidence.legislation,
    painted: Object.fromEntries(Object.entries(evidence.painted).map(([k, v]) => [k, { samples: v.samples, min: v.min, below: v.below.length }])),
    keyboard, persistence: out.persistence, rejects, errors: errors.slice(0, 5),
  }, null, 1));
  if (rejects.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
