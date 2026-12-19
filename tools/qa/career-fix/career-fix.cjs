"use strict";
// CAREER-FIX-1219 real-UI verification. Real wizard and real UI controls only; page.evaluate is read-only.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const PANEL_PATH = path.join(ROOT, "docs", "career-fix-1219", "panel.json");
const PANEL = JSON.parse(fs.readFileSync(PANEL_PATH, "utf8"));
const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const CASE = PANEL.cases.find(c => c.id === opt.case);
if (!CASE) { console.error("Unknown --case: " + opt.case); process.exit(2); }
const ENTRY = path.resolve(opt.url || path.join(ROOT, PANEL.artifact.entry));
const URLF = pathToFileURL(ENTRY).href + "?ch42=off";
const CORR = path.join(ROOT, "docs", "career-fix-1219", "correction");
const OUT = path.resolve(opt.out || path.join(CORR, "raw"));
const SHOTS = path.resolve(opt.shots || path.join(CORR, "shots", CASE.id));
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
const t0 = Date.now();
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const clean = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const lfBuf = b => Buffer.from(b.toString("utf8").replace(/\r\n/g, "\n"));
const srcDir = path.join(ROOT, "src");
const srcFiles = fs.readdirSync(srcDir).filter(f => f.endsWith(".js")).sort().map(f => { const b = fs.readFileSync(path.join(srcDir, f)); return { f, raw: sha(b), lf: sha(lfBuf(b)) }; });
const srcTree = key => sha(srcFiles.map(x => x.f + ":" + x[key]).join("\n"));
const entryBuf = fs.readFileSync(ENTRY);
const report = {
  schema: "republic-career-fix-1219-run/2", mission: "CAREER-FIX-1219", case: CASE, panelBase: PANEL.base,
  panelSha256: sha(fs.readFileSync(PANEL_PATH)), artifact: { kind: PANEL.artifact.kind, entry: ENTRY.replace(/\\/g, "/"), entrySha256: sha(lfBuf(entryBuf)), entryRawSha256: sha(entryBuf), srcTreeSha256: srcTree("lf"), srcTreeRawSha256: srcTree("raw"), srcTreeNormalization: "LF (CRLF normalized for cross-platform identity)", srcJsFiles: srcFiles.length, careerJsSha256: sha(lfBuf(fs.readFileSync(path.join(srcDir, "career.js")))), careerJsRawSha256: sha(fs.readFileSync(path.join(srcDir, "career.js"))), candidacyJsSha256: sha(lfBuf(fs.readFileSync(path.join(srcDir, "candidacy.js")))), contestJsSha256: sha(lfBuf(fs.readFileSync(path.join(srcDir, "contest.js")))), congressJsSha256: sha(lfBuf(fs.readFileSync(path.join(srcDir, "congress.js")))) },
  setup: "actual character wizard clicks and typing only", startedAt: new Date().toISOString(), finishedAt: null,
  actions: [], failures: [], pageErrors: [], consoleErrors: [], targetQuarter: null, registration: null, saveLoad: [], elections: [], primary: null, outcome: null,
  status: "running", browserMs: 0
};
const act = label => { report.actions.push(label); };
const fail = (label, why) => report.failures.push({ q: report._q ?? null, label, why: String(why || "").slice(0, 300) });
const save = () => fs.writeFileSync(path.join(OUT, CASE.id + ".json"), JSON.stringify(report, null, 2) + "\n");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  page.on("pageerror", e => report.pageErrors.push(String(e.message || e).slice(0, 250)));
  page.on("console", m => { if (m.type() === "error") report.consoleErrors.push(m.text().slice(0, 250)); });
  let cq = 0;
  const snap = async () => page.evaluate(() => {
    const R = x => (x == null || !Number.isFinite(+x)) ? x : Math.round(+x * 1000) / 1000;
    const C = G.camp && !G.camp.dead ? G.camp : null;
    const nx = NEXTY();
    const target = raceSeat("ss", nx);
    const a = avail("ss", nx), l = legal("ss");
    const myIn = C ? (C.ph === "prim" ? (C.hop[G.me.p] || []).includes(G.me) || C.ind === G.me : C.nom[G.me.p] === G.me || C.ind === G.me) : false;
    return {
      q: G.n.q, year: 2027 + Math.floor(G.n.q / 4), nextY: nx, filingOpen: !!filingOpen(), age: plAge(), off: G.off, office: OFFN(), state: G.home, party: G.me.p,
      cap: G.cap, cash: R(G.cash), run: G.run, nr: G.me.nr ? { yr: G.me.nr.yr, q: G.me.nr.q, missed: G.me.nr.missed || 0 } : null,
      camp: C ? { id: C.id, k: C.k, yr: C.yr, ch: C.ch, seat: C.seat && C.seat.id, seatName: C.seat && C.seat.nm, seatCls: C.seat ? calCls(C.seat, G.home) : null, fl: C.fl || 0, ph: C.ph, out: C.out || null, inRace: !!inRace(C), myInRace: !!myIn, nomMe: C.nom[G.me.p] === G.me, runs: C.runs } : null,
      registered: !!(C && G.run === C.k && C.k === "ss" && inRace(C)),
      mismatch: !!(C && G.run !== C.k && G.run !== "none" && G.run !== "seat"),
      intentOnly: !!(G.run && G.run !== "none" && G.run !== "seat" && !C),
      availSS: a, legalSS: l, targetId: target && target.id, targetName: target && target.nm, targetCls: target ? calCls(target, G.home) : null,
      seatUpTarget: !!(target && seatUpC(G.home, "SS", nx, target)), seatUpMe: seatUpC(G.home, "SS", nx, G.me),
      kindForSS: kindFor(nx), senCount: G.sen.length, petSS: ((G.me.pet || {}).ss) || 0, fld: G.me.fld || null,
      cid: G.cid || 0, cstKeys: Object.keys(G.cst || {}).sort(), openInbox: (G.inbox || []).filter(i => i.st === "open").length,
      night: !!document.querySelector(".night"), msg: typeof msg !== "undefined" ? msg : ""
    };
  });
  const textHash = async () => { const t = await page.evaluate(() => saveText()); return { sha256: sha(t), length: t.length }; };
  const fields = async () => page.evaluate(() => { const C = G.camp; return JSON.stringify({ q: G.n.q, off: G.off, office: OFFN(), run: G.run, camp: C ? { id: C.id, k: C.k, yr: C.yr, seat: C.seat && C.seat.id, fl: C.fl, ph: C.ph } : null, nr: G.me.nr || null, pet: G.me.pet || null, fld: G.me.fld || null, cash: G.cash, cst: G.cst || {}, cid: G.cid || 0 }); });
  const loc = sel => page.locator(sel);
  async function click(l, label, optional = false) {
    try {
      const el = l.first();
      if (!(await el.count()) || !(await el.isVisible()) || !(await el.isEnabled())) { if (!optional) fail("click", "absent/disabled: " + label); return false; }
      await el.click(); await page.waitForTimeout(70); act(label); return true;
    } catch (e) { fail("click " + label, String(e.message || e).split("\n")[0]); return false; }
  }
  async function overlays() {
    for (let i = 0; i < 24; i++) {
      if (await loc(".night").count()) {
        const skip = loc(".night").getByRole("button", { name: "Skip to results" });
        if (await skip.count() && await skip.first().isVisible()) await click(skip, "night skip", true);
        const cont = loc(".night").getByRole("button", { name: "Continue", exact: true });
        if (await cont.count() && await cont.first().isVisible()) { await captureNightResultText(); await click(cont, "night continue", true); }
        await page.waitForTimeout(60); continue;
      }
      if (await loc(".mm").count()) { const b = loc(".mm button").first(); if (await b.count() && await b.isVisible()) await click(b, "milestone continue", true); else await page.keyboard.press("Escape"); continue; }
      if (await loc(".meeting-room").count()) { const end = loc(".meeting-room button").filter({ hasText: /End meeting|Leave it there/i }).first(); if (await end.count() && await end.isVisible()) await click(end, "meeting end", true); else await page.keyboard.press("Escape"); await page.waitForTimeout(50); continue; }
      if (await loc(".drawer").count()) { const x = loc(".drawer .x, .drawer [aria-label='Close']").first(); if (await x.count() && await x.isVisible()) await click(x, "close drawer", true); else await page.keyboard.press("Escape"); continue; }
      if (await loc(".scrim").count()) { await loc(".scrim").first().click({ position: { x: 3, y: 3 } }).catch(() => { }); await page.waitForTimeout(45); continue; }
      if (await loc(".mn, .pro, .dlg, .modal").count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(45); continue; }
      return;
    }
  }
  async function captureNightResultText() {
    const last = [...report.elections].reverse().find(e => e.yr >= 2034 && !e.uiText);
    if (!last) return;
    const night = loc(".night").first();
    if (!(await night.count())) return;
    const txt = clean(await night.innerText().catch(() => ""));
    if (!txt) return;
    last.uiText = txt; last.uiTextHash = sha(txt);
  }
  async function captureElection() {
    const en = await page.evaluate(() => G.en ? { yr: G.en.yr, k: G.en.k, pl: G.en.pl, mine: G.en.mine, w: G.en.w && (G.en.w.nm || G.en.w), wp: G.en.wp || null, cons: G.en.cons || "", title: G.en.title || "", seen: G.en.seen || 0, myShare: G.en.myShare == null ? null : G.en.myShare } : null).catch(() => null);
    if (!en || en.yr < 2034) return;
    const key = en.yr + ":" + en.k + ":" + en.w;
    if (report._enKeys && report._enKeys.includes(key)) return;
    report._enKeys = report._enKeys || []; report._enKeys.push(key);
    const st = await snap();
    const won = en.w === "Jordan Ellis";
    report.elections.push({ q: cq, ...en, playerWon: won, officeAfter: st.office, offAfter: st.off });
  }
  async function advance() {
    await captureElection(); await overlays();
    const before = await snap();
    const btn = loc('button[onclick="nq(1)"]').first();
    if (!(await btn.count()) || !(await btn.isVisible()) || !(await btn.isEnabled())) { fail("advance", "nq(1) absent at q" + before.q); return false; }
    await click(btn, "advance nq(1)");
    await page.waitForTimeout(140); await captureElection(); await overlays();
    const after = await snap(); cq = after.q; report._q = cq;
    if (after.q <= before.q) { fail("advance", "quarter did not advance from q" + before.q); return false; }
    if (after.camp && after.camp.out === "primary" && !report.primary) report.primary = { q: after.q, out: "primary", nomParty: after.camp.nomMe, campId: after.camp.id };
    return true;
  }
  async function nav(name) { await overlays(); return click(loc(`.rail nav button:has-text("${name}")`), "nav " + name, true); }
  async function openSS() {
    await overlays(); await nav("Elections");
    if (!(await loc(`button[onclick="cdSel('ss')"]`).count())) { const ex = loc('button[onclick="cdOpen()"]').first(); if (await ex.count() && await ex.isVisible() && await ex.isEnabled()) await click(ex, "explore another office", true); }
    if (await loc(`button[onclick="cdSel('ss')"]`).count()) { await click(loc(`button[onclick="cdSel('ss')"]`), "select ss card", true); return true; }
    return false;
  }
  async function campaignActions() {
    let done = 0; let st = await snap(); if (st.cap < 1 || !st.camp || !st.camp.myInRace) return done;
    await overlays(); await nav("Elections");
    const jump = loc('button[onclick^="jumpCamp"]').first();
    if (await jump.count() && await jump.isVisible() && await jump.isEnabled()) await click(jump, "open campaign", true);
    const cf = loc('#campaign button[onclick="fund()"]').first();
    if (st.cap >= 1 && await cf.count() && await cf.isVisible() && await cf.isEnabled()) { if (await click(cf, "campaign fund", true)) { done++; st = await snap(); } }
    if (st.cap >= 1 && st.off >= 0) { await nav("Office"); const of = loc('button[onclick="fund()"]').first(); if (await of.count() && await of.isVisible() && await of.isEnabled()) { if (await click(of, "office fundraise", true)) done++; } }
    await overlays(); return done;
  }
  async function saveLoad(label, doAdvance = true) {
    await overlays();
    const beforeHash = await textHash(), beforeFields = await fields();
    const beforeSnap = await snap();
    if (!(await click(loc('.rail button[aria-label="Save and load"]'), "open save drawer " + label, true))) return null;
    await page.waitForSelector(".drawer", { timeout: 6000 });
    await loc("#sl").selectOption("2");
    if (!(await click(loc(".drawer button[onclick^='sv(']"), "save slot 2", false))) return null;
    await page.waitForTimeout(180);
    await click(loc(".drawer .x, .drawer [aria-label='Close']"), "close save drawer", true); await overlays();
    let advQ = beforeSnap.q;
    if (doAdvance) { await advance(); advQ = (await snap()).q; }
    if (!(await click(loc('.rail button[aria-label="Save and load"]'), "open load drawer " + label, true))) return null;
    await page.waitForSelector(".drawer", { timeout: 6000 });
    await loc("#sl").selectOption("2");
    if (!(await click(loc(".drawer button[onclick^='ld(']"), "load slot 2", false))) return null;
    await page.waitForTimeout(250);
    await click(loc(".drawer .x, .drawer [aria-label='Close']"), "close load drawer", true); await overlays();
    const afterHash = await textHash(), afterFields = await fields(), afterSnap = await snap();
    const rec = { label, q: beforeSnap.q, slot: 2, advancedQ: advQ, loadedQ: afterSnap.q, sameText: beforeHash.sha256 === afterHash.sha256, beforeHash: beforeHash.sha256, afterHash: afterHash.sha256, sameFields: beforeFields === afterFields, sameRegistration: beforeSnap.registered === afterSnap.registered && beforeSnap.run === afterSnap.run && beforeSnap.off === afterSnap.off };
    report.saveLoad.push(rec);
    if (!rec.sameText || !rec.sameFields) fail("save/load parity " + label, "saveText or fields differ after real UI load");
    return rec;
  }
  try {
    // ---- wizard
    await page.goto(URLF);
    await page.waitForFunction(() => typeof MN !== "undefined");
    await click(page.getByRole("button", { name: /New career/i }), "new career");
    const fresh = page.getByRole("button", { name: /Create a new character/i });
    if (await fresh.count() && await fresh.first().isVisible()) await click(fresh.first(), "create new character");
    if (!(await loc("#ng-nm").isVisible().catch(() => false))) { const portrait = loc('button[onclick^="ngPid("]').first(); if (await portrait.count()) { await click(portrait, "wizard portrait"); await click(loc("#wnext"), "wizard continue"); } }
    await page.waitForSelector("#ng-nm", { timeout: 8000 });
    await loc("#ng-nm").fill(CASE.name);
    await loc("#ng-age").focus(); await loc("#ng-age").press("Home"); let av = +(await loc("#ng-age").inputValue()); while (av > CASE.age) { await loc("#ng-age").press("ArrowLeft"); av = +(await loc("#ng-age").inputValue()); } while (av < CASE.age) { await loc("#ng-age").press("ArrowRight"); av = +(await loc("#ng-age").inputValue()); } if (av !== CASE.age) fail("wizard age", "age slider is " + av + " expected " + CASE.age);
    await click(loc("#wnext"), "wizard continue");
    await click(loc(`[data-g="pa"][data-v="${CASE.party}"]`), "wizard party " + CASE.party);
    await click(loc("#wnext"), "wizard continue");
    await click(loc(`[data-g="bg"][data-v="${CASE.background}"]`), "wizard background " + CASE.background);
    for (const p of CASE.priorities) { const b = loc(`[data-g="pri"][data-v="${p}"]`); if (await b.count() && !(await b.evaluate(el => el.classList.contains("on")))) await click(b, "wizard priority " + p); }
    await click(loc("#wnext"), "wizard continue");
    await loc("#ng-st").selectOption(CASE.state);
    await click(loc(`[data-g="start"][data-v="${CASE.start}"]`), "wizard start " + CASE.start);
    await click(loc(`[data-g="se"][data-v="${CASE.district}"]`), "wizard district " + CASE.district);
    await click(loc("#wnext"), "wizard continue");
    await loc("#ng-sd").fill(String(CASE.seed));
    await page.screenshot({ path: path.join(SHOTS, "00-wizard.png"), animations: "disabled" });
    await click(loc("#wnext"), "wizard start career");
    await page.waitForFunction(() => typeof G !== "undefined" && G && !MN.on, null, { timeout: 12000 });
    await page.waitForTimeout(180);
    let st = await snap(); cq = st.q; report._q = cq;
    report.start = { q: st.q, state: st.state, party: st.party, office: st.office, off: st.off, seed: CASE.seed };
    if (st.off !== 0 || st.state !== CASE.state || st.party !== CASE.party) fail("wizard", "unexpected start state");
    await page.screenshot({ path: path.join(SHOTS, "00-start.png"), animations: "disabled" });

    // Advance to frozen target quarter q23.
    while ((await snap()).q < 23) { if (!(await advance())) break; }
    st = await snap(); cq = st.q; report._q = cq;
    await overlays(); await nav("Elections");
    await page.screenshot({ path: path.join(SHOTS, "01-target-quarter.png"), animations: "disabled" });

    if (CASE.kind === "no_seat_control") {
      const preHash = await textHash(), preFields = await fields();
      let ssVisible = false, ssText = "", declarePresent = false;
      if (!(await loc(`button[onclick="cdSel('ss')"]`).count())) { const ex = loc('button[onclick="cdOpen()"]').first(); if (await ex.count() && await ex.isVisible()) await click(ex, "explore another office", true); }
      if (await loc(`button[onclick="cdSel('ss')"]`).count()) { ssVisible = true; await click(loc(`button[onclick="cdSel('ss')"]`), "select ss card", true); ssText = clean(await loc("#main-content").innerText().catch(() => "")).slice(0, 4000); declarePresent = await loc(`button[onclick="cdAsk('ss')"]`).count() > 0; }
      await page.screenshot({ path: path.join(SHOTS, "02-no-seat-control.png"), animations: "disabled" });
      const postHash = await textHash(), postFields = await fields();
      const detail = await page.evaluate(() => ({ availSS: avail("ss", NEXTY()), kind: kindFor(NEXTY()), senCount: G.sen.length, hasDeclare: !!document.querySelector("button[onclick=\"cdAsk('ss')\"]") }));
      report.report = report.report || {};
      report.noSeatControl = { q: st.q, availSS: st.availSS, kindForSS: st.kindForSS, senCount: st.senCount, ssVisible, declarePresent, detail, sameText: preHash.sha256 === postHash.sha256, sameFields: preFields === postFields, stateText: ssText };
      if (st.availSS.ok) fail("no-seat control", "NE avail(ss) unexpectedly true");
      if (st.senCount !== 0) fail("no-seat control", "NE has G.sen entries");
      if (declarePresent) fail("no-seat control", "Declare candidacy button present for no-seat state");
      if (preHash.sha256 !== postHash.sha256 || preFields !== postFields) fail("no-seat control", "viewing no-seat office changed saved state");
      report.saveLoadControl = await saveLoad("no-seat-control");
      report.status = "completed";
    } else {
      // Trigger quarter record.
      const target = await snap();
      report.targetQuarter = { q: target.q, nextY: target.nextY, office: target.office, off: target.off, availSS: target.availSS, legalSS: target.legalSS, targetId: target.targetId, targetName: target.targetName, targetCls: target.targetCls, seatUpTarget: target.seatUpTarget, seatUpMe: target.seatUpMe, senCount: target.senCount, cash: target.cash, run: target.run, camp: target.camp };
      // Gather petition signatures with real UI; advance real quarters only when the schedule is full.
      let opened = await openSS();
      for (let guard = 0; guard < 80; guard++) {
        st = await snap(); cq = st.q; report._q = cq;
        if (st.legalSS.ok) break;
        if (!st.filingOpen || !st.availSS.ok || st.q > 30) break;
        if (st.cap >= 1) {
          if (!opened) opened = await openSS();
          const drive = loc(`button[onclick="balDrive('ss')"]`).first();
          if (await drive.count() && await drive.isVisible() && await drive.isEnabled()) { await click(drive, "collect ss petition signatures"); await overlays(); continue; }
          fail("petition", "balDrive('ss') control absent while legal ss false and cap " + st.cap); break;
        }
        if (!(await advance())) break;
        opened = await openSS();
      }
      st = await snap(); cq = st.q; report._q = cq;
      report.petition = { q: st.q, legalSS: st.legalSS, petSS: st.petSS, filingOpen: st.filingOpen, availSS: st.availSS, cap: st.cap, cash: st.cash, run: st.run, camp: st.camp };
      await page.screenshot({ path: path.join(SHOTS, "02-qualified.png"), animations: "disabled" });
      if (!st.legalSS.ok || !st.filingOpen || !st.availSS.ok) {
        report.registration = { accepted: false, naturalBlocked: true, reason: st.legalSS.bar || st.availSS.why || "filing window closed", q: st.q, petSS: st.petSS, filingOpen: st.filingOpen, availSS: st.availSS };
        report.outcome = { q: st.q, offBefore: st.off, offAfter: st.off, officeAfter: st.office, runAfter: st.run, campAfter: st.camp, registeredAtFiling: false, electionCount: 0, wonCount: 0, lostCount: 0, outcomeDomain: "not-filed-natural-blocked" };
        report.saveLoadPostBlock = await saveLoad("post-natural-block");
        report.status = report.failures.length ? "completed-with-failures" : "completed";
      } else {
        // Open candidacy review and file through real UI.
        opened = await openSS();
        if (!opened) fail("registration", "Elections ss card unavailable");
        const beforeFile = await snap();
        const ask = loc(`button[onclick="cdAsk('ss')"]`).first();
        if (!(await ask.count() && await ask.isVisible() && await ask.isEnabled())) fail("registration", "Declare candidacy control absent for eligible, qualified ss");
        else { await click(ask, "declare candidacy ss"); await page.screenshot({ path: path.join(SHOTS, "03-review-candidacy.png"), animations: "disabled" }); }
        const file = loc(`button[onclick="cdFile('ss')"]`).first();
        if (!(await file.count() && await file.isVisible() && await file.isEnabled())) fail("registration", "File as a candidate control absent after review");
        else { await click(file, "file as a candidate ss"); await page.waitForTimeout(150); await overlays(); }
        const afterFile = await snap(); cq = afterFile.q; report._q = cq;
        await page.screenshot({ path: path.join(SHOTS, "04-registered.png"), animations: "disabled" });
        report.registration = {
          accepted: true, q: afterFile.q, before: { q: beforeFile.q, cash: beforeFile.cash, run: beforeFile.run, camp: beforeFile.camp, fld: beforeFile.fld }, after: { q: afterFile.q, cash: afterFile.cash, run: afterFile.run, camp: afterFile.camp, fld: afterFile.fld, registered: afterFile.registered, mismatch: afterFile.mismatch, kindForSS: afterFile.kindForSS, availSS: afterFile.availSS, legalSS: afterFile.legalSS },
          checks: {
            runIsSS: afterFile.run === "ss", campIsSS: !!afterFile.camp && afterFile.camp.k === "ss", campChSS: !!afterFile.camp && afterFile.camp.ch === "SS",
            campYr: afterFile.camp && afterFile.camp.yr, targetId: afterFile.targetId, targetMatchesCampSeat: !!afterFile.camp && afterFile.camp.seat === afterFile.targetId,
            targetCls: afterFile.targetCls, seatUpTarget: afterFile.seatUpTarget, seatUpMeOld: afterFile.seatUpMe, fl: afterFile.camp && afterFile.camp.fl,
            registered: afterFile.registered, mismatch: afterFile.mismatch, kindForIsSS: afterFile.kindForSS === "ss", phase: afterFile.camp && afterFile.camp.ph,
            feePaid: +(beforeFile.cash - afterFile.cash).toFixed(3), id: afterFile.camp && afterFile.camp.id, cid: afterFile.cid
          }
        };
        if (afterFile.run !== "ss") fail("registration", "run is not ss");
        if (!afterFile.camp || afterFile.camp.k !== "ss" || afterFile.camp.ch !== "SS") fail("registration", "campaign not registered as State Senate");
        if (!afterFile.camp || afterFile.camp.seat !== afterFile.targetId) fail("registration", "campaign seat differs from target raceSeat");
        if (!afterFile.camp || afterFile.camp.fl !== 1) fail("registration", "filing flag not set");
        if (!afterFile.registered || afterFile.mismatch) fail("registration", "not genuinely registered or mismatch present");
        if (afterFile.kindForSS !== "ss") fail("registration", "kindFor would not preserve ss");
        report.saveLoadPostRegistration = await saveLoad("post-registration");
        // Continue real quarters with fixed campaign policy through the 2034 election.
        for (let guard = 0; guard < 30; guard++) {
          st = await snap(); cq = st.q; report._q = cq;
          if (st.q >= 31) break;
          if (!st.camp && st.q > 24) { /* campaign gone early */ }
          if (st.camp && st.camp.out === "primary" && !report.primary) report.primary = { q: st.q, out: "primary", nomParty: st.camp.nomMe, campId: st.camp.id };
          await campaignActions();
          if (!(await advance())) break;
        }
        await captureElection(); await overlays();
        const final = await snap(); cq = final.q; report._q = cq;
        await page.screenshot({ path: path.join(SHOTS, "05-outcome.png"), animations: "disabled" });
        const en2034 = report.elections.filter(e => e.yr === 2034);
        const playerElections = en2034.filter(e => e.mine);
        const primaryWon = final.camp ? final.camp.nomMe : (report.primary ? false : null);
        const termEndedText = /Your current office was also on the ballot in this election, so your term ends and you leave office\./;
        const keepOfficeText = /You keep your current office\./;
        const contradictions = playerElections.filter(e => (final.off < 0 && keepOfficeText.test(e.cons || "")) || (e.uiText && final.off < 0 && keepOfficeText.test(e.uiText))).length;
        report.outcome = {
          q: final.q, offBefore: beforeFile.off, offAfter: final.off, officeAfter: final.office, runAfter: final.run, campAfter: final.camp,
          primary: report.primary, primaryNomineePlayer: primaryWon, elections: en2034,
          higherOfficeWin: final.off === 3, naturalLoss: final.off !== 3, registeredAtFiling: report.registration.checks.registered,
          electionCount: en2034.length, wonCount: en2034.filter(e => e.playerWon).length, lostCount: en2034.filter(e => !e.playerWon).length,
          outcomeDomain: final.off === 3 ? "higher-office-win" : (final.off === -1 ? "left-office-loss" : "other:" + final.off),
          consequence: {
            playerElections: playerElections.length,
            termEndedExplicit: playerElections.filter(e => termEndedText.test(e.cons || "")).length,
            uiTextObserved: playerElections.filter(e => !!e.uiText).length,
            uiTermEndedExplicit: playerElections.filter(e => termEndedText.test(e.uiText || "")).length,
            contradictions
          }
        };
        if (en2034.length === 0) fail("outcome", "no 2034 election night captured");
        if (final.off !== 3 && final.off !== -1) fail("outcome", "unexpected office after 2034 election: " + final.off);
        for (const e of playerElections) {
          if (!e.uiText) fail("outcome consequence", "missing rendered election-night result text");
          if (final.off < 0 && keepOfficeText.test(e.cons || "")) fail("outcome consequence", "state text says keep office but off=" + final.off);
          if (final.off < 0 && e.uiText && keepOfficeText.test(e.uiText)) fail("outcome consequence", "rendered UI says keep office but off=" + final.off);
          if (final.off < 0 && !termEndedText.test(e.cons || "")) fail("outcome consequence", "state text lacks simultaneous term-expiration statement");
          if (final.off < 0 && e.uiText && !termEndedText.test(e.uiText)) fail("outcome consequence", "rendered UI lacks simultaneous term-expiration statement");
        }
        report.saveLoadPostOutcome = await saveLoad("post-outcome");
        report.status = report.failures.length ? "completed-with-failures" : "completed";
      }
    }
  } catch (e) {
    fail("fatal", String(e.message || e).slice(0, 300));
    report.status = "failed";
  }
  report.finishedAt = new Date().toISOString(); report.browserMs = Date.now() - t0;
  save();
  console.log(JSON.stringify({ case: CASE.id, status: report.status, q: cq, actions: report.actions.length, failures: report.failures.length, pageErrors: report.pageErrors.length, consoleErrors: report.consoleErrors.length, registration: report.registration && report.registration.checks, noSeatControl: report.noSeatControl && { noSeat: report.noSeatControl.detail && report.noSeatControl.detail.availSS, declare: report.noSeatControl.declarePresent }, outcome: report.outcome && { off: report.outcome.offAfter, office: report.outcome.officeAfter, domain: report.outcome.outcomeDomain }, saveLoad: report.saveLoad.map(s => ({ label: s.label, exact: s.sameText && s.sameFields && s.sameRegistration, q: s.q, loadedQ: s.loadedQ, adv: s.advancedQ })) }, null, 2));
  await browser.close();
})().catch(e => { report.status = "failed"; report.failures.push({ label: "fatal-outer", why: String(e.message || e).slice(0, 300) }); report.browserMs = Date.now() - t0; try { save(); } catch (_) { } console.error("FATAL", e.message); process.exit(1); });
