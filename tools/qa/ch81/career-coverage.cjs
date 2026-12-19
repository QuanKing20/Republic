"use strict";
// CH81 — real-browser career progression and consequential-action coverage.
// Every setup choice uses the actual character wizard. Every gameplay action is a real click or
// typed control. page.evaluate is used only to read state/text or to hash saveText(); no G/R writes.
//
// Run one frozen case from docs/ch81/panel.json:
//   NODE_PATH=<node_modules with playwright> node tools/qa/ch81/career-coverage.cjs --case=<id> --url=<Game/index.html>
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const intel = require("../lab/intel");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const PANEL = JSON.parse(fs.readFileSync(path.join(ROOT, "docs", "ch81", "panel.json"), "utf8"));
const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const CASE = PANEL.cases.find(c => c.id === opt.case);
if (!CASE) { console.error("Unknown --case. Use one of: " + PANEL.cases.map(c => c.id).join(", ")); process.exit(2); }
const URL_FILE = path.resolve(opt.url || path.join(ROOT, "index.html"));
const URL = pathToFileURL(URL_FILE).href + "?ch42=off";
const OUT = path.resolve(opt.out || path.join(ROOT, "docs/ch81/raw"));
const SHOTS = path.resolve(opt.shots || path.join(ROOT, "docs/ch81/shots", CASE.id));
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const clean = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));

const report = {
  schema: "republic-ch81-run/1", mission: "CH81", dispatch: "CH82-1219-v1",
  case: CASE, panelBase: PANEL.base, panelFrozenAt: PANEL.frozen_at,
  frozenPanelSha256: sha(fs.readFileSync(path.join(ROOT, "docs", "ch81", "panel.json"))),
  entry: URL_FILE.replace(/\\/g, "/"), setup: "actual character wizard clicks and typing only",
  startedAt: new Date().toISOString(), finishedAt: null,
  policy: PANEL.policy,
  actions: [], decisions: [], campaignActions: [], quarters: [], ladderChecks: [], filings: [],
  electionResults: [], transitions: [], saveLoad: [], failures: [], pageErrors: [], consoleErrors: [],
  milestones: {}, initial: null, final: null, saveLoadDone: false, status: "running"
};
const milestone = (k, v) => { if (!(k in report.milestones)) report.milestones[k] = v; };
const failure = (label, why) => report.failures.push({ q: report.curQ ?? null, label, why: String(why || "").slice(0, 300) });
const saveReport = () => fs.writeFileSync(path.join(OUT, CASE.id + ".json"), JSON.stringify(report, null, 2) + "\n");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on("pageerror", e => report.pageErrors.push(String(e.message || e).slice(0, 300)));
  page.on("console", m => { if (m.type() === "error") report.consoleErrors.push(m.text().slice(0, 300)); });
  const shot = async n => { await page.waitForTimeout(150); await page.screenshot({ path: path.join(SHOTS, n + ".png"), animations: "disabled" }).catch(() => { }); };
  const success = (label, extra) => { report.actions.push(extra ? { q: report.curQ ?? null, label, ...extra } : label); };

  async function clickLoc(loc, label, optional = false, extra = null) {
    try {
      const el = loc.first();
      if (!(await el.count()) || !(await el.isVisible()) || !(await el.isEnabled())) { if (!optional) failure(label, "control absent/disabled"); return false; }
      await el.click(); success(label, extra); return true;
    } catch (e) { if (!optional) failure(label, String(e.message || e).split("\n")[0]); return false; }
  }
  const handler = (h, label, optional = false, extra = null, scope = page) => clickLoc(scope.locator(`button[onclick="${h}"]`), label, optional, extra);
  const toastText = async () => clean(await page.locator(".toast").last().textContent().catch(() => ""));

  async function overlays() {
    for (let i = 0; i < 18; i++) {
      if (await page.locator(".night").count()) {
        if (!report.milestones.electionNightShown) { report.milestones.electionNightShown = true; await shot("07-election-night"); }
        const skip = page.locator(".night").getByRole("button", { name: "Skip to results" });
        if (await skip.count() && await skip.first().isVisible() && await skip.first().isEnabled()) await clickLoc(skip, "skip election night", true);
        const cont = page.locator(".night").getByRole("button", { name: "Continue", exact: true });
        if (await cont.count() && await cont.first().isVisible()) await clickLoc(cont, "continue election night", false);
        await page.waitForTimeout(100); continue;
      }
      if (await page.locator(".mm").count()) {
        const b = page.locator(".mm button").first();
        if (await b.count() && await b.isVisible()) await clickLoc(b, "milestone continue", true);
        else await page.keyboard.press("Escape");
        await page.waitForTimeout(80); continue;
      }
      if (await page.locator(".meeting-room").count()) {
        const end = page.locator(".meeting-room button").filter({ hasText: /End meeting/ }).first();
        if (await end.count() && await end.isVisible()) await clickLoc(end, "end meeting", true);
        else await page.keyboard.press("Escape");
        continue;
      }
      if (await page.locator(".drawer").count()) {
        const x = page.locator(".drawer .x, .drawer [aria-label='Close']").first();
        if (await x.count() && await x.isVisible()) await clickLoc(x, "close drawer", true); else await page.keyboard.press("Escape");
        await page.waitForTimeout(80); continue;
      }
      if (await page.locator(".scrim").count()) { await page.locator(".scrim").first().click({ position: { x: 3, y: 3 } }).catch(() => { }); await page.waitForTimeout(80); continue; }
      if (await page.locator(".mn").count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(80); continue; }
      if (await page.locator(".pro, .dlg, .modal").count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(80); continue; }
      return;
    }
  }
  async function nav(name) {
    await overlays();
    const ok = await clickLoc(page.locator(".rail nav").getByRole("button", { name, exact: true }), "navigate " + name);
    if (ok) await page.waitForTimeout(60);
    return ok;
  }
  async function wizard() {
    await page.waitForFunction(() => typeof MN !== "undefined");
    await clickLoc(page.getByRole("button", { name: /New career/i }), "open new career");
    const fresh = page.getByRole("button", { name: /Create a new character/i });
    if (await fresh.count() && await fresh.first().isVisible()) await clickLoc(fresh, "create new character");
    const next = () => clickLoc(page.locator("#wnext"), "wizard continue");
    const pick = (g, v) => clickLoc(page.locator(`[data-g="${g}"][data-v="${v}"]`), `wizard ${g}=${v}`);
    // This qualified package carries the portrait-first wizard. Choose a real portrait button, then continue to Identity.
    if (!(await page.locator("#ng-nm").isVisible().catch(() => false))) {
      const portrait = page.locator('button[onclick^="ngPid("]').first();
      if (await portrait.count()) { await clickLoc(portrait, "wizard choose portrait"); await next(); }
    }
    await page.waitForSelector("#ng-nm", { timeout: 8000 });
    const painted = true;
    await page.locator("#ng-nm").fill(CASE.name || "Jordan Ellis");
    const age = page.locator("#ng-age");
    await age.press("Home");
    for (let i = 25; i < CASE.age; i++) await age.press("ArrowRight");
    await next();
    if (!painted) await next();
    await pick("pa", CASE.party);
    await next();
    await pick("bg", CASE.background);
    for (const p of CASE.priorities) {
      const b = page.locator(`[data-g="pri"][data-v="${p}"]`);
      if (await b.count() && !(await b.evaluate(el => el.classList.contains("on")))) await clickLoc(b, "wizard priority " + p);
    }
    await next();
    await page.locator("#ng-st").selectOption(CASE.state);
    await pick("start", CASE.start);
    await pick("se", CASE.district);
    await next();
    await page.locator("#ng-sd").fill(String(CASE.seed));
    await shot("00-wizard-summary");
    await next();
    await page.waitForFunction(() => typeof G !== "undefined" && G && !MN.on, null, { timeout: 12000 });
    await page.waitForTimeout(250);
  }

  async function snapshot() {
    return await page.evaluate(() => {
      const R = x => (x == null || !Number.isFinite(+x)) ? x : Math.round(+x * 100) / 100;
      const nx = NEXTY(), C = G.camp && !G.camp.dead ? G.camp : null;
      const one = k => {
        try {
          const a = avail(k, nx), l = legal(k), v = viab(k), r = ready(k), b = balRoute(k);
          return { k, avail: !!a.ok, availWhy: a.why || "", legal: !!l.ok, legalBar: l.bar || "",
            legalMissing: (l.items || []).filter(i => !i.ok).map(i => ({ t: i.t, have: i.have, need: i.need, note: i.note || "" })),
            ready: !!r.ok, readyMissing: (r.items || []).filter(i => !i.ok).map(i => ({ t: i.t, have: i.have, need: i.need })),
            viab: R(v.s), viaLbl: v.lbl,
            bal: b ? { ok: !!b.ok, route: b.route || null, fee: b.fee || 0, sig: b.b && b.b.sig || 0, have: b.have || 0 } : null };
        } catch (e) { return { k, err: String(e.message || e).slice(0, 120) }; }
      };
      let camp = null;
      if (C) {
        let s = null, sh = null, shErr = null;
        try { s = cs(C, G.me); } catch (e) { }
        try { sh = R(pollOf(C).sh); } catch (e) { shErr = String(e.message || e).slice(0, 80); }
        camp = { k: C.k, yr: C.yr, ph: C.ph, fl: C.fl || 0, how: C.how || null, fee: C.fee || 0, pty: C.pty || 0,
          inRace: !!inRace(C), nid: s ? R(s.nid) : null, fav: s ? R(s.fav) : null, gnd: s ? R(s.gnd) : null,
          end: s ? R(s.end) : null, endorsements: s ? (s.el || []).length : 0, prep: s ? (s.prep || 0) : 0,
          abs: C.abs || 0, sh, shErr, cash: R(G.cash) };
      }
      let en = null;
      if (G.en) { try { en = { k: G.en.k, yr: G.en.yr, mine: !!G.en.mine, w: G.en.w ? { nm: G.en.w.nm, p: G.en.w.p } : null, shares: G.en.shares || null, myShare: R(G.en.myShare), cons: G.en.cons || null }; } catch (e) { en = { err: String(e) }; } }
      let seatLegal = null;
      try { const l = legal("seat"), b = balRoute("seat"); seatLegal = { ok: !!l.ok, bar: l.bar || "", missing: (l.items || []).filter(i => !i.ok).map(i => ({ t: i.t, have: i.have, need: i.need })), bal: { ok: !!b.ok, route: b.route || null, sig: b.b && b.b.sig || 0, have: b.have || 0, fee: b.fee || 0 } }; } catch (e) { }
      return {
        q: G.n.q, date: typeof dt === "function" ? dt() : null, state: G.home, party: G.me.p, name: G.me.nm,
        age: typeof plAge === "function" ? plAge() : null, off: G.off, office: typeof OFFN === "function" ? OFFN() : "",
        cash: R(G.cash), cap: G.cap, run: G.run, filingOpen: !!filingOpen(), nextY: nx, y0: Y0(),
        campaign: camp, inRace: !!(C && inRace(C)), seatLegal,
        rungs: ["pres", "gov", "uss", "ush", "ss"].map(one),
        laws: (G.me.acc || []).length, lawTitles: (G.me.acc || []).map(a => a.t).slice(-4),
        bills: [...G.bills, ...G.done, ...G.arch].filter(b => b.sp && b.sp.id === 0 && !b.req).map(b => ({ id: b.id, t: b.t, st: b.st, ch: b.ch, why: b.why || "" })).slice(-6),
        inbox: openI().filter(i => i.k !== "sx").length,
        story: (G.sx && G.sx.st || []).filter(s => s.pend).length,
        car: (G.me.car || []).slice(-6).map(x => typeof x === "string" ? x : (x.t || "")),
        ms: (G.ms || []).slice(-8).map(x => ({ k: x.k, q: x.q, t: x.t })),
        en
      };
    });
  }
  const rung = (st, k) => (st.rungs || []).find(r => r.k === k);

  async function inbox() {
    await nav("Office");
    for (let i = 0; i < 2; i++) {
      const card = page.locator(".it").filter({ has: page.locator("button") }).first();
      if (!(await card.count())) break;
      const labels = (await card.locator("button").allTextContents()).map(x => x.trim());
      const pick = labels.map((t, k) => [t, k]).find(([t]) => /^(Endorse them|Promise your vote|Agree if they back|Announce a run|Have your office|Take the case|Call for resignation|Defend them|Accept|Vote Yea|Help|Meet)/i.test(t));
      if (!pick) break;
      await clickLoc(card.locator("button").nth(pick[1]), "inbox decision: " + pick[0]);
      report.decisions.push({ q: report.curQ, kind: "inbox", choice: pick[0], labels });
      await overlays();
    }
  }
  async function stories() {
    await nav("Stories");
    const s0 = await snapshot();
    const lim = s0.off < 0 ? 3 : 1;
    const PREF = ["rc", "crew", "proj", "prj", "door", "meet", "fund", "party", "adv", "speak", "pet", "coal", "press", "walk", "vol"];
    for (let i = 0; i < lim; i++) {
      const opts = page.locator('.case .dec button[onclick^="sxDo("]:not([disabled])');
      const n = await opts.count(); if (!n) break;
      const labels = (await opts.allTextContents()).map(x => x.trim());
      const ids = await opts.evaluateAll(ns => ns.map(n => { const m = /sxDo\(\s*\d+\s*,\s*'([^']+)'\s*\)/.exec(n.getAttribute("onclick") || ""); return m ? m[1] : ""; }));
      const sNow = await snapshot();
      let idx = -1;
      if (sNow.off < 0) { for (const p of PREF) { idx = ids.findIndex(x => x === p || x.startsWith(p)); if (idx >= 0) break; } }
      else idx = labels.findIndex(t => !/\(1 slot\)/i.test(t));
      if (idx < 0) idx = 0;
      await clickLoc(opts.nth(idx), "story decision: " + labels[idx].slice(0, 48));
      report.decisions.push({ q: report.curQ, kind: "story", choice: labels[idx], actionId: ids[idx] });
      await overlays();
    }
  }
  async function base() {
    const s = await snapshot(); if (s.off >= 0) return;
    await nav("Office");
    for (let i = 0; i < 2; i++) {
      const hire = page.locator('button[onclick^="crewHire("]').first();
      if (!(await hire.count()) || !(await hire.isVisible()) || !(await hire.isEnabled())) break;
      if (!(await clickLoc(hire, "recruit a program leader", true))) break;
      await overlays();
    }
    for (let i = 0; i < 2; i++) {
      const s2 = await snapshot(); if (s2.cash >= 45 || s2.cap < 1) break;
      const f = page.locator('button[onclick="fund()"]').first();
      if (!(await f.count()) || !(await f.isVisible()) || !(await f.isEnabled())) break;
      await clickLoc(f, "fundraise (citizen base)");
      await overlays();
    }
  }
  async function fundOffice() {
    const s = await snapshot(); if (s.off < 0) return;
    for (let i = 0; i < 2; i++) {
      const s2 = await snapshot(); if (s2.cap < 1 || s2.cash >= 90) break;
      const f = page.locator('button[onclick="fund()"]').first();
      if (!(await f.count()) || !(await f.isVisible()) || !(await f.isEnabled())) break;
      await clickLoc(f, "fundraise (office)");
      await overlays();
    }
  }
  async function campaign() {
    const s0 = await snapshot(); if (!s0.inRace) return;
    await nav("Elections");
    const jump = page.locator('button[onclick^="jumpCamp"]').first();
    if (await jump.count() && await jump.isVisible() && await jump.isEnabled()) await clickLoc(jump, "open campaign");
    await page.waitForTimeout(80);
    const panel = page.locator("#campaign");
    if (!(await panel.count())) { failure("open campaign panel", "campaign section missing while inRace"); return; }
    const timing = await page.evaluate(() => ({ y0: Y0(), qy: G.n.q % 4, yr: G.camp && !G.camp.dead ? G.camp.yr : null, cap: G.cap, cash: G.cash, gnd: (() => { try { return cs(G.camp, G.me).gnd; } catch (e) { return 100; } })() }));
    const near = timing.yr === timing.y0 && timing.qy >= 1;
    let spent = 0;
    const did = [];
    if (timing.cash < 45 && spent < 2) {
      const b = panel.locator('button[onclick="fund()"]').first();
      if (await b.count() && await b.isVisible() && await b.isEnabled()) { await clickLoc(b, "campaign: raise money"); spent++; did.push("raise-money"); }
    }
    if (spent < 2 && timing.gnd < 45) {
      const b = panel.locator('button[onclick^="fieldBuy("]').first();
      if (await b.count() && await b.isVisible() && await b.isEnabled()) { await clickLoc(b, "campaign: field organization"); spent++; did.push("field"); }
    }
    if (spent < 2) {
      const aps = panel.locator('button[onclick^="appear("]'); const n = await aps.count();
      if (n) { const idx = (timing.qy + 1) % n; const b = aps.nth(idx); if (await b.isVisible() && await b.isEnabled()) { await clickLoc(b, "campaign: appearance"); spent++; did.push("appearance"); } }
    }
    if (near && spent < 3) {
      const ads = panel.locator('button[onclick^="adBuy("]'); const n = await ads.count();
      if (n) { const b = ads.nth(Math.min(1, n - 1)); if (await b.isVisible() && await b.isEnabled()) { await clickLoc(b, "campaign: ad buy"); spent++; did.push("ad"); } }
    }
    if (spent < 3) {
      const b = panel.locator('button[onclick="outreach()"]').first();
      if (await b.count() && await b.isVisible() && await b.isEnabled()) { await clickLoc(b, "campaign: town hall"); spent++; did.push("town-hall"); }
    }
    if (spent < 3) {
      const b = panel.locator('button[onclick="prepDebate()"]').first();
      if (await b.count() && await b.isVisible() && await b.isEnabled()) { await clickLoc(b, "campaign: debate prep"); spent++; did.push("debate-prep"); }
    }
    const endBtn = panel.locator('button[onclick^="askEnd("]').first();
    if (await endBtn.count() && await endBtn.isVisible() && await endBtn.isEnabled()) {
      const href = await endBtn.getAttribute("onclick");
      const m = /askEnd\((\d+)\)/.exec(href || "");
      if (m) {
        const id = +m[1];
        const e0 = await page.evaluate(id => { try { return (cs(G.camp, G.me).el || []).includes(id); } catch (e) { return false; } }, id);
        await clickLoc(endBtn, "campaign: ask endorsement");
        const e1 = await page.evaluate(id => { try { return (cs(G.camp, G.me).el || []).includes(id); } catch (e) { return false; } }, id);
        if (!e0) { report.campaignActions.push({ q: report.curQ, kind: "endorsement", targetId: id, granted: e1 !== e0 }); did.push("endorsement:" + (e1 ? "granted" : "refused")); }
      }
    }
    if (did.length) report.campaignActions.push({ q: report.curQ, camp: s0.campaign && s0.campaign.k, did });
    await overlays();
  }
  async function network() {
    let s = await snapshot(); if (s.off < 0 || s.off === 2 || s.cap < 1) return;
    await nav("People");
    const card = page.locator(".c").filter({ has: page.locator("h3", { hasText: "Working relationships" }) }).first();
    if (!(await card.count())) return;
    const tryBtn = async (label, sel) => {
      const s2 = await snapshot(); if (s2.cap < 1) return false;
      const b = card.locator(sel).first();
      if (!(await b.count()) || !(await b.isVisible()) || !(await b.isEnabled())) return false;
      const ok = await clickLoc(b, label, true); if (ok) await overlays(); return ok;
    };
    if (!(await tryBtn("network: ask a mentor", 'button[onclick^="mtAsk("]'))) await tryBtn("network: meet mentor", 'button[onclick="mtMeet()"]');
    await tryBtn("network: call round", 'button[onclick="wrRound()"]');
    await tryBtn("network: visit colleague", 'button[onclick^="wrReach("]');
  }
  async function draft() {
    let chosen = null;
    try { const scan = await page.evaluate(intel.SCAN()); const ranked = intel.rank(scan, {}); chosen = ranked.find(c => c.pass) || ranked.find(c => c.feasible) || ranked[0] || null; } catch (e) { chosen = null; }
    if (!chosen) { failure("draft bill", "no achievable bill ranked this quarter"); return false; }
    await nav("Drafting");
    const chamber = page.getByLabel("Chamber for introduction");
    if (chosen.ch && await chamber.count()) await chamber.selectOption(chosen.ch).catch(() => { });
    await page.locator("#ttl").fill(chosen.nm);
    await page.locator("#tx").fill(chosen.text);
    await clickLoc(page.getByRole("button", { name: "Analyze bill", exact: true }), "analyze bill");
    const gate = clean(await page.locator(".c").filter({ hasText: "Before you file" }).first().innerText().catch(() => ""));
    await clickLoc(page.getByRole("button", { name: "Review for introduction", exact: true }), "review bill for introduction");
    const filed = await clickLoc(page.getByRole("button", { name: "File this bill", exact: true }), "file bill");
    if (filed) {
      await overlays();
      const st = await snapshot();
      const bill = st.bills.find(b => b.t === chosen.nm) || st.bills[st.bills.length - 1];
      milestone("firstFiledBill", { q: report.curQ, title: chosen.nm, text: chosen.text, gate, bill });
      report.billDrafts = report.billDrafts || []; report.billDrafts.push({ q: report.curQ, title: chosen.nm, text: chosen.text, gate, filed: true });
      await shot("03-filed-bill");
    }
    return filed;
  }
  async function legislature() {
    let s = await snapshot(); if (s.off < 0) return;
    const live = s.bills.filter(b => b.st !== "dead" && b.st !== "law");
    if (!live.length) { if (s.cap > 0) await draft(); return; }
    await nav("Chamber");
    for (const bill of (s.bills.filter(b => b.st !== "dead" && b.st !== "law")).slice(-2)) {
      if (bill.ch) {
        const t = page.locator(`.tabs button[onclick^="CHV='${bill.ch}'"]`).first();
        if (await t.count() && await t.isVisible()) await clickLoc(t, "choose bill chamber " + bill.ch, true);
      }
      const card = page.locator(".bc").filter({ hasText: bill.t }).first();
      if (!(await card.count())) continue;
      const open = card.getByRole("button", { name: "Run the campaign", exact: true });
      if (await open.count() && await open.isVisible()) await clickLoc(open, "open bill campaign: " + bill.t, true);
      else if (!(await card.getByRole("button", { name: "Close campaign", exact: true }).count())) continue;
      const boxes = page.locator(".bc").filter({ hasText: bill.t }).locator("label.wt input[type=checkbox]");
      for (let i = 0; i < Math.min(2, await boxes.count()); i++) if (!(await boxes.nth(i).isChecked())) await clickLoc(boxes.nth(i), "choose witness", true);
      let tlist = [];
      try { const raw = await page.evaluate(intel.TARGETS(bill.id)); tlist = (raw || []).filter(x => x.act).slice(0, 2); } catch (e) { tlist = []; }
      for (const target of tlist) {
        const row = card.locator(".row").filter({ hasText: target.nm.split(" ").slice(-1)[0] }).first();
        const talk = row.getByRole("button", { name: "Talk" }).first();
        if (!(await talk.count()) || !(await talk.isVisible()) || !(await talk.isEnabled())) continue;
        await clickLoc(talk, "meet " + target.nm, true);
        if (!(await page.locator(".meeting-room").count())) continue;
        const cho = page.locator(".meeting-room .cho button");
        const labels = (await cho.allTextContents()).map(x => x.trim());
        const pick = labels.findIndex(l => /^Accept:|^Ask for a firm|^Promise to sign|^Trade:|^Just thank/.test(l));
        if (pick >= 0) await clickLoc(cho.nth(pick), "meeting choice: " + labels[pick].slice(0, 48), true);
        else {
          const offer = page.locator(".meeting-room button").filter({ hasText: /compromise|Offer/i }).first();
          if (await offer.count() && await offer.isVisible()) await clickLoc(offer, "meeting offer compromise", true);
        }
        await overlays();
      }
      const cos = card.getByRole("button", { name: /^Ask$/ }).first();
      if (await cos.count() && await cos.isEnabled()) await clickLoc(cos, "ask a co-sponsor", true);
      const rally = card.getByRole("button", { name: /Rally public support/ }).first();
      if (await rally.count() && await rally.isEnabled()) await clickLoc(rally, "rally public support", true);
      const close = card.getByRole("button", { name: "Close campaign", exact: true });
      if (await close.count() && await close.isVisible()) await clickLoc(close, "close bill campaign", true);
    }
    await overlays();
  }
  async function prepareBallot(k) {
    let st = await snapshot();
    if (!st.filingOpen) return { ok: false, reason: "filing window closed" };
    await nav("Elections");
    if (!(await page.locator(`button[onclick="cdSel('${k}')"]`).count())) {
      const explore = page.locator('button[onclick="cdOpen()"]').first();
      if (await explore.count() && await explore.isVisible() && await explore.isEnabled()) await clickLoc(explore, "explore another office");
    }
    await handler(`cdSel('${k}')`, "select office card: " + k, true);
    for (let i = 0; i < 8; i++) {
      st = await snapshot();
      const r = k === "seat" ? st.seatLegal : rung(st, k);
      const ok = k === "seat" ? st.seatLegal && st.seatLegal.ok : r && r.legal;
      if (ok || !st.filingOpen || st.cap < 1) break;
      const drive = page.locator(`button[onclick="balDrive('${k}')"]`).first();
      if (await drive.count() && await drive.isVisible() && await drive.isEnabled()) {
        await clickLoc(drive, "collect signatures for " + k); await overlays(); continue;
      }
      const walk = page.locator('button[onclick="grPetition(\'walk\')"]').first();
      if (k === "seat" && await walk.count() && await walk.isVisible() && await walk.isEnabled()) {
        await clickLoc(walk, "collect citizen signatures"); await overlays(); continue;
      }
      const f = page.locator('button[onclick="fund()"]').first();
      if (await f.count() && await f.isVisible() && await f.isEnabled()) {
        await clickLoc(f, "fundraise for filing fee"); await overlays(); continue;
      }
      break;
    }
    st = await snapshot();
    const r = k === "seat" ? st.seatLegal : rung(st, k);
    const legalOk = k === "seat" ? !!(st.seatLegal && st.seatLegal.ok) : !!(r && r.legal);
    if (!legalOk) return { ok: false, reason: (r && (r.legalBar || JSON.stringify(r.legalMissing || r.bal))) || "not legal" };
    if (!st.filingOpen) return { ok: false, reason: "filing window closed" };
    const reviewed = await handler(`cdAsk('${k}')`, "review candidacy for " + k, false);
    if (!reviewed) return { ok: false, reason: "review control unavailable" };
    const filed = await handler(`cdFile('${k}')`, "file candidacy for " + k, false);
    if (!filed) return { ok: false, reason: "file control unavailable" };
    await overlays();
    const after = await snapshot();
    return { ok: true, before: st, after };
  }
  async function citizenBallot() {
    let st = await snapshot(); if (st.off >= 0 || st.inRace) return;
    if (!st.filingOpen) return;
    const res = await prepareBallot("seat");
    if (res.ok) {
      milestone("firstFiling", { q: report.curQ, k: "seat", route: res.before.seatLegal && res.before.seatLegal.bal && res.before.seatLegal.bal.route });
      report.filings.push({ q: report.curQ, k: "seat", kind: "citizen", route: res.before.seatLegal && res.before.seatLegal.bal && res.before.seatLegal.bal.route || null, yr: res.after.nextY });
      if (report.hadLoss) report.reenTry = report.reenTry || { q: report.curQ, k: "seat" };
      await shot("02-citizen-candidate");
    } else if (res.reason && !/window closed/.test(res.reason)) {
      report.failures.push({ q: report.curQ, label: "citizen ballot access", why: res.reason });
    }
  }
  async function higherLadder() {
    let st = await snapshot(); if (st.off < 0 || !st.filingOpen) return;
    if (st.campaign && st.campaign.k !== "seat" && st.campaign.yr === st.nextY) return;
    const check = { q: report.curQ, nextY: st.nextY, rungs: st.rungs.map(r => ({ k: r.k, avail: r.avail, availWhy: r.availWhy, legal: r.legal, legalBar: r.legalBar, ready: r.ready, readyMissing: r.readyMissing, viab: r.viab, viaLbl: r.viaLbl, bal: r.bal })) };
    report.ladderChecks.push(check);
    const order = ["pres", "gov", "uss", "ush", "ss"];
    const pickR = order.map(k => rung(st, k)).find(r => r && r.avail && r.ready && r.viab >= 0.4);
    if (!pickR) return;
    const k = pickR.k;
    const res = await prepareBallot(k);
    if (res.ok) {
      const route = (rness => rness && rness.bal && rness.bal.route)(res.before && (res.before.rungs || []).find(r => r.k === k));
      milestone("firstHigherFiling", { q: report.curQ, k, yr: res.after.nextY, via: pickR.viab, route });
      report.filings.push({ q: report.curQ, k, kind: st.off >= 0 ? "legislator-higher" : "reentry", route, via: pickR.viab, yr: res.after.nextY, readyMissing: [] });
      if (report.hadLoss) report.reenTry = report.reenTry || { q: report.curQ, k };
      await shot("04-file-" + k);
    } else if (res.reason && !/window closed/.test(res.reason)) {
      report.failures.push({ q: report.curQ, label: "higher-office filing " + k, why: res.reason });
    }
  }

  async function closeDrawer() {
    const x = page.locator(".drawer .x, .drawer [aria-label='Close']").first();
    if (await x.count() && await x.isVisible()) await clickLoc(x, "close save drawer", true);
    else await page.keyboard.press("Escape");
    await page.waitForTimeout(100);
  }
  async function midCampaignSaveLoad() {
    const beforeState = await snapshot();
    const beforeText = await page.evaluate(() => saveText());
    const beforeHash = sha(beforeText);
    report.curQ = beforeState.q;
    await clickLoc(page.locator('.rail button[aria-label="Save and load"]'), "open Save and Load");
    await page.waitForSelector(".drawer", { timeout: 6000 });
    await page.locator("#sl").selectOption("2");
    await clickLoc(page.locator(".drawer").getByRole("button", { name: "Save", exact: true }), "save campaign to slot 2");
    await page.waitForFunction(() => typeof SB === "undefined" || !SB.pending, null, { timeout: 15000 }).catch(() => { });
    await page.waitForTimeout(300);
    await shot("06-midcampaign-save");
    const saveToast = await toastText();
    await closeDrawer();
    // Change live state by advancing one real quarter, then load the saved campaign through the UI.
    const adv = await advanceOne();
    const changedState = await snapshot();
    await clickLoc(page.locator('.rail button[aria-label="Save and load"]'), "open Save and Load for load");
    await page.waitForSelector(".drawer", { timeout: 6000 });
    await page.locator("#sl").selectOption("2");
    await clickLoc(page.locator(".drawer").getByRole("button", { name: "Load", exact: true }), "load campaign from slot 2");
    await page.waitForFunction(() => typeof SB === "undefined" || !SB.busy, null, { timeout: 15000 }).catch(() => { });
    await page.waitForTimeout(400);
    await closeDrawer();
    await overlays();
    const afterState = await snapshot();
    const afterText = await page.evaluate(() => saveText());
    const afterHash = sha(afterText);
    const rec = {
      q: beforeState.q, campaign: beforeState.campaign, saveToast,
      advancedQ: changedState.q, loadedQ: afterState.q,
      sameText: beforeText === afterText, beforeHash, afterHash,
      sameFields: JSON.stringify({ q: beforeState.q, off: beforeState.off, camp: beforeState.campaign, laws: beforeState.laws, cash: beforeState.cash }) ===
        JSON.stringify({ q: afterState.q, off: afterState.off, camp: afterState.campaign, laws: afterState.laws, cash: afterState.cash }),
      before: { q: beforeState.q, off: beforeState.off, office: beforeState.office, campaign: beforeState.campaign, laws: beforeState.laws, cash: beforeState.cash },
      changed: { q: changedState.q, campaign: changedState.campaign },
      after: { q: afterState.q, off: afterState.off, office: afterState.office, campaign: afterState.campaign, laws: afterState.laws, cash: afterState.cash }
    };
    report.saveLoad.push(rec); report.saveLoadDone = true;
    milestone("saveLoadMidCampaign", rec);
    if (!rec.sameText || !rec.sameFields) report.failures.push({ q: beforeState.q, label: "mid-campaign save/load parity", why: "saveText or key fields differ after load" });
    await shot("06b-after-load");
    return adv;
  }
  async function captureElection() {
    const en = await page.evaluate(() => {
      if (!G.en) return null;
      try { return { k: G.en.k, yr: G.en.yr, mine: !!G.en.mine, w: G.en.w ? { nm: G.en.w.nm, p: G.en.w.p } : null, shares: G.en.shares || null, myShare: G.en.myShare, cons: G.en.cons || null, seen: G.en.seen || 0 }; } catch (e) { return null; }
    });
    if (!en) return;
    const key = `${en.yr}:${en.k}:${en.mine}`;
    if (report._electionKeys && report._electionKeys.includes(key)) return;
    report._electionKeys = report._electionKeys || []; report._electionKeys.push(key);
    report.electionResults.push({ q: report.curQ, ...en });
    milestone("firstElectionResult", { q: report.curQ, ...en });
  }
  async function advanceOne() {
    const before = await snapshot();
    await overlays();
    for (let attempt = 0; attempt < 4; attempt++) {
      const btn = page.locator('button[onclick="nq(1)"]').first();
      if (!(await btn.count()) || !(await btn.isVisible()) || !(await btn.isEnabled())) { failure("advance quarter", "nq(1) control unavailable"); break; }
      await btn.click();
      await page.waitForTimeout(120);
      await captureElection();
      await overlays();
      const st = await snapshot();
      if (st.q > before.q) return { before, after: st, attempts: attempt + 1 };
    }
    const st = await snapshot();
    failure("advance quarter", "quarter did not advance");
    return { before, after: st, attempts: 4 };
  }
  async function recordTransition(prev, next) {
    if (!prev) return;
    if (prev.off >= 0 && next.off < 0) {
      report.hadLoss = true;
      const e = { q: next.q, kind: "left-office", from: prev.office, offBefore: prev.off, offAfter: next.off, car: next.car };
      report.transitions.push(e); milestone("firstLossOrExit", e);
    } else if (prev.off < 0 && next.off >= 0) {
      const e = { q: next.q, kind: "won-office", to: next.office, offBefore: prev.off, offAfter: next.off, car: next.car };
      report.transitions.push(e); milestone("firstOffice", e);
    } else if (prev.off >= 0 && next.off >= 0 && (next.off !== prev.off || next.office !== prev.office)) {
      const e = { q: next.q, kind: "office-transition", from: prev.office, to: next.office, offBefore: prev.off, offAfter: next.off, car: next.car };
      report.transitions.push(e); milestone("firstOfficeTransition", e);
      await shot("08-office-transition");
    }
  }
  async function cardMismatchCheck() {
    const st = await snapshot(); if (st.off < 0 || !st.filingOpen) return;
    const mism = await page.evaluate(() => {
      const out = [];
      const nx = NEXTY();
      for (const k of ["pres", "gov", "uss", "ush", "ss"]) {
        let a = true, l = true; try { a = !!avail(k, nx).ok; l = !!legal(k).ok; } catch (e) { }
        const file = [...document.querySelectorAll(`button[onclick="cdFile('${k}')"]`)].find(b => b.offsetParent && !b.disabled);
        const ask = [...document.querySelectorAll(`button[onclick="cdAsk('${k}')"]`)].find(b => b.offsetParent && !b.disabled);
        if (file && (!a || !l)) out.push({ k, kind: "enabled-file-while-ineligible", avail: a, legal: l });
        if (ask && !a) out.push({ k, kind: "enabled-declare-while-unavailable", avail: a, legal: l });
      }
      return out;
    }).catch(() => []);
    if (mism.length) { report.labelMismatches = report.labelMismatches || []; report.labelMismatches.push({ q: st.q, mism }); }
  }
  async function workQuarter() {
    const q0 = (await snapshot()).q; report.curQ = q0;
    const actionsBefore = report.actions.length;
    await overlays();
    await inbox();
    await stories();
    let st = await snapshot();
    if (st.off < 0) {
      await base();
      await citizenBallot();
      if ((await snapshot()).inRace) await campaign();
    } else {
      await network();
      st = await snapshot();
      const live = st.bills.filter(b => b.st !== "dead" && b.st !== "law");
      if (!live.length) await legislature(); else await legislature();
      await fundOffice();
      if (st.off >= 0) await higherLadder();
      if ((await snapshot()).inRace) await campaign();
    }
    await cardMismatchCheck().catch(() => { });
    return q0;
  }

  try {
    await page.goto(URL, { waitUntil: "load" });
    await overlaySafeStart();
    async function overlaySafeStart() { await page.waitForTimeout(300); }
    await wizard();
    await overlays();
    report.initial = await snapshot();
    report.curQ = report.initial.q;
    milestone("wizardStart", { q: report.initial.q, state: report.initial.state, party: report.initial.party, start: CASE.start, seed: CASE.seed, office: report.initial.office, off: report.initial.off });
    if (CASE.start === "office" && report.initial.off >= 0) milestone("firstOffice", { q: report.initial.q, to: report.initial.office, offAfter: report.initial.off, initial: true });
    await shot("01-start");
    const startQ = report.initial.q, maxQ = CASE.max_quarters;
    let prev = report.initial, guard = 0;
    while ((await snapshot()).q < startQ + maxQ && guard++ < maxQ + 12) {
        const qNow = await workQuarter();
      let stNow = await snapshot();
      if (!report.saveLoadDone && stNow.inRace) {
        await midCampaignSaveLoad();
        stNow = await snapshot();
        report.quarters.push({ q: stNow.q, snapshot: stNow, actions: report.actions.length });
        await recordTransition(prev, stNow); prev = stNow;
        // Save/load test already advanced a real quarter then restored the campaign. Continue from restored state.
        continue;
      }
      const adv = await advanceOne();
      stNow = adv.after;
      report.quarters.push({ q: stNow.q, snapshot: stNow, saveLoadTested: false });
      await recordTransition(prev, stNow);
      if (prev.off >= 0 && stNow.laws && !report.milestones.firstLaw) { report.milestones.firstLaw = { q: stNow.q, laws: stNow.laws, titles: stNow.lawTitles }; await shot("05-first-law"); }
      if (stNow.campaign && !report.milestones.firstCampaign) report.milestones.firstCampaign = { q: stNow.q, campaign: stNow.campaign };
      if (stNow.en) await captureElection();
      prev = stNow;
      saveReport();
    }
    report.curQ = (await snapshot()).q;
    report.final = await snapshot();
    await nav("Office"); await shot("09-final-office");
    await nav("History"); await shot("10-final-history");
    report.status = "completed";
  } catch (e) {
    report.status = "failed";
    report.fatal = String(e.stack || e).slice(0, 3000);
    console.error("FATAL", report.fatal);
    process.exitCode = 1;
  } finally {
    report.finishedAt = new Date().toISOString();
    report.errors = { pageErrors: report.pageErrors, consoleErrors: report.consoleErrors };
    saveReport();
    await browser.close();
  }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
