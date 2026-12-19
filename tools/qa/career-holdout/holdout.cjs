"use strict";
// CAREER-HOLDOUT-1219 — real-browser grassroots-to-higher-office and legislator-to-statewide/federal holdout.
// Every setup choice uses the actual character wizard. Every gameplay action is a real click or
// typed control. page.evaluate is used only to read state/text or to hash saveText(); there are no
// G/R writes, no fixture setup, no forced outcomes, no threshold/RNG/state edits and no clock changes.
//
// Run one frozen holdout case from docs/career-holdout/panel.json:
//   NODE_PATH=<node_modules with playwright> node tools/qa/career-holdout/holdout.cjs --case=<id>
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const intel = require("../lab/intel");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const DIR = path.join(ROOT, "docs", "career-holdout");
const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const PANEL_PATH = path.resolve(opt.panel || path.join(DIR, "panel.json"));
const PANEL = JSON.parse(fs.readFileSync(PANEL_PATH, "utf8"));
const CASE = PANEL.cases.find(c => c.id === opt.case);
if (!CASE) { console.error("Unknown --case: " + opt.case + ". Use one of: " + PANEL.cases.map(c => c.id).join(", ")); process.exit(2); }
const ENTRY = path.resolve(opt.url || path.join(ROOT, PANEL.artifact.entry));
const URLF = pathToFileURL(ENTRY).href + "?ch42=off";
const OUT = path.resolve(opt.out || path.join(DIR, "raw"));
const SHOTS = path.resolve(opt.shots || path.join(DIR, "shots", CASE.id));
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
const t0 = Date.now();
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const clean = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const lfBuf = b => Buffer.from(b.toString("utf8").replace(/\r\n/g, "\n"));
const srcDir = path.join(ROOT, "src");
const srcFiles = fs.readdirSync(srcDir).filter(f => f.endsWith(".js")).sort().map(f => {
  const b = fs.readFileSync(path.join(srcDir, f));
  return { f, raw: sha(b), lf: sha(lfBuf(b)) };
});
const srcTree = key => sha(srcFiles.map(x => x.f + ":" + x[key]).join("\n"));
const entryBuf = fs.readFileSync(ENTRY);
const artifact = {
  kind: PANEL.artifact.kind,
  sourceLabel: PANEL.artifact.source_label,
  entry: ENTRY.replace(/\\/g, "/"),
  entrySha256: sha(lfBuf(entryBuf)),
  entryRawSha256: sha(entryBuf),
  srcTreeSha256: srcTree("lf"),
  srcTreeRawSha256: srcTree("raw"),
  srcTreeNormalization: "LF (CRLF normalized for cross-platform identity)",
  srcJsFiles: srcFiles.length,
  srcFiles: srcFiles.map(x => ({ f: "src/" + x.f, rawSha256: x.raw, lfSha256: x.lf })),
  careerJsSha256: sha(lfBuf(fs.readFileSync(path.join(srcDir, "career.js")))),
  simJsSha256: sha(lfBuf(fs.readFileSync(path.join(srcDir, "sim.js")))),
  candidacyJsSha256: sha(lfBuf(fs.readFileSync(path.join(srcDir, "candidacy.js")))),
  contestJsSha256: sha(lfBuf(fs.readFileSync(path.join(srcDir, "contest.js")))),
  hqJsSha256: sha(lfBuf(fs.readFileSync(path.join(srcDir, "hq.js")))),
  baseCommit: PANEL.base,
  sourceBaseCommit: PANEL.source_base,
  inheritedBy: { pr: 403, head: PANEL.base, branch: PANEL.branch_base },
  ch101Comparison: PANEL.artifact.ch101_comparison,
  ch106Comparison: PANEL.artifact.ch106_comparison
};
const report = {
  schema: "republic-career-holdout-run/1",
  mission: "CAREER-HOLDOUT-1219",
  assignmentComment: PANEL.assignment_comment,
  case: CASE, pair: CASE.pair || CASE.id, policy: CASE.policy,
  path: CASE.path, pathLabel: CASE.path_label, target: CASE.target,
  panelBase: PANEL.base, panelFrozenAt: PANEL.frozen_at,
  frozenPanelSha256: sha(lfBuf(fs.readFileSync(PANEL_PATH))),
  policyName: PANEL.policies[CASE.policy].name,
  policySpec: PANEL.policies[CASE.policy],
  commonPolicy: PANEL.common,
  policyBudgets: PANEL.policies.common,
  artifact,
  entry: ENTRY.replace(/\\/g, "/"),
  setup: "actual character wizard clicks and typing only",
  startedAt: new Date().toISOString(), finishedAt: null,
  actions: [], decisions: [], campaignActions: [], campaignBudgetByQuarter: [],
  ballotPrep: [], filings: [], registrations: [], targetChecks: [], primaryResults: [],
  electionResults: [], consequenceChecks: [], transitions: [], authorityChecks: [],
  saveLoad: [], laws: [], blockers: [], failures: [], pageErrors: [], consoleErrors: [], quarterActions: [],
  quarters: [], milestones: {}, initial: null, final: null,
  status: "running", browserMs: 0
};
report.harness = {
  path: "tools/qa/career-holdout/holdout.cjs",
  sha256: sha(lfBuf(fs.readFileSync(__filename))),
  intelPath: "tools/qa/lab/intel.js",
  intelSha256: sha(lfBuf(fs.readFileSync(path.join(ROOT, "tools", "qa", "lab", "intel.js")))),
  node: process.version, platform: process.platform
};
const milestone = (k, v) => { if (!(k in report.milestones)) report.milestones[k] = v; };
const failure = (label, why, extra) => report.failures.push({ q: report.curQ ?? null, label, why: String(why || "").slice(0, 400), ...(extra || {}) });
const blocker = (label, why, extra) => report.blockers.push({ q: report.curQ ?? null, label, why: String(why || "").slice(0, 400), ...(extra || {}) });
const blockerOnce = (key, label, why, extra) => {
  report._blockersSeen = report._blockersSeen || [];
  if (report._blockersSeen.includes(key)) return;
  report._blockersSeen.push(key);
  blocker(label, why, { ...(extra || {}), key });
};
const saveReport = () => fs.writeFileSync(path.join(OUT, CASE.id + ".json"), JSON.stringify(report, null, 2) + "\n");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", e => report.pageErrors.push(String(e.message || e).slice(0, 300)));
  page.on("console", m => { if (m.type() === "error") report.consoleErrors.push(m.text().slice(0, 300)); });
  const shot = async n => { await page.waitForTimeout(100); await page.screenshot({ path: path.join(SHOTS, n + ".png"), animations: "disabled" }).catch(() => { }); };
  const success = (label, extra) => { report.actions.push({ q: report.curQ ?? null, label, ...(extra || {}) }); };
  const capNow = async () => page.evaluate(() => (typeof G !== "undefined" && G ? G.cap : 0)).catch(() => 0);

  async function clickLoc(loc, label, optional = false, extra = null) {
    try {
      const el = loc.first();
      if (!(await el.count()) || !(await el.isVisible()) || !(await el.isEnabled())) { if (!optional) failure(label, "control absent/disabled"); return false; }
      await el.click();
      success(label, extra);
      return true;
    } catch (e) { if (!optional) failure(label, String(e.message || e).split("\n")[0]); return false; }
  }
  const handler = (h, label, optional = false, extra = null, scope = page) => clickLoc(scope.locator(`button[onclick="${h}"]`), label, optional, extra);
  const toastText = async () => clean(await page.locator(".toast").last().textContent().catch(() => ""));

  function attachNightText(txt) {
    if (!txt) return;
    const last = [...report.electionResults].reverse().find(e => !e.uiText);
    if (!last) return;
    const cur = last.uiText || "";
    if (txt.length >= cur.length) { last.uiText = txt; last.uiTextHash = sha(txt); }
  }

  async function overlays(record = true) {
    for (let i = 0; i < 24; i++) {
      if (await page.locator(".night").count()) {
        if (!report.milestones.electionNightShown) { report.milestones.electionNightShown = true; if (record) await shot("04-election-night"); }
        const skip = page.locator(".night").getByRole("button", { name: "Skip to results" });
        if (await skip.count() && await skip.first().isVisible() && await skip.first().isEnabled()) await clickLoc(skip, "skip election night", true);
        await page.waitForTimeout(70);
        if (record) {
          const txt = clean(await page.locator(".night").first().innerText().catch(() => ""));
          attachNightText(txt);
          const last = [...report.electionResults].reverse().find(e => e.mine);
          if (last && !report.milestones.firstPlayerNightShot) { report.milestones.firstPlayerNightShot = { q: report.curQ, yr: last.yr, k: last.k }; await shot("05-player-election-night"); }
        }
        const cont = page.locator(".night").getByRole("button", { name: "Continue", exact: true });
        if (await cont.count() && await cont.first().isVisible()) await clickLoc(cont, "continue election night", false);
        await page.waitForTimeout(70); continue;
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
      if (await page.locator(".scrim").count()) { await page.locator(".scrim").first().click({ position: { x: 3, y: 3 } }).catch(() => { }); await page.waitForTimeout(55); continue; }
      if (await page.locator(".mn").count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(55); continue; }
      if (await page.locator(".pro, .dlg, .modal").count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(55); continue; }
      return;
    }
  }

  async function nav(name) {
    await overlays();
    const ok = await clickLoc(page.locator(".rail nav").getByRole("button", { name, exact: true }), "navigate " + name);
    if (ok) await page.waitForTimeout(55);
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
    await page.locator("#ng-nm").fill(CASE.name);
    const age = page.locator("#ng-age");
    await age.focus();
    await age.press("Home");
    let av = +(await age.inputValue());
    while (av > CASE.age) { await age.press("ArrowLeft"); av = +(await age.inputValue()); }
    while (av < CASE.age) { await age.press("ArrowRight"); av = +(await age.inputValue()); }
    if (av !== CASE.age) failure("wizard age", "slider is " + av + " expected " + CASE.age);
    await next();
    await pick("pa", CASE.party);
    await next();
    await pick("bg", CASE.background);
    // Set the frozen priorities exactly: remove any background default not in the list, add each listed priority.
    for (const b of await page.locator('[data-g="pri"]').all()) {
      const v = await b.getAttribute("data-v");
      const on = await b.evaluate(el => el.classList.contains("on")).catch(() => false);
      const want = CASE.priorities.includes(v);
      if (on !== want) await clickLoc(b, "wizard priority " + (want ? "add " : "remove ") + v);
    }
    await next();
    await page.locator("#ng-st").selectOption(CASE.state);
    await pick("start", CASE.start);
    await pick("se", CASE.district);
    await next();
    await page.locator("#ng-sd").fill(String(CASE.seed));
    await shot("00-wizard-summary");
    await next();
    await page.waitForFunction(() => typeof G !== "undefined" && G && !MN.on, null, { timeout: 15000 });
    await page.waitForTimeout(220);
  }

  async function snapshot() {
    return await page.evaluate(() => {
      const R = x => (x == null || !Number.isFinite(+x)) ? x : Math.round(+x * 1000) / 1000;
      const nx = NEXTY(), C = G.camp && !G.camp.dead ? G.camp : null;
      const one = k => {
        try {
          const a = avail(k, nx), l = legal(k), v = viab(k), r = ready(k), b = balRoute(k);
          return { k, avail: !!a.ok, availWhy: a.why || "", legal: !!l.ok, legalBar: l.bar || "",
            legalMissing: (l.items || []).filter(i => !i.ok).map(i => ({ t: i.t, have: i.have, need: i.need, note: i.note || "" })),
            ready: !!r.ok, readyMissing: (r.items || []).filter(i => !i.ok).map(i => ({ t: i.t, have: i.have, need: i.need })),
            viab: R(v.s), viaLbl: v.lbl,
            bal: b ? { ok: !!b.ok, route: b.route || null, fee: b.fee || 0, sig: b.b && b.b.sig || 0, have: b.have || 0, est: !!b.est, key: b.key || null } : null };
        } catch (e) { return { k, err: String(e.message || e).slice(0, 120) }; }
      };
      const myInRun = C ? (C.ph === "prim" ? (C.hop[G.me.p] || []).some(c => c.P || c.id === G.me.id) : (C.nom[G.me.p] === G.me || C.ind === G.me)) : false;
      let camp = null;
      if (C) {
        let s = null, sh = null, shErr = null;
        try { s = cs(C, G.me); } catch (e) { }
        try { sh = R(pollOf(C).sh); } catch (e) { shErr = String(e.message || e).slice(0, 80); }
        camp = { id: C.id, k: C.k, yr: C.yr, ch: C.ch, seat: C.seat && C.seat.id, seatName: C.seat && C.seat.nm,
          ph: C.ph, fl: C.fl || 0, how: C.how || null, fee: C.fee || 0, pty: C.pty || 0,
          inRace: !!inRace(C), myInRace: !!myInRun, dead: !!C.dead, out: C.out || null,
          nomMe: C.nom[G.me.p] === G.me, nomParty: C.nom[G.me.p] ? C.nom[G.me.p].nm : null,
          nid: s ? R(s.nid) : null, fav: s ? R(s.fav) : null, gnd: s ? R(s.gnd) : null,
          end: s ? R(s.end) : null, endorsements: s ? (s.el || []).length : 0, prep: s ? (s.prep || 0) : 0,
          debated: !!C.debated, abs: C.abs || 0, sh, shErr, cash: R(G.cash), runs: C.runs };
      }
      let en = null;
      if (G.en) {
        try {
          en = { k: G.en.k, yr: G.en.yr, title: G.en.title || "", mine: !!G.en.mine, w: G.en.w || null, wp: G.en.wp || null,
            shares: G.en.shares || null, names: G.en.names || null, myShare: R(G.en.myShare), myPoll: R(G.en.myPoll),
            cons: G.en.cons || null, seen: G.en.seen || 0, none: !!G.en.none };
        } catch (e) { en = { err: String(e) }; }
      }
      let seatLegal = null;
      try {
        const l = legal("seat"), b = balRoute("seat"), a = avail("seat", nx);
        seatLegal = { avail: !!a.ok, availWhy: a.why || "", ok: !!l.ok, bar: l.bar || "",
          missing: (l.items || []).filter(i => !i.ok).map(i => ({ t: i.t, have: i.have, need: i.need })),
          bal: { ok: !!b.ok, route: b.route || null, sig: b.b && b.b.sig || 0, have: b.have || 0, fee: b.fee || 0, est: !!b.est, key: b.key || null } };
      } catch (e) { }
      let standingInfo = null;
      try { const s = standing(); standingInfo = { laws: s.laws, ally: s.ally, par: R(s.par), fame: R(s.fame), hi: s.hi, yrs: R(s.yrs), inst: instLead() }; } catch (e) { standingInfo = { err: String(e.message || e).slice(0, 120) }; }
      let promisesInfo = []; try { promisesInfo = promises(); } catch (e) { }
      let wr = []; try { wr = wrTies().slice(0, 10).map(x => ({ id: x.m.id, nm: x.m.nm, p: x.m.p, role: x.role || "", r: x.r, cool: !!x.cool, lt: !!x.lt, s: R(x.s) })); } catch (e) { }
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
      let mets = []; try { mets = G.met ? Object.entries(G.met).filter(([, q]) => q === G.n.q).map(([id]) => +id) : []; } catch (e) { }
      let chamberC = null; try { chamberC = typeof pch === "function" ? pch() : null; } catch (e) { }
      let senateSeat = null; try { if (chamberC === "SS") { const x = members("SS").find(m => m.P); if (x) senateSeat = { st: x.st, dist: x.dist, cls: x.cls, dl: R(x.dl), nm: x.nm }; } } catch (e) { }
      let cmtes = []; try { cmtes = ((G.cm && G.cm[chamberC]) || []).filter(c => (c.mem || []).includes(0)).map(c => ({ id: c.id, nm: c.nm, chair: c.chair === 0, rank: c.rank === 0 })); } catch (e) { }
      let intro = []; try { intro = typeof introOpts === "function" ? introOpts() : []; } catch (e) { }
      let fieldRows = null;
      try { fieldRows = Object.fromEntries(Object.entries(G.me.fld || {}).map(([k, v]) => [k, v])); } catch (e) { }
      let petRows = null;
      try { petRows = Object.assign({}, G.me.pet || {}); } catch (e) { }
      let citizen = null;
      try {
        const o = typeof oo === "function" ? oo() : null;
        citizen = { cit: G.me.cit || 0, held: G.me.held || 0, org: o ? R(o.org) : null, roles: o ? (o.roles || []).slice() : [],
          adv: o && o.adv ? { g: o.adv.g, n: o.adv.n } : null, grSig: (G.me.gr && G.me.gr.sig) || 0,
          grAcc: ((G.me.gr && G.me.gr.acc) || []).map(a => ({ k: a.k, t: a.t, pk: a.pk, q: a.q, lost: !!a.lost, part: !!a.part })) };
      } catch (e) { citizen = { err: String(e.message || e).slice(0, 120) }; }
      let executive = null;
      try {
        if (G.off === 1 || G.off === 2) {
          const l = G.off === 1 ? "S" : "F";
          executive = { level: l, agencies: ((G.ex && G.ex.ag && G.ex.ag[l]) || []).map(a => ({ id: a.id, head: a.head || null, perf: R(a.perf), stf: R(a.stf) })),
            ordersActive: ((G.ex && G.ex.ord) || []).filter(o => o.l === l && o.st === "active").length,
            budget: G.ex && G.ex.bud ? { l: G.ex.bud.l, st: G.ex.bud.st, fy: G.ex.bud.fy } : null,
            nominationsPending: ((G.ex && G.ex.nom) || []).filter(n => n.l === l && n.st === "pick").length };
        }
      } catch (e) { executive = { err: String(e.message || e).slice(0, 120) }; }
      return {
        q: G.n.q, qy: G.n.q % 4, y0: Y0(), nextY: nx, date: typeof dt === "function" ? dt() : null,
        state: G.home, party: G.me.p, name: G.me.nm, age: typeof plAge === "function" ? plAge() : null,
        off: G.off, office: typeof OFFN === "function" ? OFFN() : "", chamber: chamberC,
        cash: R(G.cash), cap: G.cap, run: G.run, filingOpen: !!filingOpen(),
        campaign: camp, inRace: !!(C && inRace(C)), seniorSeat: senateSeat, committees: cmtes, introOpts: intro,
        seatLegal, rungs: ["ss", "ush", "gov", "uss", "pres"].map(one),
        targetSS: (() => { try { const t = raceSeat("ss", nx); return t ? { id: t.id, nm: t.nm, dl: R(t.dl), cls: typeof calCls === "function" ? calCls(t, G.home) : null, seatUp: seatUpC(G.home, "SS", nx, calSeatM("ss", nx)) } : null; } catch (e) { return null; } })(),
        seatTarget: (() => { try { const t = calSeatM("seat", nx); return t ? { id: t.id, cn: t.nm } : null; } catch (e) { return null; } })(),
        laws: (G.me.acc || []).length, lawTitles: (G.me.acc || []).map(a => a.t).slice(-8),
        bills: [...G.bills, ...G.done, ...G.arch].filter(b => b.sp && b.sp.id === 0 && !b.req).map(b => ({ id: b.id, t: b.t, st: b.st, ch: b.ch, why: b.why || "" })).slice(-8),
        liveBills: live, deadBills: dead, inbox: openI().filter(i => i.k !== "sx").length,
        story: (G.sx && G.sx.st || []).filter(s => s.pend).length,
        car: (G.me.car || []).slice(-8).map(x => typeof x === "string" ? x : (x.t || "")),
        ms: (G.ms || []).slice(-10).map(x => ({ k: x.k, q: x.q, t: x.t })),
        standing: standingInfo, promises: promisesInfo, network: wr, leaders, parental: al,
        citizen, executive,
        metThisQuarter: mets, en, nr: G.me.nr || null, fld: fieldRows, pet: petRows,
        cstKeys: Object.keys(G.cst || {}).sort(), cid: G.cid || 0
      };
    });
  }
  const rung = (st, k) => (st.rungs || []).find(r => r.k === k);

  // ---- inbox and stories use real decision buttons; reads happen before clicks.
  async function inbox() {
    await overlays();
    for (let n = 0; n < 5; n++) {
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
      else if (it.k === "floor" || it.k === "obj") pick = it.sub === "clot" ? (okOpts.find(o => o.id === "take") || okOpts[0]) : (okOpts.find(o => o.id === "go") || okOpts.find(o => o.id === "y") || okOpts[0]);
      else if (it.k === "sign") pick = okOpts.find(o => /^sign/i.test(o.l) || o.id === "sign" || o.id === "yes") || okOpts[0];
      else {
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

  async function stories(maxN = 1, outMode = false) {
    await nav("Stories");
    // Out of office / citizen mode prioritizes real base-building controls: door-to-door, house meetings,
    // the county party, small fundraisers, local fights, projects and crew. In office keeps the old order.
    const PREF = outMode
      ? ["door", "meet", "fund", "party", "camp", "chair", "coal", "speak", "pet", "press", "rc", "crew", "proj", "paper", "brd", "adv", "end", "inc", "g1", "g2"]
      : ["party", "coal", "adv", "proj", "meet", "fund", "door", "press", "speak", "walk", "vol", "rc", "crew", "pet", "camp", "inc", "end", "prj", "g1", "g2"];
    for (let i = 0; i < maxN; i++) {
      const opts = page.locator('.case .dec button[onclick^="sxDo("]:not([disabled])');
      const n = await opts.count(); if (!n) break;
      const labels = (await opts.allTextContents()).map(x => x.trim());
      const ids = await opts.evaluateAll(ns => ns.map(n => { const m = /sxDo\(\s*\d+\s*,\s*'([^']+)'\s*\)/.exec(n.getAttribute("onclick") || ""); return m ? m[1] : ""; }));
      let idx = -1;
      for (const p of PREF) { idx = ids.findIndex(x => x === p || x.startsWith(p)); if (idx >= 0) break; }
      if (idx < 0 && outMode) idx = ids.findIndex(x => !/^(ign|wait|no|stay|leave|decline)/i.test(x));
      if (idx < 0) idx = 0;
      await clickLoc(opts.nth(idx), "story decision: " + labels[idx].slice(0, 48), true);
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

  async function relationships(maxSlots = 2) {
    let st = await snapshot();
    let used = 0;
    const can = () => used < maxSlots && st.off >= 0 && st.cap >= 1;
    if (st.off < 0 || st.cap < 1 || used >= maxSlots) return;
    await nav("People");
    const card = page.locator(".c").filter({ has: page.locator("h3", { hasText: "Working relationships" }) }).first();
    if (!(await card.count())) return;
    const al = st.parental || {};
    if (!al.hasMentor && (al.askedQ == null || st.q - al.askedQ >= 4) && can()) {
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
          if (await clickLoc(b, "network: ask mentor " + label, true)) { used++; await overlays(); }
        }
      }
    }
    st = await snapshot();
    if (st.parental && st.parental.hasMentor && st.parental.mentorMetQ !== st.q && can()) {
      await nav("People");
      const meet = page.locator('button[onclick="mtMeet()"]').first();
      if (await meet.count() && await meet.isVisible() && await meet.isEnabled()) { if (await clickLoc(meet, "network: meet mentor", true)) { used++; await overlays(); } }
    }
    st = await snapshot();
    if (can()) {
      await nav("People");
      const round = page.locator('button[onclick="wrRound()"]').first();
      if (await round.count() && await round.isVisible() && await round.isEnabled()) { if (await clickLoc(round, "network: call round", true)) { used++; await overlays(); } }
    }
    for (let v = 0; v < maxSlots; v++) {
      st = await snapshot(); if (!can()) break;
      const cand = (st.network || []).filter(x => !x.cool).sort((a, b) => {
        const la = a.role === "ldr" ? 0 : 1, lb = b.role === "ldr" ? 0 : 1;
        if (la !== lb) return la - lb;
        if (a.role === "ldr") return a.r - b.r;
        const sa = (a.p === st.party && a.r < 9) ? 0 : 1, sb = (b.p === st.party && b.r < 9) ? 0 : 1;
        if (sa !== sb) return sa - sb;
        return b.r - a.r;
      }).find(x => (x.role === "ldr" && x.r < 20) || (x.p === st.party && x.r < 9));
      if (!cand) break;
      await nav("People");
      const card2 = page.locator(".c").filter({ has: page.locator("h3", { hasText: "Working relationships" }) }).first();
      const btn = card2.locator(`button[onclick="wrReach(${cand.id})"]`).first();
      if (!(await btn.count()) || !(await btn.isVisible()) || !(await btn.isEnabled())) break;
      if (await clickLoc(btn, "network: visit " + cand.nm, true, { targetId: cand.id, role: cand.role })) { used++; await overlays(); } else break;
    }
  }

  // ---- drafting and bill work through real Drafting/Chamber controls.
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
      chosen = ranked.find(c => c.pass) || ranked.find(c => c.feasible) || ranked.find(c => c.chairOk) || ranked[0] || null;
    } catch (e) { chosen = null; }
    if (!chosen) return false;
    await nav("Drafting");
    const chamber = page.getByLabel("Chamber for introduction");
    if (chosen.ch && await chamber.count()) await chamber.selectOption(chosen.ch).catch(() => { });
    await page.locator("#ttl").fill(chosen.nm);
    await page.locator("#tx").fill(chosen.text);
    await clickLoc(page.getByRole("button", { name: "Analyze bill", exact: true }), "draft: analyze bill");
    const gate = clean(await page.locator(".c").filter({ hasText: "Before you file" }).first().innerText().catch(() => ""));
    const rev = await clickLoc(page.getByRole("button", { name: "Review for introduction", exact: true }), "draft: review for introduction");
    if (!rev) return false;
    const filed = await clickLoc(page.getByRole("button", { name: "File this bill", exact: true }), "draft: file bill");
    if (filed) {
      await overlays();
      const st = await snapshot();
      const bill = st.liveBills[st.liveBills.length - 1] || null;
      if (!report.milestones.firstFiledBill) milestone("firstFiledBill", { q: report.curQ, title: chosen.nm, text: chosen.text, gate, bill });
      report.billDrafts = report.billDrafts || [];
      report.billDrafts.push({ q: report.curQ, title: chosen.nm, text: chosen.text, gate, filed: true, ch: chosen.ch });
      await shot("03-filed-bill");
    }
    return filed;
  }
  async function chooseMeetingOption() {
    const cv = await page.evaluate(() => { try { if (!G.cv) return null; return { opts: (G.cv.opts || []).map(o => ({ id: o.id, l: o.l })), fx: (G.cv.fx || []).length }; } catch (e) { return null; } });
    if (!cv || !cv.opts.length) return null;
    return cv.opts.find(o => String(o.id).startsWith("fix:")) || cv.opts.find(o => o.id === "trade") || cv.opts.find(o => o.id === "ask") || cv.opts.find(o => o.id === "thanks") || cv.opts.find(o => o.id === "leave") || cv.opts[0];
  }
  async function meetOnBill(target, bill) {
    if (await capNow() < 1) return false;
    await nav("Chamber");
    const card = page.locator(".bc").filter({ hasText: bill.t }).first();
    if (!(await card.count())) return false;
    let talk = card.locator(`button[onclick="talk(${target.id},${bill.id})"]`).first();
    if (!(await talk.count()) || !(await talk.isVisible())) {
      const openBtn = card.locator(`button[onclick="focusBill(${bill.id})"]`).first();
      if (await openBtn.count() && await openBtn.isVisible()) {
        await clickLoc(openBtn, "open bill campaign: " + bill.t, true);
        await page.waitForTimeout(70);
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
      if (await btn.count() && await btn.isVisible() && await btn.isEnabled()) await clickLoc(btn, "meeting choice: " + String(pick.l || pick.id).slice(0, 52), true, { bill: bill.t, target: target.nm });
      await page.waitForTimeout(80);
    }
    if (await page.locator(".meeting-room").count()) {
      const end = page.locator('.meeting-room button[onclick="cvAct(\'leave\')"], .meeting-room button:has-text("End meeting")').first();
      if (await end.count() && await end.isVisible()) await clickLoc(end, "end meeting", true);
    }
    await overlays();
    return true;
  }
  async function workBills() {
    let st = await snapshot();
    if (st.off < 0 || await capNow() < 1) return;
    if (![0, 1, 2, 3, 4, 5].includes(st.off)) return;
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
        if (await fb.count() && await fb.isVisible() && await fb.isEnabled()) { await clickLoc(fb, "focus bill: " + bill.t.slice(0, 36), true); await page.waitForTimeout(70); }
      }
      let card = page.locator(".bc").filter({ hasText: bill.t }).first();
      if (!(await card.count())) continue;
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
            if (await clickLoc(cb, "work bill: choose witness " + txt.slice(0, 38), true)) { await page.waitForTimeout(50); done = true; break; }
          }
          if (!done) break;
        }
      }
      let targets = [];
      try { targets = await page.evaluate(intel.TARGETS(bill.id)) || []; } catch (e) { targets = []; }
      const met = (await snapshot()).metThisQuarter || [];
      targets = targets.filter(t => t && t.act && !met.includes(t.id));
      const pickT = (bill.st === "committee" && !bill.chairOk ? targets.find(t => t.id === bill.chairId) : null) || targets.find(t => t.fixes && t.fixes.some(f => f.ok)) || targets[0];
      if (pickT && await capNow() >= 1 && (report._meetCountQ?.q !== st.q || (report._meetCountQ?.n || 0) < 2)) {
        const ok = await meetOnBill(pickT, bill);
        if (ok) report._meetCountQ = { q: st.q, n: ((report._meetCountQ?.q === st.q ? report._meetCountQ.n : 0) + 1) };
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
      if (bill.req === false && bill.cos < 4 && await capNow() >= 1) {
        await nav("Chamber");
        card = page.locator(".bc").filter({ hasText: bill.t }).first();
        if (await card.count()) {
          const row = card.locator(".row").filter({ hasText: /Likely to sign on|Open to crossing the aisle/ }).first();
          const ask = row.locator(`button[onclick^="cosAsk(${bill.id},"]`).first();
          if (await ask.count() && await ask.isVisible() && await ask.isEnabled()) {
            if (await clickLoc(ask, "work bill: ask a co-sponsor " + bill.t.slice(0, 28), true)) await overlays();
          }
        }
      }
      if (bill.att < 0.3 && await capNow() >= 1) {
        const s2 = await snapshot();
        if (s2.cash >= 8) {
          await nav("Chamber");
          card = page.locator(".bc").filter({ hasText: bill.t }).first();
          const rally = card.locator(`button[onclick="rally(${bill.id})"]`).first();
          if (await rally.count() && await rally.isVisible() && await rally.isEnabled()) {
            if (await clickLoc(rally, "work bill: rally public support " + bill.t.slice(0, 28), true)) await overlays();
          }
        }
      }
    }
  }

  // ---- elections: lawful ballot access through real controls and actual registration checks.
  async function prepareBallot(k, labelPrefix, kind) {
    let st = await snapshot();
    if (!st.filingOpen) return { ok: false, reason: "filing window closed" };
    if (st.campaign && st.campaign.k === k && st.campaign.yr === st.nextY) return { ok: false, reason: "already ran for this office this cycle" };
    const before = await snapshot();
    await nav("Elections");
    if (!(await page.locator(`button[onclick="cdSel('${k}')"]`).count())) {
      const explore = page.locator('button[onclick="cdOpen()"]').first();
      if (await explore.count() && await explore.isVisible() && await explore.isEnabled()) await clickLoc(explore, "explore another office", true);
    }
    await handler(`cdSel('${k}')`, "select office card: " + k, true);
    const prepActions = [];
    for (let i = 0; i < 6; i++) {
      st = await snapshot();
      const r = k === "seat" ? st.seatLegal : rung(st, k);
      const legalOk = k === "seat" ? !!(st.seatLegal && st.seatLegal.ok) : !!(r && r.legal);
      const bal = (k === "seat" ? st.seatLegal && st.seatLegal.bal : r && r.bal) || {};
      if (legalOk || !st.filingOpen || st.cap < 1) break;
      // Prefer a lawful filing fee when the state offers one and cash is short; otherwise work the petition.
      if (bal.fee > 0 && st.cash < bal.fee) {
        const f = page.locator('button[onclick="fund()"]').first();
        if (await f.count() && await f.isVisible() && await f.isEnabled()) {
          if (await clickLoc(f, "ballot prep: fundraise fee " + k + (labelPrefix ? " (" + labelPrefix + ")" : ""), true)) { prepActions.push("fundraise-fee"); report.ballotPrep.push({ q: report.curQ, k, kind, action: "fundraise-fee" }); }
          await overlays(); continue;
        }
      }
      const drive = page.locator(`button[onclick="balDrive('${k}')"]`).first();
      if (await drive.count() && await drive.isVisible() && await drive.isEnabled()) {
        if (await clickLoc(drive, "ballot prep: collect petition signatures " + k + (labelPrefix ? " (" + labelPrefix + ")" : ""), true)) { prepActions.push("signatures"); report.ballotPrep.push({ q: report.curQ, k, kind, action: "signatures" }); }
        await overlays(); continue;
      }
      break;
    }
    st = await snapshot();
    const r = k === "seat" ? st.seatLegal : rung(st, k);
    const legalOk = k === "seat" ? !!(st.seatLegal && st.seatLegal.ok) : !!(r && r.legal);
    if (!legalOk) return { ok: false, reason: (r && (r.legalBar || JSON.stringify(r.legalMissing || r.bal))) || "not legal", prepActions, before: st };
    if (!st.filingOpen) return { ok: false, reason: "filing window closed", prepActions, before: st };
    const reviewed = await handler(`cdAsk('${k}')`, "candidacy: review " + k + (labelPrefix ? " (" + labelPrefix + ")" : ""), false, { actionKind: "filing-review", officeKey: k, filingKind: kind });
    if (!reviewed) return { ok: false, reason: "review control unavailable", prepActions, before: st };
    const cons = clean(await page.locator(".c").filter({ hasText: /Declaring for|Not seeking|Sitting out/i }).last().innerText().catch(() => "")).slice(0, 500);
    const filed = await handler(`cdFile('${k}')`, "candidacy: file " + k + (labelPrefix ? " (" + labelPrefix + ")" : ""), false, { actionKind: "filing-declare", officeKey: k, filingKind: kind });
    if (!filed) return { ok: false, reason: "file control unavailable", prepActions, before: st };
    await overlays();
    const after = await snapshot();
    const camp = after.campaign;
    const OFF_LABEL = { seat: "State House", ss: "State Senate", ush: "U.S. House", uss: "U.S. Senate", gov: "Governor" };
    const expectedCh = { seat: before.chamber || "SH", ss: "SS", ush: "USH", uss: "USS", gov: "GOV" }[k] || null;
    const fieldKey = { seat: "seat", ss: "ss", ush: "ush", uss: "uss", gov: "gov" }[k];
    const checks = {
      runMatches: k === "seat" ? after.run === "seat" : after.run === k,
      campaignExists: !!camp,
      campaignKMatches: !!camp && camp.k === k,
      campaignChMatches: !!camp && (camp.ch === expectedCh || (k === "gov" && camp.k === "gov")),
      seatMatchesTarget: k === "ss" ? !!(camp && after.targetSS && camp.seat === after.targetSS.id && after.targetSS.seatUp) : (k === "gov" ? !!camp : !!(camp && camp.seat)),
      filingFlag: !!camp && camp.fl === 1,
      inRace: !!(camp && camp.inRace),
      fieldFlag: fieldKey ? !!(after.fld && after.fld[fieldKey] === 1) : !!(after.fld && Object.values(after.fld).some(v => v === 1)),
      cstEntry: k === "seat" && !everHeldOffice() ? true : after.cstKeys.length > 0,
      notIntentOnly: !!(camp && camp.id > 0 && camp.inRace && camp.fl === 1)
    };
    const passed = Object.values(checks).every(Boolean);
    const registration = { q: report.curQ, kind, officeKey: k, officeLabel: OFF_LABEL[k] || k, yr: after.nextY, campaignId: camp ? camp.id : null,
      seatId: camp ? camp.seat : null, targetSeatId: k === "ss" && after.targetSS ? after.targetSS.id : (after.seatTarget ? after.seatTarget.id : null),
      before: { run: before.run, off: before.off, campaign: before.campaign }, after: { run: after.run, off: after.off, campaign: camp }, text: cons, checks, passed };
    report.registrations.push(registration);
    const filing = { q: report.curQ, k, kind, target: CASE.target, yr: after.nextY, via: (camp && camp.how) || null, bal: r && r.bal ? r.bal : (st && st.bal), prepActions, cons, registration, passed };
    report.filings.push(filing);
    if (kind === "target") milestone("firstTargetFiling", { q: report.curQ, k, yr: after.nextY, via: filing.via, passed });
    if (kind === "reentry") milestone("firstReentryFiling", { q: report.curQ, k, yr: after.nextY, via: filing.via, passed });
    if (kind === "first-office") milestone("firstOfficeFiling", { q: report.curQ, k, yr: after.nextY, via: filing.via, passed });
    if (kind === "reentry-target") milestone("firstReentryTargetFiling", { q: report.curQ, k, yr: after.nextY, via: filing.via, passed });
    if (passed) {
      await shot("02-" + String(kind).replace(/[^a-z0-9]+/g, "-") + "-" + k);
    } else {
      failure("registration " + kind + " " + k, "actual registration checks failed: " + JSON.stringify(checks));
    }
    return { ok: true, before, after, prepActions, cons, registration };
  }

  const TARGET_OFF = { seat: 0, ss: 3, ush: 4, uss: 5, gov: 1, pres: 2 };
  const PATH = Array.isArray(CASE.path) && CASE.path.length ? CASE.path : [CASE.target];
  const FINAL_TARGET = PATH[PATH.length - 1];
  const everHeldOffice = () => report.initial && report.initial.off >= 0 || !!report.milestones.firstOfficeWon || (report.transitions || []).some(t => t.offAfter >= 0);
  const stageKey = () => (PATH[0] === "seat" && PATH.length > 1 ? (everHeldOffice() ? PATH[1] : "seat") : PATH[0]);
  const reachedFinal = st => (FINAL_TARGET === "seat" ? st.off === 0 : st.off === TARGET_OFF[FINAL_TARGET]);
  async function targetOrDefend() {
    const st = await snapshot();
    const stage = stageKey();
    if (reachedFinal(st)) return;
    // First office / re-entry to the State House before a higher target is unlocked.
    if (stage === "seat") {
      const r = st.seatLegal || null;
      const tc = { q: report.curQ, nextY: st.nextY, target: "seat", filingOpen: !!st.filingOpen, avail: !!(r && r.avail), availWhy: r ? r.availWhy : "no seat data", legal: !!(r && r.ok), legalBar: r ? r.bar : "", ready: true, readyMissing: [], bal: r ? r.bal : null, cap: st.cap, cash: st.cash, office: st.office, off: st.off, standing: st.standing };
      report.targetChecks.push(tc);
      if (!st.filingOpen) return;
      const already = st.campaign && st.campaign.k === "seat" && st.campaign.yr === st.nextY;
      if (!already && r && r.avail) {
        const kind = everHeldOffice() ? "reentry" : "first-office";
        const res = await prepareBallot("seat", kind + " seat", kind);
        if (!res.ok && !/window closed|already ran/.test(res.reason || "")) blockerOnce("ballot:" + kind + ":seat:" + st.nextY, kind + " ballot access seat", res.reason, { target: "seat", bal: r.bal, prepActions: res.prepActions });
      } else if (!already && !(r && r.avail)) {
        blockerOnce("avail:seat:" + st.nextY, "seat not on ballot", (r && r.availWhy) || "not available", { target: "seat", nextY: st.nextY });
      }
      return;
    }
    // Higher office target from an officeholder or from out of office.
    if (st.off >= 0) {
      const r = rung(st, stage);
      if (!r) return;
      const tc = { q: report.curQ, nextY: st.nextY, target: stage, filingOpen: !!st.filingOpen, avail: r.avail, availWhy: r.availWhy, legal: r.legal, legalBar: r.legalBar, ready: r.ready, readyMissing: r.readyMissing, viab: r.viab, viaLbl: r.viaLbl, bal: r.bal, cap: st.cap, cash: st.cash, office: st.office, off: st.off, standing: st.standing };
      report.targetChecks.push(tc);
      if (!st.filingOpen) return;
      const already = st.campaign && st.campaign.k === stage && st.campaign.yr === st.nextY;
      if (r.avail && r.ready && !already) {
        const res = await prepareBallot(stage, "target " + stage, "target");
        if (!res.ok && !/window closed|already ran/.test(res.reason || "")) blockerOnce("ballot:target:" + stage + ":" + st.nextY, "target ballot access " + stage, res.reason, { target: stage, avail: r.avail, ready: r.ready, bal: r.bal, prepActions: res.prepActions });
      } else if (r.avail && !r.ready && !already) {
        const missing = (r.readyMissing || []).map(m => `${m.t} ${m.have}/${m.need}`).join("; ");
        blockerOnce("ready:" + stage + ":" + missing, "target readiness " + stage, missing || "readiness not met", { target: stage, readyMissing: r.readyMissing, viab: r.viab, legalBar: r.legalBar, avail: r.avail });
      } else if (!r.avail && !already) {
        blockerOnce("avail:" + stage + ":" + st.nextY + ":" + (r.availWhy || ""), "target not on ballot " + stage, r.availWhy || "not available", { target: stage, nextY: st.nextY });
      }
      return;
    }
    // Out of office after holding office: try the declared target when actually available and ready;
    // otherwise attempt lawful re-entry to the State House (never a different final target).
    if (st.off < 0) {
      const r = rung(st, stage);
      const seat = st.seatLegal;
      const tc = { q: report.curQ, nextY: st.nextY, target: stage, filingOpen: !!st.filingOpen, avail: !!(r && r.avail), availWhy: r ? r.availWhy : "no target data", legal: !!(r && r.legal), legalBar: r ? r.legalBar : "", ready: !!(r && r.ready), readyMissing: r ? r.readyMissing : [], bal: r ? r.bal : null, cap: st.cap, cash: st.cash, office: st.office, off: st.off, standing: st.standing, reentrySeatAvailable: !!(seat && seat.avail) };
      report.targetChecks.push(tc);
      if (!st.filingOpen) return;
      const ranAny = st.campaign && st.campaign.yr === st.nextY;
      if (ranAny) return;
      if (r && r.avail && r.ready) {
        const res = await prepareBallot(stage, "re-entry target " + stage, "reentry-target");
        if (!res.ok && !/window closed|already ran/.test(res.reason || "")) blockerOnce("ballot:reentry-target:" + stage + ":" + st.nextY, "re-entry target ballot access " + stage, res.reason, { target: stage, bal: r.bal, prepActions: res.prepActions });
      } else if (seat && seat.avail) {
        const res = await prepareBallot("seat", "re-entry seat", "reentry");
        if (!res.ok && !/window closed|already ran/.test(res.reason || "")) blockerOnce("ballot:reentry:seat:" + st.nextY, "re-entry ballot access seat", res.reason, { target: "seat", bal: seat.bal, prepActions: res.prepActions });
      } else {
        const missing = r && r.avail && !r.ready ? (r.readyMissing || []).map(m => `${m.t} ${m.have}/${m.need}`).join("; ") : "no ballot access this cycle";
        blockerOnce("reentry:none:" + stage + ":" + st.nextY + ":" + missing, "re-entry target readiness " + stage, missing, { target: stage, readyMissing: r ? r.readyMissing : [], viab: r ? r.viab : null, avail: r ? r.avail : null });
      }
    }
  }

  // ---- campaign policies. Both share the same declared schedule budget; only lawful real controls are clicked.
  async function openCampaign() {
    await nav("Elections");
    const jump = page.locator('button[onclick^="jumpCamp"]').first();
    if (await jump.count() && await jump.isVisible() && await jump.isEnabled()) await clickLoc(jump, "open campaign", true);
    await page.waitForTimeout(65);
  }
  async function campaignTiming() {
    return await page.evaluate(() => {
      const C = G.camp && !G.camp.dead ? G.camp : null;
      if (!C) return null;
      let s = null; try { s = cs(C, G.me); } catch (e) { }
      let desc = ""; try { if (typeof outreachDesc === "function") desc = outreachDesc(C) || ""; } catch (e) { }
      let cost = null; try { cost = adAmt(C, 0, "nat"); } catch (e) { }
      return { q: G.n.q, qy: G.n.q % 4, y0: Y0(), yr: C.yr, ph: C.ph, cash: G.cash, cap: G.cap, cost,
        gnd: s ? s.gnd : null, nid: s ? s.nid : null, fav: s ? s.fav : null, end: s ? s.end : null,
        prep: s ? (s.prep || 0) : 0, debated: !!C.debated, el: s ? (s.el || []) : [], pr: s ? (s.pr || {}) : {},
        outreachDesc: desc, inRace: inRace(C), k: C.k };
    }).catch(() => null);
  }
  async function campaign() {
    const s0 = await snapshot(); if (!s0.inRace || !s0.campaign) return;
    await openCampaign();
    const panel = page.locator("#campaign");
    if (!(await panel.count())) { failure("open campaign panel", "campaign section missing while inRace"); return; }
    const maxScheduled = PANEL.policies.common.max_campaign_slots_per_quarter;
    const maxPaid = PANEL.policies.common.max_paid_buys_per_quarter;
    let scheduled = 0, paid = 0;
    const did = [];
    if (CASE.policy === "ordinary") {
      for (let i = 0; i < maxScheduled; i++) {
        const t = await campaignTiming(); if (!t || t.cap < 1) break;
        let ok = false;
        const cb = panel.locator('button[onclick="fund()"]').first();
        if (await cb.count() && await cb.isVisible() && await cb.isEnabled()) ok = await clickLoc(cb, "campaign: raise money", true, { campaignKind: "fundraise-campaign" });
        if (!ok) {
          await nav("Office");
          const of = page.locator('button[onclick="fund()"]').first();
          if (await of.count() && await of.isVisible() && await of.isEnabled()) ok = await clickLoc(of, "office fundraise", true, { campaignKind: "fundraise-campaign" });
        }
        if (!ok) break;
        scheduled++; did.push("fundraise-campaign"); await overlays();
      }
    } else {
      // 1. Raise cash while below two paid-buy costs, using one real campaign schedule slot.
      let t = await campaignTiming();
      if (t && t.cap >= 1 && scheduled < maxScheduled && t.cost != null && t.cash < t.cost * 2) {
        const b = panel.locator('button[onclick="fund()"]').first();
        if (await b.count() && await b.isVisible() && await b.isEnabled()) {
          if (await clickLoc(b, "campaign: raise money", true, { campaignKind: "fundraise-campaign" })) { scheduled++; did.push("fundraise-campaign"); await overlays(); }
        }
      }
      // 2. Paid field mobilization and record ads, based on visible cash, ground and recognition.
      for (let i = 0; i < 2; i++) {
        t = await campaignTiming(); if (!t) break;
        if (paid < maxPaid && t.cost != null && t.cash >= t.cost && t.gnd != null && t.gnd < 55) {
          const b = panel.locator('button[onclick="fieldBuy(0)"]').first();
          if (await b.count() && await b.isVisible() && await b.isEnabled()) {
            if (await clickLoc(b, "campaign: mobilize field", true, { campaignKind: "mobilize-field" })) { paid++; did.push("mobilize-field"); await overlays(); continue; }
          }
        }
        t = await campaignTiming(); if (!t) break;
        if (paid < maxPaid && t.cost != null && t.cash >= t.cost && t.nid != null && t.nid < 60) {
          const b = panel.locator('button[onclick="adBuy(\'rec\',0)"]').first();
          if (await b.count() && await b.isVisible() && await b.isEnabled()) {
            if (await clickLoc(b, "campaign: record ad", true, { campaignKind: "ads-record" })) { paid++; did.push("ads-record"); await overlays(); continue; }
          }
        }
        break;
      }
      // 3. Scheduled persuasion: endorsement visible as 'would say yes', debate prep, positive town hall, appearance.
      t = await campaignTiming();
      if (t && scheduled < maxScheduled && t.cap >= 1) {
        const asks = panel.locator('button[onclick^="askEnd("]');
        const n = await asks.count();
        for (let i = 0; i < n; i++) {
          const b = asks.nth(i);
          const row = b.locator("xpath=ancestor::div[contains(@class,'row')][1]");
          const txt = clean(await row.innerText().catch(() => ""));
          if (!/would say yes/i.test(txt)) continue;
          const m = /askEnd\((\d+)\)/.exec((await b.getAttribute("onclick")) || "");
          if (!m || (t.el || []).includes(+m[1])) continue;
          if (await b.isVisible() && await b.isEnabled()) {
            if (await clickLoc(b, "campaign: ask endorsement " + txt.slice(0, 42), true, { campaignKind: "endorsement-ask", targetId: +m[1] })) { scheduled++; did.push("endorsement-ask"); await overlays(); }
          }
          break;
        }
      }
      t = await campaignTiming();
      if (t && scheduled < maxScheduled && t.cap >= 1 && t.prep < 2) {
        const b = panel.locator('button[onclick="prepDebate()"]').first();
        if (await b.count() && await b.isVisible() && await b.isEnabled()) {
          if (await clickLoc(b, "campaign: debate prep", true, { campaignKind: "debate-prep" })) { scheduled++; did.push("debate-prep"); await overlays(); }
        }
      }
      t = await campaignTiming();
      if (t && scheduled < maxScheduled && t.cap >= 1 && /\+4\.5|\+2\.5/.test(t.outreachDesc || "")) {
        const b = panel.locator('button[onclick="outreach()"]').first();
        if (await b.count() && await b.isVisible() && await b.isEnabled()) {
          if (await clickLoc(b, "campaign: town hall (+favorability preview)", true, { campaignKind: "town-hall" })) { scheduled++; did.push("town-hall"); await overlays(); }
        }
      }
      t = await campaignTiming();
      if (t && scheduled < maxScheduled && t.cap >= 1) {
        const aps = panel.locator('button[onclick^="appear("]');
        const n = await aps.count();
        if (n) {
          let idx = 0, min = Infinity;
          for (let i = 0; i < n; i++) {
            const oc = (await aps.nth(i).getAttribute("onclick")) || "";
            const m = /appear\('([usr])'\)/.exec(oc);
            if (!m) continue;
            const v = Number((t.pr || {})[m[1]] || 0);
            if (v < min) { min = v; idx = i; }
          }
          const b = aps.nth(idx);
          if (await b.isVisible() && await b.isEnabled()) {
            if (await clickLoc(b, "campaign: appearance", true, { campaignKind: "appearance" })) { scheduled++; did.push("appearance"); await overlays(); }
          }
        }
      }
      t = await campaignTiming();
      if (did.length === 0 && t && t.cap >= 1 && scheduled < maxScheduled && t.cost != null && t.cash < t.cost) {
        const b = panel.locator('button[onclick="fund()"]').first();
        if (await b.count() && await b.isVisible() && await b.isEnabled()) {
          if (await clickLoc(b, "campaign: raise money", true, { campaignKind: "fundraise-campaign" })) { scheduled++; did.push("fundraise-campaign"); await overlays(); }
        }
      }
    }
    report.campaignBudgetByQuarter.push({ q: report.curQ, policy: CASE.policy, maxScheduled, scheduledUsed: scheduled, maxPaidBuys: maxPaid, paidBuysUsed: paid, did });
    if (did.length) report.campaignActions.push({ q: report.curQ, camp: s0.campaign.k, yr: s0.campaign.yr, scheduledUsed: scheduled, paidBuysUsed: paid, did });
    if (did.some(k => k !== "fundraise-campaign")) milestone("firstMeaningfulCampaignAction", { q: report.curQ, did, policy: CASE.policy });
    await overlays();
  }

  // ---- save/load through the real Save and Load UI; compare exact saveText and fields.
  async function closeDrawer() {
    await overlays();
    const x = page.locator(".drawer .x, .drawer [aria-label='Close']").first();
    if (await x.count() && await x.isVisible()) await clickLoc(x, "close save drawer", true);
    else await page.keyboard.press("Escape");
    await page.waitForTimeout(80);
  }
  const keyFields = st => JSON.stringify({
    q: st.q, off: st.off, office: st.office, state: st.state, party: st.party, name: st.name, run: st.run,
    cash: st.cash, nr: st.nr, fld: st.fld, pet: st.pet, cid: st.cid, cstKeys: st.cstKeys,
    campaign: st.campaign ? { id: st.campaign.id, k: st.campaign.k, yr: st.campaign.yr, ch: st.campaign.ch, seat: st.campaign.seat, fl: st.campaign.fl, how: st.campaign.how, ph: st.campaign.ph, out: st.campaign.out, dead: st.campaign.dead } : null,
    laws: st.lawTitles, standing: st.standing, seniorSeat: st.seniorSeat, committees: st.committees
  });
  async function saveLoadTest(slot, kind) {
    await overlays();
    const beforeState = await snapshot();
    const beforeText = await page.evaluate(() => saveText());
    const beforeHash = sha(beforeText);
    report.curQ = beforeState.q;
    if (!(await clickLoc(page.locator('.rail button[aria-label="Save and load"]'), "open Save and Load", true))) return null;
    await page.waitForSelector(".drawer", { timeout: 7000 });
    await page.locator("#sl").selectOption(String(slot));
    await clickLoc(page.locator(".drawer button[onclick^='sv(']"), "save " + kind + " slot " + slot, false);
    await page.waitForFunction(() => typeof SB === "undefined" || !SB.pending, null, { timeout: 10000 }).catch(() => { });
    await page.waitForTimeout(220);
    const saveToast = await toastText();
    if (kind === "mid-run") await shot("06-save-midrun");
    await closeDrawer();
    // A real quarter advance, without recording its outcome, then load the saved career back.
    await advanceOne(false);
    const changedState = await snapshot();
    if (!(await clickLoc(page.locator('.rail button[aria-label="Save and load"]'), "open Save and Load for load", true))) return null;
    await page.waitForSelector(".drawer", { timeout: 7000 });
    await page.locator("#sl").selectOption(String(slot));
    await clickLoc(page.locator(".drawer button[onclick^='ld(']"), "load " + kind + " slot " + slot, false);
    await page.waitForFunction(() => typeof SB === "undefined" || !SB.busy, null, { timeout: 10000 }).catch(() => { });
    await page.waitForTimeout(260);
    await closeDrawer();
    await overlays(false);
    const afterState = await snapshot();
    const afterText = await page.evaluate(() => saveText());
    const afterHash = sha(afterText);
    const beforeFields = keyFields(beforeState), afterFields = keyFields(afterState);
    const rec = {
      q: beforeState.q, kind, slot, policy: CASE.policy,
      campaign: beforeState.campaign && beforeState.campaign.k, office: beforeState.office, off: beforeState.off,
      saveToast, advancedQ: changedState.q, loadedQ: afterState.q,
      sameText: beforeText === afterText, beforeHash, afterHash,
      sameFields: beforeFields === afterFields,
      before: { q: beforeState.q, off: beforeState.off, office: beforeState.office, campaign: beforeState.campaign, laws: beforeState.lawTitles, cash: beforeState.cash, standing: beforeState.standing, seniorSeat: beforeState.seniorSeat },
      changed: { q: changedState.q, campaign: changedState.campaign && { k: changedState.campaign.k, ph: changedState.campaign.ph, out: changedState.campaign.out } },
      after: { q: afterState.q, off: afterState.off, office: afterState.office, campaign: afterState.campaign, laws: afterState.lawTitles, cash: afterState.cash, standing: afterState.standing, seniorSeat: afterState.seniorSeat }
    };
    report.saveLoad.push(rec);
    milestone("saveLoad_" + kind, { q: rec.q, slot, sameText: rec.sameText, sameFields: rec.sameFields });
    if (!rec.sameText || !rec.sameFields) failure(kind + " save/load parity", "saveText or key fields differ after real UI load");
    await shot("07-after-load-" + kind);
    report.curQ = afterState.q;
    return rec;
  }

  // ---- election capture and primary detection.
  async function captureElection() {
    const en = await page.evaluate(() => {
      if (!G.en) return null;
      try {
        return { k: G.en.k, yr: G.en.yr, title: G.en.title || "", mine: !!G.en.mine,
          w: G.en.w || null, wp: G.en.wp || null, shares: G.en.shares || null, names: G.en.names || null,
          myShare: (G.en.myShare == null || !Number.isFinite(+G.en.myShare)) ? null : Math.round(+G.en.myShare * 1000) / 1000,
          myPoll: (G.en.myPoll == null || !Number.isFinite(+G.en.myPoll)) ? null : Math.round(+G.en.myPoll * 1000) / 1000,
          cons: G.en.cons || "", seen: G.en.seen || 0, none: !!G.en.none, meName: G.me.nm, meParty: G.me.p };
      } catch (e) { return null; }
    });
    if (!en) return null;
    const key = `${en.yr}:${en.k}:${en.mine}`;
    report._enKeys = report._enKeys || [];
    if (report._enKeys.includes(key)) return null;
    report._enKeys.push(key);
    const rec = { q: report.curQ, k: en.k, yr: en.yr, title: en.title, mine: en.mine, w: en.w, wp: en.wp,
      shares: en.shares, names: en.names, myShare: en.myShare, myPoll: en.myPoll, cons: en.cons,
      onBallot: en.mine && en.myShare != null,
      playerWon: !!(en.mine && en.w === en.meName && en.wp === en.meParty),
      competitorWon: !!(en.mine && !(en.w === en.meName && en.wp === en.meParty)),
      seen: en.seen, none: en.none, uiText: null, uiTextHash: null,
      offBefore: report._prevOff, offAfter: null, officeBefore: report._prevOffice, officeAfter: null };
    report.electionResults.push(rec);
    if (en.mine) milestone("firstPlayerElection", { q: rec.q, yr: rec.yr, k: rec.k, w: rec.w, wp: rec.wp, playerWon: rec.playerWon, onBallot: rec.onBallot });
    return rec;
  }
  function detectPrimary(beforeCamp, after) {
    if (!beforeCamp || beforeCamp.ph !== "prim" || beforeCamp.yr !== after.y0 || after.qy !== 1) return null;
    if (!beforeCamp.myInRace) return null;
    const c = after.campaign;
    const won = !!(c && c.nomMe);
    const lost = !!(c && (c.out === "primary" || (c.ph === "gen" && !c.nomMe)));
    if (!won && !lost) return null;
    const key = `${beforeCamp.id}:${beforeCamp.yr}:primary`;
    report._primaryKeys = report._primaryKeys || [];
    if (report._primaryKeys.includes(key)) return null;
    report._primaryKeys.push(key);
    const rec = { q: after.q, yr: beforeCamp.yr, k: beforeCamp.k, won, lost, nominee: c ? c.nomParty : null, out: c ? c.out : null, campId: beforeCamp.id };
    report.primaryResults.push(rec);
    milestone("firstPrimaryOutcome", rec);
    return rec;
  }
  function consequenceCheck(rec, stNow) {
    rec.offBefore = report._prevOff; rec.offAfter = stNow.off;
    rec.officeBefore = report._prevOffice; rec.officeAfter = stNow.office;
    if (!rec.uiText) failure("election night text", "missing rendered .night text for " + rec.yr + " " + rec.k);
    const heldOfficeExpired = rec.mine && !rec.playerWon && rec.offBefore >= 0 && rec.offAfter < 0;
    const keepText = /You keep your current office\./;
    const termText = /Your current office was also on the ballot in this election, so your term ends and you leave office\./;
    const checks = {
      stateKeepContradiction: heldOfficeExpired && keepText.test(rec.cons || ""),
      uiKeepContradiction: heldOfficeExpired && keepText.test(rec.uiText || ""),
      stateLacksTermExpiration: heldOfficeExpired && !termText.test(rec.cons || ""),
      uiLacksTermExpiration: heldOfficeExpired && !termText.test(rec.uiText || ""),
      winConsequence: rec.playerWon ? /sworn in|President of the United States/.test(rec.cons || "") : true
    };
    const passed = Object.values(checks).every(v => v === false || v === true) && !checks.stateKeepContradiction && !checks.uiKeepContradiction && !checks.stateLacksTermExpiration && !checks.uiLacksTermExpiration && checks.winConsequence;
    const row = { q: rec.q, yr: rec.yr, k: rec.k, mine: rec.mine, playerWon: rec.playerWon, onBallot: rec.onBallot, heldOfficeExpired, checks, passed };
    report.consequenceChecks.push(row);
    if (!passed) failure("consequence accuracy", "election-night consequence failed checks: " + JSON.stringify(checks), { yr: rec.yr, k: rec.k });
  }

  async function authorityCheck(trigger, stNow) {
    const state = await page.evaluate(() => {
      let out = {};
      try {
        const ch = pch();
        const M = ch && typeof members === "function" ? members(ch) : [];
        out = { off: G.off, office: OFFN(), chamber: ch || null, memberInChamber: !!(M && M.some(m => m.P)),
          senateHasPlayer: !!(G.sen && G.sen.some(m => m.P)),
          chamberSize: M ? M.length : 0,
          committees: ch && G.cm && G.cm[ch] ? G.cm[ch].filter(c => (c.mem || []).includes(0)).map(c => ({ nm: c.nm, chair: c.chair === 0, rank: c.rank === 0 })) : [],
          introOpts: typeof introOpts === "function" ? introOpts() : [],
          execLv: typeof exLv === "function" ? exLv() : null,
          citizen: !!(G.me && G.me.cit && !G.me.held),
          canNavDraft: true };
      } catch (e) { out = { err: String(e.message || e).slice(0, 120) }; }
      return out;
    });
    const dom = { draftingChambers: [], chamberTabs: [], executiveSurface: null };
    await nav("Drafting");
    const sel = page.getByLabel("Chamber for introduction");
    if (await sel.count()) {
      dom.draftingChambers = await sel.locator("option").evaluateAll(ns => ns.map(n => ({ value: n.value, text: (n.textContent || "").trim() })));
      dom.draftingSelectVisible = await sel.first().isVisible();
    }
    await nav("Chamber");
    const tabs = page.locator('.tabs button[onclick^="CHV=\'"]');
    const oldTabs = await tabs.evaluateAll(ns => ns.map(n => { const m = /CHV='([^']+)'/.exec(n.getAttribute("onclick") || ""); return m ? m[1] : ""; }).filter(Boolean)).catch(() => []);
    const lgTabs = await page.locator('[id^="lg-tab-"]').evaluateAll(ns => ns.map(n => (n.id || "").replace("lg-tab-", ""))).catch(() => []);
    dom.chamberTabs = Array.from(new Set([...oldTabs, ...lgTabs]));
    const targetCh = { 0: "SH", 3: "SS", 4: "USH", 5: "USS" }[stNow.off] || null;
    if (stNow.off === 1 || stNow.off === 2) {
      await nav("Executive");
      dom.executiveSurface = await page.evaluate(() => {
        const main = document.querySelector("#main-content");
        const count = re => Array.from(document.querySelectorAll("button")).filter(b => re.test(b.getAttribute("onclick") || "") && b.offsetParent !== null && !b.disabled).length;
        const txt = main ? (main.innerText || "") : "";
        return { screen: main ? main.getAttribute("data-screen") : null,
          orderControls: count(/^xOrder\(/), budgetControls: count(/^(bSubmit|bSet|bAccept)\(/),
          appointmentControls: count(/^(xNom|xNomAll|officeNameHead)\(/), replaceControls: count(/^(xFire|xRevoke)\(/),
          hasRunningGovernment: /Running the state government|Running the federal government/.test(txt) };
      }).catch(() => null);
    }
    const exec = stNow.off === 1 || stNow.off === 2;
    const surface = dom.executiveSurface || {};
    const executiveSurfaceAvailable = !!surface.screen && surface.screen === "Executive" && (surface.orderControls > 0 || surface.budgetControls > 0 || surface.appointmentControls > 0 || surface.replaceControls > 0);
    const checks = stNow.off < 0 ? {
      offCorrect: trigger.offAfter === undefined ? true : stNow.off === trigger.offAfter,
      officeNameCorrect: stNow.office === trigger.to,
      noChamberWhileOut: !state.memberInChamber && !state.chamber && !(state.introOpts || []).length && !dom.draftingChambers.length,
      notUnderRoofOrInChamber: !state.senateHasPlayer,
      noExecutiveWhileOut: state.execLv == null
    } : exec ? {
      offCorrect: trigger.offAfter === undefined ? true : stNow.off === trigger.offAfter,
      officeNameCorrect: stNow.office === trigger.to,
      chamberNullWhileExecutive: !state.memberInChamber && !state.chamber && !state.senateHasPlayer,
      executiveLevelCorrect: state.execLv === (stNow.off === 1 ? "S" : "F"),
      executiveScreenAvailable: !!surface.screen && surface.screen === "Executive"
    } : {
      offCorrect: trigger.offAfter === undefined ? true : stNow.off === trigger.offAfter,
      officeNameCorrect: stNow.office === trigger.to,
      chamberMatches: state.chamber === targetCh,
      memberInChamber: !!state.memberInChamber,
      introOptsHasChamber: !!(state.introOpts || []).includes(targetCh),
      draftingSelectHasChamber: dom.draftingChambers.some(x => x.value === targetCh),
      chamberTabHasChamber: dom.chamberTabs.includes(targetCh),
      committeesAssigned: [3, 4, 5].includes(stNow.off) ? (state.committees || []).length > 0 : true
    };
    const passed = Object.values(checks).every(Boolean);
    const row = { q: report.curQ, trigger, state, dom, targetChamber: targetCh, executive: exec ? { surface, authority_checked_only_where_lawfully_available: true, controls_present: executiveSurfaceAvailable, budget_available: (surface.budgetControls || 0) > 0, order_available: (surface.orderControls || 0) > 0, appointment_available: (surface.appointmentControls || 0) > 0, replace_available: (surface.replaceControls || 0) > 0 } : null, checks, passed };
    report.authorityChecks.push(row);
    if (!passed) failure("authority check", trigger.to + " authority checks failed: " + JSON.stringify(checks), { trigger });
    await shot("08-authority-" + trigger.to.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
    return row;
  }

  const offToOffice = off => ({ 0: "State Representative", 3: "State Senator", 4: "U.S. Representative", 5: "U.S. Senator", 1: "Governor", 2: "President" }[off] || "Former official");
  async function recordTransition(prev, next) {
    if (!prev || !next) return null;
    let kind = null;
    if (prev.off >= 0 && next.off < 0) kind = "left-office";
    else if (prev.off < 0 && next.off >= 0) kind = "won-office";
    else if (prev.off >= 0 && next.off >= 0 && (next.off !== prev.off || next.office !== prev.office || next.seniorSeat?.id !== prev.seniorSeat?.id)) kind = "office-transition";
    if (!kind) return null;
    const e = { q: next.q, kind, from: prev.office, to: next.office, offBefore: prev.off, offAfter: next.off,
      fromChamber: prev.chamber, toChamber: next.chamber, campaignCh: prev.campaign ? prev.campaign.ch : null, campaignK: prev.campaign ? prev.campaign.k : null, car: next.car };
    report.transitions.push(e);
    if (kind === "left-office") { milestone("firstLeftOffice", e); report._pendingOutcomeSave = true; }
    if (kind === "won-office") { milestone("firstReentryWin", e); if (prev.off < 0) milestone("firstOfficeWon", e); report._pendingOutcomeSave = true; }
    if (kind === "office-transition") {
      milestone("firstOfficeTransition", e);
      if (next.off === 3) milestone("firstHigherOfficeWin", e);
      if (next.off === 4) milestone("firstUSHouseWin", e);
      if (next.off === 5) milestone("firstUSSenateWin", e);
      if (next.off === 1) milestone("firstGovernorWin", e);
      report._pendingOutcomeSave = true;
    }
    if (next.off !== prev.off || next.office !== prev.office) {
      if ([1, 3, 4, 5].includes(next.off)) await shot("08-higher-office-" + next.off);
      await authorityCheck(e, next);
    }
    return e;
  }

  async function advanceOne(record = true) {
    await overlays(record);
    const before = await snapshot();
    for (let attempt = 0; attempt < 4; attempt++) {
      const btn = page.locator('button[onclick="nq(1)"]').first();
      if (!(await btn.count()) || !(await btn.isVisible()) || !(await btn.isEnabled())) { failure("advance quarter", "nq(1) control unavailable"); break; }
      await btn.click();
      await page.waitForTimeout(100);
      const liveQ = await page.evaluate(() => typeof G !== "undefined" && G && G.n ? G.n.q : null).catch(() => null);
      if (liveQ != null) report.curQ = liveQ;
      if (record) await captureElection();
      await overlays(record);
      const st = await snapshot();
      if (st.q > before.q) return { before, after: st, attempts: attempt + 1 };
    }
    const st = await snapshot();
    failure("advance quarter", "quarter did not advance");
    return { before, after: st, attempts: 4 };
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
      st = await snapshot();
      if (st.inRace) await campaign();
      st = await snapshot();
      await stories(CASE.start === "office" ? 1 : 3, true);
    } else {
      await targetOrDefend();
      st = await snapshot();
      if (st.inRace) await campaign();
      st = await snapshot();
      await relationships(st.inRace ? 1 : 2);
      st = await snapshot();
      if (st.cap >= 1) await workBills();
      await stories(1, false);
    }
    const end = await snapshot();
    report.quarterActions.push({ q: q0, actions: report.actions.length - actBefore, blockers: report.blockers.length - blkBefore, capStart: 4, capEnd: end.cap });
    return q0;
  }

  try {
    await page.goto(URLF, { waitUntil: "load" });
    await page.waitForTimeout(250);
    await wizard();
    await overlays();
    report.initial = await snapshot();
    report.curQ = report.initial.q;
    report._prevOff = report.initial.off; report._prevOffice = report.initial.office;
    milestone("wizardStart", { q: report.initial.q, state: report.initial.state, party: report.initial.party, start: CASE.start, seed: CASE.seed, name: report.initial.name, age: report.initial.age, office: report.initial.office, off: report.initial.off, background: CASE.background, priorities: CASE.priorities, citizen: report.initial.citizen });
    const expectedOff = CASE.start === "office" ? 0 : -1;
    const expectedOffice = CASE.start === "office" ? "State Representative" : (CASE.start === "organizer" ? "Community organizer" : "Private citizen");
    if (report.initial.off >= 0) milestone("firstOffice", { q: report.initial.q, to: report.initial.office, offAfter: report.initial.off, initial: true });
    else milestone("citizenStart", { q: report.initial.q, start: CASE.start, to: report.initial.office, offAfter: report.initial.off, citizen: report.initial.citizen });
    if (report.initial.state !== CASE.state) failure("wizard state", "state " + report.initial.state + " expected " + CASE.state);
    if (report.initial.party !== CASE.party) failure("wizard party", "party " + report.initial.party + " expected " + CASE.party);
    if (report.initial.name !== CASE.name) failure("wizard name", "name " + report.initial.name + " expected " + CASE.name);
    if (report.initial.off !== expectedOff) failure("wizard start", "expected " + expectedOffice + " off=" + expectedOff + ", got " + report.initial.off + " " + report.initial.office);
    if (report.initial.office !== expectedOffice) failure("wizard start office", "expected office " + expectedOffice + ", got " + report.initial.office);
    if (CASE.start === "citizen" && !(report.initial.citizen && report.initial.citizen.cit === 1)) failure("wizard citizen", "expected cit=1 private citizen start, got " + JSON.stringify(report.initial.citizen));
    if (CASE.start === "organizer" && !(report.initial.citizen && report.initial.citizen.cit === 2)) failure("wizard organizer", "expected cit=2 community organizer start, got " + JSON.stringify(report.initial.citizen));
    await shot("01-start");
    const startQ = report.initial.q, maxQ = CASE.max_quarters || PANEL.common.max_quarters;
    const timeboxMs = (PANEL.common.timebox_minutes_per_case || 25) * 60000;
    let prev = report.initial, guard = 0, timeboxHit = false;
    while ((await snapshot()).q < startQ + maxQ && guard++ < maxQ + 40) {
      if (Date.now() - t0 > timeboxMs) { timeboxHit = true; break; }
      await workQuarter();
      let preAdv = await snapshot();
      // Mid-run exact save/load once while in a live filed campaign, before advancing this quarter.
      if (!report.midSaveDone && preAdv.inRace && preAdv.campaign && preAdv.campaign.fl === 1) {
        report.midSaveDone = true;
        await saveLoadTest(2, "mid-run");
        preAdv = await snapshot();
      }
      const beforeCamp = preAdv.campaign;
      report._prevOff = preAdv.off; report._prevOffice = preAdv.office;
      const generalBefore = report.electionResults.filter(e => e.mine).length;
      const adv = await advanceOne(true);
      let stNow = adv.after;
      report.curQ = stNow.q;
      const primary = detectPrimary(beforeCamp, stNow);
      const generalNew = report.electionResults.filter(e => e.mine).slice(generalBefore);
      const trans = await recordTransition(preAdv, stNow);
      // Attach the real campaign/chamber identity and post-elections office state before checks.
      for (const g of generalNew) {
        g.campaignCh = beforeCamp ? beforeCamp.ch : null; g.campaignKey = beforeCamp ? beforeCamp.k : null;
        g.offBefore = report._prevOff; g.officeBefore = report._prevOffice; g.offAfter = stNow.off; g.officeAfter = stNow.office;
        consequenceCheck(g, stNow);
      }
      // Post-outcome exact save/load after any natural player general outcome or office transition.
      if ((generalNew.length > 0 || trans) && !report._postOutcomeDoneQ?.includes(stNow.q)) {
        report._postOutcomeDoneQ = report._postOutcomeDoneQ || []; report._postOutcomeDoneQ.push(stNow.q);
        await saveLoadTest(3, "post-outcome");
        stNow = await snapshot();
        report.curQ = stNow.q;
      }
      report.quarters.push({ q: stNow.q, snapshot: stNow, primary, transition: trans || null, playerElections: generalNew.map(e => ({ yr: e.yr, k: e.k, w: e.w, wp: e.wp, playerWon: e.playerWon, offAfter: stNow.off })), postOutcomeSave: (generalNew.length > 0 || trans) ? true : false });
      if (stNow.laws && !report.milestones.firstLaw) { report.laws.push({ q: stNow.q, count: stNow.laws, titles: stNow.lawTitles }); milestone("firstLaw", { q: stNow.q, laws: stNow.laws, titles: stNow.lawTitles }); await shot("03-first-law"); }
      if (stNow.laws !== (prev.laws || 0)) report.laws.push({ q: stNow.q, count: stNow.laws, titles: stNow.lawTitles });
      if (stNow.campaign && !report.milestones.firstCampaign) milestone("firstCampaign", { q: stNow.q, campaign: stNow.campaign });
      if (stNow.en) await captureElection();
      prev = stNow;
      saveReport();
    }
    report.curQ = (await snapshot()).q;
    report.timebox = { minutes: PANEL.common.timebox_minutes_per_case || 25, hit: timeboxHit, elapsedMs: Date.now() - t0, declaredQuarterCeiling: maxQ, startQ, reachedQ: report.curQ };
    report.ceiling = { declared: maxQ, reached: report.curQ - startQ, hitCeiling: report.curQ >= startQ + maxQ };
    // Final exact save/load check at the end if no post-outcome check ran earlier.
    if (!report.saveLoad.some(s => s.kind === "post-outcome")) await saveLoadTest(3, "post-outcome");
    if (!report.saveLoad.some(s => s.kind === "final")) await saveLoadTest(3, "final");
    report.curQ = (await snapshot()).q;
    report.final = await snapshot();
    // Consequence checks for any player election whose offAfter was filled after initial check.
    for (const rec of report.consequenceChecks) {
      const g = report.electionResults.find(e => e.yr === rec.yr && e.k === rec.k && e.mine);
      if (g && g.offAfter != null) rec.offAfter = g.offAfter;
    }
    await nav("Office"); await shot("09-final-office");
    await nav("History"); await shot("10-final-history");
    report.status = report.failures.length ? "completed-with-failures" : (timeboxHit ? "completed-timebox" : "completed");
  } catch (e) {
    report.status = "failed";
    report.fatal = String(e.stack || e).slice(0, 3000);
    failure("fatal", String(e.message || e).slice(0, 400));
    console.error("FATAL", report.fatal);
    process.exitCode = 1;
  } finally {
    report.finishedAt = new Date().toISOString();
    report.browserMs = Date.now() - t0;
    report.errors = { pageErrors: report.pageErrors, consoleErrors: report.consoleErrors };
    saveReport();
    await browser.close();
  }
  console.log(JSON.stringify({
    case: CASE.id, pair: CASE.pair, policy: CASE.policy, status: report.status, q: report.final && report.final.q,
    actions: report.actions.length, failures: report.failures.length, pageErrors: report.pageErrors.length, consoleErrors: report.consoleErrors.length,
    filings: report.filings.map(f => ({ kind: f.kind, k: f.k, passed: f.passed, via: f.via })),
    registrations: report.registrations.map(r => ({ kind: r.kind, k: r.officeKey, passed: r.passed })),
    primaries: report.primaryResults.map(p => ({ yr: p.yr, k: p.k, won: p.won, lost: p.lost })),
    general: report.electionResults.filter(e => e.mine).map(e => ({ yr: e.yr, k: e.k, w: e.w, playerWon: e.playerWon, onBallot: e.onBallot, offAfter: e.offAfter })),
    transitions: report.transitions, authorityChecks: report.authorityChecks.map(a => ({ trigger: a.trigger, passed: a.passed, checks: a.checks })),
    saveLoad: report.saveLoad.map(s => ({ kind: s.kind, q: s.q, loadedQ: s.loadedQ, sameText: s.sameText, sameFields: s.sameFields })),
    final: report.final && { q: report.final.q, office: report.final.office, off: report.final.off, laws: report.final.laws, cash: report.final.cash }
  }, null, 2));
})().catch(e => {
  report.status = "failed";
  report.fatal = String(e.stack || e).slice(0, 3000);
  report.failures.push({ label: "fatal-outer", why: String(e.message || e).slice(0, 400) });
  report.finishedAt = new Date().toISOString(); report.browserMs = Date.now() - t0;
  try { saveReport(); } catch (_) { }
  console.error("FATAL", e.stack || e);
  process.exit(1);
});
