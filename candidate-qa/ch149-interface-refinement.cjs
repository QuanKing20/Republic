"use strict";
// CH149 desktop interface refinement verifier (presentation CSS + focus continuity JS).
// Runs every desktop tab at 1280x720, 1440x900, 1920x1080 and 2560x1440 with
// normal (100%) and enlarged (125%) text, plus 125% interface zoom at 1280x720
// and 1440x900. Each config opens the SAME fixture twice: "before" (CH149
// stylesheet disabled, CH149 focus script skipped; CH151 stylesheet also
// disabled and CH151 focus script skipped where present, because CH151 fixes
// the same Draft textarea clipping and the base proof must stay valid) and
// "after" (normal build),
// so the receipt holds exact before/after geometry, screenshots, defects proven
// in the base, and presentation-only parity (save text, RNG state, view text,
// control counts). No gameplay state is changed by the refinement.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "desktop-preview");
const out = path.resolve(process.argv[3] || "ch149-shots");
const receiptPath = path.resolve(process.argv[4] || "ch149-interface-refinement-receipt.json");
const server = require(path.join(root, "tools/runtime-profile/launch.cjs")).start(root, { desktop: true, testPort: 32025 });
const TABS = ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"];
const CONFIGS = [
  { W: 1280, H: 720, sc: 100, ts: 100 },
  { W: 1280, H: 720, sc: 100, ts: 125 },
  { W: 1440, H: 900, sc: 100, ts: 100 },
  { W: 1440, H: 900, sc: 100, ts: 125 },
  { W: 1920, H: 1080, sc: 100, ts: 100 },
  { W: 1920, H: 1080, sc: 100, ts: 125 },
  { W: 2560, H: 1440, sc: 100, ts: 100 },
  { W: 2560, H: 1440, sc: 100, ts: 125 },
  { W: 1280, H: 720, sc: 125, ts: 125 },
  { W: 1440, H: 900, sc: 125, ts: 125 }
];
const keyOf = c => `${c.W}x${c.H}-sc${c.sc}-ts${c.ts}`;
const KBD = new Set(["1280x720-sc100-ts125", "1280x720-sc125-ts125", "1440x900-sc100-ts125", "2560x1440-sc100-ts125"]);
const WALK = new Set(["1280x720-sc100-ts125", "1280x720-sc125-ts125", "2560x1440-sc100-ts125"]);
const TAB_SHOT_CFG = "1280x720-sc100-ts125";
const SHOTS = {
  "1280x720-sc100-ts125": { before: ["history-career", "history-world", "courts", "draft-focus", "career-record"], after: ["history-career", "history-world", "courts", "draft-focus", "career-record"] },
  "1280x720-sc125-ts125": { before: ["history-career", "courts"], after: ["history-career", "courts"] },
  "1440x900-sc100-ts125": { before: ["history-career", "courts"], after: ["history-career", "courts"] },
  "2560x1440-sc100-ts100": { before: [], after: ["history-career", "courts"] }
};
const checks = [], failures = [], shots = [];
function check(name, cond, detail) {
  checks.push({ name, ok: !!cond, ...(detail !== undefined ? { detail } : {}) });
  if (!cond) { failures.push({ name, detail }); console.log("FAIL", name, detail !== undefined ? JSON.stringify(detail).slice(0, 400) : ""); }
}

// Sample the requested view after browser paint, including outstanding report
// images. Assert load and screen identity separately from the visibility checks.
async function readyView(p, screen) {
  await p.evaluate(async expected => {
    const root=document.querySelector("main.view");
    if(!root||root.dataset.screen!==expected)throw Error("Wrong tab for "+expected);
    await document.fonts.ready;
    await Promise.all([...root.querySelectorAll(".report-hero img.scene-paint")].map(img=>img.decode()));
    // Only decode portraits actually within the scroll viewport before evidence capture.
    // The three first cabinet portraits are prioritized; deeper rows stay lazy-loaded.
    const viewport=document.querySelector(".main").getBoundingClientRect();
    const visible=[...root.querySelectorAll("img.pt.pf")].filter(img=>{const r=img.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<viewport.bottom&&r.bottom>viewport.top&&r.left<viewport.right&&r.right>viewport.left});
    const decoded=await Promise.allSettled(visible.map(img=>img.decode()));
    if(expected==="Executive")for(let i=0;i<visible.length;i++){
      const img=visible[i];if(decoded[i].status!=="fulfilled"||!img.naturalWidth)throw Error("Visible cabinet portrait failed to decode: "+img.alt);
    }
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    if(!root.isConnected||root.dataset.screen!==expected)throw Error("View replaced while measuring "+expected);
  },screen);
}
async function heroData(p) {
  await readyView(p,await p.evaluate(()=>tab));
  return p.evaluate(() => {
    const v = document.querySelector("main.view");
    const h = v.querySelector(".report-hero");
    const vis = e => { if (!e) return false; const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.display !== "none" && s.visibility !== "hidden" && +s.opacity !== 0 && r.width > 0 && r.height > 0; };
    if (!h) return { exists: false, screen: v.dataset.screen };
    const r = h.getBoundingClientRect();
    const h2 = h.querySelector("h2"), small = h.querySelector(".report-hero-heading small"), issue = h.querySelector(".report-issue"), img = h.querySelector(".scene-paint"), emb = h.querySelector(".report-hero-emblem"), time = h.querySelector(".report-issue time");
    const inHero = e => { if (!e) return false; const q = e.getBoundingClientRect(); return q.top >= r.top - 1 && q.bottom <= r.bottom + 1 && q.left >= r.left - 1 && q.right <= r.right + 1; };
    const dat = h.parentElement.querySelector(":scope > .ch59-dateline");
    return {
      exists: true, screen: v.dataset.screen, h: +r.height.toFixed(1), w: +r.width.toFixed(1), y: +r.top.toFixed(1),
      overflowX: h.scrollWidth - h.clientWidth,
      h2: vis(h2) ? { txt: h2.textContent.trim(), fs: +parseFloat(getComputedStyle(h2).fontSize).toFixed(1), inHero: inHero(h2) } : null,
      kicker: vis(small) ? small.textContent.trim() : null,
      period: vis(time) ? time.textContent.trim() : null,
      issueInHero: vis(issue) ? inHero(issue) : false,
      emblem: vis(emb) ? Math.round(emb.getBoundingClientRect().width) : 0,
      scene: vis(img) ? { natural: img.naturalWidth || 0, h: Math.round(img.getBoundingClientRect().height) } : null,
      datelineH: dat ? Math.round(dat.getBoundingClientRect().height) : null
    };
  });
}

async function shot(p, mode, cfg, tag) {
  const k = keyOf(cfg), m = SHOTS[k];
  const tabsOk = mode === "after" && k === TAB_SHOT_CFG && tag.startsWith("tab-");
  if ((!m || !m[mode] || !m[mode].includes(tag)) && !tabsOk) return;
  const dir = path.join(out, mode);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${k}-${tag}.png`);
  await p.screenshot({ path: file });
  shots.push({ mode, cfg: k, tag, file: `${mode}/${path.basename(file)}` });
}

async function openCareer(browser, cfg, mode) {
  const ctx = await browser.newContext({ viewport: { width: cfg.W, height: cfg.H } });
  if (mode === "before") await ctx.addInitScript(() => { window.__ch149Focus = true; window.__ch151Focus = true; });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", e => errors.push(String(e)));
  p.on("response", r => { if (r.status() >= 400) errors.push(r.status() + " " + r.url()); });
  await p.goto(server.url);
  await p.waitForFunction(() => typeof newGame === "function" && (typeof SB === "undefined" || !SB.enabled || (SB.ready && !SB.pending && !SB.busy)));
  await p.evaluate(c => {
    newGame({ st: "OH", pt: "D", sd: 45123, ix: -40, se: "comp", nm: "CH149 QA", start: "office", pri: ["edu", "hlt"] });
    G.intro = 0; MN.on = 0; G.n.q = 20;
    G.dl = [
      { id: 1, by: "me", k: "pledge", q: 16, due: 21, st: "open", t: "Act on education" },
      ...Array.from({ length: 9 }, (_, i) => ({ id: i + 2, by: "me", k: "vote", q: i + 2, end: i + 4, st: "kept", t: "Support measure " + i })),
      { id: 11, by: "me", q: 17, end: 19, st: "won", k: "endorse", t: "Back the mayor", why: "Won the race." },
      { id: 12, by: "me", q: 19, end: 20, st: "void", k: "trade", t: "Vote on transport", why: "The bill left the docket." },
      ...Array.from({ length: 6 }, (_, i) => ({ id: 20 + i, by: "me", q: 10 + i, end: 11 + i, st: "broken", k: "vote", t: "Older outcome " + (i + 1) }))
    ];
    G.me.vr = Array.from({ length: 60 }, (_, i) => [i % 19, 900000 + i, i % 2, i === 3 ? "Clinic expansion" : "Transit bill " + i, i % 2]);
    G.me.vs = [30, 30, 0, 0];
    stSet("sc", c.sc, true); stSet("ts", c.ts, true);
    HSUB = "me"; VQ = ""; VT = "all"; VL = 25; PRO = null; HLP = 0; MNU = 0; tab = "History";
    if (typeof CTV !== "undefined") { CTV = "F"; CTC = null; }
    render();
    if (window.CH70 && CH70.setHistory) CH70.setHistory("A");
  }, { sc: cfg.sc, ts: cfg.ts });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(350);
  if (mode === "before") {
    const st = await p.evaluate(() => {
      const sheet = [...document.styleSheets].find(s => s.href && new URL(s.href).pathname.endsWith("/src/ch149-interface-refinement.css"));
      if (!sheet) throw Error("CH149 stylesheet missing");
      sheet.disabled = true;
      const c151 = [...document.styleSheets].find(s => s.href && new URL(s.href).pathname.endsWith("/src/ch151-focus.css"));
      if (c151) c151.disabled = true;
      return { disabled: sheet.disabled, focusFlag: window.__ch149Focus === true, script: !!document.querySelector('script[src="src/ch149-interface-refinement.js"]'), ch151Present: !!c151, ch151Disabled: c151 ? c151.disabled : null };
    });
    assert.equal(st.disabled, true); assert.equal(st.focusFlag, true); assert.equal(st.script, true);
    if (st.ch151Present) assert.equal(st.ch151Disabled, true);
    await p.waitForTimeout(120);
  } else {
    const st = await p.evaluate(() => {
      const sheet = [...document.styleSheets].find(s => s.href && new URL(s.href).pathname.endsWith("/src/ch149-interface-refinement.css"));
      const c151 = [...document.styleSheets].find(s => s.href && new URL(s.href).pathname.endsWith("/src/ch151-focus.css"));
      return { sheet: !!sheet, enabled: sheet ? !sheet.disabled : false, focusFlag: window.__ch149Focus === true, script: !!document.querySelector('script[src="src/ch149-interface-refinement.js"]'), ch151Enabled: c151 ? !c151.disabled : null };
    });
    assert.equal(st.sheet, true); assert.equal(st.enabled, true); assert.equal(st.focusFlag, true); assert.equal(st.script, true);
    if (st.ch151Enabled !== null) assert.equal(st.ch151Enabled, true);
  }
  return { ctx, p, errors };
}

const activeFn = () => p => p.evaluate(() => {
  const a = document.activeElement;
  if (!a) return null;
  const s = getComputedStyle(a);
  return {
    tag: a.tagName, id: a.id, aria: a.getAttribute("aria-label"), cls: String(a.className).slice(0, 40),
    txt: (a.getAttribute("aria-label") || a.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40),
    inVrl: !!a.closest("#vrl"), inMain: !!a.closest("main.view"), inRail: !!a.closest(".rail"),
    inDialog: !!a.closest("dialog"), inMn: !!a.closest(".mn"), connected: a.isConnected,
    fv: a.matches(":focus-visible"), ring: (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 1.2) || s.boxShadow !== "none"
  };
});
const active = activeFn();

async function keyboardSuite(p, mode, cfg) {
  const k = { mode, cfg: keyOf(cfg) };
  const act = () => active(p);
  // History, Your career, view A
  await p.evaluate(() => {
    HSUB = "me"; VQ = ""; VT = "all"; VL = 25; PRO = null; HLP = 0; MNU = 0;
    if (typeof CTV !== "undefined") { CTV = "F"; CTC = null; }
    tab = "History"; render();
    if (window.CH70 && CH70.setHistory) CH70.setHistory("A");
  });
  await p.waitForTimeout(300);
  // 1. Show more (25 -> 50 with button, 50 -> 60 with no button)
  await p.evaluate(() => { document.querySelector("#vrl button").focus(); });
  await p.keyboard.press("Enter"); await p.waitForTimeout(250);
  let a = await act();
  const rows1 = await p.evaluate(() => ({ rows: document.querySelectorAll("#vrl .vr").length, btn: !!document.querySelector("#vrl button"), inVp: (() => { const r = document.activeElement.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; })() }));
  k.showMore1 = { rows: rows1.rows, btn: rows1.btn, inVp: rows1.inVp, active: a && { tag: a.tag, cls: a.cls, txt: a.txt, inVrl: a.inVrl, fv: a.fv, ring: a.ring } };
  await shot(p, mode, cfg, "career-record");
  await p.evaluate(() => { const b = document.querySelector("#vrl button"); if (b) { b.scrollIntoView({ block: "center" }); b.focus(); } });
  await p.keyboard.press("Enter"); await p.waitForTimeout(250);
  a = await act();
  const rows2 = await p.evaluate(() => { const v = document.querySelector("#vrl"), el = document.activeElement, r = el.getBoundingClientRect(); return { rows: v.querySelectorAll(".vr").length, btn: !!v.querySelector("button"), tabindex: el.getAttribute("tabindex"), inVp: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth }; });
  k.showMore2 = { rows: rows2.rows, btn: rows2.btn, tabindex: rows2.tabindex, inVp: rows2.inVp, active: a && { tag: a.tag, cls: a.cls, txt: a.txt, inVrl: a.inVrl, fv: a.fv, ring: a.ring } };
  // 2. Earlier outcomes (summary)
  await p.evaluate(() => { const s = document.querySelector("main.view details summary"); if (s) s.focus(); });
  await p.keyboard.press("Enter"); await p.waitForTimeout(150);
  let e1 = await act();
  const open1 = await p.evaluate(() => !!document.querySelector("main.view details").open);
  await p.keyboard.press("Space"); await p.waitForTimeout(150);
  const open2 = await p.evaluate(() => !!document.querySelector("main.view details").open);
  k.earlier = { openEnter: open1, openSpace: open2, focusTag: e1 && e1.tag, focusTxt: e1 && e1.txt.slice(0, 20), ring: e1 && e1.ring };
  // 3. Search, filter, clear
  await p.evaluate(() => { const q = document.getElementById("vq"); q.focus(); });
  await p.keyboard.type("clinic"); await p.waitForTimeout(200);
  let s1 = await act();
  const srch = await p.evaluate(() => ({ rows: document.querySelectorAll("#vrl .vr").length, val: document.getElementById("vq").value }));
  await p.evaluate(() => document.getElementById("vt").focus());
  await p.selectOption("#vt", "0"); await p.waitForTimeout(200);
  let s2 = await act();
  const filt = await p.evaluate(() => ({ msg: (document.getElementById("vrl").textContent || "").includes("No matching votes"), rows: document.querySelectorAll("#vrl .vr").length, val: document.getElementById("vt").value }));
  await p.evaluate(() => { document.getElementById("vr-clear").focus(); });
  await p.keyboard.press("Enter"); await p.waitForTimeout(200);
  let s3 = await act();
  const clr = await p.evaluate(() => ({ rows: document.querySelectorAll("#vrl .vr").length, q: document.getElementById("vq").value, v: document.getElementById("vt").value }));
  k.record = {
    search: { rows: srch.rows, val: srch.val, focusId: s1 && s1.id, ring: s1 && s1.ring },
    filter: { noMatch: filt.msg, rows: filt.rows, val: filt.val, focusId: s2 && s2.id },
    clear: { rows: clr.rows, q: clr.q, v: clr.v, focusId: s3 && s3.id, ring: s3 && s3.ring }
  };
  // 4. In-view navigation from History and Office
  const navOf = async () => {
    const found = await p.evaluate(() => {
      const bs = [...document.querySelectorAll("main.view button")].filter(x => /open the chamber/i.test(x.textContent) && x.getBoundingClientRect().width > 0);
      if (!bs.length) return false;
      bs[0].setAttribute("data-ch149-nav", "1"); bs[0].focus(); return true;
    });
    if (!found) return { found: false };
    await p.keyboard.press("Enter"); await p.waitForTimeout(300);
    const r = await p.evaluate(() => ({ screen: document.querySelector("main.view").dataset.screen, scroll: Math.round(document.querySelector(".main").scrollTop) }));
    const a2 = await act();
    return { found: true, screen: r.screen, scroll: r.scroll, activeId: a2 && a2.id, activeTag: a2 && a2.tag, onMain: !!(a2 && a2.id === "main-content") };
  };
  k.navHistory = await navOf();
  await p.evaluate(() => { tab = "Office"; PRO = null; render(); }); await p.waitForTimeout(300);
  k.navOffice = await navOf();
  // 5. Rail navigation keeps focus on the rail button
  k.rail = {};
  for (const label of ["People", "History", "Office"]) {
    await p.evaluate(l => { const b = [...document.querySelectorAll(".rail nav .nv")].find(x => (x.getAttribute("aria-label") || (x.textContent || "").trim()) === l); b.focus(); }, label);
    await p.keyboard.press("Enter"); await p.waitForTimeout(220);
    const a3 = await act();
    k.rail[label] = { screen: await p.evaluate(() => document.querySelector("main.view").dataset.screen), aria: a3 && a3.aria, inRail: a3 && a3.inRail, ring: a3 && a3.ring };
  }
  // 6. Handbook drawer opens from the Guide button, the rail and the H key
  const guideClose = async () => {
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
    const a4 = await act();
    return { closed: await p.evaluate(() => !document.querySelector(".gdw")), active: a4 && { tag: a4.tag, aria: a4.aria, cls: a4.cls, inRail: a4.inRail, ring: a4.ring, fv: a4.fv } };
  };
  await p.evaluate(() => { document.querySelector(".dossier-guide").focus(); });
  await p.keyboard.press("Enter"); await p.waitForTimeout(300);
  k.guideBtnOpen = await p.evaluate(() => ({ open: !!document.querySelector(".gdw"), focus: document.activeElement.tagName + "." + String(document.activeElement.className).slice(0, 20) }));
  k.guideBtnAfter = await guideClose();
  await p.evaluate(() => { [...document.querySelectorAll(".rail .foot button")].find(x => x.getAttribute("aria-label") === "How to play").focus(); });
  await p.keyboard.press("Enter"); await p.waitForTimeout(300);
  k.guideRailOpen = await p.evaluate(() => !!document.querySelector(".gdw"));
  k.guideRailAfter = await guideClose();
  await p.evaluate(() => { [...document.querySelectorAll(".rail nav .nv")].find(x => x.getAttribute("aria-label") === "Office").focus(); });
  await p.keyboard.press("h"); await p.waitForTimeout(300);
  k.hOpen = await p.evaluate(() => !!document.querySelector(".gdw"));
  k.hAfter = await guideClose();
  // 7. Settings, Save/Load, Designs from the rail
  await p.evaluate(() => { [...document.querySelectorAll(".rail .foot button")].find(x => x.getAttribute("aria-label") === "Settings").focus(); });
  await p.keyboard.press("Enter"); await p.waitForTimeout(350);
  k.settingsOpen = await p.evaluate(() => ({ menu: !!document.querySelector(".mn"), act: document.activeElement.tagName + "." + String(document.activeElement.className).slice(0, 20) }));
  await p.keyboard.press("Escape"); await p.waitForTimeout(350);
  a = await act();
  k.settingsAfter = { mnOn: await p.evaluate(() => MN.on), closed: await p.evaluate(() => !document.querySelector(".mn")), active: a && { tag: a.tag, aria: a.aria, inRail: a.inRail, ring: a.ring, fv: a.fv } };
  await p.evaluate(() => { [...document.querySelectorAll(".rail .foot button")].find(x => x.getAttribute("aria-label") === "Save and load").focus(); });
  await p.keyboard.press("Enter"); await p.waitForTimeout(350);
  k.saveOpen = await p.evaluate(() => ({ drawer: !!document.querySelector(".drawer"), menu: !!document.querySelector(".mn") }));
  await p.keyboard.press("Escape"); await p.waitForTimeout(350);
  a = await act();
  k.saveAfter = { closed: await p.evaluate(() => !document.querySelector(".drawer") && !document.querySelector(".mn")), active: a && { tag: a.tag, aria: a.aria, inRail: a.inRail, ring: a.ring, fv: a.fv } };
  await p.evaluate(() => { document.querySelector(".rail .looks").focus(); });
  await p.keyboard.press("Enter"); await p.waitForTimeout(350);
  k.designsOpen = await p.evaluate(() => { const d = [...document.querySelectorAll("dialog")].find(x => x.open); if (!d) return null; const r = d.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom), vw: innerWidth, vh: innerHeight, scrollH: d.scrollHeight, clientH: d.clientHeight, focusInside: !!document.activeElement.closest("dialog") }; });
  await p.keyboard.press("Escape"); await p.waitForTimeout(350);
  a = await act();
  k.designsAfter = { closed: await p.evaluate(() => ![...document.querySelectorAll("dialog")].some(x => x.open)), active: a && { tag: a.tag, aria: a.aria, cls: a.cls, inRail: a.inRail, ring: a.ring, fv: a.fv } };
  return k;
}

async function runPage(browser, cfg, mode) {
  const { ctx, p, errors } = await openCareer(browser, cfg, mode);
  const k = keyOf(cfg);
  const res = { cfg: k, mode, errors };
  try {
    res.base = await p.evaluate(() => {
      const h = s => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193); } return (x >>> 0).toString(16); };
      const s = saveText();
      return { saveLen: s.length, saveHash: h(s), rng: typeof R !== "undefined" ? R : null };
    });
    // A. Report mastheads: History career, History world, Courts federal and state
    res.hero = {};
    res.hero.history = await heroData(p);
    await shot(p, mode, cfg, "history-career");
    await p.evaluate(() => hSet("world")); await p.waitForTimeout(300);
    res.hero.historyWorld = await heroData(p);
    await shot(p, mode, cfg, "history-world");
    await p.evaluate(() => { HSUB = "me"; tab = "Courts"; PRO = null; if (typeof CTV !== "undefined") { CTV = "F"; CTC = null; } render(); }); await p.waitForTimeout(350);
    res.hero.courts = await heroData(p);
    await shot(p, mode, cfg, "courts");
    res.hero.courtsState = await p.evaluate(() => {
      const b = [...document.querySelectorAll("main.view .court-nav button")].find(x => /courts/i.test(x.textContent) && !/federal/i.test(x.textContent));
      if (!b) return { found: false };
      b.focus(); return { found: true, expect: CTN(0), label: b.textContent.trim() };
    });
    if (res.hero.courtsState.found) {
      await p.keyboard.press("Enter"); await p.waitForTimeout(350);
      res.hero.courtsState.hero = await heroData(p);
    }
    await p.evaluate(() => { if (typeof CTV !== "undefined") { CTV = "F"; CTC = null; } });
    // B. Draft textarea keyboard focus clearance
    await p.evaluate(() => { tab = "Draft"; PRO = null; render(); }); await p.waitForTimeout(300);
    await p.evaluate(() => { const t = document.querySelector("main.view textarea"); if (t) { t.setAttribute("data-ch149-ta", "1"); t.focus(); } });
    await p.waitForTimeout(180);
    res.draft = await p.evaluate(() => {
      const t = document.querySelector("[data-ch149-ta]"); if (!t) return null;
      const m = document.querySelector(".main"), bar = document.getElementById("bar");
      const r = t.getBoundingClientRect(), mr = m.getBoundingClientRect(), br = bar.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), mainTop: Math.round(mr.top), mainBottom: Math.round(mr.bottom), barTop: Math.round(br.top), visible: Math.round(Math.min(r.bottom, mr.bottom) - Math.max(r.top, mr.top)), fitsMain: r.top >= mr.top - 1 && r.bottom <= mr.bottom + 1, underBar: r.bottom > br.top + 1 && br.height > 0 && br.top >= mr.top };
    });
    await shot(p, mode, cfg, "draft-focus");
    // C. Tooltip (after only): focus a data-t control on Office
    if (mode === "after") {
      await p.evaluate(() => { tab = "Office"; PRO = null; render(); }); await p.waitForTimeout(250);
      await p.evaluate(() => { const e = document.querySelector("main.view [data-t]"); if (e) e.focus(); });
      await p.waitForTimeout(120);
      res.tip = await p.evaluate(() => {
        const t = document.getElementById("tip"); if (!t) return null;
        const r = t.getBoundingClientRect();
        return { on: t.classList.contains("on"), text: (t.textContent || "").trim().slice(0, 50), w: Math.round(r.width), h: Math.round(r.height), inside: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 };
      });
      await p.evaluate(() => { document.activeElement && document.activeElement.blur(); }); await p.waitForTimeout(140);
      res.tipHidden = await p.evaluate(() => !document.getElementById("tip").classList.contains("on"));
    }
    // D. All 15 tabs: overflow, clipped text, heading, text/control parity, tab screenshots
    res.tabs = [];
    for (const t of TABS) {
      await p.evaluate(tabName => {
        tab = tabName; PRO = null; HLP = 0; MNU = 0;
        if (tabName === "History") HSUB = "me";
        if (typeof CTV !== "undefined") { CTV = "F"; CTC = null; }
        render();
        const m = document.querySelector(".main"); if (m) m.scrollTop = 0;
      }, t);
      await readyView(p,t);
      const d = await p.evaluate(() => {
        const v = document.querySelector("main.view"), m = document.querySelector(".main");
        const vis = e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.display !== "none" && s.visibility !== "hidden" && +s.opacity !== 0 && r.width > 0 && r.height > 0; };
        const controls = [...v.querySelectorAll("button, a[href], input, select, textarea, summary")].filter(vis).length;
        const clipped = [...v.querySelectorAll("*")].filter(e => {
          if (!vis(e)) return false;
          if (e.closest(".sr, .sr-only, [hidden]")) return false;
          if (["INPUT", "TEXTAREA", "SELECT", "SVG", "PATH", "IMG", "CANVAS"].includes(e.tagName)) return false;
          if (e.closest("svg")) return false;
          const hasText = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1);
          if (!hasText) return false;
          const s = getComputedStyle(e);
          if (s.overflowX === "visible" || s.textOverflow === "ellipsis") return false;
          return e.scrollWidth > e.clientWidth + 2;
        }).slice(0, 6).map(e => ({ tag: e.tagName, cls: String(e.className).slice(0, 30), cw: e.clientWidth, sw: e.scrollWidth, txt: (e.textContent || "").trim().slice(0, 30) }));
        const h2 = [...v.querySelectorAll("h2, .ch59-dateline > span")].find(e => vis(e));
        const txt = v.textContent;
        let hash = 0x811c9dc5;
        for (let i = 0; i < txt.length; i++) { hash ^= txt.charCodeAt(i); hash = Math.imul(hash, 0x01000193); }
        return {
          textLen: txt.length, textHash: (hash >>> 0).toString(16), controls, clipped, scrollY: m.scrollHeight, clientY: m.clientHeight, scrollX: m.scrollWidth, clientX: m.clientWidth,
          over: { html: document.documentElement.scrollWidth - document.documentElement.clientWidth, view: v.scrollWidth - v.clientWidth, main: m.scrollWidth - m.clientWidth },
          heading: h2 ? h2.textContent.trim().slice(0, 60) : null
        };
      });
      if (mode === "after" && (t === "History" || t === "Energy")) {
        const start = await p.evaluate(() => {
          const m = document.querySelector(".main");
          m.scrollTop = Math.min(240, m.scrollHeight - m.clientHeight);
          const y = m.scrollTop;
          render();
          return y;
        });
        await readyView(p,t);
        const end = await p.evaluate(() => {
          const m = document.querySelector(".main"), y = m.scrollTop;
          m.scrollTop = 0;
          return y;
        });
        d.scrollCheck = {start, end};
      }
      res.tabs.push({ tab: t, ...d });
      if (mode === "after" && k === TAB_SHOT_CFG) await shot(p, mode, cfg, `tab-${t}`);
    }
    // E. Keyboard continuity suite
    if (KBD.has(k)) {
      res.kbd = await keyboardSuite(p, mode, cfg);
      res.kbdErrors = errors.slice();
    }
    // F. Full tab walk through every screen (after only)
    if (mode === "after" && WALK.has(k)) {
      res.walk = [];
      for (const t of TABS) {
        await p.evaluate(tabName => {
          tab = tabName; PRO = null; HLP = 0; MNU = 0;
          if (tabName === "History") HSUB = "me";
          if (typeof CTV !== "undefined") { CTV = "F"; CTC = null; }
          render();
          const m = document.getElementById("main-content"); if (m) { m.focus(); m.scrollIntoView({ block: "start" }); }
        }, t);
        await p.waitForTimeout(180);
        const stops = [];
        for (let i = 0; i < 70; i++) {
          await p.keyboard.press("Tab"); await p.waitForTimeout(12);
          const a = await p.evaluate(() => {
            const a = document.activeElement; if (!a) return null;
            if (!a.closest("main.view")) return { out: true, tag: a.tagName, txt: (a.getAttribute("aria-label") || a.textContent || "").trim().slice(0, 30) };
            const s = getComputedStyle(a), r = a.getBoundingClientRect(), bar = document.getElementById("bar"), br = bar.getBoundingClientRect(), m = document.querySelector(".main"), mr = m.getBoundingClientRect();
            const inSvg = !!a.closest("svg");
            const ring = (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 1.2) || s.boxShadow !== "none" || a.matches(":focus-visible");
            return {
              out: false, tag: a.tagName, id: a.id, cls: String(a.className).slice(0, 30),
              txt: (a.getAttribute("aria-label") || a.textContent || "").trim().replace(/\s+/g, " ").slice(0, 30),
              ring, inSvg, fv: a.matches(":focus-visible"),
              inVp: r.top >= mr.top - 1 && r.bottom <= mr.bottom + 1 && r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0,
              underBar: br.height > 0 && br.top >= mr.top && r.bottom > br.top + 1 && r.top < br.bottom - 1,
              hasSize: r.width > 0 && r.height > 0
            };
          });
          if (!a || a.out) break;
          stops.push(a);
        }
        const bad = stops.filter(s => !s.ring || !s.inVp || s.underBar || !s.hasSize);
        res.walk.push({ tab: t, stops: stops.length, bad, sample: stops.slice(0, 3).map(s => s.txt) });
      }
    }
    res.after = await p.evaluate(() => {
      const h = s => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193); } return (x >>> 0).toString(16); };
      const s = saveText();
      return { saveLen: s.length, saveHash: h(s), rng: typeof R !== "undefined" ? R : null };
    });
  } finally {
    await ctx.close();
  }
  return res;
}

(async () => {
  await server.listen();
  fs.mkdirSync(out, { recursive: true });
  fs.mkdirSync(path.dirname(receiptPath), { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ["--no-sandbox"] });
  const results = {};
  try {
    for (const cfg of CONFIGS) {
      const k = keyOf(cfg);
      console.log("config", k);
      const before = await runPage(browser, cfg, "before");
      const after = await runPage(browser, cfg, "after");
      results[k] = { before, after };
      check(`[${k}] page errors (before)`, before.errors.length === 0, before.errors);
      check(`[${k}] page errors (after)`, after.errors.length === 0, after.errors);
      // Parity: the refinement changes presentation only
      check(`[${k}] parity save before open`, before.base.saveHash === after.base.saveHash && before.base.saveLen === after.base.saveLen && after.base.saveLen > 1000, { b: before.base.saveHash, a: after.base.saveHash, len: after.base.saveLen });
      check(`[${k}] parity rng before open`, before.base.rng === after.base.rng);
      check(`[${k}] parity save after all interactions`, before.after.saveHash === after.after.saveHash && before.after.saveLen === after.after.saveLen, { b: before.after.saveHash, a: after.after.saveHash });
      check(`[${k}] parity rng after all interactions`, before.after.rng === after.after.rng);
      for (let i = 0; i < TABS.length; i++) {
        check(`[${k}] parity text ${TABS[i]}`, before.tabs[i].textHash === after.tabs[i].textHash && before.tabs[i].textLen === after.tabs[i].textLen && after.tabs[i].textLen > 100, { b: before.tabs[i].textHash, a: after.tabs[i].textHash, len: after.tabs[i].textLen });
        check(`[${k}] parity controls ${TABS[i]}`, before.tabs[i].controls === after.tabs[i].controls, { b: before.tabs[i].controls, a: after.tabs[i].controls });
      }
      // All tabs: overflow, clipped text, heading (after)
      for (const t of after.tabs) {
        check(`[${k}] ${t.tab} no horizontal overflow`, t.over.html <= 0 && t.over.view <= 1 && t.over.main <= 1, t.over);
        check(`[${k}] ${t.tab} no clipped text`, t.clipped.length === 0, t.clipped);
        check(`[${k}] ${t.tab} visible screen heading`, !!t.heading, { heading: t.heading });
      }
      // Report masthead: after is a compact visible masthead with title, kicker, period, art
      const heroOk = (name, h, title, kicker) => {
        check(`[${k}] ${name} masthead geometry`, !!h && h.exists && h.h >= 60 && h.h <= 150 && h.overflowX <= 1, h && { h: h.h, w: h.w, over: h.overflowX });
        check(`[${k}] ${name} masthead title`, !!(h && h.h2 && h.h2.inHero && h.h2.txt === title && h.h2.fs >= 22), h && h.h2);
        check(`[${k}] ${name} masthead kicker`, !!(h && h.kicker === kicker), h && h.kicker);
        check(`[${k}] ${name} masthead period`, !!(h && h.period && /^Q[1-4] 20\d\d$/.test(h.period) && h.issueInHero), h && { period: h.period, inHero: h.issueInHero });
        check(`[${k}] ${name} masthead emblem and art`, !!(h && h.emblem >= 36 && h.scene && h.scene.natural > 0 && h.scene.h >= 50), h && { emblem: h.emblem, scene: h.scene });
      };
      heroOk("History career", after.hero.history, "Personal political record", "Federalis archives");
      heroOk("History world", after.hero.historyWorld, "National almanac", "Federalis archives");
      check(`[${k}] History world single masthead`, after.hero.historyWorld.datelineH === 0, { datelineH: after.hero.historyWorld.datelineH });
      heroOk("Courts", after.hero.courts, "U.S. Supreme Court", "Judicial branch");
      if (after.hero.courtsState.found) {
        check(`[${k}] Courts state masthead title`, !!(after.hero.courtsState.hero && after.hero.courtsState.hero.h2 && after.hero.courtsState.hero.h2.txt === after.hero.courtsState.expect), { expect: after.hero.courtsState.expect, got: after.hero.courtsState.hero && after.hero.courtsState.hero.h2 });
        check(`[${k}] Courts state masthead geometry`, !!(after.hero.courtsState.hero && after.hero.courtsState.hero.h >= 60 && after.hero.courtsState.hero.h <= 150 && after.hero.courtsState.hero.overflowX <= 1), after.hero.courtsState.hero && { h: after.hero.courtsState.hero.h, over: after.hero.courtsState.hero.overflowX });
      }
      // Base proves the defects (so the checks above can fail)
      check(`[${k}] base History blank strip proven`, before.hero.history.exists && before.hero.history.h >= 80 && before.hero.history.h2 === null, { h: before.hero.history.h, h2: before.hero.history.h2 });
      check(`[${k}] base Courts missing title proven`, before.hero.courts.exists && before.hero.courts.h <= 2 && before.hero.courts.h2 === null, { h: before.hero.courts.h, h2: before.hero.courts.h2 });
      check(`[${k}] base History world blank strip proven`, before.hero.historyWorld.exists && before.hero.historyWorld.h2 === null, { h: before.hero.historyWorld.h });
      // Draft focus clearance
      check(`[${k}] Draft textarea focus fully visible`, !!(after.draft && after.draft.fitsMain && !after.draft.underBar && after.draft.visible === after.draft.h), after.draft);
      if (k === "1280x720-sc100-ts125") {
        check(`[${k}] base Draft textarea clipped proven`, !!(before.draft && !before.draft.fitsMain), before.draft);
      }
      // Tooltip
      if (after.tip) {
        check(`[${k}] tooltip visible and clamped on focus`, after.tip.on && after.tip.inside && after.tip.text.length > 0, after.tip);
        check(`[${k}] tooltip hides on blur`, after.tipHidden === true);
      } else check(`[${k}] tooltip element exists on focus`, false);
      for(const row of after.tabs.filter(r=>r.scrollCheck)){
        const {start,end}=row.scrollCheck;
        check(`[${k}] ${row.tab} retains scroll on rerender`, (row.scrollY<=row.clientY || start>0) && Math.abs(start-end)<=1, row.scrollCheck);
      }
      // Keyboard continuity
      if (KBD.has(k)) {
        const B = before.kbd, A = after.kbd;
        check(`[${k}] kbd no page errors`, (A.errors || []).length === 0 && (B.errors || []).length === 0, A.errors);
        // Show more
        check(`[${k}] Show more moves 25 -> 50 rows`, B.showMore1.rows === 25 + 25 && A.showMore1.rows === 50 && B.showMore2.rows === 60 && A.showMore2.rows === 60, { b: [B.showMore1.rows, B.showMore2.rows], a: [A.showMore1.rows, A.showMore2.rows] });
        check(`[${k}] base Show more loses focus proven`, B.showMore1.active.tag === "BODY" && B.showMore2.active.tag === "BODY", B.showMore1.active);
        check(`[${k}] Show more keeps focus on new button`, A.showMore1.active.inVrl && A.showMore1.active.tag === "BUTTON" && A.showMore1.active.fv && A.showMore1.active.ring && A.showMore1.inVp, A.showMore1);
        check(`[${k}] Show more keeps focus on last row when exhausted`, A.showMore2.active.inVrl && A.showMore2.active.tag === "DIV" && A.showMore2.tabindex === "-1" && A.showMore2.active.fv && A.showMore2.active.ring && A.showMore2.inVp, A.showMore2);
        // Earlier outcomes
        check(`[${k}] Earlier outcomes toggles with Enter/Space and keeps focus`, B.earlier.openEnter && !B.earlier.openSpace && B.earlier.focusTag === "SUMMARY" && A.earlier.openEnter && !A.earlier.openSpace && A.earlier.focusTag === "SUMMARY" && A.earlier.ring, { b: B.earlier, a: A.earlier });
        // Search/filter/clear
        check(`[${k}] record search stays in place`, A.record.search.rows === 1 && A.record.search.focusId === "vq" && A.record.search.ring && A.record.search.val === "clinic", A.record.search);
        check(`[${k}] record filter narrows to no match`, A.record.filter.noMatch && A.record.filter.rows === 0 && A.record.filter.val === "0" && A.record.filter.focusId === "vt", A.record.filter);
        check(`[${k}] clear restores record and focus`, A.record.clear.rows === 25 && A.record.clear.q === "" && A.record.clear.v === "all" && A.record.clear.focusId === "vq" && A.record.clear.ring, A.record.clear);
        // In-view nav
        for (const n of ["navHistory", "navOffice"]) {
          check(`[${k}] ${n} reached Legislature`, A[n].found && A[n].screen === "Legislature" && A[n].scroll === 0, A[n]);
          check(`[${k}] base ${n} loses focus proven`, B[n].found && !B[n].onMain && B[n].activeTag === "BODY", B[n]);
          check(`[${k}] ${n} moves focus to main content`, A[n].onMain && A[n].activeId === "main-content", A[n]);
        }
        // Rail navigation
        for (const label of ["People", "History", "Office"]) {
          check(`[${k}] rail ${label} keeps focus and changes screen`, A.rail[label].screen === label && A.rail[label].inRail && A.rail[label].aria === (label === "Office" ? "Office" : label) && A.rail[label].ring, A.rail[label]);
        }
        // Guide drawer
        check(`[${k}] Guide button opens drawer and focuses inside`, A.guideBtnOpen.open && /^BUTTON/.test(A.guideBtnOpen.focus), A.guideBtnOpen);
        check(`[${k}] base Guide close loses focus proven`, B.guideBtnAfter.closed && B.guideBtnAfter.active.tag === "BODY", B.guideBtnAfter);
        check(`[${k}] Guide button close returns focus`, A.guideBtnAfter.closed && A.guideBtnAfter.active.tag === "BUTTON" && A.guideBtnAfter.active.aria === "Guide to this screen" && A.guideBtnAfter.active.fv, A.guideBtnAfter);
        check(`[${k}] Guide rail close returns focus`, A.guideRailOpen && A.guideRailAfter.closed && A.guideRailAfter.active.aria === "How to play" && A.guideRailAfter.active.inRail, A.guideRailAfter);
        check(`[${k}] H-key guide close returns focus`, A.hOpen && A.hAfter.closed && A.hAfter.active.aria === "Office" && A.hAfter.active.inRail && A.hAfter.active.fv, A.hAfter);
        // Settings / Save / Designs
        check(`[${k}] Settings opens from rail`, A.settingsOpen.menu, A.settingsOpen);
        check(`[${k}] base Settings close loses focus proven`, B.settingsAfter.closed && B.settingsAfter.active.tag === "BODY", B.settingsAfter);
        check(`[${k}] Settings close returns focus to rail`, A.settingsAfter.closed && A.settingsAfter.mnOn === 0 && A.settingsAfter.active.tag === "BUTTON" && A.settingsAfter.active.aria === "Settings" && A.settingsAfter.active.inRail && A.settingsAfter.active.fv, A.settingsAfter);
        check(`[${k}] Save/Load opens and Escape closes`, A.saveOpen.drawer && A.saveAfter.closed, { open: A.saveOpen, after: A.saveAfter });
        check(`[${k}] Save/Load close returns focus to rail`, A.saveAfter.active.tag === "BUTTON" && A.saveAfter.active.aria === "Save and load" && A.saveAfter.active.inRail && A.saveAfter.active.fv, A.saveAfter);
        check(`[${k}] Designs dialog fits viewport and focuses inside`, !!(A.designsOpen && A.designsOpen.x >= 0 && A.designsOpen.y >= 0 && A.designsOpen.focusInside && A.designsOpen.bottom <= A.designsOpen.vh) && A.designsAfter.closed, { open: A.designsOpen, after: A.designsAfter });
        check(`[${k}] Designs close returns focus to rail`, A.designsAfter.active.tag === "BUTTON" && A.designsAfter.active.aria === "Designs" && A.designsAfter.active.inRail && A.designsAfter.active.fv, A.designsAfter);
      }
      // Full tab walk
      if (after.walk) {
        for (const w of after.walk) {
          check(`[${k}] tab walk ${w.tab} focus ring, viewport and clearance`, w.stops > 0 && w.bad.length === 0, { stops: w.stops, bad: w.bad.slice(0, 4), sample: w.sample });
        }
      }
    }
  } finally {
    await browser.close();
    if (typeof server.close === "function") server.close();
  }
  for (const tabName of ["History","Energy"]) {
    const offsets=Object.values(results).map(r=>r.after.tabs.find(row=>row.tab===tabName).scrollCheck.start);
    console.log("Scroll offsets",tabName,offsets.join(","));
    check(tabName+" scrolled in at least one desktop configuration",offsets.some(y=>y>0),offsets);
  }
  const receipt = {
    harness: "candidate-qa/ch149-interface-refinement.cjs",
    generatedAt: new Date().toISOString(),
    base: "cdcc6398bcffa3f654b541c5768222a759f802dd",
    configs: CONFIGS.map(keyOf),
    checkCount: checks.length,
    failureCount: failures.length,
    failures,
    screenshots: shots,
    checks,
    results
  };
  fs.writeFileSync(receiptPath, JSON.stringify(receipt, null, 1));
  console.log(`\nCH149 interface refinement: ${checks.length} checks, ${failures.length} failures, ${shots.length} screenshots`);
  console.log("receipt:", receiptPath);
  if (failures.length) { console.log(JSON.stringify(failures.slice(0, 12), null, 1)); process.exit(1); }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
