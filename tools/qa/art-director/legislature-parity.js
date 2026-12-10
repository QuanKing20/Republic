"use strict";
// LEGISLATURE-INSTITUTIONAL-PILOT evidence path.
//
//   node tools/qa/art-director/legislature-parity.js
//
// Two independent compositions of the shipped Legislature workspace are measured against the shipped screen:
//
//   M1 "The Division Floor"   dark chamber; seating plan, division board, order of business, committees
//   M2 "The Order Paper"      cream stock; numbered orders, committee notices, a whip's margin
//
// A screenshot cannot prove a chamber is usable, so this runner:
//
//   1. records every handler the shipped `vL()` screen offers, across six roles and a live negotiation;
//   2. requires every gameplay handler family it finds to exist in both candidates (relocations are named);
//   3. clicks real controls and reads the model before/after, so a control that does nothing fails;
//   4. proves rendering is read-only and saves still round-trip;
//   5. measures the twelve common gates of PR #187's contract at 1440x900 and 1920x1080, and lets the
//      contract's own `functionalGate` judge the receipts;
//   6. captures the shipped screen and both candidates at both widths.
//
// A critic decides whether the design is good. This measures preservation, reach, accessibility and difference.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { execSync } = require("child_process");
const { chromium } = require("playwright");
const { decode } = require("../visual/png.js");
const { diffShare } = require("./pack-rules");
const { a11y, signature } = require("./probe");
const { COMMON_GATES, DESKTOP, workspaceSpec, functionalGate } = require("../institutional-design/contract.js");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.resolve(ROOT, "QA/screenshots/art-legislature");
const WIDTHS = [1440, 1920], SIZES = { 1440: 900, 1920: 1080 };
// The polish pass needs a measured before and after of the same design. `LEG_BASELINE=1` writes the captures and the
// evidence of the unmodified candidates (PRE-* names) and does not judge them against the polish gates; a normal run
// judges the current candidates. Both runs use this one measurement path, so the comparison is like-for-like.
const BASELINE = !!process.env.LEG_BASELINE;
const TAG = BASELINE ? "before-" : "";
const BASE = "8cb41169fa3bb423eb9b19ce9fc25141bdf724cd"; // the committed Executive L/L2 head this branch starts from
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const blob = f => { const b = Buffer.from(fs.readFileSync(f).toString("utf8").replace(/\r\n/g, "\n")); return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex"); };
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const stage = m => process.stderr.write("[legislature " + new Date().toISOString().slice(11, 19) + "] " + m + "\n");

// The shipped screen's own handlers that a candidate replaces with an equivalent in-place control. The evidence
// names the replacement; it never pretends the original string is present.
const RELOCATED = ["CHV", "HM", "G.foc"];

// Everything this branch must leave exactly as the base revision had it. Hashes, not a diff: CI checks out a
// single commit, so `git diff <base>` cannot answer there, while both trees can be listed by path and compared.
const PROTECTED = ["src", "assets", "index.html", "tools/qa/art-director/prototypes/executive.js", "tools/qa/art-director/prototypes/executive-l2.css"];
const treeAt = rev => Object.fromEntries(execSync("git ls-tree -r " + rev + " -- " + PROTECTED.join(" "), { cwd: ROOT }).toString()
  .split("\n").filter(Boolean).map(l => { const [meta, p] = l.split("\t"); return [p, meta.split(/\s+/)[2]]; })
  .sort((a, b) => (a[0] < b[0] ? -1 : 1)));
const FAMILY_NOTE = {
  CHV: "chamber tabs are in-place picks (LGPROTO.pick('lgCh'))",
  HM: "the plan filter is an in-place pick (LGPROTO.pick('lgMode'))",
  "G.foc": "the bill row opens in place (LGPROTO.pick('lgFocus'))",
};

const FIXTURES = [
  { key: "rep", role: "rep", quarters: 6, seed: 21, shots: [1440, 1920], what: "state representative with two bills in motion" },
  { key: "chair", role: "chair", quarters: 6, seed: 31, shots: [1440], what: "committee chair with a hearing to schedule" },
  { key: "sen", role: "sen", quarters: 6, seed: 41, shots: [1440], what: "state senator in the upper chamber" },
  { key: "ush", role: "ush", quarters: 6, seed: 51, shots: [1440], what: "member of the U.S. House" },
  { key: "uss", role: "uss", quarters: 6, seed: 61, shots: [1440, 1920], what: "member of the U.S. Senate (cloture arithmetic)" },
  { key: "obs", role: "obs", quarters: 6, seed: 71, shots: [1440, 1920], what: "out of office: the public gallery" },
  { key: "meeting", role: "rep", quarters: 6, seed: 81, meeting: true, shots: [1440], what: "a live negotiation in the chamber" },
];

const boot = ({ role, quarters, seed, meeting }) => {
  newGame({ st: "OH", pt: "D", sd: seed, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(seed, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = []; G.cap = 4;
  G.off = role === "obs" ? -1 : role === "sen" ? 3 : role === "ush" ? 4 : role === "uss" ? 5 : 0;
  if (role === "obs") G.me.held = 1;
  syncSeat();
  for (let i = 0; i < quarters; i++) { tick(1); G.en = null; }
  // Fixtures are measured with schedule room to spend: a quarter's slots are part of the player's state, and a
  // fixture that arrives with none cannot exercise the caucus or the committee request at all.
  G.cap = 4;
  const ch = pch();
  if (ch) {
    const M = members(ch), pool = M.filter(x => !x.P).sort((a, b) => (a.st === G.home ? -1 : 0) - (b.st === G.home ? -1 : 0) || a.id - b.id);
    const other = who((pool[0] || M[0]).id);
    const add = (t, p, sp) => { const b = mkB(t, [p], sp, h0(), G.bid++); fileBill(b, ch, false); return b; };
    // The player's own bills: one in committee, one waiting for the floor.
    const b1 = add("Rural Broadband Act", { t: "sp", k: "inf", d: 60, o: 1 }, { id: 0, p: G.me.p });
    b1.st = "committee"; b1.att = .55;
    const b2 = add("Classroom Fund Act", { t: "sp", k: "edu", d: 40, o: 1 }, { id: 0, p: G.me.p });
    b2.st = "calendar"; b2.att = .45;
    // Another member's bills, so the chamber has business the player does not own.
    const b3 = add("Water Systems Bond Act", { t: "sp", k: "inf", d: 30, o: 1 }, { id: other.id, p: other.p }); b3.st = "calendar";
    const b4 = add("Child Care Licensing Act", { t: "sp", k: "hlt", d: 25, o: 1 }, { id: other.id, p: other.p }); b4.st = "committee";
    // A real recorded division: the model's own ballot pass, then the chamber's own vote call.
    try { ballots(members(ch), bv(b3, b3.ver[ch] || b3.p), b3); chamberVote(b3, ch, b3.ver[ch] || b3.p, "passage"); } catch (e) { /* reported as absent if it fails */ }
    if (role === "chair") {
      const C = (G.cm[ch] || []).find(c => c.mem.includes(0)) || (G.cm[ch] || [])[0];
      if (C) { C.chair = 0; b1.cm = C.id; b1.hn = 0; b1.st = "committee"; }
    }
    if (meeting) { try { const m2 = who(members(ch).find(x => !x.P).id); talk(m2.id, b1.id); } catch (e) { /* reported as absent */ } }
    // The cadence forms caucuses on its own; if it has not yet, one is built in the model's exact shape so the
    // caucus controls can be measured. Fixture state, not a change to the model.
    if (!(G.cau || []).length) {
      const c = members(ch).filter(m => !m.P && m.cat);
      if (c.length >= 4) G.cau = [{ id: (G.cid = (G.cid || 0) + 1), k: c[0].cat, nm: "Education Caucus", lead: c[0].id, mem: c.slice(0, 5).map(m => m.id), q: G.n.q, bip: false }];
    }
  }
  tab = "Legislature"; CHV = ch || (CHALL.filter(c => members(c).length)[0] || "SH"); HM = "party"; render();
};

/** Every handler the shipped Legislature screen offers in this state, excluding the banner's chrome. */
function inventory() {
  const view = document.querySelector("main.view");
  const all = [...view.querySelectorAll("[onclick]")];
  const work = all.filter(e => !e.closest("header.scene"));
  const controls = [...view.querySelectorAll("button, a[href], select")].filter(e => !e.closest("header.scene"));
  return { handlers: [...new Set(work.map(e => (e.getAttribute("onclick") || "").trim()))], count: controls.length, banner: all.length - work.length };
}
const families = handlers => [...new Set(handlers.map(h => {
  if (/^G\.foc/.test(h)) return "G.foc";
  const call = h.match(/^\s*([A-Za-z_$][\w$]*)\s*\(/); if (call) return call[1];
  const asg = h.match(/^\s*([A-Za-z_$][\w$]*)\s*=/); return asg ? asg[1] : h;
}))];

/** What the candidate actually computes: sizes, clipping, focus, colour, controls. */
async function measure() {
  const view = document.querySelector("main.view");
  const lum = c => { const [r, g, b] = (String(c).match(/\d+(\.\d+)?/g) || [0, 0, 0]).slice(0, 3).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + .05) / (Math.min(x, y) + .05)).toFixed(2); };
  const controls = [...view.querySelectorAll("button, a[href], select")];
  const imgs = await Promise.all([...view.querySelectorAll("img")].map(async i => {
    // A frozen or never-settling decode must become a reported defect, not an endless wait.
    const settled = await Promise.race([i.decode().then(() => true, () => false), new Promise(r => setTimeout(() => r(false), 3000))]);
    // A painted portrait can still report complete:false while a later <img> reuses it; an intrinsic size means the
    // bitmap is decoded, so that counts as rendered even when decode() has not settled.
    // An image inside a collapsed <details> is marked loading=lazy and is never painted until it is opened; it is
    // not a broken image, so `shown` records whether the browser is actually painting it.
    const shown = typeof i.checkVisibility === "function"
      ? i.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
      : !i.closest("details:not([open])") && i.getBoundingClientRect().width > 0;
    return { ok: settled || i.naturalWidth > 0, complete: i.complete, nw: i.naturalWidth, shown, lazy: i.loading === "lazy", src: (i.getAttribute("src") || "").slice(0, 60) };
  }));
  const btn = view.querySelector(".lg-btn") || view.querySelector("select");
  const cs = btn ? getComputedStyle(btn) : null;
  const bgOf = cs ? (cs.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)" ? cs.backgroundColor : getComputedStyle(view).backgroundColor) : null;
  const clip = [...view.querySelectorAll("h2,h3,h4,p,span,small,b,td,dd,dt,li")].filter(el => {
    const t = (el.textContent || "").trim(); if (!t || el.children.length) return false;
    const st = getComputedStyle(el); if (st.overflow === "visible" || st.overflowX === "visible") return false;
    return el.scrollWidth > el.clientWidth + 2;
  }).map(el => el.textContent.trim().slice(0, 32)).slice(0, 6);
  const root = view.firstElementChild || {};
  return {
    controls: controls.length,
    negativeTabs: controls.filter(el => el.tabIndex < 0).length,
    unnamed: controls.filter(el => !((el.textContent || "").trim() || (el.value || "").trim() || el.getAttribute("aria-label") || el.getAttribute("title"))).length,
    overflowX: Math.max(0, view.scrollWidth - view.clientWidth),
    images: imgs,
    seats: view.querySelectorAll(".seat").length,
    labelledSeats: view.querySelectorAll(".seat[aria-label]").length,
    tiles: [...view.querySelectorAll(".lg-tile")].map(t => ({ label: ((t.querySelector("small") || {}).textContent || "").trim(), n: +(t.dataset.count || 0) })),
    clip,
    headings: [...view.querySelectorAll("h2,h3")].map(h => (h.textContent || "").trim().replace(/\s+/g, " ").slice(0, 48)).slice(0, 10),
    nodes: view.querySelectorAll("*").length,
    blocks: [...view.querySelectorAll("section,article,aside,table,header,figure,footer")].filter(e => e.offsetHeight > 24).length,
    height: view.scrollHeight,
    bg: root.dataset ? root.dataset.lg : null,
    chamber: root.dataset ? root.dataset.ch : null,
    surface: root.className || "",
    legend: ((view.querySelector(".lg1-legend, .lg2-cap") || {}).textContent || "").trim().slice(0, 80),
    border: cs ? { color: cs.borderTopColor, bg: bgOf, ratio: ratio(cs.borderTopColor, bgOf) } : null,
    mode: (window.XPSEL || {}).lgMode || "party",
  };
}

/**
 * The first screen, measured where the player sees it. A composition is not improved because it is prettier in a
 * full-page capture: the member has to reach the agenda, the room has to fit, the type has to be readable, and a live
 * meeting has to outrank the masthead. Every figure below is read from the mounted page, not from the stylesheet.
 */
function firstScreen() {
  const view = document.querySelector("main.view");
  const main = document.querySelector(".shell > .main") || view;
  const vtop = view.getBoundingClientRect().top;
  const box = sel => {
    const el = view.querySelector(sel); if (!el) return null;
    const r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return null;
    return { top: Math.round(r.top - vtop), bottom: Math.round(r.bottom - vtop), h: Math.round(r.height), w: Math.round(r.width) };
  };
  const sections = {
    mast: box(".lg1-mast, .lg2-mast"),
    meeting: box(".meeting-room"),
    division: box(".lg-div"),
    plan: box(".lg1-plan, .lg2-figure"),
    seating: box(".chamber-plan"),
    docket: box(".lg1-business, .lg2-orders"),
    notices: box(".lg1-low, .lg2-notices"),
    foot: box(".lg1-routine, .lg2-foot"),
  };
  // The smallest type actually painted, and the words that carry it: furniture below 9.5px is unreadable at 1x.
  const visible = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
  let minType = 99, minText = "";
  for (const e of view.querySelectorAll("p,small,b,span,li,td,dt,dd,h2,h3,h4,button,select,summary,figcaption,label")) {
    if (!visible(e) || !(e.textContent || "").trim() || (e.children.length && e.tagName !== "BUTTON")) continue;
    const f = parseFloat(getComputedStyle(e).fontSize) || 0;
    if (f && f < minType) { minType = f; minText = (e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 30); }
  }
  // A native white dropdown on cream stock reads as a broken input. Record what the browser would draw.
  const selects = [...view.querySelectorAll("select")].map(s => {
    const c = getComputedStyle(s), sel = s.selectedOptions && s.selectedOptions[0];
    return { appearance: c.appearance, bg: c.backgroundColor, border: c.borderTopColor, font: +parseFloat(c.fontSize).toFixed(1),
      label: (s.getAttribute("aria-label") || "").slice(0, 34), chosen: (sel ? sel.textContent : "").trim().slice(0, 34), options: s.options.length };
  });
  // How much of each column the page actually fills: a half-empty orders column beside a long notices column reads
  // as an unfinished document, not as a deliberate margin.
  const fill = sel => {
    const col = view.querySelector(sel); if (!col) return null;
    const kids = [...col.children].filter(k => k.getBoundingClientRect().height > 0);
    if (!kids.length) return null;
    const h = col.getBoundingClientRect().height, last = kids[kids.length - 1].getBoundingClientRect();
    return { h: Math.round(h), content: Math.round(last.bottom - col.getBoundingClientRect().top), share: +(Math.min(1, (last.bottom - col.getBoundingClientRect().top) / h)).toFixed(2) };
  };
  const fold = main.clientHeight;
  return {
    fold, page: view.scrollHeight, sections, minType: +minType.toFixed(1), minText, selects,
    columns: { orders: fill(".lg2-orders"), notices: fill(".lg2-notices"), margin: fill(".lg2-margin"), business: fill(".lg1-business") },
    firstHeading: (view.querySelector("h2, .meeting-room h2") || {}).textContent ? (view.querySelector("h2, .meeting-room h2").textContent || "").trim().slice(0, 40) : "",
    agendaAboveFold: !!(view.querySelector(".lg1-business, .lg2-orders") && view.querySelector(".lg1-business, .lg2-orders").getBoundingClientRect().top - vtop < fold),
    seatingAboveFold: !!(view.querySelector(".chamber-plan") && view.querySelector(".chamber-plan").getBoundingClientRect().bottom - vtop <= fold + 2),
    gallery: !!view.querySelector("[data-lg=\"gallery\"]"),
    meetingCaption: ((view.querySelector(".lg-meeting-cap") || {}).textContent || "").trim().slice(0, 60),
  };
}

/** Scroll every control into the middle of the window and prove it can be hit. */
function reach() {
  const view = document.querySelector("main.view");
  const main = document.querySelector(".shell > .main") || view;
  const bad = [];
  const controls = [...view.querySelectorAll(".lg-btn, select, a[href]")];
  for (const el of controls) {
    el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect();
    const t = (el.textContent || "").trim().slice(0, 26);
    if (!(r.width > 0 && r.height > 0)) { bad.push({ t, why: "not visible" }); continue; }
    // Reach is decided by the hit test at the control's centre: whatever draws over it is what a pointer hits.
    if (r.top < -1 || r.bottom > window.innerHeight + 1) { bad.push({ t, why: "outside the viewport after scrolling" }); continue; }
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const wrapper = el.tagName === "SELECT" && hit && hit.tagName === "LABEL" && hit.contains(el);
    if (!hit || !(hit === el || el.contains(hit) || wrapper)) bad.push({ t, why: "covered at centre" });
  }
  main.scrollTop = 0;
  return { tested: controls.length, failures: bad.slice(0, 6) };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: WIDTHS[0], height: SIZES[WIDTHS[0]] }, deviceScaleFactor: 1, offline: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("dialog", d => d.accept());
  await page.goto("file://" + path.join(ROOT, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  for (const f of ["legislature-floor.css", "legislature-paper.css"]) await page.addStyleTag({ path: path.join(__dirname, "prototypes", f) });
  await page.addScriptTag({ path: path.join(__dirname, "prototypes", "legislature.js") });
  const dirs = await page.evaluate(() => window.LGPROTO.dirs);
  for (const d of ["M1", "M2"]) if (!dirs.includes(d)) throw new Error("candidate " + d + " missing");

  const settle = async () => page.evaluate(async () => {
    await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2000))]);
    await Promise.race([Promise.allSettled([...document.images].filter(i => !i.loading || i.loading !== "lazy" || i.offsetParent).map(i => i.decode())), new Promise(r => setTimeout(r, 2500))]);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  const restore = async (snap, dir) => {
    const ok = await page.evaluate(({ snap, dir }) => LGRESET(snap) && LGPROTO.render(dir), { snap, dir });
    if (!ok) throw new Error("restore/render failed: " + dir);
    await settle();
  };
  const shot = async (name, width) => {
    await page.setViewportSize({ width, height: SIZES[width] });
    await page.evaluate(() => { const m = document.querySelector(".shell > .main"); if (m) m.scrollTop = 0; });
    await settle();
    const file = path.join(OUT, TAG + name + "-" + width + ".png");
    await page.screenshot({ path: file, animations: "disabled", caret: "hide" });
    return file;
  };

  // ---------------------------------------------------------------- fixtures and the shipped baseline
  const states = {}, shots = {};
  for (const fx of FIXTURES) {
    await page.setViewportSize({ width: WIDTHS[0], height: SIZES[WIDTHS[0]] });
    await page.evaluate(boot, { role: fx.role, quarters: fx.quarters, seed: fx.seed, meeting: !!fx.meeting });
    await settle();
    const snap = await page.evaluate(() => saveText());
    await page.evaluate(() => { tab = "Legislature"; render(); });
    await settle();
    states[fx.key] = {
      ...fx, snap,
      production: await page.evaluate(inventory),
      productionA11y: await page.evaluate(a11y),
      productionSignature: await page.evaluate(signature),
      model: await page.evaluate(() => ({ chamber: typeof pch === "function" ? pch() : null, bills: G.bills.length, caucus: (G.cau || []).length, division: [...G.bills, ...G.done].some(b => b.rcl), meeting: !!G.cv, office: G.off })),
    };
    stage("fixture " + fx.key + " (" + states[fx.key].model.chamber + "): " + states[fx.key].production.count + " shipped controls, " + states[fx.key].production.handlers.length + " handlers");
    for (const w of fx.shots) {
      await page.evaluate(() => { tab = "Legislature"; render(); });
      shots["production-" + fx.key + "@" + w] = await shot("production-" + fx.key, w);
    }
  }

  // ---------------------------------------------------------------- candidates: captures and measurements
  const measured = {};
  for (const fx of FIXTURES) {
    const st = states[fx.key];
    for (const dir of ["M1", "M2"]) {
      for (const w of fx.shots) {
        await page.setViewportSize({ width: w, height: SIZES[w] });
        await restore(st.snap, dir);
        shots[fx.key + "-" + dir + "@" + w] = await shot(fx.key + "-" + dir, w);
        const m = await page.evaluate(measure);
        m.firstScreen = await page.evaluate(firstScreen);
        m.signature = await page.evaluate(signature);
        m.a11y = await page.evaluate(a11y);
        m.reach = await page.evaluate(reach);
        m.pure = await page.evaluate(({ snap, dir }) => {
          LGRESET(snap);
          const a = saveText(), p = Object.keys(G.pool).length;
          LGPROTO.render(dir);
          return { same: a === saveText(), people: p === Object.keys(G.pool).length };
        }, { snap: st.snap, dir });
        m.save = await page.evaluate(snap => {
          const l1 = loadText(snap), a = saveText(), l2 = loadText(a), b = saveText();
          return { loaded: !!l1 && !!l2, version: SAVE_VER, roundTrip: a === b, bytes: a.length };
        }, st.snap);
        // Keyboard: focus a candidate control, move focus with Tab, and read what the browser says is focused.
        await page.evaluate(() => { const b = document.querySelector("main.view .lg-btn"); if (b) b.focus(); });
        await page.keyboard.press("Tab");
        m.focus = await page.evaluate(() => {
          const a = document.activeElement; if (!a) return [];
          const cs = getComputedStyle(a);
          return [{ tag: a.tagName, matches: a.matches(":focus-visible"), visible: (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none", outline: cs.outlineStyle + " " + cs.outlineWidth }];
        });
        m.handlers = await page.evaluate(() => [...document.querySelectorAll("main.view [onclick]")].map(e => (e.getAttribute("onclick") || "").trim()));
        measured[fx.key + "-" + dir + "@" + w] = m;
        stage("measured " + fx.key + "-" + dir + "@" + w + ": " + m.controls + " controls, " + m.a11y.lowContrastTotal + " low-contrast, overflow " + m.overflowX
          + "; agenda at " + (m.firstScreen.sections.docket ? m.firstScreen.sections.docket.top : "?") + " of " + m.firstScreen.fold
          + ", plan bottom " + (m.firstScreen.sections.plan ? m.firstScreen.sections.plan.bottom : "?") + ", min type " + m.firstScreen.minType + "px");
      }
    }
  }

  // ---------------------------------------------------------------- interactions, clicked on the model
  const interactions = {};
  for (const dir of ["M1", "M2"]) {
    const R = states.rep.snap, C = states.chair.snap, MT = states.meeting.snap;
    const tabSel = dir === "M1" ? ".lg1-ch:nth-of-type(2)" : ".lg2-ed:nth-of-type(2)";

    interactions[dir + ":chamber"] = await page.evaluate(({ snap, dir, pick }) => {
      if (!LGRESET(snap)) return { pass: false, why: "restore failed" };
      LGPROTO.render(dir);
      const el = document.querySelector(pick); if (!el) return { pass: false, why: "no second chamber tab" };
      const was = document.querySelector(".lgs[data-ch]").dataset.ch;
      el.click();
      const is = document.querySelector(".lgs[data-ch]").dataset.ch;
      return { pass: !!is && is !== was && document.querySelector(".lg-star") !== null || !!is && is !== was, before: was, now: is, drawn: is };
    }, { snap: R, dir, pick: tabSel });

    interactions[dir + ":filter"] = await page.evaluate(({ snap, dir }) => {
      if (!LGRESET(snap)) return { pass: false, why: "restore failed" };
      LGPROTO.render(dir);
      const s = document.querySelector(".lg-filter select"); if (!s) return { pass: false, why: "no filter" };
      s.value = "trust"; s.dispatchEvent(new Event("change", { bubbles: true }));
      const legend = (document.querySelector(".lg1-legend, .lg2-cap") || {}).textContent || "";
      return { pass: (window.XPSEL || {}).lgMode === "trust" && /trusts you/i.test(legend), mode: (window.XPSEL || {}).lgMode, legend: legend.trim().slice(0, 60) };
    }, { snap: R, dir });

    interactions[dir + ":openBill"] = await page.evaluate(({ snap, dir }) => {
      if (!LGRESET(snap)) return { pass: false, why: "restore failed" };
      LGPROTO.render(dir);
      const btn = [...document.querySelectorAll("[aria-expanded]")][0]; if (!btn) return { pass: false, why: "no bill row" };
      const id = +((btn.getAttribute("onclick") || "").match(/lgFocus',(\d+)/) || [])[1];
      btn.click();
      const slip = document.querySelector(".lg-slip .bc");
      return { pass: !!slip && (window.XPSEL || {}).lgFocus === id, id, focus: (window.XPSEL || {}).lgFocus, slip: !!slip };
    }, { snap: R, dir });

    interactions[dir + ":vote"] = await page.evaluate(({ snap, dir }) => {
      if (!LGRESET(snap)) return { pass: false, why: "restore failed" };
      LGPROTO.render(dir);
      const btn = [...document.querySelectorAll(".lg-routine-row [onclick^=\"setAct('v\"]")][0];
      if (!btn) return { pass: false, why: "no other member's bill to vote on" };
      const id = +((btn.getAttribute("onclick") || "").match(/'v(\d+)'/) || [])[1];
      btn.click();
      return { pass: G.act["v" + id] === 1, bill: id, vote: G.act["v" + id] };
    }, { snap: R, dir });

    interactions[dir + ":profile"] = await page.evaluate(({ snap, dir }) => {
      if (!LGRESET(snap)) return { pass: false, why: "restore failed" };
      LGPROTO.render(dir);
      const btn = document.querySelector(".lg-face"); if (!btn) return { pass: false, why: "no leader portrait" };
      btn.click();
      return { pass: typeof PRO !== "undefined" && !!PRO, open: typeof PRO !== "undefined" ? PRO : null };
    }, { snap: R, dir });

    interactions[dir + ":committee"] = await page.evaluate(({ snap, dir }) => {
      if (!LGRESET(snap)) return { pass: false, why: "restore failed" };
      LGPROTO.render(dir);
      const s = document.querySelector(".lg-requests select"); if (!s) return { pass: false, why: "no committee request" };
      const v = s.options[1] ? s.options[1].value : "";
      s.value = v; s.dispatchEvent(new Event("change", { bubbles: true }));
      return { pass: !!v && (G.pcm || []).includes(v), chose: v, pcm: G.pcm };
    }, { snap: R, dir });

    interactions[dir + ":caucus"] = await page.evaluate(({ snap, dir }) => {
      if (!LGRESET(snap)) return { pass: false, why: "restore failed" };
      LGPROTO.render(dir);
      const btn = document.querySelector("[onclick^=\"cauJoin\"]"); if (!btn) return { pass: false, why: "no caucus join control" };
      const id = +((btn.getAttribute("onclick") || "").match(/cauJoin\((\d+)\)/) || [])[1];
      const was = (G.cau || []).find(x => x.id === id);
      const cap = G.cap, before = was ? was.mem.slice() : [];
      btn.click();
      const now = (G.cau || []).find(x => x.id === id) || {};
      return { pass: !!was && !before.includes(0) && (now.mem || []).includes(0), id, members: (now.mem || []).length, cap, joined: (now.mem || []).includes(0) };
    }, { snap: R, dir });

    interactions[dir + ":hearing"] = await page.evaluate(({ snap, dir }) => {
      if (!LGRESET(snap)) return { pass: false, why: "restore failed" };
      LGPROTO.render(dir);
      const btn = document.querySelector("[onclick^=\"setAct('h\"]"); if (!btn) return { pass: false, why: "the chair is offered no hearing" };
      const id = +((btn.getAttribute("onclick") || "").match(/'h(\d+)'/) || [])[1];
      btn.click();
      return { pass: G.act["h" + id] === 1, bill: id, act: G.act["h" + id] };
    }, { snap: C, dir });

    interactions[dir + ":meeting"] = await page.evaluate(({ snap, dir }) => {
      if (!LGRESET(snap)) return { pass: false, why: "restore failed" };
      LGPROTO.render(dir);
      if (!document.querySelector(".meeting-room")) return { pass: false, why: "the meeting is not on the page" };
      const btn = [...document.querySelectorAll("[onclick^=\"cvAct\"]")].find(b => /leave/.test(b.getAttribute("onclick") || ""));
      if (!btn) return { pass: false, why: "no way to end the meeting" };
      btn.click();
      return { pass: !G.cv, ended: !G.cv };
    }, { snap: MT, dir });
  }

  // ---------------------------------------------------------------- parity of handler families
  const parity = {};
  for (const fx of FIXTURES) {
    const prod = families(states[fx.key].production.handlers);
    for (const dir of ["M1", "M2"]) {
      const cand = families(measured[fx.key + "-" + dir + "@1440"].handlers);
      const missing = prod.filter(f => !RELOCATED.includes(f) && f !== "hp" && f !== "EXPROTO" && !cand.includes(f));
      parity[fx.key + "-" + dir] = {
        productionFamilies: prod.length, candidateFamilies: cand.length,
        relocated: prod.filter(f => RELOCATED.includes(f)).map(f => f + " — " + FAMILY_NOTE[f]),
        missing,
        present: prod.filter(f => cand.includes(f)),
      };
    }
  }

  // ---------------------------------------------------------------- observer must not hold a pen
  const authorization = await page.evaluate(snap => {
    LGRESET(snap);
    const out = {};
    for (const dir of ["M1", "M2"]) {
      LGPROTO.render(dir);
      const handlers = [...document.querySelectorAll("main.view [onclick]")].map(e => (e.getAttribute("onclick") || "").trim());
      out[dir] = {
        forbidden: ["setPcm", "cauJoin", "cauLeave"].filter(f => handlers.some(h => h.startsWith(f + "("))),
        gallery: /public gallery/i.test(document.querySelector("main.view").textContent),
        handlers: handlers.length,
      };
    }
    return out;
  }, states.obs.snap);

  // ---------------------------------------------------------------- fidelity to the model
  const fidelity = await page.evaluate(snap => {
    LGRESET(snap);
    const ch = CHV, M = members(ch), d = M.filter(m => m.p === "D").length;
    const last = [...G.bills, ...G.done].filter(b => b.rcl && b.rcl.ch === ch).slice(-1)[0] || null;
    const out = {};
    for (const dir of ["M1", "M2"]) {
      LGPROTO.render(dir);
      out[dir] = {
        seatsText: new RegExp(M.length + " seats").test(document.querySelector("[data-lg]").textContent),
        majority: Math.floor(M.length / 2) + 1,
        figures: [...document.querySelectorAll(".lg-figures dd b")].map(b => b.textContent.trim()),
        tiles: [...document.querySelectorAll(".lg-tile")].map(t => ({ label: (t.querySelector("small") || {}).textContent.trim(), n: +t.dataset.count })),
        record: last ? { y: last.rcl.y.length, n: last.rcl.n.length, p: (last.rcl.p || []).length, nv: (last.rcl.nv || []).length, bill: last.t } : null,
        heads: [...document.querySelectorAll("h2,h3")].map(h => h.textContent.trim().replace(/\s+/g, " ")).slice(0, 8),
      };
    }
    return { chamber: ch, members: M.length, democrats: d, out };
  }, states.rep.snap);

  // ---------------------------------------------------------------- cost
  const benchmarks = await page.evaluate(snap => {
    const median = fn => { const t = []; for (let i = 0; i < 5; i++) { const a = performance.now(); fn(); t.push(performance.now() - a); } t.sort((x, y) => x - y); return +t[2].toFixed(1); };
    const out = {};
    LGRESET(snap);
    out.production = median(() => { tab = "Legislature"; render(); });
    LGRESET(snap);
    out.M1 = median(() => { tab = "Legislature"; render(); LGPROTO.render("M1"); });
    LGRESET(snap);
    out.M2 = median(() => { tab = "Legislature"; render(); LGPROTO.render("M2"); });
    return out;
  }, states.rep.snap);

  // ---------------------------------------------------------------- receipts, judged by PR #187's contract
  const gate = (m, extra) => {
    const r = (ok, evidence) => ({ status: ok ? "pass" : "fail", evidence });
    const missing = extra.missing || [];
    return {
      handlerParity: r(missing.length === 0, missing.length ? "missing gameplay handlers: " + missing.join(", ") : "every gameplay handler family on the shipped screen is present (" + extra.productionFamilies + " families); relocated: " + (extra.relocated.length ? extra.relocated.join("; ") : "none")),
      saveCompatibility: r(m.save.roundTrip && m.save.version === 11, "saveText round-trips byte-for-byte; SAVE_VER " + m.save.version + "; " + m.save.bytes + " bytes"),
      readOnlyRender: r(m.pure.same && m.pure.people, "rendering leaves saveText identical and creates or removes no person"),
      keyboardAccess: r(m.negativeTabs === 0 && m.focus.length === 1, m.controls + " controls, " + m.negativeTabs + " with negative tabindex; Tab moved focus to " + (m.focus[0] ? m.focus[0].tag : "nothing")),
      focusVisible: r(m.focus.length === 1 && m.focus[0].matches && m.focus[0].visible, "keyboard focus is drawn: " + (m.focus[0] ? m.focus[0].outline + " (:focus-visible " + m.focus[0].matches + ")" : "no focus stop")),
      focusUnobscured: r(m.reach.failures.length === 0, m.reach.tested + " controls scrolled to centre and hit-tested; " + m.reach.failures.length + " failures"),
      textContrast: r(m.a11y.lowContrastTotal === 0, m.a11y.lowContrastTotal + " text nodes below AA across " + m.controls + " controls"),
      nonTextContrast: r(!!m.border && m.border.ratio >= 3, m.border ? "control border " + m.border.ratio + ":1 against its surface" : "no control border measured"),
      noClipping: r(m.clip.length === 0, m.clip.length ? "clipped text: " + m.clip.join(" | ") : "no clipped or truncated text node"),
      noHorizontalOverflow: r(m.overflowX <= 2, "sideways overflow " + m.overflowX + "px"),
      imagesDecode: r(m.images.filter(i => i.shown).every(i => i.ok), (() => { const shown = m.images.filter(i => i.shown), lazy = m.images.filter(i => !i.shown); return shown.length + " painted images decoded (" + shown.filter(i => i.ok).length + "/" + shown.length + "); " + lazy.length + " lazy portrait(s) wait inside collapsed business and are not painted, as on the shipped screen; " + m.images.filter(i => i.shown && !i.ok).length + " broken"; })()),
      statusNotColorOnly: r(m.labelledSeats === m.seats && m.tiles.every(t => t.label && isFinite(t.n)), m.seats + " seats carry a spoken label; " + m.tiles.length + " division tiles carry a text label and a count"),
    };
  };
  const receipts = { M1: {}, M2: {} }, verdicts = { M1: null, M2: null };
  for (const dir of ["M1", "M2"]) {
    for (const vp of DESKTOP) {
      const m = measured["rep-" + dir + "@" + (+vp.split("x")[0])];
      receipts[dir][vp] = gate(m, parity["rep-" + dir]);
    }
    verdicts[dir] = functionalGate(receipts[dir]);
  }

  // ---------------------------------------------------------------- distinctness
  const dec = f => decode(fs.readFileSync(f));
  const differences = {};
  for (const key of ["rep", "uss", "obs"]) for (const w of states[key].shots) {
    const a = shots[key + "-M1@" + w], b = shots[key + "-M2@" + w];
    if (fs.existsSync(a) && fs.existsSync(b)) differences[key + "@" + w] = +(diffShare(dec(a), dec(b)) * 100).toFixed(2);
  }
  for (const w of [1440, 1920]) differences["production-M1@" + w] = +(diffShare(dec(shots["production-rep@" + w]), dec(shots["rep-M1@" + w])) * 100).toFixed(2);
  const distinct = {
    m1M2Share: differences["rep@1440"],
    headingsDiffer: JSON.stringify(measured["rep-M1@1440"].signature.heads) !== JSON.stringify(measured["rep-M2@1440"].signature.heads),
    m1Head: measured["rep-M1@1440"].signature.heads.slice(0, 4),
    m2Head: measured["rep-M2@1440"].signature.heads.slice(0, 4),
    m1Surface: measured["rep-M1@1440"].bg, m2Surface: measured["rep-M2@1440"].bg,
    productionBlocks: states.rep.productionSignature.blocks,
    m1Blocks: measured["rep-M1@1440"].blocks, m2Blocks: measured["rep-M2@1440"].blocks,
  };

  // ---------------------------------------------------------------- does this branch touch production?
  const diff = execSync("git diff --name-only " + BASE + " -- src index.html assets tools/qa/art-director/prototypes/executive.js tools/qa/art-director/prototypes/executive-l2.css", { cwd: ROOT }).toString().trim().split("\n").filter(Boolean);

  await browser.close();

  const head = execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim();
  const rejects = [];
  for (const [key, p] of Object.entries(parity)) if (p.missing.length) rejects.push(key + ": gameplay handlers missing — " + p.missing.join(", "));
  for (const [id, r] of Object.entries(interactions)) if (!r.pass) rejects.push("interaction " + id + ": " + JSON.stringify(r));
  for (const dir of ["M1", "M2"]) {
    if (verdicts[dir].status !== "pass") rejects.push(dir + " fails PR #187's common gates: " + JSON.stringify(verdicts[dir]));
    for (const vp of DESKTOP) for (const g of COMMON_GATES) { const rc = receipts[dir][vp][g]; if (rc.status !== "pass") rejects.push(dir + "@" + vp + " " + g + ": " + rc.evidence); }
    if (authorization[dir].forbidden.length) rejects.push(dir + ": the public gallery offers " + authorization[dir].forbidden.join(", "));
    if (!authorization[dir].gallery) rejects.push(dir + ": the out-of-office screen does not say it is a public gallery");
    const f = fidelity.out[dir], rec = f.record;
    if (!f.seatsText) rejects.push(dir + ": the chamber's seat count is not stated");
    if (!rec || !f.tiles.length) rejects.push(dir + ": no recorded division is drawn although the model has one");
    else if (f.tiles[0].n !== rec.y || f.tiles[1].n !== rec.n) rejects.push(dir + ": division tiles do not match the recorded division " + JSON.stringify({ tiles: f.tiles, record: rec }));
    if (!f.figures.length) rejects.push(dir + ": the numbers panel is empty");
  }
  // The polish gates: the member's business on the first screen, the room inside it, readable furniture, a gallery of
  // its own, a meeting that outranks the masthead, and an order paper whose columns are finished. The baseline run is
  // measured, not judged — it is the "before" of the comparison.
  if (!BASELINE) {
    for (const dir of ["M1", "M2"]) for (const w of WIDTHS) {
      const f = measured["rep-" + dir + "@" + w].firstScreen, tag = dir + "@" + w;
      if (!f.sections.docket) rejects.push(tag + ": the member's order of business is not on the page");
      else if (!f.agendaAboveFold) rejects.push(tag + ": the order of business starts at " + f.sections.docket.top + "px, below the " + f.fold + "px first screen");
      if (!f.sections.seating) rejects.push(tag + ": no seating plan is drawn");
      else if (!f.seatingAboveFold) rejects.push(tag + ": the seating plan ends at " + f.sections.seating.bottom + "px, below the " + f.fold + "px first screen");
      if (f.minType < 9.5) rejects.push(tag + ": furniture is set at " + f.minType + "px (\"" + f.minText + "\"); 9.5px is the floor");
      const picks = f.selects.filter(s => /seat preference/i.test(s.label));
      if (picks.length !== (dir === "M1" || dir === "M2" ? 2 : 0)) rejects.push(tag + ": " + picks.length + " labelled seat preferences, expected 2");
      for (const p of picks) {
        if (!/\S{4}/.test(p.chosen) || /^—$/.test(p.chosen)) rejects.push(tag + ": the seat preference reads \"" + p.chosen + "\" — a member cannot tell what the control is for");
        if (p.font < 11) rejects.push(tag + ": the seat preference is set at " + p.font + "px");
      }
    }
    for (const w of WIDTHS) if (!measured["obs-M1@" + w].firstScreen.gallery) rejects.push("M1@" + w + ": the public gallery is still the member page minus controls");
    for (const dir of ["M1", "M2"]) {
      const live = measured["meeting-" + dir + "@1440"].firstScreen, rest = measured["rep-" + dir + "@1440"].firstScreen;
      if (!live.meetingCaption) rejects.push(dir + ": a live meeting is not captioned as a record");
      if (!(live.sections.mast && rest.sections.mast && live.sections.mast.h <= rest.sections.mast.h * .8)) rejects.push(dir + ": the masthead does not step back for a live meeting (" + (live.sections.mast || {}).h + "px against " + (rest.sections.mast || {}).h + "px)");
    }
    for (const w of WIDTHS) {
      const o = measured["rep-M2@" + w].firstScreen.columns.orders;
      if (!o || o.share < .7) rejects.push("M2@" + w + ": the orders column is " + Math.round((o ? o.share : 0) * 100) + "% filled beside a full notices column");
    }
  }
  if (!distinct.headingsDiffer) rejects.push("the two candidates read the same headings");
  if (!(differences["rep@1440"] >= 25)) rejects.push("the two candidates are not distinct enough at 1440 (" + differences["rep@1440"] + "%)");
  if (diff.length) rejects.push("this branch changed production files: " + diff.join(", "));
  if (errors.length) rejects.push("page errors: " + errors.slice(0, 3).join(" | "));

  const evidence = {
    schema: "republic.art.legislature-parity/1", at: new Date().toISOString(), screen: "Legislature",
    role: BASELINE ? "baseline" : "polish", baseRevision: BASE,
    contract: { workspace: workspaceSpec("Legislature"), gates: [...COMMON_GATES], viewports: [...DESKTOP] },
    source: {
      head, branch: execSync("git rev-parse --abbrev-ref HEAD", { cwd: ROOT }).toString().trim(),
      directions: { file: "tools/qa/art-director/prototypes/legislature.js", gitBlob: blob(path.join(ROOT, "tools/qa/art-director/prototypes/legislature.js")) },
      styles: {
        m1: { file: "tools/qa/art-director/prototypes/legislature-floor.css", gitBlob: blob(path.join(ROOT, "tools/qa/art-director/prototypes/legislature-floor.css")) },
        m2: { file: "tools/qa/art-director/prototypes/legislature-paper.css", gitBlob: blob(path.join(ROOT, "tools/qa/art-director/prototypes/legislature-paper.css")) },
      },
      entry: { file: "index.html", gitBlob: blob(path.join(ROOT, "index.html")) },
      runner: { file: "tools/qa/art-director/legislature-parity.js", gitBlob: blob(path.join(ROOT, "tools/qa/art-director/legislature-parity.js")) },
      protected: treeAt(BASE),
      productionUntouched: diff,
    },
    fixtures: Object.fromEntries(Object.entries(states).map(([k, v]) => [k, { what: v.what, role: v.role, model: v.model, productionControls: v.production.count, productionHandlers: v.production.handlers, productionA11y: v.productionA11y, productionSignature: v.productionSignature }])),
    parity, interactions, fidelity, authorization, distinctness: distinct, differencesPercent: differences,
    receipts, verdicts, benchmarks,
    measurements: Object.fromEntries(Object.entries(measured).map(([k, m]) => [k, { controls: m.controls, overflowX: m.overflowX, height: m.height, headings: m.headings, border: m.border, reach: m.reach, focus: m.focus, a11y: m.a11y, save: m.save, pure: m.pure, images: m.images.length, nodes: m.nodes, blocks: m.blocks, firstScreen: m.firstScreen }])),
    shots: Object.fromEntries(Object.entries(shots).map(([k, f]) => [k, { file: rel(f), sha256: sha(fs.readFileSync(f)), bytes: fs.statSync(f).size }])),
    rejects,
  };
  fs.writeFileSync(path.join(OUT, BASELINE ? "evidence-before.json" : "evidence.json"), JSON.stringify(evidence, null, 1) + "\n");

  console.log(JSON.stringify({
    shots: Object.keys(shots).length,
    fixtures: Object.fromEntries(Object.entries(states).map(([k, v]) => [k, { ch: v.model.chamber, controls: v.production.count, handlers: v.production.handlers.length, caucus: v.model.caucus, division: v.model.division, meeting: v.model.meeting }])),
    parity: Object.fromEntries(Object.entries(parity).map(([k, p]) => [k, p.missing])),
    interactions: Object.fromEntries(Object.entries(interactions).map(([k, v]) => [k, v.pass])),
    fidelity, distinct, differences, verdicts, benchmarks,
    a11y: Object.fromEntries(Object.entries(measured).map(([k, m]) => [k, { low: m.a11y.lowContrastTotal, unnamed: m.a11y.unnamed, overflow: m.overflowX, border: m.border && m.border.ratio, controls: m.controls }])),
    rejects,
  }, null, 1));
  if (rejects.length) process.exitCode = 1;
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
