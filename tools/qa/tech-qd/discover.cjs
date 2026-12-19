"use strict";
// TECH-QD adaptive coverage-guided career discovery (v2).
// Real wizard + real UI controls only; page.evaluate is read-only; no forced wins, no state writes, no RNG changes.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const intel = require("../lab/intel");
const policy = require("./policy.cjs");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const PANEL = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/tech-qd/panel.json"), "utf8"));
const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const CASE = opt.case === "isolate" ? PANEL.cases.find(c => c.id === "oh-d-explore-d1") : PANEL.cases.find(c => c.id === opt.case);
if (!CASE) { console.error("Unknown --case: " + opt.case); process.exit(2); }
const ART = path.resolve(opt.url || PANEL.artifact.path);
const URLF = pathToFileURL(ART).href + "?ch42=off";
const OUT = path.resolve(opt.out || path.join(ROOT, "docs/tech-qd/raw"));
const SHOTS = path.resolve(opt.shots || path.join(ROOT, "docs/tech-qd/shots", CASE.id));
fs.mkdirSync(OUT, { recursive: true }); if (!opt.replayPrefix) fs.mkdirSync(SHOTS, { recursive: true });
const t0 = Date.now();
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const shaText = f => sha(fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n"));
const clean = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const BUDGET = PANEL.budget;
const report = {
  schema: "republic-tech-qd-run/2", policyVersion: policy.POLICY_VERSION, mission: "TECH-QD", dispatch: PANEL.dispatch, case: CASE, arm: CASE.arm,
  frozenPanelSha256: shaText(path.join(ROOT, "docs/tech-qd/panel.json")),
  artifact: { path: ART.replace(/\\/g, "/"), indexSha256: sha(fs.readFileSync(ART)), pr: PANEL.artifact.pr, fallbackLabeled: true },
  setup: "actual character wizard clicks and typing only", startedAt: new Date().toISOString(), finishedAt: null,
  moves: [], decisions: [], prefixMoves: [], stateCells: [], actionCells: [], eventCells: [], cells: [], cellsPending: [],
  saveLoad: [], failures: [], pageErrors: [], consoleErrors: [], elections: [], milestones: {},
  replayPrefix: null, replay: opt.replayPrefix ? null : undefined, status: "running", final: null, browserMs: 0
};
const milestone = (k, v) => { if (!(k in report.milestones)) report.milestones[k] = v; };
const addCell = (set, key, extra) => {
  if (!report._seen) report._seen = new Set();
  if (!report._seen.has(key)) {
    report._seen.add(key); report[set].push(key);
    report.cellsPending.push({ key, q: report.curQ, move: report.moves.length, ...(extra || {}) });
  }
};
const addEventCell = key => addCell("eventCells", key);
const fail = (label, why) => report.failures.push({ q: report.curQ ?? null, label, why: String(why || "").slice(0, 250) });
const saveFile = () => fs.writeFileSync(path.join(OUT, CASE.id + ".json"), JSON.stringify(report, null, 2) + "\n");
const STOP = opt.replayPrefix ? JSON.parse(fs.readFileSync(path.resolve(opt.replayPrefix), "utf8")) : null;
const meaningfulCount = () => report.moves.reduce((n, m) => n + (policy.meaningfulKind(m.kind) ? 1 : 0), 0);

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on("pageerror", e => report.pageErrors.push(String(e.message || e).slice(0, 250)));
  page.on("console", m => { if (m.type() === "error") report.consoleErrors.push(m.text().slice(0, 250)); });
  let cq = 0;
  const snap = async () => page.evaluate(() => {
    const R = x => (x == null || !Number.isFinite(+x)) ? x : Math.round(+x * 100) / 100;
    const C = G.camp && !G.camp.dead ? G.camp : null;
    const one = k => { try { const a = avail(k, NEXTY()), l = legal(k), v = viab(k), r = ready(k), b = balRoute(k); return { k, avail: !!a.ok, availWhy: a.why || "", legal: !!l.ok, legalBar: l.bar || "", ready: !!r.ok, readyMissing: (r.items || []).filter(i => !i.ok).map(m => m.t), viab: R(v.s), bal: b ? { ok: !!b.ok, route: b.route || null, sig: b.b && b.b.sig || 0, have: b.have || 0, fee: b.fee || 0 } : null }; } catch (e) { return { k, err: String(e.message || e).slice(0, 80) }; } };
    const meIn = C ? (C.ph === "prim" ? (C.hop[G.me.p] || []).includes(G.me) || C.ind === G.me : C.nom[G.me.p] === G.me || C.ind === G.me) : false;
    return {
      q: G.n.q, year: 2027 + Math.floor(G.n.q / 4), off: G.off, office: typeof OFFN === "function" ? OFFN() : "", state: G.home, party: G.me.p,
      run: G.run, nextY: NEXTY(), filingOpen: !!filingOpen(), cash: R(G.cash), cap: G.cap, laws: (G.me.acc || []).length, lawTitles: (G.me.acc || []).map(a => a.t),
      camp: C ? { k: C.k, yr: C.yr, ph: C.ph, fl: C.fl || 0, inRace: !!inRace(C), myInRace: !!meIn } : null,
      registered: !!(C && G.run === C.k && C.k !== "seat" && C.k !== "none" && inRace(C)),
      mismatch: !!(C && G.run !== C.k && G.run !== "none" && G.run !== "seat"),
      intentOnly: !!(G.run && G.run !== "none" && G.run !== "seat" && !C),
      rungs: ["ss", "gov", "ush", "uss", "pres"].map(one),
      seatLegal: legal("seat").ok,
      inbox: (() => { try { return openI().filter(i => i.k !== "sx" && i.opts && i.opts.length).map(i => ({ id: i.id, k: i.k, sub: i.sub || "", t: i.t || "", opts: i.opts.map(o => ({ id: o.id, l: String(o.l || ""), lock: o.lock || "" })) })); } catch (e) { return []; } })(),
      stories: (() => { try { return (G.sx && G.sx.st || []).filter(s => s.pend).length; } catch (e) { return 0; } })(),
      liveBills: (() => { try { return G.bills.filter(b => ((b.sp && b.sp.id == 0 && !b.req) || (b.req && (G.off === 1 || G.off === 2))) && b.st !== "dead" && b.st !== "law").map(b => ({ id: b.id, t: b.t, st: b.st })); } catch (e) { return []; } })(),
      standing: (() => { try { const s = standing(); return { laws: s.laws, ally: s.ally, par: R(s.par), fame: R(s.fame), hi: s.hi, yrs: R(s.yrs) }; } catch (e) { return null; } })(),
      navNames: (() => { try { return [...document.querySelectorAll(".rail nav button")].map(b => b.textContent.trim()); } catch (e) { return []; } })()
    };
  });
  const stageOf = st => !st.camp ? (st.intentOnly ? "intent-only" : "none") : `${st.camp.k}/${st.camp.ph}/${st.camp.inRace ? "in" : "out"}`;
  const intentOf = st => st.mismatch ? "filing-mismatch" : st.registered ? "registered" : (st.run && st.run !== "seat" && st.run !== "none") ? (st.intentOnly ? "intent-only" : "intent-diff") : "aligned";
  const stageKey = st => ({ office: `${st.off}:${st.office}`, camp: stageOf(st) });
  const sigOf = async st => ({ q: st.q, off: st.off, office: st.office, run: st.run, camp: st.camp, registered: st.registered, mismatch: st.mismatch, laws: st.laws, cash: st.cash, cells: report.cells.length });
  const seenSet = () => report._seen || (report._seen = new Set());
  const trackOutcome = st => {
    if (report._prevOff == null) { report._prevOff = st.off; report._prevOffice = st.office; return; }
    const prev = report._prevOff, prevOffice = report._prevOffice || "";
    if (prev >= 0 && st.off < 0) { report._left = true; addEventCell(`event|left-office|${prevOffice}`); milestone("leftOffice", { q: st.q, office: prevOffice }); }
    if (prev < 0 && st.off >= 0 && report._left) { addEventCell(`event|reentry|${st.office}`); milestone("reentry", { q: st.q, office: st.office }); report._left = false; }
    report._prevOff = st.off; report._prevOffice = st.office;
  };
  const stateCell = st => { trackOutcome(st); addCell("stateCells", `state|office=${st.off}:${st.office}|camp=${stageOf(st)}|intent=${intentOf(st)}`); };
  const arena = { freq: {} };
  async function click(locator, selForLog, category, extra, opts = {}) {
    try {
      const el = locator.first();
      if (!(await el.count()) || !(await el.isVisible()) || !(await el.isEnabled())) return false;
      await el.click(); await page.waitForTimeout(opts.wait == null ? 20 : opts.wait);
      if (category && category !== "overlay") {
        report.moves.push({ q: cq, kind: category, sel: selForLog, ...(extra || {}) });
        const limit = STOP ? STOP.replayPrefix.nMoves : Infinity;
        if (report.moves.length <= limit) report.prefixMoves.push({ n: report.moves.length, q: cq, kind: category, sel: selForLog, ...(extra || {}) });
        if (policy.meaningfulKind(category)) {
          const st = await snap();
          const key = policy.actionCell(category, stageKey(st));
          addCell("actionCells", key);
          arena.freq[category] = (arena.freq[category] || 0) + 1;
          stateCell(st);
        }
      }
      return true;
    } catch (e) { fail("click " + (selForLog || category), String(e.message || e).split("\n")[0]); return false; }
  }
  const loc = sel => page.locator(sel);
  const bySel = (sel, category, extra) => click(loc(sel), sel, category, extra);
  function toolStep(kind, sel, extra) {
    report.moves.push({ q: cq, kind, sel, ...(extra || {}) });
    const limit = STOP ? STOP.replayPrefix.nMoves : Infinity;
    if (report.moves.length <= limit) report.prefixMoves.push({ n: report.moves.length, q: cq, kind, sel, ...(extra || {}) });
  }
  async function overlays() {
    for (let i = 0; i < 18; i++) {
      if (await loc(".night").count()) {
        const skip = loc(".night").getByRole("button", { name: "Skip to results" });
        if (await skip.count() && await skip.first().isVisible()) await click(skip, "night:skip", "overlay");
        const cont = loc(".night").getByRole("button", { name: "Continue", exact: true });
        if (await cont.count() && await cont.first().isVisible()) await click(cont, "night:continue", "overlay");
        continue;
      }
      if (await loc(".mm").count()) { const b = loc(".mm button").first(); if (await b.count() && await b.isVisible()) await click(b, "mm:continue", "overlay"); else await page.keyboard.press("Escape"); continue; }
      if (await loc(".meeting-room").count()) { const end = loc(".meeting-room button").filter({ hasText: /End meeting|Leave it there/i }).first(); if (await end.count() && await end.isVisible()) await click(end, "meeting:end", "overlay"); else await page.keyboard.press("Escape"); await page.waitForTimeout(50); continue; }
      if (await loc(".drawer").count()) { const x = loc(".drawer .x, .drawer [aria-label='Close']").first(); if (await x.count() && await x.isVisible()) await click(x, "drawer:close", "overlay"); else await page.keyboard.press("Escape"); continue; }
      if (await loc(".scrim").count()) { await loc(".scrim").first().click({ position: { x: 3, y: 3 } }).catch(() => { }); await page.waitForTimeout(45); continue; }
      if (await loc(".mn, .pro, .dlg, .modal").count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(45); continue; }
      return;
    }
  }
  async function nav(name) { await overlays(); return bySel(`.rail nav button:has-text("${name}")`, "nav:" + name); }
  async function wizard() {
    await page.goto(URLF);
    await page.waitForFunction(() => typeof MN !== "undefined");
    await page.getByRole("button", { name: /New career/i }).click();
    const fresh = page.getByRole("button", { name: /Create a new character/i });
    if (await fresh.count() && await fresh.first().isVisible()) await fresh.first().click();
    if (!(await loc("#ng-nm").isVisible().catch(() => false))) { const portrait = loc('button[onclick^="ngPid("]').first(); if (await portrait.count()) { await portrait.click(); await page.locator("#wnext").click(); } }
    await page.waitForSelector("#ng-nm", { timeout: 8000 });
    await loc("#ng-nm").fill(CASE.name || "Jordan Ellis");
    await loc("#ng-age").press("Home"); for (let i = 25; i < CASE.age; i++) await loc("#ng-age").press("ArrowRight");
    await loc("#wnext").click(); await loc(`[data-g="pa"][data-v="${CASE.party}"]`).click(); await loc("#wnext").click();
    await loc(`[data-g="bg"][data-v="${CASE.background}"]`).click();
    for (const p of CASE.priorities) { const b = loc(`[data-g="pri"][data-v="${p}"]`); if (await b.count() && !(await b.evaluate(el => el.classList.contains("on")))) await b.click(); }
    await loc("#wnext").click();
    await loc("#ng-st").selectOption(CASE.state); await loc(`[data-g="start"][data-v="${CASE.start}"]`).click(); await loc(`[data-g="se"][data-v="${CASE.district}"]`).click(); await loc("#wnext").click();
    await loc("#ng-sd").fill(String(CASE.seed)); if (!STOP) await page.screenshot({ path: path.join(SHOTS, "00-wizard.png"), animations: "disabled" });
    await loc("#wnext").click();
    await page.waitForFunction(() => typeof G !== "undefined" && G && !MN.on, null, { timeout: 12000 });
    await page.waitForTimeout(180);
  }

  async function doInbox() {
    let done = 0;
    await overlays();
    let st = await snap();
    if (!st.inbox.length || st.cap < 1) return 0;
    await nav("Office");
    for (let n = 0; n < BUDGET.inbox_decisions_per_quarter; n++) {
      await overlays();
      st = await snap(); if (st.cap < 1) break;
      const items = st.inbox;
      if (!items.length) break;
      const it = items[0];
      const opts = it.opts.filter(o => !o.lock);
      if (!opts.length) break;
      const used = report._optUsed || (report._optUsed = {});
      const pick = policy.chooseInboxOption(opts, it.k, { arm: CASE.arm, seen: seenSet(), used, stage: stageKey(st) });
      if (!pick) break;
      const ok = await bySel(`button[onclick="inboxAct(${it.id},'${pick.id}')"]`, `inbox:${it.k}:${pick.id}`, { itemKind: it.k, title: it.t.slice(0, 60), oid: pick.id, label: pick.l.slice(0, 70) });
      if (!ok) break;
      used[`${it.k}:${pick.id}`] = (used[`${it.k}:${pick.id}`] || 0) + 1;
      report.decisions.push({ q: cq, kind: it.k, oid: pick.id, title: it.t.slice(0, 70), choice: pick.l.slice(0, 80) });
      done++; await overlays();
    }
    return done;
  }
  async function doStory() {
    await overlays();
    let st = await snap(); if (!st.stories || st.cap < 1) return false;
    await nav("Stories");
    const btns = loc('.case .dec button[onclick^="sxDo("]');
    const count = await btns.count(); if (!count) return false;
    const buttons = [];
    for (let i = 0; i < count; i++) {
      const b = btns.nth(i);
      const onclick = await b.getAttribute("onclick").catch(() => "");
      const txt = clean(await b.innerText().catch(() => ""));
      const m = /sxDo\(\s*(\d+)\s*,\s*['"]([^'"]+)['"]\s*\)/.exec(onclick || "");
      const actionId = m ? m[1] : "btn" + i, choice = m ? m[2] : "choice" + i;
      const css = onclick ? `button[onclick="${onclick.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"]` : null;
      buttons.push({ i, locator: b, onclick, txt, actionId, choice, css });
    }
    st = await snap();
    const used = report._storyUsed || (report._storyUsed = {});
    const chosen = policy.chooseStoryButton(buttons, { arm: CASE.arm, seen: seenSet(), used, stage: stageKey(st) });
    if (!chosen) return false;
    const cat = `story:${chosen.actionId}:${chosen.choice}`;
    const ok = await click(chosen.locator, chosen.css || `story:btn${chosen.i}`, cat, { label: chosen.txt.slice(0, 70) });
    if (ok) {
      used[`${chosen.actionId}:${chosen.choice}`] = (used[`${chosen.actionId}:${chosen.choice}`] || 0) + 1;
      report.decisions.push({ q: cq, kind: "story", actionId: chosen.actionId, choice: chosen.txt.slice(0, 70) });
    }
    await overlays(); return ok;
  }
  async function doDraft() {
    const st = await snap(); if (st.liveBills.length >= 2 || st.off < 0) return false;
    let chosen = null;
    try { const scan = await page.evaluate(intel.SCAN()); const rank = intel.rank(scan, {}); chosen = rank.find(c => c.pass) || rank.find(c => c.feasible) || rank.find(c => c.chairOk) || null; } catch (e) { }
    if (!chosen) return false;
    if (!(await loc("#ttl").count() && await loc("#ttl").first().isVisible().catch(() => false))) await nav("Drafting");
    const chamberSel = 'select[aria-label="Chamber for introduction"]';
    if (chosen.ch && await loc(chamberSel).count()) { await loc(chamberSel).selectOption(chosen.ch).catch(() => { }); toolStep("tool:select", chamberSel, { value: chosen.ch }); }
    if (await loc("#ttl").count()) { await loc("#ttl").fill(chosen.nm); toolStep("tool:fill", "#ttl", { value: chosen.nm }); }
    if (await loc("#tx").count()) { await loc("#tx").fill(chosen.text); toolStep("tool:fill", "#tx", { value: chosen.text }); }
    const a = await bySel('button:has-text("Analyze bill")', "bill:analyze", { title: chosen.nm });
    if (!a) return false;
    await page.waitForTimeout(60);
    await bySel('button:has-text("Review for introduction")', "bill:review", { title: chosen.nm });
    await page.waitForTimeout(60);
    const filed = await bySel('button:has-text("File this bill")', "bill:file", { title: chosen.nm });
    if (filed) { milestone("firstFiledBill", { q: cq, title: chosen.nm }); report.decisions.push({ q: cq, kind: "bill", action: "file", title: chosen.nm }); await overlays(); }
    return filed || a;
  }
  async function doCampaign(pref) {
    const st = await snap(); if (!st.camp || !st.camp.inRace) return false;
    const panel = loc("#campaign");
    if (!(await panel.count() && await panel.first().isVisible().catch(() => false))) {
      await nav("Elections");
      const jump = loc('button[onclick^="jumpCamp"]').first();
      if (await jump.count() && await jump.isVisible()) await click(jump, "tool:campaign-open", "tool:campaign-open");
    }
    if (!(await panel.count())) return false;
    const cands = [];
    const add = (sel, cat, label) => cands.push({ sel, cat, label });
    add('#campaign button[onclick="fund()"]', "campaign:fund", "raise money");
    add('#campaign button[onclick^="fieldBuy("]', "campaign:field", "field organization");
    add('#campaign button[onclick^="appear("]', "campaign:appear", "appearance");
    add('#campaign button[onclick^="outreach("]', "campaign:outreach", "town hall");
    add('#campaign button[onclick^="prepDebate("]', "campaign:debate", "debate prep");
    add('#campaign button[onclick^="adBuy("]', "campaign:ad", "ad buy");
    add('#campaign button[onclick^="askEnd("]', "campaign:endorse", "ask endorsement");
    const avail = [];
    for (const c of cands) { const l = loc(c.sel).first(); if (await l.count() && await l.isVisible() && await l.isEnabled()) avail.push(c); }
    if (!avail.length) return false;
    const pick = pref ? avail.find(a => a.cat === pref) : policy.rankAdaptive(avail.map(a => ({ ...a, cells: [a.cat] })), { seen: seenSet(), used: arena.freq, stage: stageKey(st) })[0];
    if (!pick) return false;
    const ok = await click(loc(pick.sel).first(), pick.sel, pick.cat, { label: pick.label });
    if (ok) report.decisions.push({ q: cq, kind: "campaign", action: pick.cat });
    await overlays(); return ok;
  }
  async function doNetwork(pref) {
    const st = await snap(); if (st.cap < 1 || st.off < 0) return false;
    if (!(await loc(".people-directory").count() && await loc(".people-directory").first().isVisible().catch(() => false))) await nav("People");
    const cands = [
      { sel: 'button[onclick^="mtAsk("]', cat: "network:mentor-ask", label: "ask mentor" },
      { sel: 'button[onclick="mtMeet()"]', cat: "network:mentor-meet", label: "meet mentor" },
      { sel: 'button[onclick="wrRound()"]', cat: "network:call-round", label: "call round" },
      { sel: 'button[onclick^="wrReach("]', cat: "network:visit", label: "visit" }
    ];
    const avail = [];
    for (const c of cands) { const l = loc(c.sel).first(); if (await l.count() && await l.isVisible() && await l.isEnabled()) avail.push(c); }
    if (!avail.length) return false;
    const pick = pref ? avail.find(a => a.cat === pref) : policy.rankAdaptive(avail.map(a => ({ ...a, cells: [a.cat] })), { seen: seenSet(), used: arena.freq, stage: stageKey(st) })[0];
    if (!pick) return false;
    const ok = await click(loc(pick.sel).first(), pick.sel, pick.cat, { label: pick.label });
    if (ok) report.decisions.push({ q: cq, kind: "network", action: pick.cat });
    await overlays(); return ok;
  }
  async function doFund() {
    const st = await snap(); if (st.cap < 1 || st.off < 0) return false;
    let f = loc('button[onclick="fund()"]').first();
    if (!(await f.count()) || !(await f.isVisible()) || !(await f.isEnabled())) { await nav("Office"); f = loc('button[onclick="fund()"]').first(); }
    if (!(await f.count()) || !(await f.isVisible()) || !(await f.isEnabled())) return false;
    const ok = await click(f, 'button[onclick="fund()"]', "office:fundraise", { label: "fundraise" });
    if (ok) report.decisions.push({ q: cq, kind: "office", action: "fundraise" });
    await overlays(); return ok;
  }
  const currentOffFor = k => k === "ss" ? 3 : k === "gov" ? 1 : k === "uss" ? 5 : k === "pres" ? 2 : k === "ush" ? 4 : 99;
  async function doElection(targetK) {
    const st = await snap(); if (!st.filingOpen) return false;
    const k = targetK || CASE.route.find(r => { const x = st.rungs.find(y => y.k === r); return x && x.avail && x.ready && st.off !== currentOffFor(r); });
    if (!k) return false;
    const r = st.rungs.find(x => x.k === k);
    if (!r || !r.avail || !r.ready || st.off === currentOffFor(k)) return false;
    await nav("Elections");
    if (!(await loc(`button[onclick="cdSel('${k}')"]`).count())) { const ex = loc('button[onclick^="cdOpen()"]').first(); if (await ex.count() && await ex.isVisible()) await click(ex, "tool:elections-explore", "tool:elections-explore"); }
    await bySel(`button[onclick="cdSel('${k}')"]`, "tool:election-select-" + k);
    if (!r.legal && st.cap >= 1) {
      const drive = loc(`button[onclick^="balDrive('${k}')"]`).first();
      if (await drive.count() && await drive.isVisible() && await drive.isEnabled()) { const ok = await click(drive, `balDrive:${k}`, "election:ballot-prep-" + k); await overlays(); return ok; }
      if (await bySel('button[onclick="fund()"]', "election:fundraise-" + k)) { await overlays(); return true; }
      return false;
    }
    if (r.legal && r.avail) {
      const ask = await bySel(`button[onclick="cdAsk('${k}')"]`, "election:review-" + k);
      if (!ask) return false;
      const file = await bySel(`button[onclick="cdFile('${k}')"]`, "election:file-" + k, { target: k });
      if (file) {
        const a = await snap();
        milestone("firstFiling", { q: cq, k, intent: a.run, camp: a.camp, registered: a.registered, mismatch: a.mismatch });
        report.decisions.push({ q: cq, kind: "election", action: "file", k, registered: a.registered, mismatch: a.mismatch });
        await overlays();
      }
      return file;
    }
    return false;
  }
  async function captureElection() {
    const en = await page.evaluate(() => G.en ? { k: G.en.k, yr: G.en.yr, mine: !!G.en.mine, myShare: G.en.myShare, cons: G.en.cons || "" } : null).catch(() => null);
    if (!en || !en.mine) return;
    const key = `${en.yr}:${en.k}:${en.won || en.myShare}`; if (report._enKeys?.includes(key)) return;
    report._enKeys = report._enKeys || []; report._enKeys.push(key);
    const won = /sworn in/i.test(en.cons);
    report.elections.push({ q: cq, ...en, won });
    const st = await snap();
    addEventCell(`event|election-${won ? "win" : "loss"}|${en.k}|office=${st.office}`);
    milestone(won ? "firstWin" : "firstLoss", { q: cq, k: en.k, yr: en.yr });
  }
  async function advance() {
    await overlays();
    const before = (await snap()).q;
    for (let i = 0; i < 4; i++) {
      const b = loc('button[onclick="nq(1)"]').first();
      if (!(await b.count()) || !(await b.isVisible()) || !(await b.isEnabled())) { fail("advance", "nq(1) absent"); break; }
      await click(b, 'button[onclick="nq(1)"]', "advance");
      await page.waitForTimeout(50); await captureElection(); await overlays();
      const st = await snap();
      if (st.q > before) { report.decisions.push({ q: st.q, kind: "advance" }); return st; }
    }
    return await snap();
  }
  async function saveBoundary() {
    const before = await snap(); const beforeText = await page.evaluate(() => saveText());
    await click(loc('.rail button[aria-label="Save and load"]'), 'rail:Save and load', "save:open");
    await page.waitForSelector(".drawer", { timeout: 6000 });
    await loc("#sl").selectOption("2");
    await click(loc(".drawer").getByRole("button", { name: "Save", exact: true }), "save:slot2", "save:save");
    await page.waitForFunction(() => typeof SB === "undefined" || !SB.pending, null, { timeout: 12000 }).catch(() => { });
    await page.waitForTimeout(200);
    if (!STOP) await page.screenshot({ path: path.join(SHOTS, "01-save-boundary.png"), animations: "disabled" });
    const x = loc(".drawer .x, .drawer [aria-label='Close']").first(); if (await x.count() && await x.isVisible()) await click(x, "drawer:x", "overlay"); else await page.keyboard.press("Escape");
    const afterAdvance = await advance();
    await click(loc('.rail button[aria-label="Save and load"]'), 'rail:Save and load:load', "save:open");
    await page.waitForSelector(".drawer", { timeout: 6000 });
    await loc("#sl").selectOption("2");
    await click(loc(".drawer").getByRole("button", { name: "Load", exact: true }), "save:load-slot2", "save:load");
    await page.waitForFunction(() => typeof SB === "undefined" || !SB.busy, null, { timeout: 12000 }).catch(() => { });
    await page.waitForTimeout(250);
    const x2 = loc(".drawer .x, .drawer [aria-label='Close']").first(); if (await x2.count() && await x2.isVisible()) await click(x2, "drawer:x", "overlay"); else await page.keyboard.press("Escape");
    await overlays();
    const after = await snap(); const afterText = await page.evaluate(() => saveText());
    const rec = { q: before.q, slot: 2, advancedQ: afterAdvance.q, loadedQ: after.q, sameText: beforeText === afterText, beforeHash: sha(beforeText), afterHash: sha(afterText),
      sameFields: JSON.stringify([before.q, before.off, before.camp, before.laws, before.cash, before.run]) === JSON.stringify([after.q, after.off, after.camp, after.laws, after.cash, after.run]) };
    report.saveLoad.push(rec);
    addEventCell(`save|boundary=q${before.q}|result=${rec.sameText && rec.sameFields ? "exact" : "mismatch"}`);
    if (!rec.sameText || !rec.sameFields) fail("save boundary parity", "saveText or fields differ after load");
    return rec;
  }

  function explorationCandidates(st) {
    const cands = [];
    if (st.off >= 0 && st.liveBills.length < 2) cands.push({ cat: "bill:draft", cells: ["bill:analyze", "bill:review", "bill:file"], prio: 4, fn: doDraft });
    if (st.camp && st.camp.inRace) {
      for (const cat of ["campaign:debate", "campaign:outreach", "campaign:appear", "campaign:fund", "campaign:field", "campaign:ad", "campaign:endorse"]) cands.push({ cat, cells: [cat], prio: 3, fn: () => doCampaign(cat) });
    }
    if (st.off >= 0) {
      for (const cat of ["network:call-round", "network:mentor-ask", "network:visit", "network:mentor-meet"]) cands.push({ cat, cells: [cat], prio: 2, fn: () => doNetwork(cat) });
    }
    if (st.filingOpen) {
      for (const k of CASE.route) {
        const r = st.rungs.find(x => x.k === k);
        if (!r || !r.avail || !r.ready || st.off === currentOffFor(k)) continue;
        if (r.legal) cands.push({ cat: `election:file-${k}`, cells: [`election:review-${k}`, `election:file-${k}`], prio: 5, fn: () => doElection(k) });
        else cands.push({ cat: `election:ballot-prep-${k}`, cells: [`election:ballot-prep-${k}`], prio: 5, fn: () => doElection(k) });
      }
    }
    if (!st.camp) cands.push({ cat: "office:fundraise", cells: ["office:fundraise"], prio: 0, fn: doFund });
    return cands;
  }
  async function replayPrefix() {
    const moves = STOP.replayPrefix.moves || [];
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      await overlays();
      if (!m.sel) { fail("replay step", "missing selector for " + m.kind); continue; }
            if (m.kind === "tool:fill") {
        if (!(await loc(m.sel).count())) fail("replay fill", m.sel);
        else await loc(m.sel).fill(m.value);
      } else if (m.kind === "tool:select") {
        if (!(await loc(m.sel).count())) fail("replay select", m.sel);
        else await loc(m.sel).selectOption(m.value).catch(e => fail("replay select", String(e.message || e).split("\n")[0]));
      } else if (m.kind === "advance") {
        const ok = await click(loc(m.sel), m.sel, "advance");
        if (!ok) fail("replay advance", m.sel);
        await page.waitForTimeout(50); await captureElection(); await overlays();
      } else {
        const ok = await click(loc(m.sel), m.sel, m.kind, m.extra);
        if (!ok) fail("replay step", m.kind + " " + m.sel);
        await overlays();
      }
    }
  }

  // ---- run
  await wizard();
  cq = (await snap()).q;
  if (!STOP) await page.screenshot({ path: path.join(SHOTS, "00-start.png"), animations: "disabled" });
  {
    const st0 = await snap(); report.initial = { q: st0.q, state: st0.state, party: st0.party, office: st0.office, off: st0.off, seed: CASE.seed };
    if (!report.milestones.wizardStart) milestone("wizardStart", { q: st0.q, seed: CASE.seed });
    const key = `state|office=${st0.off}:${st0.office}|camp=${stageOf(st0)}|intent=${intentOf(st0)}`; addCell("stateCells", key);
  }
  if (STOP) {
    await replayPrefix();
  } else {
    let saveDone = false;
    saveFile();
    for (let step = 0; step < 500; step++) {
      const st = await snap();
      if (st.q >= BUDGET.quarters) break;
      cq = st.q;
      stateCell(st);
      if (!report._qInbox?.includes(cq)) { report._qInbox = report._qInbox || []; report._qInbox.push(cq); await doInbox(); }
      stateCell(await snap());
      if (!report._qStory?.includes(cq)) { report._qStory = report._qStory || []; report._qStory.push(cq); await doStory(); }
      stateCell(await snap());
      if (!saveDone && cq >= BUDGET.save_boundary_quarter) { saveDone = true; await saveBoundary(); stateCell(await snap()); }
      let slots = 0; const tried = new Set();
      while (slots < BUDGET.slots_per_quarter) {
        const s = await snap(); if (s.cap < 1 || slots >= BUDGET.slots_per_quarter) break;
        const mBefore = meaningfulCount();
        if (CASE.arm === "exploration") {
          report._candUse = report._candUse || {};
          const keyState = `${stageOf(s)}|${Math.floor(s.cash / 10)}|${s.q}`;
          report._unavail = report._unavail || {};
          const ordered = policy.rankAdaptive(explorationCandidates(s), { seen: seenSet(), used: report._candUse, stage: stageKey(s) });
          let progressed = false;
          for (const c of ordered) {
            const ukey = c.cat + "|" + keyState;
            if (report._unavail[ukey] === s.q) continue;
            const beforeM = meaningfulCount();
            await c.fn();
            if (meaningfulCount() > beforeM) { report._candUse[c.cat] = (report._candUse[c.cat] || 0) + 1; progressed = true; break; }
            report._unavail[ukey] = s.q;
          }
          if (!progressed) break;
        } else {
          const seq = [
            { cat: "bill:draft", fn: doDraft },
            { cat: "campaign:fund", fn: () => doCampaign("campaign:fund") },
            { cat: "network:call-round", fn: () => doNetwork("network:call-round") },
            { cat: "election", fn: () => doElection(null) },
            { cat: "office:fundraise", fn: doFund }
          ];
          let progressed = false;
          for (let si = 0; si < seq.length; si++) {
            if (tried.has(si)) continue;
            tried.add(si);
            const beforeM = meaningfulCount(); await seq[si].fn();
            if (meaningfulCount() > beforeM) { progressed = true; break; }
          }
          if (!progressed) break;
        }
        if (meaningfulCount() === mBefore) break;
        slots++;
      }
      const stNow = await snap();
      if (stNow.q >= BUDGET.quarters) break;
      const prevQ = cq; await advance();
      cq = (await snap()).q;
      if (cq <= prevQ) { fail("stalled", "quarter did not advance; stopping this run at q" + prevQ); break; }
      if (!report._shots?.includes(cq) && (cq <= 2 || cq === BUDGET.quarters - 1 || cq === BUDGET.quarters)) { report._shots = report._shots || []; report._shots.push(cq); await overlays(); await page.screenshot({ path: path.join(SHOTS, `q${String(cq).padStart(2, "0")}.png`), animations: "disabled" }).catch(() => { }); }
      if (report.moves.length % 30 === 0) saveFile();
    }
  }
  report.cells = [...report.stateCells, ...report.actionCells, ...report.eventCells];
  if (STOP) {
    const s = await snap(); const sig = await sigOf(s);
    const exp = STOP.replayPrefix.expect;
    const obsState = { q: sig.q, off: sig.off, office: sig.office, run: sig.run, camp: sig.camp, registered: sig.registered, mismatch: sig.mismatch, laws: sig.laws, cash: sig.cash };
    const targetCell = STOP.replayPrefix.targetCell;
    const targetObserved = !targetCell || report.cells.includes(targetCell);
    if (!exp) {
      report.replay = { mode: "record-expectation", nMoves: STOP.replayPrefix.nMoves, targetCell, targetObserved, observedState: obsState, observedCells: sig.cells, movesPrefix: report.moves.slice(0, STOP.replayPrefix.nMoves).map(m => m.kind + "@" + m.q) };
      report.status = "replay-recorded";
    } else {
      report.replay = { mode: "validate", nMoves: STOP.replayPrefix.nMoves, targetCell, targetObserved, expected: exp, observed: { state: obsState, cells: sig.cells }, sameState: JSON.stringify(exp.state) === JSON.stringify(obsState), sameCells: exp.cells === sig.cells, movesPrefix: report.moves.slice(0, STOP.replayPrefix.nMoves).map(m => m.kind + "@" + m.q) };
      report.replay.pass = report.replay.sameState && report.replay.sameCells && targetObserved && report.failures.length === 0;
      report.status = report.replay.pass ? "replay-pass" : "replay-fail";
      if (!report.replay.pass) fail("prefix replay", "state, cell count, target cell or replay step failed");
    }
  } else {
    const s = await snap();
    report.final = { q: s.q, off: s.off, office: s.office, state: s.state, party: s.party, cash: s.cash, laws: s.laws, lawTitles: s.lawTitles, camp: s.camp, run: s.run, registered: s.registered, mismatch: s.mismatch, standing: s.standing, cells: report.cells.length, moves: report.moves.length };
    report.status = "completed";
    const replayTarget = report.cellsPending.find(c => /^act\|(inbox|story)/.test(c.key)) || report.cellsPending.find(c => /^act\|(election)/.test(c.key)) || report.cellsPending.find(c => /^act\|/.test(c.key)) || report.cellsPending[0];
    if (replayTarget) {
      const nMoves = Math.max(1, replayTarget.move || 1);
      const prefixMoves = report.moves.slice(0, nMoves);
      report.replayPrefix = { targetCell: replayTarget.key, targetQ: replayTarget.q, nMoves, moves: prefixMoves.map(m => ({ n: m.n, q: m.q, kind: m.kind, sel: m.sel, ...(m.value !== undefined ? { value: m.value } : {}) })) };
    }
    await overlays(); await page.screenshot({ path: path.join(SHOTS, "99-final.png"), animations: "disabled" }).catch(() => { });
  }
  report.finishedAt = new Date().toISOString(); report.browserMs = Date.now() - t0;
  saveFile();
  console.log(JSON.stringify({ case: CASE.id, arm: CASE.arm, status: report.status, q: report.final ? report.final.q : cq, moves: report.moves.length, meaningful: meaningfulCount(), decisions: report.decisions.length, cells: report.cells.length, stateCells: report.stateCells.length, actionCells: report.actionCells.length, eventCells: report.eventCells.length, saveLoad: report.saveLoad.map(s => ({ q: s.q, exact: s.sameText && s.sameFields })), elections: report.elections.map(e => `${e.k}:${e.yr}:${e.won ? "W" : "L"}`), failures: report.failures.length, pageErrors: report.pageErrors.length, consoleErrors: report.consoleErrors.length, browserMs: report.browserMs }, null, 2));
  await browser.close();
})().catch(e => { report.status = "failed"; report.failures.push({ q: report.curQ ?? null, label: "fatal", why: String(e.message || e).slice(0, 300) }); report.finishedAt = new Date().toISOString(); report.browserMs = Date.now() - t0; try { saveFile(); } catch (_) { } console.error("FATAL", e.message); process.exit(1); });
