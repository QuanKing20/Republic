"use strict";
// TECH-QD coverage-guided career discovery. Real wizard + real UI controls only; read-only page.evaluate.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const intel = require("../lab/intel");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const PANEL = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/tech-qd/panel.json"), "utf8"));
const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const CASE = opt.case === "isolate" ? PANEL.cases.find(c => c.id === "oh-d-explore-d1") : PANEL.cases.find(c => c.id === opt.case);
if (!CASE) { console.error("Unknown --case: " + opt.case); process.exit(2); }
const ART = path.resolve(opt.url || PANEL.artifact.path);
const URLF = pathToFileURL(ART).href + "?ch42=off";
const OUT = path.resolve(opt.out || path.join(ROOT, "docs/tech-qd/raw"));
const SHOTS = path.resolve(opt.shots || path.join(ROOT, "docs/tech-qd/shots", CASE.id));
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
const t0 = Date.now();
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const clean = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const BUDGET = PANEL.budget;
const report = {
  schema: "republic-tech-qd-run/1", mission: "TECH-QD", dispatch: PANEL.dispatch, case: CASE, arm: CASE.arm,
  frozenPanelSha256: sha(fs.readFileSync(path.join(ROOT, "docs/tech-qd/panel.json"))),
  artifact: { path: ART.replace(/\\/g, "/"), indexSha256: sha(fs.readFileSync(ART)), pr: 368, fallbackLabeled: true },
  setup: "actual character wizard clicks and typing only", startedAt: new Date().toISOString(), finishedAt: null,
  moves: [], decisions: [], prefixMoves: [], stateCells: [], actionCells: [], eventCells: [], cells: [], cellsPending: [],
  saveLoad: [], failures: [], pageErrors: [], consoleErrors: [], elections: [], milestones: {},
  replayPrefix: null, replay: opt.replayPrefix ? null : undefined, status: "running", final: null, browserMs: 0
};
const milestone = (k, v) => { if (!(k in report.milestones)) report.milestones[k] = v; };
const addCell = (set, key, extra) => { if (!report._seen) report._seen = new Set(); if (!report._seen.has(key)) { report._seen.add(key); report[set].push(key); report.cellsPending.push({ key, q: report.curQ, move: report.moves.length }); } };
const fail = (label, why) => report.failures.push({ q: report.curQ ?? null, label, why: String(why || "").slice(0, 250) });
const save = () => fs.writeFileSync(path.join(OUT, CASE.id + ".json"), JSON.stringify(report, null, 2) + "\n");
const STOP = opt.replayPrefix ? JSON.parse(fs.readFileSync(path.resolve(opt.replayPrefix), "utf8")) : null;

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
  const sigOf = async st => ({ q: st.q, off: st.off, office: st.office, run: st.run, camp: st.camp, registered: st.registered, mismatch: st.mismatch, laws: st.laws, cash: st.cash, cells: report.cells.length });
  const stateCell = st => { const key = `state|office=${st.off}:${st.office}|camp=${stageOf(st)}|intent=${intentOf(st)}`; addCell("stateCells", key); };
  async function click(loc, selForLog, category, extra) {
    try {
      const el = loc.first();
      if (!(await el.count()) || !(await el.isVisible()) || !(await el.isEnabled())) return false;
      await el.click(); await page.waitForTimeout(55);
      if (category) {
        report.moves.push({ q: cq, kind: category, sel: selForLog, ...(extra || {}) });
        if (report.moves.length <= (STOP ? STOP.replayPrefix.nMoves : Infinity)) report.prefixMoves.push({ n: report.moves.length, q: cq, kind: category, sel: selForLog, ...(extra || {}) });
        if (category !== "overlay") {
          const st = await snap();
          const key = `act|${category}|office=${st.off}:${st.office}|camp=${stageOf(st)}`;
          addCell("actionCells", key);
          stateCell(st);
        }
      }
      return true;
    } catch (e) { fail("click " + (selForLog || category), String(e.message || e).split("\n")[0]); return false; }
  }
  const loc = sel => page.locator(sel);
  const bySel = (sel, category, extra) => click(loc(sel), sel, category, extra);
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
    await loc("#ng-sd").fill(String(CASE.seed)); await page.screenshot({ path: path.join(SHOTS, "00-wizard.png"), animations: "disabled" });
    await loc("#wnext").click();
    await page.waitForFunction(() => typeof G !== "undefined" && G && !MN.on, null, { timeout: 12000 });
    await page.waitForTimeout(180);
  }
  const freshCell = (cat, st) => { const k = `act|${cat}|office=${st.off}:${st.office}|camp=${stageOf(st)}`; return report._seen ? !report._seen.has(k) : true; };
  const freshPrefix = (prefix, st) => { if (!report._seen) return true; const p = `act|${prefix}`; const o = `|office=${st.off}:${st.office}|camp=${stageOf(st)}`; for (const k of report._seen) if (k.startsWith(p) && k.endsWith(o)) return false; return true; };
  const meaningfulKind = k => /^(inbox|story|bill|campaign|network|election|office|save)/.test(k || "");
  const freq = {}; for (const m of report.moves) if (meaningfulKind(m.kind)) freq[m.kind] = (freq[m.kind] || 0) + 1;
  const moveFreq = k => freq[k] || 0;
  function chooseCategory(cands, st) { if (CASE.arm !== "exploration") return cands[0]; const score = c => (freshCell(c.cat, st) ? 1000 : 0) - moveFreq(c.cat) * 10 + (c.prio || 0); return cands.slice().sort((a, b) => score(b) - score(a))[0]; }

  // ---- real action moves; each returns true when it consumed a schedule slot or meaningful decision
  async function doInbox(maxN) {
    let done = 0;
    await overlays(); await nav("Office");
    for (let n = 0; n < (maxN || BUDGET.inbox_decisions_per_quarter); n++) {
      await overlays();
      const st = await snap(); if (st.cap < 1) break; const items = st.inbox;
      if (!items.length) break;
      const it = items[0]; const opts = it.opts.filter(o => !o.lock);
      if (!opts.length) break;
      let pick;
      if (CASE.arm === "exploration") {
        const pref = opts.find(o => freshCell(`inbox:${it.k}:${o.id}`, st)) || opts.find(o => !report._usedOpt?.has(it.id + ":" + o.id)) || opts[0];
        pick = pref; report._usedOpt = report._usedOpt || new Set(); report._usedOpt.add(it.id + ":" + pick.id);
      } else pick = opts[0];
      const ok = await bySel(`button[onclick="inboxAct(${it.id},'${pick.id}')"]`, `inbox:${it.k}:${pick.id}`, { itemKind: it.k, title: it.t.slice(0, 60), oid: pick.id, label: pick.l.slice(0, 70) });
      if (!ok) break;
      report.decisions.push({ q: cq, kind: it.k, oid: pick.id, title: it.t.slice(0, 70), choice: pick.l.slice(0, 80) });
      done++; await overlays();
    }
    return done;
  }
  async function doStory() {
    await overlays();
    const st = await snap(); if (!st.stories || st.cap < 1) return false;
    await nav("Stories");
    const btns = loc('.case .dec button[onclick^="sxDo("]');
    const count = await btns.count(); if (!count) return false;
    let idx = 0; if (CASE.arm === "exploration") { report._storyIdx = ((report._storyIdx ?? -1) + 1) % count; idx = report._storyIdx; }
    const b = btns.nth(idx);
    const onclick = await b.getAttribute("onclick").catch(() => "");
    const txt = clean(await b.innerText().catch(() => ""));
    const m = /sxDo\(['"]([^'"]+)['"],\s*['"]([^'"]+)['"]\)/.exec(onclick || "");
    const ok = await click(b, onclick || ("story:btn" + idx), m ? `story:${m[1]}:${m[2]}` : "story:choice", { label: txt.slice(0, 70) });
    if (ok) report.decisions.push({ q: cq, kind: "story", actionId: m ? m[1] : "", choice: txt.slice(0, 70) });
    await overlays(); return ok;
  }
  async function doDraft() {
    const st = await snap(); if (st.liveBills.length >= 2 || st.off < 0) return false;
    let chosen = null;
    try { const scan = await page.evaluate(intel.SCAN()); const rank = intel.rank(scan, {}); chosen = rank.find(c => c.pass) || rank.find(c => c.feasible) || rank.find(c => c.chairOk) || null; } catch (e) { }
    if (!chosen) return false;
    await nav("Drafting");
    const chamber = page.getByLabel("Chamber for introduction"); if (chosen.ch && await chamber.count()) await chamber.selectOption(chosen.ch).catch(() => { });
    if (await loc("#ttl").count()) await loc("#ttl").fill(chosen.nm);
    if (await loc("#tx").count()) await loc("#tx").fill(chosen.text);
    const a = await bySel('button:has-text("Analyze bill")', "bill:analyze", { title: chosen.nm });
    if (!a) return false;
    await bySel('button:has-text("Review for introduction")', "bill:review", { title: chosen.nm });
    const filed = await bySel('button:has-text("File this bill")', "bill:file", { title: chosen.nm });
    if (filed) { milestone("firstFiledBill", { q: cq, title: chosen.nm }); report.decisions.push({ q: cq, kind: "bill", action: "file", title: chosen.nm }); await overlays(); }
    return filed;
  }
  async function doCampaign(pref) {
    const st = await snap(); if (!st.camp || !st.camp.inRace) return false;
    await nav("Elections");
    const jump = loc('button[onclick^="jumpCamp"]').first();
    if (await jump.count() && await jump.isVisible()) await click(jump, "campaign:open", "campaign:open");
    const panel = loc("#campaign"); if (!(await panel.count())) return false;
    const cands = [];
    const add = (sel, cat, label) => cands.push({ sel, cat, label });
    add('#campaign button[onclick="fund()"]', "campaign:fund", "raise money");
    add('#campaign button[onclick^="fieldBuy("]', "campaign:field", "field organization");
    add('#campaign button[onclick^="appear("]', "campaign:appear", "appearance");
    add('#campaign button[onclick^="outreach()"]', "campaign:outreach", "town hall");
    add('#campaign button[onclick^="prepDebate()"]', "campaign:debate", "debate prep");
    add('#campaign button[onclick^="adBuy("]', "campaign:ad", "ad buy");
    add('#campaign button[onclick^="askEnd("]', "campaign:endorse", "ask endorsement");
    const avail = [];
    for (const c of cands) { const l = loc(c.sel).first(); if (await l.count() && await l.isVisible() && await l.isEnabled()) avail.push(c); }
    if (!avail.length) return false;
    const pick = pref ? (avail.find(a => a.cat === pref) || null) : chooseCategory(avail, st);
    if (!pick) return false;
    const ok = await click(loc(pick.sel), pick.sel, pick.cat, { label: pick.label });
    if (ok) report.decisions.push({ q: cq, kind: "campaign", action: pick.cat });
    await overlays(); return ok;
  }
  async function doNetwork(pref) {
    const st = await snap(); if (st.cap < 1 || st.off < 0) return false;
    await nav("People");
    const cands = [
      { sel: 'button[onclick^="mtAsk("]', cat: "network:mentor-ask", label: "ask mentor" },
      { sel: 'button[onclick="mtMeet()"]', cat: "network:mentor-meet", label: "meet mentor" },
      { sel: 'button[onclick="wrRound()"]', cat: "network:call-round", label: "call round" },
      { sel: 'button[onclick^="wrReach("]', cat: "network:visit", label: "visit" }
    ];
    const avail = [];
    for (const c of cands) { const l = loc(c.sel).first(); if (await l.count() && await l.isVisible() && await l.isEnabled()) avail.push(c); }
    if (!avail.length) return false;
    const pick = pref ? (avail.find(a => a.cat === pref) || null) : chooseCategory(avail, st);
    if (!pick) return false;
    const ok = await click(loc(pick.sel), pick.sel, pick.cat, { label: pick.label });
    if (ok) report.decisions.push({ q: cq, kind: "network", action: pick.cat });
    await overlays(); return ok;
  }
  async function doFund() {
    const st = await snap(); if (st.cap < 1 || st.off < 0) return false;
    await nav("Office");
    const f = loc('button[onclick="fund()"]').first();
    if (!(await f.count()) || !(await f.isVisible()) || !(await f.isEnabled())) return false;
    const ok = await click(f, 'button[onclick="fund()"]', "office:fundraise", { label: "fundraise" });
    if (ok) report.decisions.push({ q: cq, kind: "office", action: "fundraise" });
    await overlays(); return ok;
  }
  async function doElection() {
    const st = await snap(); if (!st.filingOpen) return false;
    const k = CASE.route.find(r => { const x = st.rungs.find(y => y.k === r); return x && x.avail && x.ready && st.off !== (r === "ss" ? 3 : r === "gov" ? 1 : r === "uss" ? 5 : r === "pres" ? 2 : 99); });
    if (!k) return false;
    const r = st.rungs.find(x => x.k === k);
    if (!r || !r.ready) return false;
    await nav("Elections");
    if (!(await loc(`button[onclick="cdSel('${k}')"]`).count())) { const ex = loc('button[onclick="cdOpen()"]').first(); if (await ex.count() && await ex.isVisible()) await click(ex, "elections:explore", "election:explore"); }
    await bySel(`button[onclick="cdSel('${k}')"]`, "election:select-" + k);
    if (!r.legal && st.cap >= 1) {
      const drive = loc(`button[onclick="balDrive('${k}')"]`).first();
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
    return true;
  }
  async function captureElection() {
    const en = await page.evaluate(() => G.en ? { k: G.en.k, yr: G.en.yr, mine: !!G.en.mine, myShare: G.en.myShare, cons: G.en.cons || "" } : null).catch(() => null);
    if (!en || !en.mine) return;
    const key = `${en.yr}:${en.k}:${en.won || en.myShare}`; if (report._enKeys?.includes(key)) return;
    report._enKeys = report._enKeys || []; report._enKeys.push(key);
    const won = /sworn in/i.test(en.cons);
    report.elections.push({ q: cq, ...en, won });
    report.eventCells.push(`event|election-${won ? "win" : "loss"}|${en.k}|office=${(await snap()).office}`);
    milestone(won ? "firstWin" : "firstLoss", { q: cq, k: en.k, yr: en.yr });
  }
  async function advance() {
    await overlays();
    const before = (await snap()).q;
    for (let i = 0; i < 4; i++) {
      const b = loc('button[onclick="nq(1)"]').first();
      if (!(await b.count()) || !(await b.isVisible()) || !(await b.isEnabled())) { fail("advance", "nq(1) absent"); break; }
      await click(b, 'button[onclick="nq(1)"]', "advance");
      await page.waitForTimeout(90); await captureElection(); await overlays();
      const st = await snap();
      if (st.q > before) { report.decisions.push({ q: st.q, kind: "advance" }); return st; }
    }
    return await snap();
  }
  async function saveBoundary() {
    const before = await snap(); const st = { ...before };
    const beforeText = await page.evaluate(() => saveText());
    await click(loc('.rail button[aria-label="Save and load"]'), 'rail:Save and load', "save:open");
    await page.waitForSelector(".drawer", { timeout: 6000 });
    await loc("#sl").selectOption("2");
    await click(loc(".drawer").getByRole("button", { name: "Save", exact: true }), "save:slot2", "save:save");
    await page.waitForFunction(() => typeof SB === "undefined" || !SB.pending, null, { timeout: 12000 }).catch(() => { });
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SHOTS, "01-save-boundary.png"), animations: "disabled" });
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
    report.eventCells.push(`save|boundary=q${before.q}|result=${rec.sameText && rec.sameFields ? "exact" : "mismatch"}`);
    if (!rec.sameText || !rec.sameFields) fail("save boundary parity", "saveText or fields differ after load");
    return rec;
  }

  // ---- run
  await wizard();
  cq = (await snap()).q;
  await page.screenshot({ path: path.join(SHOTS, "00-start.png"), animations: "disabled" });
  {
    const st0 = await snap(); report.initial = { q: st0.q, state: st0.state, party: st0.party, office: st0.office, off: st0.off, seed: CASE.seed };
    if (!report.milestones.wizardStart) milestone("wizardStart", { q: st0.q, seed: CASE.seed });
    const key = `state|office=${st0.off}:${st0.office}|camp=${stageOf(st0)}|intent=${intentOf(st0)}`; addCell("stateCells", key);
  }
  let saveDone = false;
  if (!STOP) save();
  for (let step = 0; step < 500; step++) {
    const st = await snap();
    if (STOP && report.moves.length >= STOP.replayPrefix.nMoves) break;
    if (st.q >= BUDGET.quarters && !STOP) break;
    cq = st.q;
    stateCell(st);
    if (CASE.arm === "exploration") {
      if (!saveDone && cq >= BUDGET.save_boundary_quarter && !STOP) { saveDone = true; await saveBoundary(); stateCell(await snap()); }
      let slots = 0; const tried = new Set(); let inboxN = 0, storyN = 0;
      while (slots < BUDGET.slots_per_quarter) {
        if (STOP && report.moves.length >= STOP.replayPrefix.nMoves) break;
        const s = await snap(); if (s.cap < 1) break;
        const before = report.moves.length;
        const freshInbox = s.inbox.some(it => it.opts.some(o => !o.lock && freshCell("inbox:" + it.k + ":" + o.id, s)));
        const cands = [];
        if (storyN < BUDGET.story_decisions_per_quarter && s.stories) cands.push({ key: "story", fresh: freshPrefix("story:", s), prio: 6, fn: doStory });
        if (inboxN < BUDGET.inbox_decisions_per_quarter && s.inbox.length) cands.push({ key: "inbox", fresh: freshInbox, prio: 5, fn: () => doInbox(1) });
        if (s.off >= 0 && s.liveBills.length < 2) cands.push({ key: "bill", fresh: freshPrefix("bill:", s), prio: 4, fn: doDraft });
        for (const cp of ["campaign:field", "campaign:appear", "campaign:outreach", "campaign:debate", "campaign:ad", "campaign:endorse", "campaign:fund"]) cands.push({ key: cp, fresh: freshCell(cp, s), prio: 3, fn: () => doCampaign(cp) });
        for (const np of ["network:visit", "network:call-round", "network:mentor-meet", "network:mentor-ask"]) cands.push({ key: np, fresh: freshCell(np, s), prio: 2, fn: () => doNetwork(np) });
        cands.push({ key: "election", fresh: freshPrefix("election:", s), prio: 1, fn: doElection });
        cands.push({ key: "office:fundraise", fresh: freshCell("office:fundraise", s), prio: 0, fn: doFund });
        const score = c => ((c.fresh ? 1000 : 0) - (freq[c.key] || 0) * 10 + c.prio);
        const order = cands.filter(c => !tried.has(c.key)).sort((a, b) => score(b) - score(a));
        let progressed = false, used = null;
        for (const c of order) {
          const b4 = report.moves.length; await c.fn();
          if (report.moves.length > b4) { progressed = true; used = c; break; }
          tried.add(c.key);
        }
        if (!progressed) break;
        if (used.key === "inbox") inboxN++; else if (used.key === "story") storyN++;
        slots++;
        for (const m of report.moves.slice(before)) if (meaningfulKind(m.kind)) freq[m.kind] = (freq[m.kind] || 0) + 1;
      }
    } else {
      // free decisions bounded per quarter
    if (!report._qInbox?.includes(cq)) { report._qInbox = report._qInbox || []; report._qInbox.push(cq); await doInbox(); }
    stateCell(await snap());
    if (!report._qStory?.includes(cq)) { report._qStory = report._qStory || []; report._qStory.push(cq); await doStory(); }
    stateCell(await snap());
    if (!saveDone && cq >= BUDGET.save_boundary_quarter && !STOP) { saveDone = true; await saveBoundary(); stateCell(await snap()); }
    if (STOP && report.moves.length >= STOP.replayPrefix.nMoves) break;
    // slot moves: same cap 4 per quarter; explore re-checks eligibility after every move
    let slots = 0; const tried = new Set();
    while (slots < BUDGET.slots_per_quarter) {
      if (STOP && report.moves.length >= STOP.replayPrefix.nMoves) break;
      const s = await snap(); if (s.cap < 1 || slots >= BUDGET.slots_per_quarter) break;
      const before = report.moves.length;
      const cands = [
        { cat: "bill:draft", fn: doDraft, prio: 4 },
        { cat: "campaign", fn: () => doCampaign(null), prio: 3 },
        { cat: "network", fn: () => doNetwork(null), prio: 2 },
        { cat: "election", fn: doElection, prio: 1 },
        { cat: "office:fundraise", fn: doFund, prio: 0 }
      ];
      if (CASE.arm === "exploration") { break; } else {
        // fixed baseline order: attempt each policy type once per quarter, in frozen order, until the 4-slot budget is used
        const seq = [doDraft, () => doCampaign("campaign:fund"), () => doNetwork("network:call-round"), doElection, doFund];
        for (let si = 0; si < seq.length; si++) { if (tried.has(si)) continue; tried.add(si); const b4 = report.moves.length; await seq[si](); if (report.moves.length > b4) break; }
      }
      if (report.moves.length === before) break;
      slots++; for (const m of report.moves.slice(before)) freq[m.kind] = (freq[m.kind] || 0) + 1;
      if (STOP && report.moves.length >= STOP.replayPrefix.nMoves) break;
    }

    }    if (STOP && report.moves.length >= STOP.replayPrefix.nMoves) break;
    const stNow = await snap();
    if (stNow.q >= BUDGET.quarters) break;
    const prevQ = cq; await advance();
    cq = (await snap()).q;
    if (cq <= prevQ && !STOP) { fail("stalled", "quarter did not advance; stopping this run at q" + prevQ); break; }
    if (!report._shots?.includes(cq) && (cq <= 2 || cq === BUDGET.quarters - 1 || cq === BUDGET.quarters)) { report._shots = report._shots || []; report._shots.push(cq); await overlays(); await page.screenshot({ path: path.join(SHOTS, `q${String(cq).padStart(2, "0")}.png`), animations: "disabled" }).catch(() => { }); }
    if (!STOP && report.moves.length % 30 === 0) save();
  }
  report.cells = [...report.stateCells, ...report.actionCells, ...report.eventCells];
  if (STOP) {
    const s = await snap(); const sig = await sigOf(s);
    const exp = STOP.replayPrefix.expect;
    const obsState = { q: sig.q, off: sig.off, office: sig.office, run: sig.run, camp: sig.camp, registered: sig.registered, mismatch: sig.mismatch, laws: sig.laws, cash: sig.cash };
    if (!exp) {
      report.replay = { mode: "record-expectation", nMoves: STOP.replayPrefix.nMoves, observedState: obsState, observedCells: sig.cells, movesPrefix: report.moves.slice(0, STOP.replayPrefix.nMoves).map(m => m.kind + "@" + m.q) };
      report.status = "replay-recorded";
    } else {
      report.replay = { mode: "validate", nMoves: STOP.replayPrefix.nMoves, expected: exp, observed: { state: obsState, cells: sig.cells }, sameState: JSON.stringify(exp.state) === JSON.stringify(obsState), sameCells: exp.cells === sig.cells, movesPrefix: report.moves.slice(0, STOP.replayPrefix.nMoves).map(m => m.kind + "@" + m.q) };
      report.replay.pass = report.replay.sameState && report.replay.sameCells;
      report.status = report.replay.pass ? "replay-pass" : "replay-fail";
      if (!report.replay.pass) fail("prefix replay", "state or cell count differs from recorded prefix");
    }
  } else {
    const s = await snap();
    report.final = { q: s.q, off: s.off, office: s.office, state: s.state, party: s.party, cash: s.cash, laws: s.laws, lawTitles: s.lawTitles, camp: s.camp, run: s.run, registered: s.registered, mismatch: s.mismatch, standing: s.standing, cells: report.cells.length, moves: report.moves.length };
    report.status = "completed";
    // choose exact prefix: earliest meaningful move that reached a new action cell; plus first filing if any
    const replayTarget = report.cellsPending.find(c => /^act\|(inbox|election|bill|story)/.test(c.key)) || report.cellsPending[0];
    if (replayTarget) {
      const nMoves = Math.max(1, replayTarget.move || 1);
      const prefixMoves = report.moves.slice(0, nMoves);
      // reconstruct state expectation by re-running the same case with the frozen prefix; store target definition only
      report.replayPrefix = { targetCell: replayTarget.key, targetQ: replayTarget.q, nMoves, moves: prefixMoves.map(m => ({ n: m.n, q: m.q, kind: m.kind, sel: m.sel })) };
    }
    await overlays(); await page.screenshot({ path: path.join(SHOTS, "99-final.png"), animations: "disabled" }).catch(() => { });
  }
  report.finishedAt = new Date().toISOString(); report.browserMs = Date.now() - t0;
  save();
  console.log(JSON.stringify({ case: CASE.id, arm: CASE.arm, status: report.status, q: report.final ? report.final.q : cq, moves: report.moves.length, decisions: report.decisions.length, cells: report.cells.length, stateCells: report.stateCells.length, actionCells: report.actionCells.length, eventCells: report.eventCells.length, saveLoad: report.saveLoad.map(s => ({ q: s.q, exact: s.sameText && s.sameFields })), elections: report.elections.map(e => `${e.k}:${e.yr}:${e.won ? "W" : "L"}`), failures: report.failures.length, pageErrors: report.pageErrors.length, consoleErrors: report.consoleErrors.length, browserMs: report.browserMs }, null, 2));
  await browser.close();
})().catch(e => { report.status = "failed"; report.failures.push({ q: report.curQ ?? null, label: "fatal", why: String(e.message || e).slice(0, 300) }); report.finishedAt = new Date().toISOString(); report.browserMs = Date.now() - t0; try { save(); } catch (_) { } console.error("FATAL", e.message); process.exit(1); });
