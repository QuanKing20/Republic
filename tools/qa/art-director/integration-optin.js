"use strict";
// EXECUTIVE-L2-OPT-IN-INTEGRATION.
//
//   node tools/qa/art-director/integration-optin.js
//
// The accepted L2 desk, mounted in the shipped game behind a player setting, on the current integrated-alpha
// revision. The questions this answers, in order:
//
//   1. is the shipped Executive screen still what a player sees before turning anything on;
//   2. does the setting persist, survive a reload and a save round trip, and switch back in one frame;
//   3. does the desk draw for a President and a Governor, and the observer's dossier for someone out of office;
//   4. do navigation, a quarter advance and a role change keep the page working;
//   5. does it draw with the accepted L2 composition (and the four refinements the independent critic listed)
//      at both desktop widths, without unreachable controls, low-contrast text or sideways overflow;
//   6. does every control on the desk act through the game's own handlers.
//
// It writes QA/screenshots/art-executive-optin/evidence.json and the captures beside it. Every measurement is
// attached to the exact file blobs it was taken from; the test file re-reads them.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { execSync } = require("child_process");
const { chromium } = require("playwright");
const { a11y, signature } = require("./probe");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.resolve(ROOT, "QA/screenshots/art-executive-optin");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const blob = f => {
  const b = Buffer.from(fs.readFileSync(f).toString("utf8").replace(/\r\n/g, "\n"));
  return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex");
};
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const git = (...a) => execSync("git " + a.join(" "), { cwd: ROOT }).toString().trim();
const stage = m => process.stderr.write("[optin " + new Date().toISOString().slice(11, 19) + "] " + m + "\n");

const SOURCE = {
  desk: "src/exdesk.js",
  styles: "src/exdesk.css",
  adapter: "src/exview.js",
  menu: "src/menu.js",
  entry: "index.html",
  accepted: "tools/qa/art-director/prototypes/executive.js",
  acceptedStyles: "tools/qa/art-director/prototypes/executive-l2.css",
};

// The composition the desks were accepted as, restated as text the page must contain. If a refinement is ever
// dropped, its check goes red rather than quietly reverting.
const EXPECT = {
  pres: { kicker: "THE PRESIDENT’S MORNING BRIEF", role: "role-pres", heading: "Decisions on your desk" },
  gov: { kicker: "THE GOVERNOR’S WORKING PAPERS", role: "role-gov", heading: "Decisions on your desk" },
  obs: { phrase: "not in the executive branch" },
};

const BOOT = ({ role, quarters }) => {
  // Same documented fixture as the accepted integration runner, re-read on this base. Everything it touches is
  // model state: no saved field is added and the desk only reads what the game already keeps.
  newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(21, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = []; G.en = null;
  if (role === "pres") { G.off = 2; syncSeat(); setExec("pres", G.me); }
  if (role === "gov") { G.off = 1; setExec("gov", G.me); }
  if (role === "obs") { G.off = 0; }
  for (let i = 0; i < quarters; i++) tick(1);
  G.en = null;
  if (role !== "obs") {
    // One paper for the signature desk: a real filed bill moved to the executive's desk, as passage would.
    const ch = role === "pres" ? "USH" : "SH";
    // Two papers, so the signature desk is a spread and not a single sheet (the refinement only shows with two).
    const lvl = role === "pres" ? "F" : "S";
    const bills = [G.bills.find(b => b.ch === ch), G.bills.find(b => b.ch === ch && b.st !== "exec" && b.id !== (G.bills.find(x => x.ch === ch) || {}).id)];
    for (const bill of bills) if (bill) { bill.st = "exec"; bill.lvl = lvl; bill.fin = bill.p; bill.wait = 1; }
    if (!G.bills.some(b => b.st === "exec") && G.bills[0]) { G.bills[0].st = "exec"; G.bills[0].lvl = lvl; G.bills[0].fin = G.bills[0].p; G.bills[0].wait = 1; }
    if (typeof bOpen === "function" && !(G.ex.bud && G.ex.bud.st !== "done")) { try { bOpen(); bTally(); } catch (e) {} }
  }
  G.cap = 4;
  tab = "Executive";
  render();
  return { role, ex: typeof exLv === "function" ? exLv() : null, bills: G.bills.filter(b => b.st === "exec").length, q: G.n.q };
};

/** Read the page as a player would have it, plus the measurements the gates need. */
function read() {
  // The settings screen is a menu, not a workspace: it has no main.view, and the switch must still be readable
  // from there.
  const settingRow = (() => {
    const sw = document.querySelector('[aria-label="Executive desk (preview)"]');
    return sw ? { checked: sw.getAttribute("aria-checked"), role: sw.getAttribute("role") } : null;
  })();
  const storage = (() => { try { return JSON.parse(localStorage.getItem("rpsSet") || "{}"); } catch (e) { return {}; } })();
  const view = document.querySelector("main.view");
  if (!view) {
    return { noView: true, production: false, board: false, observer: false, dir: document.body.getAttribute("data-exp"),
      settingRow, storage, adapter: window.EXVIEW ? EXVIEW.state() : null, reach: [], overline: [], deskLinks: [], sheetHeights: [], text: "" };
  }
  const board = !!view.querySelector(".xp-L2-board");
  const observer = !!view.querySelector(".xp-LO");
  const reach = [...view.querySelectorAll("button, a[href], select")].map(el => {
    const r = el.getBoundingClientRect();
    return { tag: el.tagName.toLowerCase(), text: (el.textContent || "").trim().slice(0, 32), w: r.width, h: r.height, shown: !!(r.width && r.height) };
  });
  const rail = view.querySelector(".xp-L2-rail"), deskCol = view.querySelector(".xp-L2-desk");
  const jump = view.querySelector(".xp-L2-jumps b");
  const sheetHeights = [...view.querySelectorAll(".xp-L2-sheet")].map(e => Math.round(e.getBoundingClientRect().height));
  return {
    board, observer, dir: document.body.getAttribute("data-exp"),
    production: !board && !observer && !!view.querySelector(".c"),
    kicker: (view.querySelector(".xp-L2-plate-t small") || {}).textContent || "",
    role: ((view.querySelector(".xp") || {}).className || ""),
    headings: [...view.querySelectorAll("h2,h3")].map(h => h.textContent.trim().replace(/\s+/g, " ")).slice(0, 10),
    overline: [...view.querySelectorAll(".xp-L2-overline")].map(e => e.textContent.trim()),
    deskLinks: [...view.querySelectorAll(".xp-L2-desklinks span")].map(s => s.textContent.trim()),
    jumpClamped: jump ? getComputedStyle(jump).webkitLineClamp : "",
    railBesideDesk: !!(rail && deskCol) && rail.getBoundingClientRect().left > deskCol.getBoundingClientRect().left + 40,
    sheetHeights,
    sheetAlign: (() => { const g = view.querySelector(".xp-L2-sheets"); return g ? getComputedStyle(g).alignItems : ""; })(),
    overflowX: Math.max(0, view.scrollWidth - view.clientWidth),
    text: (view.textContent || "").replace(/\s+/g, " ").slice(0, 400),
    adapter: window.EXVIEW ? EXVIEW.state() : null,
    storage,
    settingRow,
    reach,
  };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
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
    await Promise.race([Promise.allSettled([...document.images].map(i => i.decode())), new Promise(r => setTimeout(r, 3000))]);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  const shot = async name => {
    const f = path.join(OUT, name + ".png");
    await page.screenshot({ path: f });
    return { file: rel(f), sha256: sha(fs.readFileSync(f)), bytes: fs.statSync(f).size };
  };

  const rejects = [], shots = {}, roles = {}, interactions = {}, gates = {};
  const check = (ok, msg) => { if (!ok) rejects.push(msg); return ok; };

  // ------------------------------------------------------------------ 1. the default, before anything is turned on
  stage("default screen");
  const fresh = await page.evaluate(() => ({ st: ST, row: !!document.querySelector('[aria-label="Executive desk (preview)"]') }));
  check(fresh.st.ex2 === 0 || fresh.st.ex2 === undefined, "the preview is on by default");
  const booted = await page.evaluate(BOOT, { role: "pres", quarters: 4 });
  await settle();
  const prod = await page.evaluate(read);
  check(prod.production, "the shipped Executive screen is not what a player sees by default");
  check(!prod.board && prod.dir === null, "the preview drew although its setting is off");
  gates.defaultOff = { production: prod.production, dir: prod.dir, ex: booted.ex };

  // the setting exists and says it is off
  await page.evaluate(() => mnGo("set"));
  const before = await page.evaluate(read);
  gates.settingRow = before.settingRow;
  check(!!before.settingRow, "Settings has no Executive desk row");
  check(before.settingRow && before.settingRow.checked === "false", "the Executive desk switch does not start off");

  // ------------------------------------------------------------------ 2. turn it on with a real click
  stage("enable by pointer");
  await page.click('[aria-label="Executive desk (preview)"]');
  const afterToggle = await page.evaluate(read);
  check(!!(afterToggle.storage && afterToggle.storage.ex2 === 1), "the setting was not written to rpsSet");
  await page.evaluate(() => { mnClose(); tab = "Executive"; render(); });
  await settle();
  const on = await page.evaluate(read);
  check(on.board, "the desk did not draw after the setting was turned on");
  check(on.dir === "L2", "the page does not wear the L2 stylesheet");
  gates.pointerEnable = { stored: afterToggle.storage.ex2, mounted: on.board, top: on.adapter && on.adapter.top };

  // ------------------------------------------------------------------ 3. roles × widths
  stage("roles");
  for (const role of ["pres", "gov", "obs"]) {
    roles[role] = {};
    for (const [w, h] of [[1440, 900], [1920, 1080]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(BOOT, { role, quarters: 4 });
      await page.evaluate(() => { if (!ST.ex2) EXVIEW.set(1); });
      await settle();
      const m = await page.evaluate(read);
      const a = await page.evaluate(a11y);
      const sig = await page.evaluate(signature);
      const key = role + "@" + w;
      // The shipped capture is taken while the preview is actually off, and the preview capture after it is back
      // on — otherwise the "production" image would be a second picture of the preview.
      await page.evaluate(() => { EXVIEW.set(0); });
      await settle();
      const p = await page.evaluate(read);
      shots["production-" + key] = await shot("production-" + key);
      await page.evaluate(() => { EXVIEW.set(1); });
      await settle();
      shots[key] = await shot(key);
      // The signature spread sits below the memoranda; one scrolled capture proves the short sheet keeps its own
      // height instead of being stretched to the taller one (the refinement is invisible above the fold).
      if (role === "gov" && w === 1920) {
        await page.evaluate(() => { const s = document.querySelector("#xp-L2-signature"); if (s) s.scrollIntoView({ block: "start" }); });
        await settle();
        shots["gov@1920-signature"] = await shot("gov@1920-signature");
        await page.evaluate(() => { const c = document.querySelector(".shell > .main"); if (c) c.scrollTop = 0; });
      }
      roles[role][w] = {
        dir: m.dir, board: m.board, observer: m.observer, kicker: m.kicker, roleClass: m.role,
        overline: m.overline, deskLinks: m.deskLinks, jumpClamped: m.jumpClamped,
        railBesideDesk: m.railBesideDesk, sheetHeights: m.sheetHeights, sheetAlign: m.sheetAlign,
        overflowX: m.overflowX, lowContrast: a.lowContrastTotal, lowSample: a.lowContrast.slice(0, 3),
        unnamed: a.unnamed, missingHandlers: a.missingHandlers, controls: a.controls, focusable: a.focusable,
        hiddenControls: m.reach.filter(r => !r.shown).length,
        blocks: sig.blocks, head: sig.heads.slice(0, 4), productionBlocks: p.production ? 1 : 0,
        productionText: p.text.slice(0, 90),
      };
      if (role === "obs") {
        check(m.observer && !m.board, key + ": someone out of office was given the desk");
        check(/not in the executive branch/i.test(m.text), key + ": the observer page does not state the branch is not theirs");
      } else {
        check(m.board, key + ": the desk did not draw");
        check(m.dir === "L2", key + ": wrong stylesheet " + m.dir);
        check(m.kicker.includes(EXPECT[role].kicker), key + ": the kicker is not the accepted composition (" + m.kicker + ")");
        check(m.role.includes(EXPECT[role].role), key + ": wrong role class (" + m.role + ")");
        check(m.headings.some(x => x === EXPECT[role].heading), key + ": the desk heading is missing");
        check(!p.board && p.production, key + ": the shipped screen did not come back when the preview was switched off");
      }
      check(m.overflowX === 0, key + ": the page scrolls sideways by " + m.overflowX + "px");
      check(a.lowContrastTotal === 0, key + ": " + a.lowContrastTotal + " text nodes below AA " + JSON.stringify(a.lowContrast.slice(0, 3)));
      check(a.missingHandlers.length === 0, key + ": handlers named on the page do not exist: " + a.missingHandlers.join(", "));
      check(m.reach.every(r => r.shown), key + ": " + m.reach.filter(r => !r.shown).length + " controls have no box");
    }
    const c1440 = roles[role][1440], c1920 = roles[role][1920];
    if (role !== "obs") {
      // The polish replaced the kicker above every title with the section's number on the rule, and the index now
      // reaches the programme (07); the test's meaning is unchanged: every section is numbered, in order, once.
      check(c1440.overline.join("|") === "01|02|03|04|05|06|07", role + ": the desk sections are not numbered in order (" + c1440.overline.join("|") + ")");
      check(c1440.deskLinks.join(",") === "02,03,04,05,06,07", role + ": the desk index skips a section (" + c1440.deskLinks.join(",") + ")");
      check(c1440.jumpClamped === "none" || c1440.jumpClamped === "", role + ": a queue title is still clamped to lines");
      check(c1440.railBesideDesk, role + "@1440: the queue is not beside the desk");
      // The refinement is that a short sheet keeps its own height instead of being stretched to the taller one.
      if (role === "gov") check(c1920.sheetAlign === "start", "gov@1920: the short sheet still stretches to the taller one (align-items " + c1920.sheetAlign + ")");
    }
  }

  // ------------------------------------------------------------------ 4. the desk acts through the game's handlers
  stage("interactions");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(BOOT, { role: "pres", quarters: 4 });
  await page.evaluate(() => { if (!ST.ex2) EXVIEW.set(1); });
  await settle();
  const actOn = async (name, fn) => {
    const r = await page.evaluate(fn);
    interactions[name] = r;
    check(r && r.ok, "interaction " + name + " failed: " + JSON.stringify(r));
  };
  await actOn("budgetStep", () => {
    const before = JSON.stringify(G.ex.bud && G.ex.bud.req);
    const b = document.querySelector("main.view [onclick^=\"bSet(\"]");
    if (!b) return { ok: false, why: "no budget step on the desk" };
    b.click();
    return { ok: JSON.stringify(G.ex.bud && G.ex.bud.req) !== before, remounted: !!document.querySelector(".xp-L2-board") };
  });
  await actOn("signature", () => {
    const btn = document.querySelector("main.view [onclick^=\"setAct('x\"]");
    if (!btn) return { ok: false, why: "no bill to sign" };
    // Sign the bill whose own paper carries this control, not whichever bill the model lists first.
    const id = +(btn.getAttribute("onclick").match(/setAct\('x(\d+)'/) || [])[1];
    const b = G.bills.find(x => x.id === id);
    btn.click();
    // On this base the pen records the decision and the quarter carries it out (the shipped desk behaves the same),
    // so the record is the evidence that the real handler acted.
    return { ok: G.act["x" + id] === 1 || (!!b && b.st !== "exec"), id, recorded: G.act["x" + id], state: b && b.st };
  });
  await actOn("decision", () => {
    const it = typeof openI === "function" ? openI().find(i => i.k === "exec" && i.opts && i.opts.length) : null;
    const btn = document.querySelector("main.view .xp-L2-opt");
    if (!btn) return { ok: !it, why: it ? "a decision has options but no button" : "none to exercise" };
    btn.click();
    return { ok: true };
  });
  await actOn("queueJump", () => {
    const a = document.querySelector("main.view .xp-L2-jump[href^=\"#xp-L2-\"]");
    if (!a) return { ok: false, why: "no queue entry" };
    a.click();
    return { ok: true, target: a.getAttribute("href"), board: !!document.querySelector(".xp-L2-board") };
  });
  await actOn("courtsLink", () => {
    const b = [...document.querySelectorAll("main.view button")].find(x => x.textContent.trim() === "The courts");
    if (!b) return { ok: false, why: "no courts link" };
    b.click();
    const ok = tab === "Courts";
    tab = "Executive"; render();
    return { ok };
  });

  // focus and scroll survive a re-render
  const focus = await page.evaluate(() => {
    const b = document.querySelector("main.view [onclick^=\"bSet(\"]");
    if (!b) return { ok: false, why: "no control to focus" };
    b.focus();
    const col = document.querySelector(".shell > .main");
    if (col) col.scrollTop = 260;
    const wanted = col ? col.scrollTop : 0;
    render();
    const a = document.activeElement, now = document.querySelector(".shell > .main");
    return { ok: a && a.getAttribute("onclick") === b.getAttribute("onclick"), scroll: now ? now.scrollTop : 0, wanted };
  });
  check(focus.ok, "focus was lost after a desk re-render");
  check(focus.wanted > 0 && focus.scroll === focus.wanted, "the column jumped back to the top on a desk re-render (" + focus.scroll + " of " + focus.wanted + ")");
  gates.focus = focus;

  // ------------------------------------------------------------------ 5. navigation and a quarter
  stage("navigation and quarters");
  const nav = await page.evaluate(() => {
    tab = "Legislature"; render();
    const away = { board: !!document.querySelector(".xp-L2-board"), dir: document.body.getAttribute("data-exp") };
    tab = "Executive"; render();
    const back = { board: !!document.querySelector(".xp-L2-board"), dir: document.body.getAttribute("data-exp") };
    return { away, back };
  });
  check(!nav.away.board && nav.away.dir === null, "the desk stayed drawn on another tab");
  check(nav.back.board && nav.back.dir === "L2", "the desk did not come back on returning to Executive");
  gates.navigation = nav;

  const quarter = await page.evaluate(() => {
    const before = (document.querySelector(".xp-L2-plate-t span") || {}).textContent || "";
    const beforeSlots = document.querySelector(".xp-L2-slots b") ? +document.querySelector(".xp-L2-slots b").textContent : null;
    tick(1); G.cap = 4; render();
    const after = (document.querySelector(".xp-L2-plate-t span") || {}).textContent || "";
    return { before, after, beforeSlots, q: G.n.q, board: !!document.querySelector(".xp-L2-board") };
  });
  check(quarter.board, "the desk lost its mount after a quarter advanced");
  check(quarter.before !== quarter.after, "the desk's date did not follow the quarter (" + quarter.before + " → " + quarter.after + ")");
  gates.quarter = quarter;

  // ------------------------------------------------------------------ 6. role transition, persistence, save recovery
  stage("transition and persistence");
  const transition = await page.evaluate(() => {
    const asPresident = !!document.querySelector(".xp-L2-board");
    setExec("pres", null); G.off = 0; render();
    const out = { board: !!document.querySelector(".xp-L2-board"), observer: !!document.querySelector(".xp-LO") };
    G.off = 2; setExec("pres", G.me); render();
    const back = { board: !!document.querySelector(".xp-L2-board") };
    return { asPresident, out, back };
  });
  check(transition.asPresident && transition.out.observer && !transition.out.board, "leaving office did not hand the tab to the observer page");
  check(transition.back.board, "taking office again did not draw the desk");
  gates.transition = transition;

  const saved = await page.evaluate(() => saveText());
  const savedBytes = Buffer.byteLength(saved, "utf8");
  await page.reload();
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  const persisted = await page.evaluate(() => ({ st: ST.ex2, stored: JSON.parse(localStorage.getItem("rpsSet") || "{}").ex2 }));
  check(persisted.st === 1 && persisted.stored === 1, "the setting did not survive a reload");
  const recovered = await page.evaluate(t => {
    const ok = loadText(t);
    tab = "Executive"; render();
    return { ok, board: !!document.querySelector(".xp-L2-board"), observer: !!document.querySelector(".xp-LO"), round: saveText() === t };
  }, saved);
  check(recovered.ok, "the saved career did not load after a reload");
  check(recovered.board, "the desk did not draw on the recovered career");
  check(recovered.round, "the save changed when loaded and saved again");
  gates.persistence = { ...persisted, recovered: { ok: recovered.ok, board: recovered.board, round: recovered.round }, savedBytes };

  // ------------------------------------------------------------------ 7. the fallback is immediate and complete
  stage("fallback");
  const fallback = await page.evaluate(() => {
    EXVIEW.set(0);
    const off = { board: !!document.querySelector(".xp-L2-board"), dir: document.body.getAttribute("data-exp"), production: !!document.querySelector("main.view .c"), top: getComputedStyle(document.documentElement).getPropertyValue("--exl2-top").trim() };
    EXVIEW.set(1);
    const back = { board: !!document.querySelector(".xp-L2-board") };
    return { off, back, state: EXVIEW.state() };
  });
  check(!fallback.off.board && fallback.off.dir === null && fallback.off.production, "switching the preview off did not restore the shipped screen");
  check(fallback.off.top === "", "the preview's header offset survived the fallback");
  check(fallback.back.board, "switching the preview back on did not draw it again");
  gates.fallback = fallback;

  await browser.close();

  // ------------------------------------------------------------------ evidence
  for (const [name, f] of Object.entries(SOURCE)) check(fs.existsSync(path.join(ROOT, f)), "source file missing: " + f);
  const source = Object.fromEntries(Object.entries(SOURCE).map(([k, f]) => [k, { file: f, gitBlob: blob(path.join(ROOT, f)) }]));
  const evidence = {
    schema: "federalis.art.executive-optin/1",
    at: new Date().toISOString(),
    screen: "Executive",
    candidate: "L2 (accepted at 8cb41169) behind a player setting",
    base: { branch: "chatgpt/integrated-alpha", revision: base },
    head,
    setting: { key: "ex2", storage: "rpsSet", default: 0, row: "Executive desk (preview)", path: "Settings → Display" },
    source,
    roles, gates, interactions,
    shots: Object.fromEntries(Object.entries(shots).map(([k, v]) => [k, v])),
    errors: errors.slice(0, 10),
    rejects,
  };
  fs.writeFileSync(path.join(OUT, "evidence.json"), JSON.stringify(evidence, null, 1) + "\n");
  if (errors.length) rejects.push("page errors: " + errors.slice(0, 3).join(" | "));
  console.log(JSON.stringify({
    base, head, roles: Object.fromEntries(Object.entries(roles).map(([r, v]) => [r, Object.fromEntries(Object.entries(v).map(([w, m]) => [w, { board: m.board, observer: m.observer, dir: m.dir, overline: m.overline.length, overflow: m.overflowX, low: m.lowContrast, controls: m.controls }]))])),
    gates, interactions, rejects, errors: errors.slice(0, 5),
  }, null, 1));
  if (rejects.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
