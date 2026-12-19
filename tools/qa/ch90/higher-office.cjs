"use strict";
// CH90 — real-browser higher-office career coverage (State Senate, Governor, U.S. Senate, President).
// Every setup choice uses the actual character wizard. Every gameplay action is a real click or typed
// control. page.evaluate is used only to read state/text or to hash saveText(); no G/R writes, no fixture
// setup, no forced outcomes and no clock changes.
//
// Run one frozen case from docs/ch90/panel.json:
//   NODE_PATH=<node_modules with playwright> node tools/qa/ch90/higher-office.cjs --case=<id> --url=<Game/index.html>
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const intel = require("../lab/intel");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const PANEL = JSON.parse(fs.readFileSync(path.join(ROOT, "docs", "ch90", "panel.json"), "utf8"));
const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const CASE = PANEL.cases.find(c => c.id === opt.case);
if (!CASE) { console.error("Unknown --case. Use one of: " + PANEL.cases.map(c => c.id).join(", ")); process.exit(2); }
const URL_FILE = path.resolve(opt.url || path.join(ROOT, "index.html"));
const URL = pathToFileURL(URL_FILE).href + "?ch42=off";
const OUT = path.resolve(opt.out || path.join(ROOT, "docs/ch90/raw"));
const SHOTS = path.resolve(opt.shots || path.join(ROOT, "docs/ch90/shots", CASE.id));
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const clean = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();

const report = {
  schema: "republic-ch90-run/1", mission: "CH90", dispatch: "CH82-1219-v3",
  case: CASE, panelBase: PANEL.base, panelFrozenAt: PANEL.frozen_at,
  frozenPanelSha256: sha(fs.readFileSync(path.join(ROOT, "docs", "ch90", "panel.json"))),
  entry: URL_FILE.replace(/\\/g, "/"), setup: "actual character wizard clicks and typing only",
  startedAt: new Date().toISOString(), finishedAt: null,
  policy: PANEL.policy,
  actions: [], decisions: [], campaignActions: [], executiveActions: [], quarterActions: [],
  quarters: [], ladderChecks: [], targetChecks: [], filings: [], electionsRaw: [], electionResults: [],
  transitions: [], saveLoad: [], blockers: [], failures: [], promiseChecks: [], milestones: {},
  initial: null, final: null, midSaveDone: false, status: "running"
};
const milestone = (k, v) => { if (!(k in report.milestones)) report.milestones[k] = v; };
const blocker = (label, why, extra) => report.blockers.push({ q: report.curQ ?? null, label, why: String(why || "").slice(0, 400), ...(extra || {}) });
const failure = (label, why) => report.failures.push({ q: report.curQ ?? null, label, why: String(why || "").slice(0, 300) });
const saveReport = () => fs.writeFileSync(path.join(OUT, CASE.id + ".json"), JSON.stringify(report, null, 2) + "\n");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on("pageerror", e => report.pageErrors.push(String(e.message || e).slice(0, 300)));
  page.on("console", m => { if (m.type() === "error") report.consoleErrors.push(m.text().slice(0, 300)); });
  report.pageErrors = []; report.consoleErrors = [];
  const shot = async n => { await page.waitForTimeout(120); await page.screenshot({ path: path.join(SHOTS, n + ".png"), animations: "disabled" }).catch(() => { }); };
  const success = (label, extra) => { report.actions.push(extra ? { q: report.curQ ?? null, label, ...extra } : label); };
  const capNow = async () => page.evaluate(() => (typeof G !== "undefined" && G ? G.cap : 0)).catch(() => 0);

  async function clickLoc(loc, label, optional = false, extra = null) {
    try {
      const el = loc.first();
      if (!(await el.count()) || !(await el.isVisible()) || !(await el.isEnabled())) { if (!optional) failure(label, "control absent/disabled"); return false; }
      await el.click();
      success(label, extra); return true;
    } catch (e) { if (!optional) failure(label, String(e.message || e).split("\n")[0]); return false; }
  }
  const handler = (h, label, optional = false, extra = null, scope = page) => clickLoc(scope.locator(`button[onclick="${h}"]`), label, optional, extra);
  const toastText = async () => clean(await page.locator(".toast").last().textContent().catch(() => ""));

  async function overlays() {
    for (let i = 0; i < 22; i++) {
      if (await page.locator(".night").count()) {
        if (!report.milestones.electionNightShown) { report.milestones.electionNightShown = true; await shot("06-election-night"); }
        const skip = page.locator(".night").getByRole("button", { name: "Skip to results" });
        if (await skip.count() && await skip.first().isVisible() && await skip.first().isEnabled()) await clickLoc(skip, "skip election night", true);
        const cont = page.locator(".night").getByRole("button", { name: "Continue", exact: true });
        if (await cont.count() && await cont.first().isVisible()) await clickLoc(cont, "continue election night", false);
        await page.waitForTimeout(80); continue;
      }
      if (await page.locator(".mm").count()) {
        const b = page.locator(".mm button").first();
        if (await b.count() && await b.isVisible()) await clickLoc(b, "milestone continue", true);
        else await page.keyboard.press("Escape");
        await page.waitForTimeout(60); continue;
      }
      if (await page.locator(".meeting-room").count()) {
        const end = page.locator(".meeting-room button").filter({ hasText: /End meeting|Leave it there/i }).first();
        if (await end.count() && await end.isVisible()) await clickLoc(end, "end meeting", true);
        else await page.keyboard.press("Escape");
        await page.waitForTimeout(60); continue;
      }
      if (await page.locator(".drawer").count()) {
        const x = page.locator(".drawer .x, .drawer [aria-label='Close']").first();
        if (await x.count() && await x.isVisible()) await clickLoc(x, "close drawer", true); else await page.keyboard.press("Escape");
        await page.waitForTimeout(60); continue;
      }
      if (await page.locator(".scrim").count()) { await page.locator(".scrim").first().click({ position: { x: 3, y: 3 } }).catch(() => { }); await page.waitForTimeout(60); continue; }
      if (await page.locator(".mn").count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(60); continue; }
      if (await page.locator(".pro, .dlg, .modal").count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(60); continue; }
      return;
    }
  }
  async function nav(name) {
    await overlays();
    const ok = await clickLoc(page.locator(".rail nav").getByRole("button", { name, exact: true }), "navigate " + name);
    if (ok) await page.waitForTimeout(50);
    return ok;
  }
  async function wizard() {
    await page.waitForFunction(() => typeof MN !== "undefined");
    await clickLoc(page.getByRole("button", { name: /New career/i }), "open new career");
    const fresh = page.getByRole("button", { name: /Create a new character/i });
    if (await fresh.count() && await fresh.first().isVisible()) await clickLoc(fresh, "create new character");
    const next = () => clickLoc(page.locator("#wnext"), "wizard continue");
    const pick = (g, v) => clickLoc(page.locator(`[data-g="${g}"][data-v="${v}"]`), `wizard ${g}=${v}`);
    if (!(await page.locator("#ng-nm").isVisible().catch(() => false))) {
      const portrait = page.locator('button[onclick^="ngPid("]').first();
      if (await portrait.count()) { await clickLoc(portrait, "wizard choose portrait"); await next(); }
    }
    await page.waitForSelector("#ng-nm", { timeout: 8000 });
    await page.locator("#ng-nm").fill(CASE.name || "Jordan Ellis");
    const age = page.locator("#ng-age");
    await age.press("Home");
    for (let i = 25; i < CASE.age; i++) await age.press("ArrowRight");
    await next();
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
    await page.waitForTimeout(200);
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
      try { const l = legal("seat"), b = balRoute("seat"), a = avail("seat", nx); seatLegal = { avail: !!a.ok, availWhy: a.why || "", ok: !!l.ok, bar: l.bar || "", missing: (l.items || []).filter(i => !i.ok).map(i => ({ t: i.t, have: i.have, need: i.need })), bal: { ok: !!b.ok, route: b.route || null, sig: b.b && b.b.sig || 0, have: b.have || 0, fee: b.fee || 0 } }; } catch (e) { }
      let standingInfo = null;
      try { const s = standing(); standingInfo = { laws: s.laws, ally: s.ally, par: R(s.par), fame: R(s.fame), hi: s.hi, yrs: R(s.yrs), inst: instLead() }; } catch (e) { standingInfo = { err: String(e.message || e).slice(0, 120) }; }
      let promisesInfo = []; try { promisesInfo = promises(); } catch (e) { }
      let wr = []; try { wr = wrTies().slice(0, 8).map(x => ({ id: x.m.id, nm: x.m.nm, p: x.m.p, role: x.role || "", r: x.r, cool: !!x.cool, lt: !!x.lt, s: R(x.s) })); } catch (e) { }
      let leaders = []; try { leaders = CHALL.map(c => { const l = G.ld && G.ld[c]; if (!l) return null; const m = who(l.maj == G.me.p ? l.lead : l.min); return m && !m.P ? { c, id: m.id, nm: m.nm, p: m.p, maj: l.maj, rel: R(relPeek(m)) } : null; }).filter(Boolean); } catch (e) { }
      let al = {}; try { const A = G.me.al || {}; al = { hasMentor: !!(A.mt && A.mt.id), mentorId: A.mt ? A.mt.id : null, mentorMetQ: A.mt ? A.mt.mq : null, askedQ: A.mq == null ? null : A.mq }; } catch (e) { }
      let live = []; try {
        live = G.bills.filter(b => ((b.sp && b.sp.id == 0 && !b.req) || (b.req && (G.off === 1 || G.off === 2) && b.lvl === (G.off === 2 ? "F" : "S"))) && b.st !== "dead" && b.st !== "law").map(b => {
          let chairOk = false, chairId = 0, chairNm = "";
          try { const P = (b.ver && b.ver[b.ch]) || b.p, Cc = b.cm ? cmte(b.ch, b.cm) : null, chair = Cc ? who(Cc.chair) : null; chairOk = chair && !chair.P ? !!chairOK(chair, b, 0) : false; chairId = chair ? chair.id : 0; chairNm = chair ? chair.nm : ""; } catch (e) { }
          return { id: b.id, t: b.t, ch: b.ch, st: b.st, att: R(b.att || 0), hn: b.hn || 0, hd: b.hd || 0, cos: (b.cos || []).length, wit: (b.wit || []).length, age: b.age || 0, chairOk, chairId, chairNm, req: !!b.req };
        });
      } catch (e) { }
      let dead = []; try { dead = [...G.bills, ...G.done, ...(G.arch || [])].filter(b => b.sp && b.sp.id == 0 && !b.req && b.st === "dead").slice(-10).map(b => ({ id: b.id, t: b.t, why: String(b.why || "").slice(0, 220) })); } catch (e) { }
      let execInfo = null; try { if (G.ex) { const lv = typeof exLv === "function" ? exLv() : null; execInfo = { lv, orders: (G.ex.ord || []).filter(o => o.st === "active").map(o => ({ id: o.id, nm: o.nm, l: o.l, by: o.by || 0 })).slice(-8), nomPick: (G.ex.nom || []).filter(n => n.st === "pick").length, nomConf: (G.ex.nom || []).filter(n => n.st === "conf").length, bud: G.ex.bud ? { st: G.ex.bud.st, l: G.ex.bud.l } : null }; } } catch (e) { }
      let mets = []; try { mets = G.met ? Object.entries(G.met).filter(([, q]) => q === G.n.q).map(([id]) => +id) : []; } catch (e) { }
      return {
        q: G.n.q, date: typeof dt === "function" ? dt() : null, state: G.home, party: G.me.p, name: G.me.nm,
        age: typeof plAge === "function" ? plAge() : null, off: G.off, office: typeof OFFN === "function" ? OFFN() : "",
        cash: R(G.cash), cap: G.cap, run: G.run, filingOpen: !!filingOpen(), nextY: nx, y0: Y0(),
        campaign: camp, inRace: !!(C && inRace(C)), seatLegal,
        rungs: ["ss", "gov", "uss", "pres", "ush"].map(one),
        laws: (G.me.acc || []).length, lawTitles: (G.me.acc || []).map(a => a.t).slice(-6),
        bills: [...G.bills, ...G.done, ...G.arch].filter(b => b.sp && b.sp.id === 0 && !b.req).map(b => ({ id: b.id, t: b.t, st: b.st, ch: b.ch, why: b.why || "" })).slice(-8),
        liveBills: live, deadBills: dead, inbox: openI().filter(i => i.k !== "sx").length,
        story: (G.sx && G.sx.st || []).filter(s => s.pend).length,
        car: (G.me.car || []).slice(-6).map(x => typeof x === "string" ? x : (x.t || "")),
        ms: (G.ms || []).slice(-8).map(x => ({ k: x.k, q: x.q, t: x.t })),
        standing: standingInfo, promises: promisesInfo, network: wr, leaders, parental: al, exec: execInfo,
        metThisQuarter: mets, en
      };
    });
  }
  const rung = (st, k) => (st.rungs || []).find(r => r.k === k);

  // ---- smart inbox: use real inboxAct buttons, read options first (read-only)
  async function inbox() {
    await overlays();
    for (let n = 0; n < 4; n++) {
      const items = await page.evaluate(() => {
        try {
          return openI().filter(it => it.k !== "sx" && it.opts && it.opts.length).map(it => ({
            id: it.id, k: it.k, sub: it.sub || "", t: it.t || "",
            opts: it.opts.map(o => ({ id: o.id, l: String(o.l || ""), lock: o.lock || "" }))
          }));
        } catch (e) { return []; }
      });
      if (!items.length) break;
      const order = it => ({ carry: 0, floor: 0, obj: 1, vote: 1, sign: 1, exec: 2, hear: 2, fail: 2 }[it.k] ?? 3);
      const it = items.slice().sort((a, b) => order(a) - order(b))[0];
      const okOpts = it.opts.filter(o => !o.lock);
      if (!okOpts.length) break;
      let pick = null;
      if (it.k === "carry") pick = okOpts.find(o => /committee/i.test(o.l)) || okOpts.find(o => /^c/.test(o.id)) || okOpts.find(o => o.id === "staff") || okOpts[0];
      else if (it.k === "floor" || it.k === "obj") {
        if (it.sub === "clot") pick = okOpts.find(o => o.id === "take") || okOpts[0];
        else pick = okOpts.find(o => o.id === "go") || okOpts.find(o => o.id === "y") || okOpts[0];
      } else if (it.k === "sign") {
        pick = okOpts.find(o => /^sign/i.test(o.l) || o.id === "sign" || o.id === "yes") || okOpts[0];
      } else {
        const pref = [/^Confirm/i, /^Whip the vote/i, /^Choose witnesses/i, /^Vote yea/i, /^Vote Yea/i, /^Sign/i, /^Endorse them/i, /^Promise your vote/i, /^Agree if they back/i, /^Announce a run/i, /^Have your office/i, /^Take the case/i, /^Call for resignation/i, /^Defend them/i, /^Accept/i, /^Help/i, /^Meet/i, /^Attend/i, /^Host them/i, /^Take them on/i, /^Reach out/i, /^Back /i, /^Noted/i, /^Work the bill/i, /^Go/i];
        for (const re of pref) { pick = okOpts.find(o => re.test(o.l.trim())); if (pick) break; }
        if (!pick) pick = okOpts.find(o => !/^(Decline|Don’t reply|Stay out|Ignore|Politely decline|Let it go|Let them|Proceed to markup|No$)/i.test(o.l.trim())) || okOpts[0];
      }
      const key = it.id + ":" + pick.id;
      if (report._inboxSeen && report._inboxSeen.includes(key)) break;
      report._inboxSeen = report._inboxSeen || []; report._inboxSeen.push(key);
      const btn = page.locator(`button[onclick="inboxAct(${it.id},'${pick.id}')"]`).first();
      const clicked = await clickLoc(btn, `inbox: ${String(pick.l).slice(0, 56)}`, true);
      report.decisions.push({ q: report.curQ, kind: "inbox", itemKind: it.k, sub: it.sub, title: it.t.slice(0, 90), choice: pick.l, oid: pick.id, labels: it.opts.map(o => o.l) });
      if (!clicked) break;
      await overlays();
    }
  }

  // ---- story decisions: real buttons, fixed preference list
  async function stories() {
    await nav("Stories");
    const s0 = await snapshot();
    const lim = s0.off < 0 ? 3 : 1;
    const PREF = ["party", "coal", "adv", "proj", "meet", "fund", "door", "press", "speak", "walk", "vol", "rc", "crew", "pet", "camp", "inc", "end", "prj", "g1", "g2"];
    for (let i = 0; i < lim; i++) {
      const opts = page.locator('.case .dec button[onclick^="sxDo("]:not([disabled])');
      const n = await opts.count(); if (!n) break;
      const labels = (await opts.allTextContents()).map(x => x.trim());
      const ids = await opts.evaluateAll(ns => ns.map(n => { const m = /sxDo\(\s*\d+\s*,\s*'([^']+)'\s*\)/.exec(n.getAttribute("onclick") || ""); return m ? m[1] : ""; }));
      let idx = -1;
      for (const p of PREF) { idx = ids.findIndex(x => x === p || x.startsWith(p)); if (idx >= 0) break; }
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
      if (await capNow() < 1) break;
      const s2 = await snapshot(); if (s2.cash >= 45) break;
      await nav("Office");
      const f = page.locator('button[onclick="fund()"]').first();
      if (!(await f.count()) || !(await f.isVisible()) || !(await f.isEnabled())) break;
      await clickLoc(f, "fundraise (out of office)");
      await overlays();
    }
  }

  // ---- relationship building through real People controls
  async function relationships() {
    let st = await snapshot();
    if (st.off < 0 || st.cap < 1) return;
    await nav("People");
    const card = page.locator(".c").filter({ has: page.locator("h3", { hasText: "Working relationships" }) }).first();
    if (!(await card.count())) return;
    const al = st.parental || {};
    if (!al.hasMentor && (al.askedQ == null || st.q - al.askedQ >= 4) && await capNow() >= 1) {
      const asks = card.locator('button[onclick^="mtAsk("]');
      const n = await asks.count();
      if (n) {
        let pick = 0;
        for (let i = 0; i < n; i++) {
          const row = asks.nth(i).locator("xpath=ancestor::div[contains(@class,'row')][1]");
          const txt = clean(await row.innerText().catch(() => ""));
          if (/may well say yes/i.test(txt)) { pick = i; break; }
        }
        const b = asks.nth(pick);
        if (await b.isVisible() && await b.isEnabled()) {
          const label = clean(await b.locator("xpath=ancestor::div[contains(@class,'row')][1]").innerText().catch(() => "")).slice(0, 60);
          if (await clickLoc(b, "network: ask mentor " + label)) { await overlays(); }
        }
      }
    }
    st = await snapshot();
    if (st.parental && st.parental.hasMentor && st.parental.mentorMetQ !== st.q && st.cap >= 1) {
      await nav("People");
      const meet = page.locator('button[onclick="mtMeet()"]').first();
      if (await meet.count() && await meet.isVisible() && await meet.isEnabled()) { await clickLoc(meet, "network: meet mentor"); await overlays(); }
    }
    st = await snapshot();
    if (st.cap >= 1) {
      await nav("People");
      const round = page.locator('button[onclick="wrRound()"]').first();
      if (await round.count() && await round.isVisible() && await round.isEnabled()) { await clickLoc(round, "network: call round"); await overlays(); }
    }
    // visits: party leaders first, then same-party colleagues below ally threshold
    for (let v = 0; v < 2; v++) {
      st = await snapshot(); if (st.cap < 1 || st.off < 0) break;
      const cand = (st.network || []).filter(x => !x.cool).sort((a, b) => {
        const la = a.role === "ldr" ? 0 : 1, lb = b.role === "ldr" ? 0 : 1;
        if (la !== lb) return la - lb;
        if (a.role === "ldr") return a.r - b.r;
        const sa = (a.p === st.party && a.r < 9) ? 0 : 1, sb = (b.p === st.party && b.r < 9) ? 0 : 1;
        if (sa !== sb) return sa - sb;
        return (b.r - a.r);
      }).find(x => (x.role === "ldr" && x.r < 20) || (x.p === st.party && x.r < 9));
      if (!cand) break;
      await nav("People");
      const card2 = page.locator(".c").filter({ has: page.locator("h3", { hasText: "Working relationships" }) }).first();
      const btn = card2.locator(`button[onclick="wrReach(${cand.id})"]`).first();
      if (!(await btn.count()) || !(await btn.isVisible()) || !(await btn.isEnabled())) break;
      await clickLoc(btn, "network: visit " + cand.nm, true, { targetId: cand.id, role: cand.role });
      await overlays();
    }
  }

  // ---- drafting
  function penaltyFromDead(st) {
    const pen = {};
    for (const d of (st.deadBills || [])) {
      if (!d.t) continue;
      pen[d.t] = (pen[d.t] || 0) + (/Stalled|Never reached/i.test(d.why) ? 90 : /Committee (tied|voted)/i.test(d.why) ? 40 : /floor/i.test(d.why) ? 25 : 15);
    }
    return pen;
  }
  async function draft() {
    let chosen = null;
    try {
      const st0 = await snapshot();
      const scan = await page.evaluate(intel.SCAN());
      const ranked = intel.rank(scan, penaltyFromDead(st0));
      chosen = ranked.find(c => c.pass) || ranked.find(c => c.feasible) || ranked.find(c => c.chairOk) || null;
    } catch (e) { chosen = null; }
    if (!chosen) return false;
    await nav("Drafting");
    const chamber = page.getByLabel("Chamber for introduction");
    if (chosen.ch && await chamber.count()) await chamber.selectOption(chosen.ch).catch(() => { });
    await page.locator("#ttl").fill(chosen.nm);
    await page.locator("#tx").fill(chosen.text);
    await clickLoc(page.getByRole("button", { name: "Analyze bill", exact: true }), "analyze bill");
    const gate = clean(await page.locator(".c").filter({ hasText: "Before you file" }).first().innerText().catch(() => ""));
    const rev = await clickLoc(page.getByRole("button", { name: "Review for introduction", exact: true }), "review bill for introduction");
    if (!rev) return false;
    const filed = await clickLoc(page.getByRole("button", { name: "File this bill", exact: true }), "file bill");
    if (filed) {
      await overlays();
      const st = await snapshot();
      const bill = st.liveBills[st.liveBills.length - 1] || null;
      if (!report.milestones.firstFiledBill) milestone("firstFiledBill", { q: report.curQ, title: chosen.nm, text: chosen.text, gate, bill });
      report.billDrafts = report.billDrafts || [];
      report.billDrafts.push({ q: report.curQ, title: chosen.nm, text: chosen.text, gate, filed: true, ch: chosen.ch, req: st.off === 1 || st.off === 2 });
      await shot("03-filed-bill");
    }
    return filed;
  }

  async function chooseMeetingOption() {
    const cv = await page.evaluate(() => { try { if (!G.cv) return null; return { opts: (G.cv.opts || []).map(o => ({ id: o.id, l: o.l })), fx: (G.cv.fx || []).length }; } catch (e) { return null; } });
    if (!cv || !cv.opts.length) return null;
    const pick = cv.opts.find(o => String(o.id).startsWith("fix:")) || cv.opts.find(o => o.id === "trade") || cv.opts.find(o => o.id === "ask") || cv.opts.find(o => o.id === "thanks") || cv.opts.find(o => o.id === "leave") || cv.opts[0];
    return pick;
  }
  async function meetOnBill(target, bill) {
    if (await capNow() < 1) return false;
    await nav("Chamber");
    const card = page.locator(".bc").filter({ hasText: bill.t }).first();
    if (!(await card.count())) return false;
    let talk = card.locator(`button[onclick="talk(${target.id},${bill.id})"]`).first();
    if (!(await talk.count()) || !(await talk.isVisible())) {
      const openBtn = card.locator(`button[onclick="focusBill(${bill.id})"]`).first();
      if (await openBtn.count() && await openBtn.isVisible() && /Run the campaign|Open campaign|Campaign/i.test(await openBtn.innerText().catch(() => ""))) {
        await clickLoc(openBtn, "open bill campaign: " + bill.t, true);
        await page.waitForTimeout(60);
        talk = page.locator(`button[onclick="talk(${target.id},${bill.id})"]`).first();
      }
    }
    if (!(await talk.count()) || !(await talk.isVisible()) || !(await talk.isEnabled())) return false;
    await clickLoc(talk, `meeting: ${target.nm} on ${bill.t.slice(0, 30)}`);
    await page.waitForSelector(".meeting-room", { timeout: 4000 }).catch(() => { });
    if (!(await page.locator(".meeting-room").count())) return true;
    const pick = await chooseMeetingOption();
    if (pick) {
      const btn = page.locator(`.meeting-room button[onclick="cvAct('${pick.id}')"]`).first();
      if (await btn.count() && await btn.isVisible() && await btn.isEnabled()) {
        await clickLoc(btn, "meeting choice: " + String(pick.l || pick.id).slice(0, 52), true, { bill: bill.t, target: target.nm });
      }
      await page.waitForTimeout(80);
    }
    // close the meeting visibly if still open
    if (await page.locator(".meeting-room").count()) {
      const end = page.locator('.meeting-room button[onclick="cvAct(\'leave\')"], .meeting-room button:has-text("End meeting")').first();
      if (await end.count() && await end.isVisible()) await clickLoc(end, "end meeting", true);
    }
    await overlays();
    return true;
  }

  function witnessLabels(card) { return card.locator("label.wt"); }
  async function workBills() {
    let st = await snapshot();
    if (st.off < 0) return;
    const isLeg = [0, 3, 4, 5].includes(st.off);
    const canLegislate = [0, 1, 2, 3, 4, 5].includes(st.off);
    if (!canLegislate) return;
    // draft a passable bill when fewer than 2 live own/request bills exist
    if (st.liveBills.length < 2 && !report._draftDoneQ?.includes(st.q)) {
      report._draftDoneQ = report._draftDoneQ || []; report._draftDoneQ.push(st.q);
      await draft();
      st = await snapshot();
    }
    if (!st.liveBills.length) return;
    await nav("Chamber");
    for (const bill of st.liveBills.slice().sort((a, b) => (b.st === "calendar" ? 1 : 0) - (a.st === "calendar" ? 1 : 0))) {
      if (await capNow() < 1) break;
      const foc = await page.evaluate(() => G.foc || 0).catch(() => 0);
      if (foc !== bill.id) {
        const fb = page.locator(`button[onclick="focusBill(${bill.id})"]`).first();
        if (await fb.count() && await fb.isVisible() && await fb.isEnabled()) { await clickLoc(fb, "focus bill: " + bill.t.slice(0, 36), true); await page.waitForTimeout(60); }
      }
      let card = page.locator(".bc").filter({ hasText: bill.t }).first();
      if (!(await card.count())) continue;
      // witnesses for a scheduled hearing
      if (bill.st === "committee" && bill.hd && !bill.hn) {
        for (let w = 0; w < 2; w++) {
          card = page.locator(".bc").filter({ hasText: bill.t }).first();
          const labs = card.locator("label.wt");
          const n = await labs.count(); if (!n) break;
          let done = false;
          for (let i = 0; i < n; i++) {
            const lab = labs.nth(i);
            const txt = clean(await lab.innerText().catch(() => ""));
            const cb = lab.locator("input[type=checkbox]");
            if (!/▲ for/.test(txt)) continue;
            if (await cb.isChecked().catch(() => false)) continue;
            if (await clickLoc(cb, "choose witness: " + txt.slice(0, 42), true)) { await page.waitForTimeout(50); done = true; break; }
          }
          if (!done) break;
        }
      }
      // targeted meetings (up to 2 per quarter total)
      let targets = [];
      try { targets = await page.evaluate(intel.TARGETS(bill.id)) || []; } catch (e) { targets = []; }
      const met = (await snapshot()).metThisQuarter || [];
      targets = targets.filter(t => t && t.act && !met.includes(t.id));
      const pickT = (bill.st === "committee" && !bill.chairOk ? targets.find(t => t.id === bill.chairId) : null) || targets.find(t => t.fixes && t.fixes.some(f => f.ok)) || targets[0];
      if (pickT && await capNow() >= 1 && (report._meetCountQ?.q !== st.q || (report._meetCountQ?.n || 0) < 2)) {
        const ok = await meetOnBill(pickT, bill);
        if (ok) { report._meetCountQ = { q: st.q, n: ((report._meetCountQ?.q === st.q ? report._meetCountQ.n : 0) + 1) }; }
        // try a second target once if slots remain and bill is still moving
        let st2 = await snapshot();
        let bill2 = (st2.liveBills.find(b => b.id === bill.id)) || bill;
        let targets2 = [];
        try { targets2 = await page.evaluate(intel.TARGETS(bill2.id)) || []; } catch (e) { }
        targets2 = targets2.filter(t => t && t.act && !(st2.metThisQuarter || []).includes(t.id));
        const pick2 = targets2.find(t => t.fixes && t.fixes.some(f => f.ok)) || targets2[0];
        if (pick2 && await capNow() >= 1 && (report._meetCountQ?.n || 0) < 2 && /committee|calendar/.test(bill2.st)) {
          const ok2 = await meetOnBill(pick2, bill2);
          if (ok2) report._meetCountQ.n++;
        }
      }
      // co-sponsor one likely supporter when there is room
      if (bill.req === false && bill.cos < 4 && await capNow() >= 1) {
        await nav("Chamber");
        card = page.locator(".bc").filter({ hasText: bill.t }).first();
        if (await card.count()) {
          const row = card.locator(".row").filter({ hasText: /Likely to sign on|Open to crossing the aisle/ }).first();
          const ask = row.locator(`button[onclick^="cosAsk(${bill.id},"]`).first();
          if (await ask.count() && await ask.isVisible() && await ask.isEnabled()) {
            if (await clickLoc(ask, "ask a co-sponsor: " + bill.t.slice(0, 30), true)) await overlays();
          }
        }
      }
      // public rally only when momentum is fading
      if (bill.att < 0.3 && await capNow() >= 1) {
        const s2 = await snapshot();
        if (s2.cash >= 8) {
          await nav("Chamber");
          card = page.locator(".bc").filter({ hasText: bill.t }).first();
          const rally = card.locator(`button[onclick="rally(${bill.id})"]`).first();
          if (await rally.count() && await rally.isVisible() && await rally.isEnabled()) {
            if (await clickLoc(rally, "rally public support: " + bill.t.slice(0, 30), true)) await overlays();
          }
        }
      }
    }
  }

  // ---- executive actions: real visible controls in the Executive tab
  async function executive() {
    let st = await snapshot();
    if (!st || (st.off !== 1 && st.off !== 2)) return;
    await nav("Executive");
    const mark = async (kind, label) => {
      report.executiveActions.push({ q: report.curQ, off: st.off, kind, label: String(label || "").slice(0, 120) });
      if (!report.milestones.firstExecutiveAction) { await shot("08-executive"); milestone("firstExecutiveAction", { q: report.curQ, off: st.off, kind, label: String(label || "").slice(0, 120) }); }
    };
    // sign bills awaiting the desk
    for (let i = 0; i < 2; i++) {
      const sign = page.locator('button[onclick^="setAct(\'x"]').filter({ hasText: /^Sign$/ }).first();
      if (await sign.count() && await sign.isVisible() && await sign.isEnabled()) {
        const id = await sign.getAttribute("onclick");
        await clickLoc(sign, "executive: sign bill " + String(id || "").slice(0, 30), true);
        await mark("sign-bill", id); await overlays();
      } else break;
    }
    // executive orders (1 slot each)
    if (await capNow() >= 1) {
      const ord = page.locator('button[onclick^="xOrder("]').first();
      if (await ord.count() && await ord.isVisible() && await ord.isEnabled()) {
        const cardx = ord.locator("xpath=ancestor::div[contains(@class,'ordc')][1]");
        const nm = clean(await cardx.locator("h4").first().innerText().catch(() => "order")).slice(0, 60);
        const oc = await ord.getAttribute("onclick");
        if (await clickLoc(ord, "executive order: " + nm, true, { onclick: oc })) { await mark("executive-order", nm); await overlays(); }
      }
    }
    // nominations / appointments
    for (let i = 0; i < 2; i++) {
      const nom = page.locator('button[onclick^="xNom("]').filter({ hasText: /^Nominate$/ }).first();
      if (await nom.count() && await nom.isVisible() && await nom.isEnabled()) {
        const oc = await nom.getAttribute("onclick");
        if (await clickLoc(nom, "executive: nominate appointment", true, { onclick: oc })) { await mark("appointment-nominate", oc); await overlays(); }
      } else break;
    }
    // budget negotiation / submission where visible
    if (await capNow() >= 1) {
      const acc = page.locator('button[onclick^="bAccept("]').first();
      if (await acc.count() && await acc.isVisible() && await acc.isEnabled()) {
        if (await clickLoc(acc, "executive: accept budget demand", true)) { await mark("budget-demand", "accepted"); await overlays(); }
      } else {
        const sub = page.locator('button[onclick="bSubmit()"]').first();
        if (await sub.count() && await sub.isVisible() && await sub.isEnabled()) {
          const txt = clean(await sub.innerText().catch(() => "submit budget"));
          if (await clickLoc(sub, "executive: " + txt.slice(0, 48), true)) { await mark("budget-submit", txt); await overlays(); }
        }
      }
    }
  }

  // ---- elections: prepare lawful ballot access through real controls and file
  async function prepareBallot(k, labelPrefix) {
    let st = await snapshot();
    if (!st.filingOpen) return { ok: false, reason: "filing window closed" };
    if (st.campaign && st.campaign.k === k && st.campaign.yr === st.nextY) return { ok: false, reason: "already ran for this office this cycle" };
    await nav("Elections");
    if (!(await page.locator(`button[onclick="cdSel('${k}')"]`).count())) {
      const explore = page.locator('button[onclick="cdOpen()"]').first();
      if (await explore.count() && await explore.isVisible() && await explore.isEnabled()) await clickLoc(explore, "explore another office");
      const jump = page.locator('button[onclick^="jumpCamp"]').first();
      if (jump && await jump.count() && await jump.isVisible()) { /* stay on campaign tab where office cards also live */ }
    }
    await handler(`cdSel('${k}')`, "select office card: " + k, true);
    let prepActions = [];
    for (let i = 0; i < 4; i++) {
      st = await snapshot();
      const r = k === "seat" ? st.seatLegal : rung(st, k);
      const legalOk = k === "seat" ? !!(st.seatLegal && st.seatLegal.ok) : !!(r && r.legal);
      if (legalOk || !st.filingOpen || st.cap < 1) break;
      const drive = page.locator(`button[onclick="balDrive('${k}')"]`).first();
      if (await drive.count() && await drive.isVisible() && await drive.isEnabled()) {
        const before = r && r.bal ? { have: r.bal.have, sig: r.bal.sig, cash: st.cash } : null;
        if (await clickLoc(drive, "collect petition signatures: " + k + (labelPrefix ? " (" + labelPrefix + ")" : ""))) { prepActions.push("signatures"); success("prep " + k, { kind: "signature" }); }
        await overlays(); continue;
      }
      const f = page.locator('button[onclick="fund()"]').first();
      if (await f.count() && await f.isVisible() && await f.isEnabled()) {
        if (await clickLoc(f, "fundraise for filing fee: " + k)) { prepActions.push("fundraise"); success("prep " + k, { kind: "fee" }); }
        await overlays(); continue;
      }
      break;
    }
    st = await snapshot();
    const r = k === "seat" ? st.seatLegal : rung(st, k);
    const legalOk = k === "seat" ? !!(st.seatLegal && st.seatLegal.ok) : !!(r && r.legal);
    if (!legalOk) return { ok: false, reason: (r && (r.legalBar || JSON.stringify(r.legalMissing || r.bal))) || "not legal", prepActions, before: st };
    if (!st.filingOpen) return { ok: false, reason: "filing window closed", prepActions, before: st };
    const reviewed = await handler(`cdAsk('${k}')`, "review candidacy for " + k, false);
    if (!reviewed) return { ok: false, reason: "review control unavailable", prepActions, before: st };
    // read consequence list shown before filing (real controls)
    const cons = clean(await page.locator(".c").filter({ hasText: /Declaring for|Not seeking|Sitting out/i }).last().innerText().catch(() => "")).slice(0, 400);
    const filed = await handler(`cdFile('${k}')`, "file candidacy for " + k, false);
    if (!filed) return { ok: false, reason: "file control unavailable", prepActions, before: st };
    await overlays();
    const after = await snapshot();
    return { ok: true, before: st, after, prepActions, cons };
  }

  function nextTarget(st) {
    for (const k of CASE.route) {
      const officeKey = { ss: 3, gov: 1, uss: 5, pres: 2 }[k];
      if (st.off === officeKey) continue; // already hold/won this rung on the route
      if (report.achievedRungs && report.achievedRungs.includes(k)) continue;
      return k;
    }
    return null;
  }

  async function targetOrDefend() {
    let st = await snapshot();
    if (st.off >= 0 && st.filingOpen) {
      const k = nextTarget(st);
      if (k) {
        const r = rung(st, k);
        const tc = { q: report.curQ, nextY: st.nextY, target: k, avail: r.avail, availWhy: r.availWhy, legal: r.legal, legalBar: r.legalBar, ready: r.ready, readyMissing: r.readyMissing, viab: r.viab, bal: r.bal, cap: st.cap, cash: st.cash, standing: st.standing };
        report.targetChecks.push(tc);
        if (r.avail && r.ready && !(st.campaign && st.campaign.k === k && st.campaign.yr === st.nextY)) {
          const res = await prepareBallot(k, "target " + k);
          if (res.ok) {
            milestone("firstFiling_" + k, { q: report.curQ, k, yr: res.after.nextY, route: (res.before && (res.before.rungs || []).find(x => x.k === k) || {}).bal && ((res.before.rungs || []).find(x => x.k === k) || {}).bal.route });
            milestone("firstTargetFiling", { q: report.curQ, k, yr: res.after.nextY, target: CASE.target });
            report.filings.push({ q: report.curQ, k, kind: "target", target: CASE.target, route: CASE.route.join(">"), yr: res.after.nextY, via: r.viab, bal: r.bal, prepActions: res.prepActions, cons: res.cons, readyMissing: [], legalBar: "" });
            await shot("02-file-" + k);
          } else if (!/window closed|already ran/.test(res.reason || "")) {
            blocker("target ballot access " + k, res.reason, { target: CASE.target, avail: r.avail, ready: r.ready, bal: r.bal, prepActions: res.prepActions });
          }
        } else if (r.avail && !r.ready) {
          if (!report._lastBlocker || report._lastBlocker.key !== "ready:" + k) {
            blocker("target readiness " + k, (r.readyMissing || []).map(m => `${m.t} ${m.have}/${m.need}`).join("; ") || "readiness not met", { target: CASE.target, readyMissing: r.readyMissing, viab: r.viab, legalBar: r.legalBar, avail: r.avail });
            report._lastBlocker = { key: "ready:" + k, q: report.curQ };
          }
        } else if (!r.avail) {
          if (!report._lastBlocker || report._lastBlocker.key !== "avail:" + k + ":" + st.nextY) {
            blocker("target not on ballot " + k, r.availWhy || "not available", { target: CASE.target, nextY: st.nextY });
            report._lastBlocker = { key: "avail:" + k + ":" + st.nextY, q: report.curQ };
          }
        }
        return;
      }
      // route complete or no route target: defend current seat when the seat is on the ballot and no campaign is active for this year
      const isLeg = [0, 3, 4, 5].includes(st.off);
      if (isLeg && st.seatLegal && st.seatLegal.avail && st.filingOpen &&
        !(st.campaign && st.campaign.yr === st.nextY) && !st.inRace) {
        const res = await prepareBallot("seat", "seat defense");
        if (res.ok) {
          milestone("firstSeatDefenseFiling", { q: report.curQ, k: "seat", yr: res.after.nextY });
          report.filings.push({ q: report.curQ, k: "seat", kind: "seat-defense", yr: res.after.nextY, route: res.before.seatLegal && res.before.seatLegal.bal && res.before.seatLegal.bal.route, prepActions: res.prepActions, cons: res.cons });
        }
      }
    }
    // out of office: lawful re-entry
    if (st.off < 0 && st.filingOpen && !st.inRace && !(st.campaign && st.campaign.k === "seat" && st.campaign.yr === st.nextY)) {
      const k = nextTarget(st);
      let tryK = null;
      if (k) { const r = rung(st, k); if (r.avail && r.ready) tryK = k; }
      if (!tryK && st.seatLegal && st.seatLegal.avail) tryK = "seat";
      if (tryK) {
        const res = await prepareBallot(tryK, "re-entry");
        if (res.ok) {
          milestone("firstReentryFiling", { q: report.curQ, k: tryK, yr: res.after.nextY });
          report.filings.push({ q: report.curQ, k: tryK, kind: "reentry", target: CASE.target, yr: res.after.nextY, route: res.before && tryK !== "seat" ? (rung(res.before, tryK) || {}).bal && (rung(res.before, tryK) || {}).bal.route : res.before.seatLegal && res.before.seatLegal.bal && res.before.seatLegal.bal.route, prepActions: res.prepActions, cons: res.cons });
        }
      }
    }
  }

  // ---- campaign actions through real controls
  async function campaign() {
    const s0 = await snapshot(); if (!s0.inRace || !s0.campaign) return;
    await nav("Elections");
    const jump = page.locator('button[onclick^="jumpCamp"]').first();
    if (await jump.count() && await jump.isVisible() && await jump.isEnabled()) await clickLoc(jump, "open campaign");
    await page.waitForTimeout(60);
    const panel = page.locator("#campaign");
    if (!(await panel.count())) { failure("open campaign panel", "campaign section missing while inRace"); return; }
    const timing = await page.evaluate(() => ({ y0: Y0(), qy: G.n.q % 4, yr: G.camp && !G.camp.dead ? G.camp.yr : null, cash: G.cash, gnd: (() => { try { return cs(G.camp, G.me).gnd; } catch (e) { return 100; } })() }));
    const near = timing.yr === timing.y0 && timing.qy >= 1;
    const budget = near ? 2 : 1;
    let spent = 0;
    const did = [];
    const fundBtn = panel.locator('button[onclick="fund()"]').first();
    if (timing.cash < 45 && spent < 1 && await capNow() >= 1 && await fundBtn.count() && await fundBtn.isVisible() && await fundBtn.isEnabled()) {
      await clickLoc(fundBtn, "campaign: raise money"); spent++; did.push("raise-money");
      await page.waitForTimeout(40);
    }
    if (spent < budget && timing.gnd < 45 && await capNow() >= 1) {
      const b = panel.locator('button[onclick^="fieldBuy("]').first();
      if (await b.count() && await b.isVisible() && await b.isEnabled()) { await clickLoc(b, "campaign: field organization"); spent++; did.push("field"); await page.waitForTimeout(40); }
    }
    if (spent < budget && await capNow() >= 1) {
      const aps = panel.locator('button[onclick^="appear("]'); const n = await aps.count();
      if (n) { const idx = (timing.qy + 1) % n; const b = aps.nth(idx); if (await b.isVisible() && await b.isEnabled()) { await clickLoc(b, "campaign: appearance"); spent++; did.push("appearance"); await page.waitForTimeout(40); } }
    }
    if (near && spent < budget && await capNow() >= 1) {
      const ads = panel.locator('button[onclick^="adBuy("]'); const n = await ads.count();
      if (n) { const b = ads.nth(Math.min(1, n - 1)); if (await b.isVisible() && await b.isEnabled()) { await clickLoc(b, "campaign: ad buy"); spent++; did.push("ad"); await page.waitForTimeout(40); } }
    }
    if (spent < budget && await capNow() >= 1) {
      const b = panel.locator('button[onclick="outreach()"]').first();
      if (await b.count() && await b.isVisible() && await b.isEnabled()) { await clickLoc(b, "campaign: town hall"); spent++; did.push("town-hall"); await page.waitForTimeout(40); }
    }
    if (spent < budget && await capNow() >= 1) {
      const b = panel.locator('button[onclick="prepDebate()"]').first();
      if (await b.count() && await b.isVisible() && await b.isEnabled()) { await clickLoc(b, "campaign: debate prep"); spent++; did.push("debate-prep"); await page.waitForTimeout(40); }
    }
    const endBtn = panel.locator('button[onclick^="askEnd("]').first();
    if (await endBtn.count() && await endBtn.isVisible() && await endBtn.isEnabled() && await capNow() >= 1 && spent < budget + 1) {
      const href = await endBtn.getAttribute("onclick");
      const m = /askEnd\((\d+)\)/.exec(href || "");
      if (m) {
        const id = +m[1];
        const e0 = await page.evaluate(id => { try { return (cs(G.camp, G.me).el || []).includes(id); } catch (e) { return false; } }, id);
        await clickLoc(endBtn, "campaign: ask endorsement");
        const e1 = await page.evaluate(id => { try { return (cs(G.camp, G.me).el || []).includes(id); } catch (e) { return false; } }, id);
        report.campaignActions.push({ q: report.curQ, kind: "endorsement", targetId: id, granted: e1 !== e0 });
        did.push("endorsement:" + (e1 ? "granted" : "refused"));
        await page.waitForTimeout(40);
      }
    }
    if (did.length) report.campaignActions.push({ q: report.curQ, camp: s0.campaign.k, yr: s0.campaign.yr, did });
    await overlays();
  }

  async function fundForGoal() {
    let st = await snapshot();
    if (st.off < 0 || st.cap < 1) return;
    let reserve = 8;
    const k = nextTarget(st);
    if (k) { const r = rung(st, k); if (r && r.bal && r.bal.fee > 0) reserve = Math.max(reserve, r.bal.fee); }
    if (st.inRace) reserve = Math.max(reserve, 25);
    if (st.cash >= reserve) return;
    await nav("Office");
    for (let i = 0; i < 2; i++) {
      if (await capNow() < 1) break;
      const s2 = await snapshot(); if (s2.cash >= reserve) break;
      const f = page.locator('button[onclick="fund()"]').first();
      if (!(await f.count()) || !(await f.isVisible()) || !(await f.isEnabled())) break;
      if (await clickLoc(f, "fundraise (office)", true)) { await overlays(); } else break;
    }
  }

  async function closeDrawer() {
    const x = page.locator(".drawer .x, .drawer [aria-label='Close']").first();
    if (await x.count() && await x.isVisible()) await clickLoc(x, "close save drawer", true);
    else await page.keyboard.press("Escape");
    await page.waitForTimeout(80);
  }
  async function saveLoadTest(slot, kind) {
    const beforeState = await snapshot();
    const beforeText = await page.evaluate(() => saveText());
    const beforeHash = sha(beforeText);
    report.curQ = beforeState.q;
    await clickLoc(page.locator('.rail button[aria-label="Save and load"]'), "open Save and Load");
    await page.waitForSelector(".drawer", { timeout: 6000 });
    await page.locator("#sl").selectOption(String(slot));
    await clickLoc(page.locator(".drawer").getByRole("button", { name: "Save", exact: true }), "save " + kind + " to slot " + slot);
    await page.waitForFunction(() => typeof SB === "undefined" || !SB.pending, null, { timeout: 15000 }).catch(() => { });
    await page.waitForTimeout(250);
    await shot("07-save-" + kind);
    const saveToast = await toastText();
    await closeDrawer();
    const adv = await advanceOne();
    const changedState = await snapshot();
    await clickLoc(page.locator('.rail button[aria-label="Save and load"]'), "open Save and Load for load");
    await page.waitForSelector(".drawer", { timeout: 6000 });
    await page.locator("#sl").selectOption(String(slot));
    await clickLoc(page.locator(".drawer").getByRole("button", { name: "Load", exact: true }), "load " + kind + " from slot " + slot);
    await page.waitForFunction(() => typeof SB === "undefined" || !SB.busy, null, { timeout: 15000 }).catch(() => { });
    await page.waitForTimeout(300);
    await closeDrawer();
    await overlays();
    const afterState = await snapshot();
    const afterText = await page.evaluate(() => saveText());
    const afterHash = sha(afterText);
    const rec = {
      q: beforeState.q, kind, slot, campaign: beforeState.campaign && beforeState.campaign.k, office: beforeState.office, off: beforeState.off,
      saveToast, advancedQ: changedState.q, loadedQ: afterState.q,
      sameText: beforeText === afterText, beforeHash, afterHash,
      sameFields: JSON.stringify({ q: beforeState.q, off: beforeState.off, camp: beforeState.campaign, laws: beforeState.laws, cash: beforeState.cash }) ===
        JSON.stringify({ q: afterState.q, off: afterState.off, camp: afterState.campaign, laws: afterState.laws, cash: afterState.cash }),
      before: { q: beforeState.q, off: beforeState.off, office: beforeState.office, campaign: beforeState.campaign, laws: beforeState.laws, cash: beforeState.cash },
      changed: { q: changedState.q, campaign: changedState.campaign },
      after: { q: afterState.q, off: afterState.off, office: afterState.office, campaign: afterState.campaign, laws: afterState.laws, cash: afterState.cash }
    };
    report.saveLoad.push(rec);
    milestone("saveLoad_" + kind, rec);
    if (!rec.sameText || !rec.sameFields) failure(kind + " save/load parity", "saveText or key fields differ after load");
    await shot("07b-after-load-" + kind);
    return adv;
  }

  async function captureElection() {
    const en = await page.evaluate(() => {
      if (!G.en) return null;
      try { return { k: G.en.k, yr: G.en.yr, mine: !!G.en.mine, w: G.en.w ? { nm: G.en.w.nm, p: G.en.w.p } : null, shares: G.en.shares || null, myShare: G.en.myShare, cons: G.en.cons || null, seen: G.en.seen || 0 }; } catch (e) { return null; }
    });
    if (!en) return;
    const key = `${en.yr}:${en.k}:${en.mine}:${en.w ? en.w.nm : ""}`;
    if (report._electionKeys && report._electionKeys.includes(key)) return;
    report._electionKeys = report._electionKeys || []; report._electionKeys.push(key);
    report.electionResults.push({ q: report.curQ, ...en });
    if (!report.milestones.firstElectionResult) milestone("firstElectionResult", { q: report.curQ, ...en });
  }
  async function advanceOne() {
    const before = await snapshot();
    await overlays();
    for (let attempt = 0; attempt < 4; attempt++) {
      const btn = page.locator('button[onclick="nq(1)"]').first();
      if (!(await btn.count()) || !(await btn.isVisible()) || !(await btn.isEnabled())) { failure("advance quarter", "nq(1) control unavailable"); break; }
      await btn.click();
      await page.waitForTimeout(90);
      await captureElection();
      await overlays();
      const st = await snapshot();
      if (st.q > before.q) return { before, after: st, attempts: attempt + 1 };
    }
    const st = await snapshot();
    failure("advance quarter", "quarter did not advance");
    return { before, after: st, attempts: 4 };
  }
  const offToRung = off => ({ 3: "ss", 1: "gov", 5: "uss", 2: "pres" }[off] || null);
  async function recordTransition(prev, next) {
    if (!prev || !next) return;
    if (prev.off >= 0 && next.off < 0) {
      report.hadLoss = true;
      const e = { q: next.q, kind: "left-office", from: prev.office, offBefore: prev.off, offAfter: next.off, car: next.car };
      report.transitions.push(e); milestone("firstLossOrExit", e);
      report.pendingOfficeSave = { q: next.q, off: next.off, kind: "left-office" };
    } else if (prev.off < 0 && next.off >= 0) {
      const e = { q: next.q, kind: "won-office", to: next.office, offBefore: prev.off, offAfter: next.off, car: next.car };
      report.transitions.push(e); if (!report.milestones.firstOffice) milestone("firstOffice", e);
      const rk = offToRung(next.off); if (rk) { report.achievedRungs = report.achievedRungs || []; if (!report.achievedRungs.includes(rk)) report.achievedRungs.push(rk); milestone("firstWin_" + rk, e); }
      report.pendingOfficeSave = { q: next.q, off: next.off, kind: "office-change", to: next.office };
    } else if (prev.off >= 0 && next.off >= 0 && (next.off !== prev.off || next.office !== prev.office)) {
      const e = { q: next.q, kind: "office-transition", from: prev.office, to: next.office, offBefore: prev.off, offAfter: next.off, car: next.car };
      report.transitions.push(e); milestone("firstOfficeTransition", e);
      const rk = offToRung(next.off); if (rk) { report.achievedRungs = report.achievedRungs || []; if (!report.achievedRungs.includes(rk)) report.achievedRungs.push(rk); milestone("firstWin_" + rk, e); }
      report.pendingOfficeSave = { q: next.q, off: next.off, kind: "office-change", to: next.office };
      await shot("09-office-transition");
    }
    if (next.off !== prev.off || next.office !== prev.office) {
      const stNow = await snapshot();
      report.promiseChecks.push({ q: stNow.q, off: stNow.off, office: stNow.office, promises: stNow.promises, standing: stNow.standing });
    }
  }
  async function cardMismatchCheck() {
    const st = await snapshot(); if (st.off < 0 || !st.filingOpen) return;
    const mism = await page.evaluate(() => {
      const out = [];
      const nx = NEXTY();
      for (const k of ["seat", "ss", "ush", "uss", "gov", "pres"]) {
        let a = true, l = true; try { a = !!avail(k, nx).ok; l = !!legal(k).ok; } catch (e) { }
        const file = [...document.querySelectorAll(`button[onclick="cdFile('${k}')"]`)].find(b => b.offsetParent && !b.disabled);
        const ask = [...document.querySelectorAll(`button[onclick="cdAsk('${k}')"]`)].find(b => b.offsetParent && !b.disabled);
        if (file && (!a || !l)) out.push({ k, kind: "enabled-file-while-ineligible", avail: a, legal: l });
        if (ask && (!a || !l)) out.push({ k, kind: "enabled-declare-while-unavailable", avail: a, legal: l });
      }
      return out;
    }).catch(() => []);
    if (mism.length) { report.labelMismatches = report.labelMismatches || []; report.labelMismatches.push({ q: st.q, mism }); }
  }

  async function workQuarter() {
    const q0 = (await snapshot()).q; report.curQ = q0;
    const actBefore = report.actions.length, blkBefore = report.blockers.length;
    await overlays();
    await inbox();
    let st = await snapshot();
    if (st.off < 0) {
      await base();
      await targetOrDefend();
      if ((await snapshot()).inRace) await campaign();
      await stories();
    } else {
      await targetOrDefend();
      await workBills();
      st = await snapshot();
      if (st.off === 1 || st.off === 2) await executive();
      if ((await snapshot()).inRace) await campaign();
      await relationships();
      await fundForGoal();
      await stories();
    }
    await cardMismatchCheck().catch(() => { });
    report.quarterActions.push({ q: q0, actions: report.actions.length - actBefore, blockers: report.blockers.length - blkBefore });
    return q0;
  }

  try {
    await page.goto(URL, { waitUntil: "load" });
    await page.waitForTimeout(250);
    await wizard();
    await overlays();
    report.initial = await snapshot();
    report.curQ = report.initial.q;
    milestone("wizardStart", { q: report.initial.q, state: report.initial.state, party: report.initial.party, start: CASE.start, seed: CASE.seed, office: report.initial.office, off: report.initial.off });
    if (CASE.start === "office" && report.initial.off >= 0) milestone("firstOffice", { q: report.initial.q, to: report.initial.office, offAfter: report.initial.off, initial: true });
    await shot("01-start");
    const startQ = report.initial.q, maxQ = CASE.max_quarters;
    let prev = report.initial, guard = 0;
    while ((await snapshot()).q < startQ + maxQ && guard++ < maxQ + 30) {
      await workQuarter();
      let stNow = await snapshot();
      if (!report.midSaveDone && stNow.inRace) {
        report.midSaveDone = true;
        await saveLoadTest(2, "midcampaign");
        stNow = await snapshot();
        report.quarters.push({ q: stNow.q, snapshot: stNow, replay: "midcampaign-save-load" });
        await recordTransition(prev, stNow); prev = stNow;
        saveReport();
        continue;
      }
      if (report.pendingOfficeSave && stNow.off >= 0 && stNow.q <= startQ + maxQ) {
        const p = report.pendingOfficeSave;
        if (p.kind === "office-change") {
          report.pendingOfficeSave = null;
          await saveLoadTest(3, "after-office-change");
          stNow = await snapshot();
          report.quarters.push({ q: stNow.q, snapshot: stNow, replay: "office-change-save-load", office: p.to });
          await recordTransition(prev, stNow); prev = stNow;
          saveReport();
          continue;
        } else {
          report.pendingOfficeSave = null;
        }
      }
      const adv = await advanceOne();
      stNow = adv.after;
      report.quarters.push({ q: stNow.q, snapshot: stNow, saveLoadTested: false });
      await recordTransition(prev, stNow);
      if (stNow.laws && !report.milestones.firstLaw) { report.milestones.firstLaw = { q: stNow.q, laws: stNow.laws, titles: stNow.lawTitles }; await shot("05-first-law"); }
      if (stNow.campaign && !report.milestones.firstCampaign) report.milestones.firstCampaign = { q: stNow.q, campaign: stNow.campaign };
      if (stNow.en) await captureElection();
      prev = stNow;
      saveReport();
    }
    report.curQ = (await snapshot()).q;
    report.final = await snapshot();
    await nav("Office"); await shot("10-final-office");
    await nav("History"); await shot("11-final-history");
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
