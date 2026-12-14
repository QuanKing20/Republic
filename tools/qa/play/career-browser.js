"use strict";
// Browser gameplay: play a whole career through the real interface (clicks and typing, no state editing after setup) and
// record what the player actually sees: bills filed, negotiations held, deals recorded, laws, elections, campaign money,
// console errors and screenshots.
//
//   node tools/qa/play/career-browser.js --st=OH --pt=D --sd=8 --start=office --q=40
//   node tools/qa/play/career-browser.js --st=OH --pt=D --sd=8 --start=citizen --q=48 --tag=citizen
//   node tools/qa/play/career-browser.js --controlled=ush ...     (labelled CONTROLLED: seated in the U.S. House to reach federal play)
//
// Use --wizard to start via the actual setup screens. Without it the fixture injects the new-game configuration. Every subsequent action is a
// click on a button or a field the player can use. A movement this script cannot perform through the interface is recorded
// in `skipped` rather than faked.
const { chromium } = require("playwright");
const path = require("node:path"), fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { execFileSync } = require("node:child_process");
const intel = require("../lab/intel");

const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const CFG = { st: opt.st || "OH", pt: opt.pt || "D", sd: +(opt.sd || 8), start: opt.start || "office", se: opt.se || "comp", nm: opt.nm || "Jordan Ellis", age: +(opt.age || 45), pri: ["edu", "hlt"], ix: +(opt.ix != null ? opt.ix : -32), bg: opt.bg || "teacher" };
const Q = +(opt.q || 40), controlled = opt.controlled ? String(opt.controlled) : null;
const tag = opt.tag || `${CFG.start}-${CFG.st}-${CFG.pt}-${CFG.sd}`;
const ROOT = path.resolve(__dirname, "../../.."), OUT = opt.out ? path.resolve(opt.out) : path.join(ROOT, "qa/screenshots/intel", tag);
fs.mkdirSync(OUT, { recursive: true });
const url = pathToFileURL(path.join(ROOT, "index.html")).href;
const revision = execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
const report = { revision, refusedEndorsements: [], tag, cfg: CFG, setup: opt.wizard ? "wizard" : "injected configuration", controlled: controlled ? `seated in ${controlled} to reach the office (labelled CONTROLLED)` : null, quarters: [], actions: [], failures: [], errors: [], milestones: {}, final: null, bills: [], deals: [] };

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(4000);
  page.on("pageerror", e => report.errors.push(String(e.message).slice(0, 200)));
  page.on("console", m => { if (m.type() === "error") report.errors.push(m.text().slice(0, 200)); });
  // The screen cross-fades for 0.3 s after a navigation (`#main.fx`). A screenshot taken inside that fade
  // captures a dimmed page and reads as a contrast defect that is not there, so settle first.
  const shot = async n => { await page.waitForTimeout(360); await page.screenshot({ path: path.join(OUT, n + ".png") }); };
  const act = async (label, fn) => { try { const r = await fn(); if (r !== false) { report.actions.push(label); return true; } report.failures.push("unavailable: " + label); return false; } catch (e) { report.failures.push(`${label}: ${String(e.message).split("\n")[0].slice(0, 140)}`); await diagnose(label); return false; } };
  // a click that times out is a defect or a script limitation: keep what the page offered at that moment so the two can be told apart (first 6 per report)
  const diagnose = async label => { try { report.diag = report.diag || []; if (report.diag.length >= 6) return; report.diag.push(await page.evaluate(l => ({ label: l, q: G.n.q, off: G.off, tab: typeof tab !== "undefined" ? tab : null, cards: [...document.querySelectorAll(".bc")].slice(0, 6).map(c => ({ head: (c.textContent || "").trim().slice(0, 70), buttons: [...c.querySelectorAll("button")].map(b => (b.textContent || "").trim().slice(0, 28) + (b.disabled ? " [disabled]" : "") + (b.offsetParent ? "" : " [hidden]")) })), mine: G.bills.filter(b => b.sp && b.sp.id == 0).map(b => ({ id: b.id, t: b.t, ch: b.ch, st: b.st, lvl: b.lvl, sp: b.sp.nm, req: !!b.req })), pch: (() => { try { return pch() } catch (e) { return null } })(), open: [...document.querySelectorAll("details[open] > summary")].map(x => x.textContent.trim().slice(0, 40)) }), label)); } catch (e2) { } };
  const click = (label, sel) => act(label, async () => { const l = page.locator(sel).first(); if (!(await l.count()) || !(await l.isVisible()) || !(await l.isEnabled())) return false; await l.click(); return true; });
  const btn = (label, name, root = page) => act(label, async () => { const l = root.getByRole("button", { name, exact: false }).first(); if (!(await l.count()) || !(await l.isVisible()) || !(await l.isEnabled())) return false; await l.click(); return true; });
  const nav = async name => { await overlays(); await click("navigate " + name, `.rail nav button[aria-label="${name}"]`); };
  async function wizard() {
    const next = () => page.locator("#wnext").click();
    const pick = (group, value) => page.locator(`[data-g="${group}"][data-v="${value}"]`).click();
    await page.getByRole("button", { name: "New career" }).click();
    const gallery = page.locator(".pf-gallery .pfo").first();
    const painted = await gallery.count();
    if (painted) { await gallery.click(); await shot("00-portrait"); await next(); }
    await page.locator("#ng-nm").fill(CFG.nm);
    const age = page.locator("#ng-age");
    await age.press("Home");
    for (let i = 25; i < CFG.age; i++) await age.press("ArrowRight");
    await shot("00-identity");
    await next();
    if (!painted) await next();
    await pick("pa", CFG.pt);
    await next();
    await pick("bg", CFG.bg);
    for (const priority of CFG.pri) {
      const button = page.locator(`[data-g="pri"][data-v="${priority}"]`);
      if (!(await button.evaluate(el => el.classList.contains("on")))) await button.click();
    }
    await next();
    await page.locator("#ng-st").selectOption(CFG.st);
    await pick("start", CFG.start);
    await pick("se", CFG.se);
    await next();
    await page.locator("#ng-sd").fill(String(CFG.sd));
    await shot("00-summary");
    await next();
    await page.waitForFunction(() => G && !MN.on);
  }
  const state = () => page.evaluate(() => ({ q: G.n.q, off: G.off, office: OFFN(), cash: G.cash, cap: G.cap, run: G.run, camp: G.camp && !G.camp.dead ? { k: G.camp.k, ph: G.camp.ph, yr: G.camp.yr } : null, inRace: !!(G.camp && !G.camp.dead && inRace(G.camp)), live: G.bills.filter(b => (b.sp.id == 0 && !b.req || b.req && b.lvl === (G.off===1?"S":G.off===2?"F":"")) && b.st != "dead" && b.st != "law").map(b => ({ id: b.id, ch:b.ch, req:!!b.req, t: b.t, st: b.st, att: +(b.att || 0).toFixed(2), hn: b.hn || 0, hd: b.hd || 0 })), inbox: openI().filter(i => i.k != "sx").length, file: filingOpen(), legal: !!legal("seat").ok, ballot: (() => { try { return !!balRoute("seat").ok } catch (e) { return false } })(), deals: G.dl.length, laws: (G.me.acc || []).length, story: (G.sx && G.sx.st || []).filter(s => s.pend).map(s => s.id), nid: Math.round(G.me.nid || 0), fav: Math.round(G.me.fav || 0), appr: G.off >= 0 ? appr() : null, cnid: G.camp && !G.camp.dead ? Math.round(cs(G.camp, G.me).nid) : null, cfav: G.camp && !G.camp.dead ? Math.round(cs(G.camp, G.me).fav) : null, gnd: G.camp && !G.camp.dead ? Math.round(cs(G.camp, G.me).gnd) : null, end: G.camp && !G.camp.dead ? Math.round(cs(G.camp, G.me).end * 10) / 10 : null, sh: (() => { try { return G.camp && !G.camp.dead ? Math.round(pollOf(G.camp).sh) : null } catch (e) { return null } })(), shErr: (() => { if (!G.camp || G.camp.dead) return null; try { pollOf(G.camp); return null } catch (e) { return String(e.message).slice(0, 80) } })(), car: (G.me.car || []).slice(-1) }));
  async function overlays() {
    for (let i = 0; i < 10; i++) {
      if (await page.locator(".night").count()) {
        if (!report.milestones.broadcast) {
          await shot("04-election-night");
          report.milestones.broadcast = await state();
        }
        await btn("election night", "Skip to results", page.locator(".night"));
        await btn("election night continue", "Continue", page.locator(".night"));
        continue;
      }
      if (await page.locator(".mm").count()) { const b = page.locator(".mm button").first(); if (await b.count()) await b.click().catch(() => { }); else { await page.keyboard.press("Escape"); } continue; }
      if (await page.locator(".drawer").count()) { if (!(await click("close drawer", ".drawer .x"))) await page.keyboard.press("Escape"); continue; }
      if (await page.locator(".scrim").count()) { await page.locator(".scrim").first().click({ position: { x: 4, y: 4 } }).catch(() => { }); continue; }
      if (await page.locator(".meeting-room").count()) { await click("end meeting", ".meeting-room button:has-text('End meeting')"); continue; }
      // Escape opens the game menu when no panel is open, so the menu itself is closed with the same key, never speculatively.
      if (await page.locator(".mn").count()) { await page.keyboard.press("Escape"); continue; }
      return;
    }
  }
  // ---- decisions: answer inbox cards with an affirmative option, and story decisions through the Stories tab
  async function decisions() {
    await overlays();
    await nav("Office");
    for (let i = 0; i < 2; i++) {
      const card = page.locator(".it").filter({ has: page.locator("button") }).first();
      if (!(await card.count())) break;
      const opts = await card.locator("button").allTextContents();
      const pick = opts.map((t, k) => [t.trim(), k]).find(([t]) => /^(Endorse them|Promise your vote|Agree if they back|Announce a run|Have your office|Take the case|Call for resignation|Defend them|Accept|Vote Yea|Help|Meet)/i.test(t));
      if (!pick) break;
      await act("inbox: " + pick[0], async () => { await card.locator("button").nth(pick[1]).click(); return true; });
      await overlays();
    }
    // story decisions: in office one a quarter (the campaign and the bill need the slots); out of office three, because
    // building an organization is the whole job. Out-of-office choices are chosen by their action id, not by matching prose.
    await nav("Stories");
    const sDec = await state(), lim = sDec.off < 0 ? 3 : 1;
    for (let i = 0; i < lim; i++) {
      const opts = page.locator('.case .dec button[onclick^="sxDo("]:not([disabled])');
      if (!(await opts.count())) break;
      const labels = (await opts.allTextContents()).map(t => t.trim());
      const ids = await opts.evaluateAll(ns => ns.map(n => { const m = /sxDo\(\s*\d+\s*,\s*'([^']+)'\s*\)/.exec(n.getAttribute("onclick") || ""); return m ? m[1] : ""; }));
      const sNow = await state();
      let idx = -1;
      if (sNow.off < 0) {
        // A citizen builds a base in this order: volunteer leaders (rc), the crew menu (crew), community projects
        // (the main source of favorability), then the district work that also builds a record.
        const PREF = ["rc", "crew", "proj", "prj", "door", "meet", "fund", "party", "adv", "speak", "pet", "coal", "press", "walk", "vol"];
        for (const p of PREF) { idx = ids.findIndex(x => x === p || x.startsWith(p)); if (idx >= 0) break; }
      } else idx = labels.findIndex(t => !/\(1 slot\)/i.test(t));
      if (idx < 0) idx = 0;
      const pref = labels[idx];
      await act("story: " + pref.slice(0, 40), async () => { await opts.nth(idx).click(); return true; });
      await overlays();
    }
  }
  // ---- out of office: the base is a real organization, not a waiting room. Recruit program leaders from the desk panel,
  // then keep enough money for a race (a citizen's fundraising is smaller, so this is the binding constraint).
  async function base() {
    const s = await state(); if (s.off >= 0) return;
    await nav("Office");
    for (let i = 0; i < 2; i++) {
      const hire = page.locator('button[onclick^="crewHire("]').first();
      if (!(await hire.count()) || !(await hire.isVisible()) || !(await hire.isEnabled())) break;
      await act("hire a program leader", async () => { await hire.click(); return true; });
      await overlays();
    }
    for (let i = 0; i < 2; i++) {
      const s2 = await state(); if (s2.cash >= 45 || s2.cap < 1) break;
      const f = page.locator('button[onclick="fund()"]').first();
      if (!(await f.count()) || !(await f.isVisible()) || !(await f.isEnabled())) break;
      await act("fundraise", async () => { await f.click(); return true; });
      await overlays();
    }
  }
  // ---- campaign: real HQ buttons
  async function campaign() {
    const s = await state(); if (!s.inRace) return;
    await nav("Elections");
    // The campaign panel (town halls, debate prep, ads) is behind "Open the campaign"; the race card alone only offers fundraising.
    await click("open campaign", '[onclick^="jumpCamp"]');
    const timing = await page.evaluate(() => ({ y0: Y0(), qy: G.n.q % 4, yr: G.camp && !G.camp.dead ? G.camp.yr : null }));
    const near = timing.yr === timing.y0 && timing.qy >= 1;
    let spent = 0;
    const panel = page.locator("#campaign");
    const has = async sel => (await panel.locator(sel).count()) > 0;
    if (s.cash < 45) { await btn("fundraise", "Raise money"); spent++; }
    // Organization is the heaviest term a challenger controls and it decays every quarter, so it is bought before the
    // theatre: a volunteer field operation turns recognition into votes.
    if (spent < 2 && await has('button[onclick^="fieldBuy("]')) {
      const fld = page.locator('#campaign button[onclick^="fieldBuy("]').first();
      const gnd = await page.evaluate(() => { try { return cs(G.camp, G.me).gnd } catch (e) { return 100 } });
      if (gnd < 45 && await fld.isEnabled()) { await act("field organization", async () => { await fld.click(); return true; }); spent++; }
    }
    // A day on the trail is the only activity that builds recognition (+3) as well as favorability; the election model weighs it.
    if (spent < 2 && await has('button[onclick^="appear("]')) {
      const ap = panel.locator('button[onclick^="appear("]');
      const n = await ap.count(); const i = (timing.qy + 1) % Math.max(1, n);
      await act("appearance", async () => { await ap.nth(i).click(); return true; }); spent++;
    }
    if (near && spent < 2 && await has('button[onclick^="adBuy("]')) { const ad = panel.locator('button[onclick^="adBuy("]').nth(1); if (await ad.count() && await ad.isEnabled()) { await act("record ad", async () => { await ad.click(); return true; }); spent++; } }
    if (spent < 2 && await has('button[onclick="outreach()"]')) { await btn("town halls", "Hold town halls", panel); spent++; }
    if (spent < 2 && await has('button[onclick="prepDebate()"]')) await btn("debate prep", "Prepare", panel);
    // endorsements: a player asks the person they are on best terms with, and does not ask again someone who has already said no
    if (await has('button[onclick^="askEnd("]')) {
      const pick = await page.evaluate(refused => { try { return endTargets().filter(t => !refused.includes(t.id) && (() => { const b = document.querySelector(`#campaign button[onclick="askEnd(${t.id})"]`), row = b && b.closest(".row"); return !row || !/unlikely to say yes/.test(row.textContent); })()).map(t => ({ id: t.id, rel: who(t.id).rel })).sort((a, b) => b.rel - a.rel || a.id - b.id)[0] || null; } catch (e) { return null; } }, report.refusedEndorsements);
      if (pick) {
        const e0 = await page.evaluate(() => { try { return (cs(G.camp, G.me).el || []).length } catch (e) { return -1 } });
        if (await click("ask for an endorsement", `#campaign button[onclick="askEnd(${pick.id})"]`)) {
          const e1 = await page.evaluate(() => { try { return (cs(G.camp, G.me).el || []).length } catch (e) { return -1 } });
          const E = report.milestones.endorsements = report.milestones.endorsements || { asked: 0, granted: 0 }; E.asked++;
          if (e1 > e0) E.granted++; else report.refusedEndorsements.push(pick.id);
        }
      }
    }
  }
  // ---- platform: the three promises a candidate runs on (real chip buttons); the choice must survive a reload (see reloadCheck)
  async function platform() {
    const have = await page.evaluate(() => (G.plat || []).length); if (have >= 3 || report.milestones.platformPicked) return;
    for (const t of ["Office", "Elections"]) {
      await nav(t); const chips = page.locator('button[onclick^="togglePlat("]'); const n = await chips.count(); if (!n) continue;
      for (let i = 0; i < n && (await page.evaluate(() => (G.plat || []).length)) < 3; i++) { const c = chips.nth(i); if (await c.isVisible() && await c.isEnabled()) await act("choose a platform promise", async () => { await c.click(); return true; }); }
      const after = await page.evaluate(() => (G.plat || []).slice());
      if (after.length > have) { report.milestones.platformPicked = after; return; }
    }
  }
  // ---- save and reload through the browser: what a returning player sees must equal what they left
  async function reloadCheck(label) {
    const snap = () => page.evaluate(() => ({ q: G.n.q, off: G.off, cash: Math.round(G.cash), plat: (G.plat || []).slice().sort().join(","), laws: (G.me.acc || []).length, bills: G.bills.filter(b => b.sp && b.sp.id == 0).length, run: G.run, camp: G.camp && !G.camp.dead ? G.camp.k + ":" + G.camp.ph : "", end: (() => { try { return G.camp && !G.camp.dead ? (cs(G.camp, G.me).el || []).join(",") : "" } catch (e) { return "?" } })() }));
    const a = await snap(); await page.evaluate(() => sv("A", 1)); await page.reload(); await page.waitForTimeout(400);
    const loaded = await act("load the saved career after a reload", async () => { const l = page.locator('button[onclick="mnLoad(\'A\')"]').first(); if (!(await l.count())) { const m = page.getByText("Load career").first(); if (await m.count()) await m.click(); } const l2 = page.locator('button[onclick="mnLoad(\'A\')"]').first(); if (!(await l2.count()) || !(await l2.isEnabled())) return false; await l2.click(); await page.waitForTimeout(400); return true; });
    if (!loaded) { report.failures.push("reload check " + label + ": the saved career could not be loaded from the menu"); return; }
    const b = await snap(); const diff = Object.keys(a).filter(k => a[k] !== b[k]).map(k => k + " " + a[k] + " -> " + b[k]);
    report.milestones.reloads = report.milestones.reloads || []; report.milestones.reloads.push({ at: label, same: !diff.length, diff });
    if (diff.length) { report.failures.push("reload check " + label + ": state differs after reload: " + diff.join("; ")); process.exitCode = 1; }
  }
  // ---- drafting: the desk the player uses
  async function draft() {
    let chosen = null;
    try { const scan = await page.evaluate(intel.SCAN()); const ranked = intel.rank(scan, {}); chosen = ranked.find(c => c.pass) || ranked.find(c => c.feasible) || null; } catch (e) { chosen = null; }
    if (!chosen) { report.failures.push("no achievable bill found this quarter (spent the time on other work)"); return false; }
    await nav("Drafting");
    if(chosen.ch){const chamber=page.getByLabel("Chamber for introduction");if(await chamber.count())await act("choose introduction chamber",async()=>{await chamber.selectOption(chosen.ch);return true})}
    await act("type title", async () => { await page.locator("#ttl").fill(chosen.nm); return true; });
    await act("type text", async () => { await page.locator("#tx").fill(chosen.text); return true; });
    const analyzed = await btn("analyze bill", "Analyze bill");
    if (!analyzed) return false;
    const gate = await page.locator(".c").filter({ hasText: "Before you file" }).first().innerText().catch(() => "");
    report.milestones.deskGate = report.milestones.deskGate || String(gate).replace(/\s+/g, " ").slice(0, 260);
    await btn("review for introduction", "Review for introduction");
    const filed = await btn("file this bill", "File this bill");
    if (filed) { report.milestones.firstFiled = report.milestones.firstFiled || { t: chosen.nm, text: chosen.text }; await shot("02-filed-bill"); }
    return filed;
  }
  // ---- chamber: open the bill campaign, meet the right people, accept a real compromise
  async function legislature() {
    const s = await state(); if (s.off < 0) return;
    const executive=s.off===1||s.off===2;
    if(executive){
      // Use the real Office review control, then exercise the actual signature button.
      await nav("Office");const reviews=page.getByRole("button",{name:"Review for signature",exact:true});
      if(await reviews.count()&&await reviews.first().isVisible()){await act("review executive bill",async()=>{await reviews.first().click();return true});
        const sign=page.locator(".bc").filter({hasText:"executive request"}).getByRole("button",{name:"Sign",exact:true}).first();
        if(await sign.count()&&await sign.isVisible()&&await sign.isEnabled())await act("sign administration bill",async()=>{await sign.click();return true});}
      if(!(await state()).live.length)await draft();return;
    }
    const mine = s.live;
    if (!mine.length) { if (await draft()) return; }
    await nav("Chamber");
    for (const bill of (await state()).live.slice(0, 2)) {
      if(bill.ch){const tab=page.locator(`.tabs button[onclick^="CHV=\'${bill.ch}\'"]`).first();if(await tab.count()&&await tab.isVisible())await act("choose bill chamber",async()=>{await tab.click();return true});}
      const card = page.locator(".bc").filter({ hasText: bill.t }).first();
      if (!(await card.count())) continue;
      const open=card.getByRole("button",{name:"Run the campaign",exact:true});
      if(await open.count()&&await open.isVisible())await act("open bill campaign: "+bill.t,async()=>{await open.click();return true});
      else if(!(await card.getByRole("button",{name:"Close campaign",exact:true}).count()))continue;
      // witnesses before the hearing
      const boxes = page.locator(".bc").filter({ hasText: bill.t }).locator("label.wt input[type=checkbox]");
      for (let i = 0; i < Math.min(2, await boxes.count()); i++) if (!(await boxes.nth(i).isChecked())) await act("choose witness", async () => { await boxes.nth(i).check(); return true; });
      // meetings with the members whose vote is actually in play
      let tlist = [];
      const tight = (await state()).cash < 30 || (await page.evaluate(() => { const C = G.camp; return !!(C && !C.dead && C.yr === Y0() && G.n.q % 4 >= 2); }));
      try { const raw = await page.evaluate(intel.TARGETS(bill.id)); tlist = (raw || []).filter(x => x.act).slice(0, tight ? 1 : 2); } catch (e) { tlist = []; }
      for (const t of tlist) {
        const row = card.locator(".row").filter({ hasText: t.nm.split(" ").slice(-1)[0] }).first();
        const talk = row.getByRole("button", { name: "Talk" }).first();
        if (!(await talk.count())) continue;
        await act("meet " + t.nm, async () => { await talk.click(); return true; });
        if (!(await page.locator(".meeting-room").count())) continue;
        if (!report.milestones.negotiation) { report.milestones.negotiation = { member: t.nm, objection: t.oty, fixes: t.fixes.map(f => f.l) }; await shot("03-negotiation"); }
        const cho = page.locator(".meeting-room .cho button");
        const labels = await cho.allTextContents();
        const pick = labels.findIndex(l => /^Accept:|^Ask for a firm|^Promise to sign|^Trade:|^Just thank/.test(l.trim()));
        if (pick >= 0) await act("meeting: " + labels[pick].trim().slice(0, 40), async () => { await cho.nth(pick).click(); return true; });
        else { const offer = page.locator(".meeting-room button").filter({ hasText: /compromise|Offer/i }).first(); if (await offer.count() && await offer.isVisible()) await act("offer compromise", async () => { await offer.click(); return true; }); }
        await overlays();
      }
      // co-sponsors / rally are visible controls too
      const cos = card.getByRole("button", { name: /^Ask$/ }).first();
      if (await cos.count() && await cos.isEnabled()) await act("ask a co-sponsor", async () => { await cos.click(); return true; });
      const rallyBtn = card.getByRole("button", { name: /Rally public support/ }).first();
      if (await rallyBtn.count() && await rallyBtn.isEnabled()) await act("rally", async () => { await rallyBtn.click(); return true; });
      const close=card.getByRole("button",{name:"Close campaign",exact:true});if(await close.count()&&await close.isVisible())await act("close campaign",async()=>{await close.click();return true});
    }
  }
  // ---- ballots and declarations
  async function elections() {
    const s = await state();
    await nav("Elections");
    // Filing is a window, not a permanent option: outside it the seat card has no declaration, and clicking it every
    // quarter was the driver's largest source of "unavailable" noise.
    if (s.off < 0 && !s.inRace && s.file) {
      await click("choose a seat", '[onclick^="cdSel("]');
      // Eligibility is not ballot access: a citizen needs petition signatures (or a fee) before the declaration goes through.
      for (let i = 0; i < 6; i++) {
        const s2 = await state();
        if (s2.legal && s2.ballot) break;
        const drive = page.locator('[onclick^="balDrive("]').first();
        if (await drive.count() && await drive.isEnabled()) await act("collect signatures", async () => { await drive.click(); return true; });
        else { const fund = page.getByRole("button", { name: /Fundraise|Raise money/ }).first(); if (await fund.count()) await act("fundraise for filing", async () => { await fund.click(); return true; }); else break; }
      }
      const s3 = await state();
      if (s3.legal && s3.ballot) {
        report.milestones.declared = report.milestones.declared || s3.ballot;
        await act("declare candidacy", async () => { const b = page.getByRole("button", { name: /^(Declare candidacy|Seek re-election)/ }).first(); if (!(await b.count()) || !(await b.isVisible()) || !(await b.isEnabled())) return false; await b.click(); return true; });
        await shot("04-declaration");
        await click("confirm candidacy", '[onclick^="cdFile("]');
      }
    }
  }
  // ---- the ladder: an officeholder seeks the highest office that is on the ballot this year, legal for them and ready by the game's own rules (years, laws, allies,
  // party standing). The choice is read from the same functions the Elections tab uses; the declaration is made with the same buttons. Nothing is assigned.
  // ---- working relationships: the Office card's real buttons (mentor, call round, visits). The ladder's "colleagues who back you" can only come from here, from
  // deals and from co-sponsoring, so a career that never uses them cannot climb (the first 160-quarter run stayed in the State House for 40 years).
  async function network() {
    const s = await state(); if (s.off < 0 || s.off === 2 || s.cap < 1) return;
    await nav("People");
    const N = report.milestones.network = report.milestones.network || { mentor: 0, meet: 0, round: 0, visit: 0, allies: [] };
    const card = page.locator(".c").filter({ has: page.locator("h3", { hasText: "Working relationships" }) }).first();
    if (!(await card.count())) return;
    const tryBtn = async (label, loc, key) => { if ((await state()).cap < 1) return false; const b = card.locator(loc).first(); if (!(await b.count()) || !(await b.isVisible()) || !(await b.isEnabled())) return false; if (await act(label, async () => { await b.click(); return true; })) { N[key]++; await overlays(); return true; } return false; };
    await tryBtn("ask a mentor", 'button[onclick^="mtAsk("]', "mentor") || await tryBtn("meet the mentor", 'button[onclick="mtMeet()"]', "meet");
    await tryBtn("call round", 'button[onclick="wrRound()"]', "round");
    await tryBtn("visit a colleague", 'button[onclick^="wrReach("]', "visit");
    const a = await page.evaluate(() => { try { return standing().ally } catch (e) { return null } }); if (a != null && N.allies[N.allies.length - 1] !== a) N.allies.push(a);
  }
  async function ladder() {
    const s = await state(); if (s.off < 0 || s.off === 2) return;
    if (!(await page.evaluate(() => { try { return filingOpen() } catch (e) { return false } }))) return;
    const rungs = await page.evaluate(() => { const nx = NEXTY(), out = []; for (const k of ["pres", "gov", "uss", "ush", "ss"]) { try { const a = avail(k, nx), lg = legal(k), v = viab(k), rd = ready(k); out.push({ k, avail: !!a.ok, legal: !!lg.ok, via: +v.s.toFixed(2), ready: !!rd.ok, missing: (rd.items || []).filter(i => !i.ok).map(i => i.t).slice(0, 3), run: G.run, yr: nx }); } catch (e) { } } return out; });
    const L = report.milestones.ladder = report.milestones.ladder || { looked: 0, sought: [], blocked: {} }; L.looked++;
    for (const r of rungs) if (r.avail && !(r.legal && r.ready)) { const why = !r.legal ? "not legal" : "not ready: " + r.missing.join("; "); L.blocked[r.k + ": " + why] = (L.blocked[r.k + ": " + why] || 0) + 1; }
    const pick = rungs.find(r => r.avail && r.legal && r.ready && r.via >= 0.4); if (!pick || pick.run === pick.k) return;
    await nav("Elections");
    // a campaign already filed shows only its own card; "Exploring another office" opens the list (the game states what leaving the filed race costs)
    if (await page.locator('button[onclick="cdOpen()"]').first().count() && !(await page.locator(`button[onclick="cdSel('${pick.k}')"]`).count())) await click("explore other offices", 'button[onclick="cdOpen()"]');
    if (!(await click("select " + pick.k, `button[onclick="cdSel('${pick.k}')"]`))) { L.blocked["no card for " + pick.k] = (L.blocked["no card for " + pick.k] || 0) + 1; return; }
    if (await click("declare for " + pick.k, `button[onclick="cdAsk('${pick.k}')"]`) && await click("file for " + pick.k, `button[onclick="cdFile('${pick.k}')"]`)) { L.sought.push({ k: pick.k, yr: pick.yr, q: s.q, via: pick.via }); await shot("04-ladder-" + pick.k + "-" + pick.yr); }
  }
  try {
    await page.goto(url);
    if (opt.wizard) await wizard();
    else await page.evaluate(cfg => { newGame(cfg); if (typeof MN !== "undefined") MN.on = 0; render(); }, CFG);
    if (controlled === "ush") await page.evaluate(() => { const c = "USH", M = members(c), t = M.find(m => m.st == G.home && m.p == G.me.p) || M.find(m => m.st == G.home); const i = G.leg.indexOf(G.me); if (i >= 0) G.leg[i] = Object.assign(nmem(G.me.dl, G.me.p), { yrs: 0 }); seatPlayer(c, t); G.off = 4; IX = null; syncSeat(); refreshDist(); CHALL.forEach(organize); G.cap = slotMax(); render(); });
    await page.waitForTimeout(400); await shot("01-start");
    report.milestones.start = await state();
    await overlays();
    await nav("Office");
    report.milestones.officeEntry = await page.locator(".office-path, .office-desk, .office-work")
      .locator("button:enabled").evaluateAll(buttons => buttons.map(el => {
        const r = el.getBoundingClientRect();
        return { label: el.textContent.trim(), top: Math.round(r.top), bottom: Math.round(r.bottom) };
      }).filter(entry => entry.top >= 0 && entry.bottom <= innerHeight).sort((a,b) => a.top-b.top)[0] || null);
    let stalls = 0, billSeen = {};
    for (let i = 0; i < Q; i++) {
      await base();
      await decisions();
      await elections();
      await network();
      await ladder();
      await campaign();
      await platform();
      await legislature();
      if (i > 0 && i % 12 === 0) await reloadCheck("quarter " + (await state()).q);
      const before = await page.evaluate(() => ({ q: G.n.q, en: G.en && !G.en.seen ? G.en.yr : null }));
      await overlays();
      let advanced = await click("advance a quarter", 'button[onclick="nq(1)"]');
      // a translucent element can cover the command bar; the button itself still works through its own handler
      // A dispatched click skips Playwright's actionability checks, so it works even when the control is covered or off screen for a person. It keeps the career going, but it must
      // not hide the fault: the failure is recorded (batch 007 review; the same class as the "Advance a year" button cut off at 420 px).
      // Do not bypass real click actionability in natural acceptance careers.
      if (!advanced) {
        report.failures.push("advance control unavailable at quarter " + before.q);
        report.blocker = await page.evaluate(() => { const b = document.querySelector('button[onclick="nq(1)"]'); const r = b && b.getBoundingClientRect(); const top = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
          return { hasButton: !!b, visible: !!(b && b.offsetParent), rect: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : null, topEl: top ? (top.tagName + "." + top.className).slice(0, 120) : null, topHtml: top ? String(top.outerHTML || "").slice(0, 240) : null,
            overlays: [...document.querySelectorAll(".mm,.night,.meeting-room,.pro,.guide,.mn,.dlg,.modal,[class*=overlay]")].map(e => (e.className || "").toString().slice(0, 80)).slice(0, 12) } });
        await shot("failure-advance-q" + before.q); break;
      }
      await page.waitForTimeout(60);
      await overlays();
      const s = await state();
      if (s.q === before.q) { stalls++; await click("advance again (stopped by an event)", 'button[onclick="nq(1)"]'); await page.waitForTimeout(40); await overlays(); }
      report.quarters.push({ q: s.q, off: s.off, cash: s.cash, cap: s.cap, live: s.live, deals: s.deals, laws: s.laws, nid: s.nid, fav: s.fav, appr: s.appr, cnid: s.cnid, cfav: s.cfav, sh: s.sh, shErr: s.shErr, car: s.car, camp: s.camp });
      for (const b of s.live) if (!billSeen[b.id]) billSeen[b.id] = b.st;
      if (s.laws && !report.milestones.firstLaw) { report.milestones.firstLaw = { q: s.q, laws: s.laws }; await shot("05-first-law"); }
      if (s.off >= 0 && !report.milestones.office) { report.milestones.office = { q: s.q, office: s.office }; await shot("06-in-office"); }
    }
    const fin = await page.evaluate(() => ({
      q: G.n.q, off: G.off, office: OFFN(), cash: G.cash, laws: (G.me.acc || []), deals: G.dl.map(d => ({ k: d.k, st: d.st, by: d.by, t: d.t })), elections: (G.me.car || []).map(x => x.t).filter(t => /Elected|Lost/.test(t)),
      bills: [...G.done, ...(G.arch || []), ...G.bills].filter(b => b.sp && b.sp.id == 0 && !b.req).map(b => ({ t: b.t, st: b.st, why: b.why || "", q: b.q0 || "" })), errors: 0
    }));
    report.final = { q: fin.q, office: fin.office, cash: fin.cash, laws: fin.laws.length, enacted: fin.laws.map(a => a.t), elections: fin.elections };
    report.deals = fin.deals; report.bills = fin.bills;
    await nav("Office"); await shot("07-final-office");
    await nav("Chamber"); await shot("08-final-chamber");
    await nav("History"); await shot("09-history");
    await nav("Laws");
    const outcomes = page.locator(".policy-outcome");
    if (await outcomes.count()) {
      report.milestones.policyOutcomes = await outcomes.allTextContents();
      await shot("10-policy-outcomes");
    }
    fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ tag, quarters: report.quarters.length, office: report.final.office, laws: report.final.laws, enacted: report.final.enacted, deals: report.deals.length, cash: report.final.cash, elections: report.final.elections, actions: report.actions.length, failures: report.failures.length, errors: report.errors.slice(0, 4) }, null, 1));
  } catch (e) {
    report.fatal = String(e.stack || e).slice(0, 2000); fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
    console.error("FATAL", report.fatal); process.exitCode = 1;
  } finally { await browser.close(); }
})();
