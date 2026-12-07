"use strict";
// Focused simulation and career verification on one exact checkout (issue #65). Every case has fixed seeds and prints one JSON report; exit code 1 when any case fails.
//   node tools/sim-verify.js [--only=stale,discharge,credit,seats,filing,exec,loss,dom] [--quick]
// Cases: stale (real IndexedDB stale-load race in Chromium), discharge (state-bill discharge and enactment), credit (one credit per distinct bill),
//        seats (chamber and seat after every election, invariants swept each quarter), filing (statewide filing and polls), exec (executive signature),
//        loss (losing office), dom (the visible Office/Elections numbers against live state after each transition, in the real page).
const path = require("path"), fs = require("fs");
const { newGame } = require("../tests/harness.js");
const D = require("./qa/diag"), { Bot } = require("./qa/play/bot"), { STRATEGIES } = require("./qa/play/strategies");
const arg = k => (process.argv.find(a => a.startsWith("--" + k + "=")) || "").split("=")[1];
const only = (arg("only") || "stale,discharge,credit,seats,filing,exec,loss,dom").split(","), quick = process.argv.includes("--quick");
const out = { sha: (() => { try { return require("child_process").execSync("git rev-parse HEAD", { cwd: path.resolve(__dirname, "..") }).toString().trim() } catch (e) { return "unknown" } })(), cases: {} };
const rec = (name, ok, detail) => { out.cases[name] = out.cases[name] || { ok: true, checks: [] }; out.cases[name].checks.push({ ok, ...detail }); if (!ok) out.cases[name].ok = false; };
const STEP = "tick(1);G.inbox=[];if(G.en)G.en.seen=1";
const sweep = (g, q, only) => D.sweep(g, { cfg: { test: 1 }, q, only });

// ---------------------------------------------------------------------------------------------------------------- discharge and enactment
function discharge() {
  // (1) the player's own bill with a majority behind it is called up by an explicit petition (G.act d<id>) and reaches the floor; the leader is remembered as slighted
  { const g = newGame("OH", "D", 8); g.run("render=function(){}");
    const r = JSON.parse(g.run(`(()=>{const me={id:0,p:G.me.p},b=fileBill(mkB("Petition Test Act",[{t:"sp",k:"inf",d:80}],me,h0(),G.bid++),"SH");b.st="calendar";b.cal=2;const L=who(G.ld.SH.lead),v=V;V=(m,x)=>m&&m.id===L.id?-1:1; /* the leader opposes, everyone else supports: only a petition can bring it up */
      discharge(b.id);procTick();V=v;return JSON.stringify({id:b.id,disch:!!b.disch,st:b.st,ev:b.hist.map(h=>h.ev)})})()`));
    rec("discharge", r.disch && (r.ev.includes("passage") || r.st !== "calendar"), { case: "player's petition on a majority bill (OH D seed 8, SH)", ...r }); }
  // (1b) control: the same bill and the same hostile leader WITHOUT a petition is not called up
  { const g = newGame("OH", "D", 8); g.run("render=function(){}");
    const r = JSON.parse(g.run(`(()=>{const me={id:0,p:G.me.p},b=fileBill(mkB("Petition Test Act",[{t:"sp",k:"inf",d:80}],me,h0(),G.bid++),"SH");b.st="calendar";b.cal=2;const L=who(G.ld.SH.lead),v=V;V=(m,x)=>m&&m.id===L.id?-1:1;
      procTick();V=v;return JSON.stringify({id:b.id,disch:!!b.disch,st:b.st,ev:b.hist.map(h=>h.ev)})})()`));
    rec("discharge", !r.disch && !r.ev.includes("passage"), { case: "control without a petition (OH D seed 8): hostile leader leaves it on the calendar", ...r }); }
  // (2) an NPC sponsor's House bill collects signatures over quarters and is called up (Rule XV model), the Senate has no petition
  { const g = newGame("OH", "D", 8); g.run("render=function(){}");
    const r = JSON.parse(g.run(`(()=>{const m=members("USH").find(x=>!x.P);let id=G.bid++;while(hs(id,71)>=.4)id=G.bid++;const b=fileBill(mkB("House Petition Act",[{t:"sp",k:"inf",d:120}],m,h0(),id),"USH");b.st="calendar";b.cal=3;
      const v=V;V=()=>1;for(let i=0;i<4;i++)dischargeStep();V=v;return JSON.stringify({sig:b.dp&&b.dp.s.length,need:b.dp&&b.dp.need,disch:!!b.disch})})()`));
    rec("discharge", !!r.disch && r.sig >= r.need, { case: "NPC House petition reaches a majority (OH D seed 8, USH)", ...r }); }
  // (3) what a state chamber does with a bill nobody schedules, recorded as a measurement (not a pass/fail claim): idle player bill with 60%+ support, 10 quarters
  { const g = newGame("OH", "D", 8); g.run("render=function(){}");
    const r = JSON.parse(g.run(`(()=>{const me={id:0,p:G.me.p},b=fileBill(mkB("Idle Test Act",[{t:"sp",k:"inf",d:80}],me,h0(),G.bid++),"SH");b.st="calendar";b.cal=0;b.att=0;const v=V;V=()=>1;const L=who(G.ld.SH.lead);const rel=L.rel;L.rel=-30;
      const seen=[];for(let i=0;i<10;i++){procTick();seen.push(b.st+(b.idle?"*":""));if(b.st=="dead"||b.st=="law")break}V=v;L.rel=rel;return JSON.stringify({st:b.st,why:b.why||"",trail:seen})})()`));
    rec("discharge", true, { case: "MEASUREMENT: idle player bill, 100% support, hostile leader, state House (no automatic call-up outside the U.S. House)", ...r }); }
  // (4) enactment end to end: strategist careers, every enacted player bill passed both chambers (or its own chamber only for NE) and was signed once
  for (const [st, pt, sd] of [["VT", "D", 163], ["OH", "D", 7]]) {
    const S = STRATEGIES.strategist, bot = new Bot({ st, pt, sd, start: S.start, se: S.se || "comp" }, { label: "v", controlled: S.controlled }); if (S.setup) S.setup(bot);
    for (let i = 0; i < (quick ? 24 : 40) && !bot.crashed; i++) { try { S.quarter(bot, i) } catch (e) { } bot.tick() }
    const r = JSON.parse(bot.g.run(`JSON.stringify((()=>{const L=[...G.done,...G.arch].filter(b=>b.st=="law"&&b.sp.id==0&&!b.req),ids=new Set(L.map(b=>b.id));
      const bad=L.filter(b=>{const ev=(b.hist||[]).map(h=>h.ev);return ev.filter(e=>e=="law").length!=1||!ev.includes("passage")}).map(b=>b.id);return{laws:L.length,distinct:ids.size,credited:(G.me.acc||[]).length,badHistory:bad}})())`));
    rec("discharge", r.laws === r.distinct && r.badHistory.length === 0 && r.credited >= r.laws, { case: `strategist ${st} ${pt} seed ${sd}: each enacted bill has one passage and one signing`, ...r }); }
}

// ---------------------------------------------------------------------------------------------------------------- one credit per distinct bill
function credit() {
  for (const [s, st, pt, sd] of [["strategist", "VT", "D", 163], ["strategist", "OH", "D", 7], ["legislator", "TX", "R", 12], ["legislator", "CA", "D", 13]]) {
    const S = STRATEGIES[s], bot = new Bot({ st, pt, sd, start: S.start, se: S.se || "comp" }, { label: "v", controlled: S.controlled }); if (S.setup) S.setup(bot);
    let near = 0; const Q = quick ? 24 : 40;
    for (let i = 0; i < Q && !bot.crashed; i++) { try { S.quarter(bot, i) } catch (e) { } bot.tick();
      near += +bot.g.run(`(()=>{const L=G.bills.filter(b=>LIVE_ST.includes(b.st));let n=0;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(L[i].ch==L[j].ch&&provNear((L[i].ver&&L[i].ver[L[i].ch])||L[i].p,(L[j].ver&&L[j].ver[L[j].ch])||L[j].p))n++;return n})()`); }
    const f = sweep(bot.g, bot.q, ["leg.credit", "leg.duplicate-bills", "auth.laws"]);
    rec("credit", near === 0 && f.length === 0, { case: `${s} ${st} ${pt} seed ${sd}, ${Q} quarters`, nearTwinPairsLive: near, findings: f.map(x => x.check + ": " + String(x.actual).slice(0, 120)) }); }
}

// ---------------------------------------------------------------------------------------------------------------- chamber and seat after every election
function seats() {
  const SEEDS = [["OH", "D", 201], ["TX", "R", 202], ["CA", "D", 205], ["FL", "R", 206], ["PA", "R", 204]], CH = ["pos.pool", "pos.unique", "pos.player-seat", "pos.eligible", "elec.chambers", "elec.leaders", "elec.night", "elec.night-seats", "disp.seats", "disp.header"];
  for (const [st, pt, sd] of SEEDS) {
    const S = STRATEGIES.climber, bot = new Bot({ st, pt, sd, start: S.start, se: S.se || "comp" }, { label: "v", controlled: false }), found = []; let changes = 0, last = null;
    const Q = quick ? 24 : 60;
    for (let i = 0; i < Q && !bot.crashed; i++) { try { S.quarter(bot, i); if (i % 4 === 1 && bot.state().camp) bot.climb() } catch (e) { } bot.tick();
      const o = bot.g.run("G.off+'|'+(pch()||'')+'|'+(members(pch()||'SH').some(m=>m.P)?1:0)"); if (o !== last) { changes++; last = o }
      // the player's chamber seat exists exactly when the office is a seat, and the office name matches the chamber
      const [off, ch, seated] = o.split("|"); if (["0", "3", "4", "5"].includes(off) && seated !== "1") found.push(`q${bot.q}: office ${off} but no player in ${ch}`);
      if (!["0", "3", "4", "5"].includes(off) && ch && bot.g.run("CHALL.some(c=>members(c).some(m=>m.P))")) found.push(`q${bot.q}: player still seated with office ${off}`);
      if (i % 2 === 1) for (const f of sweep(bot.g, bot.q, CH)) found.push(`q${bot.q} ${f.check}: ${String(f.actual).slice(0, 120)}`); }
    rec("seats", found.length === 0, { case: `climber (switches races) ${st} ${pt} seed ${sd}, ${Q} quarters`, officeChanges: changes, offices: bot.m.office.map(x => x.name).join(">"), findings: found.slice(0, 6) }); }
}

// ---------------------------------------------------------------------------------------------------------------- statewide filing expectations versus polls
function filing() {
  for (const [st, pt, sd, k] of [["OH", "D", 9, "gov"], ["GA", "R", 19, "gov"], ["NY", "D", 7, "pres"], ["TX", "R", 12, "uss"]]) {
    const g = newGame(st, pt, sd); g.run("render=function(){}"); g.run("G.yrs=12;G.me.hi=2;G.me.nid=60;G.cash=900");
    const r = JSON.parse(g.run(`(()=>{const out={k:${JSON.stringify(k)},issues:[]};for(let i=0;i<48;i++){tick(1);G.inbox=[];if(G.en)G.en.seen=1;const nx=NEXTY();const a=avail(out.k,nx);if(a.ok&&filingOpen()&&!eligP(out.k)){G.cash=Math.max(G.cash,900);try{out.viab=viab(out.k).lbl}catch(e){}try{setRun(out.k)}catch(e){}}if(G.camp&&G.camp.k==out.k)break}
      const C=G.camp;if(!C||C.k!=out.k){out.camp=null;return JSON.stringify(out)}out.camp=1;
      for(let i=0;i<8&&C.ph!="gen"&&!C.dead;i++){tick(1);G.inbox=[];if(G.en)G.en.seen=1}
      for(const p of["D","R"]){const L=C.hop[p]||[];if(!L.length&&!C.nom[p])out.issues.push("no "+p+" candidate on a statewide ballot");for(const c of L)if(!c.P&&!eligible(c,C.k))out.issues.push(p+" hopeful "+c.nm+" is not eligible")}
      if(C.nom.D&&C.nom.R){const o=C.k=="pres"?{st:G.home,dl:G.S[G.home].lean}:{},s=pollOf(C,o),r=shareOf(C,{...o,poll:1});/* same jurisdiction on both sides */if(Math.abs(s.sh-100*r.V.D)>12)out.issues.push("poll "+s.sh.toFixed(1)+" vs model "+(100*r.V.D).toFixed(1));out.poll=+s.sh.toFixed(1);out.margin=s.moe||s.margin||null}
      out.q=G.n.q;return JSON.stringify(out)})()`));
    rec("filing", r.camp === null ? true : r.issues.length === 0, { case: `${k} ${st} ${pt} seed ${sd}`, ...r, note: r.camp === null ? "the player did not reach a legal statewide filing window in 48 quarters (reported, not a failure)" : undefined }); }
}

// ---------------------------------------------------------------------------------------------------------------- executive signature
function exec() { for (const want of [1, 0]) execOne(want) }
function execOne(want) {
  const g = newGame("OH", "D", 7); g.run("render=function(){}");
  for (let i = 0; i < 6; i++) g.run(STEP);
  g.run("{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,'defeated');G.off=1;G.me.P=1}");
  let signed = null;
  for (let i = 0; i < 40 && !signed; i++) { g.run(STEP);
    const it = g.run("(()=>{const x=G.bills.find(b=>b.st=='exec'&&b.lvl==exLv()&&b.wait&&G.act['x'+b.id]===undefined);return x?{bill:x.id,t:x.t,sponsor:x.sp.id,req:!!x.req}:null})()");
    if (it) { const pick = want; g.run(`setAct('x${it.bill}',${pick})`); signed = { ...it, picked: pick ? "sign" : "veto", q: g.run("G.n.q") }; } }
  if (!signed) { rec("exec", false, { case: "governor OH D seed 7, 40 quarters", note: "no bill reached the governor's desk; fixture too weak" }); return; }
  g.run(STEP);
  const st = g.run(`(()=>{const b=[...G.bills,...G.done].find(x=>x.id==${signed.bill});return b?{st:b.st,law:(b.hist||[]).filter(h=>h.ev=="law").length,veto:(b.hist||[]).filter(h=>h.ev=="veto").length}:null})()`);
  const f = sweep(g, g.run("G.n.q"), ["auth.exec", "auth.bill-level", "auth.laws", "leg.credit", "ref.inbox"]);
  rec("exec", !!st && st.law <= 1 && (signed.picked === "sign" ? st.law === 1 && st.st === "law" : st.law === 0 && st.veto === 1) && f.length === 0, { case: "governor OH D seed 7: the player (controlled governor scenario) answers the sign/veto item", signed, state: st, findings: f.map(x => x.check + ": " + String(x.actual).slice(0, 100)) });
}

// ---------------------------------------------------------------------------------------------------------------- losing office
function loss() {
  for (const [st, pt, sd] of [["OH", "R", 2], ["TX", "D", 1]]) {
    const g = newGame(st, pt, sd); g.run("render=function(){}"); let q0 = null;
    for (let i = 0; i < 14 && q0 == null; i++) { g.run(STEP); if (g.run("G.off") < 0) q0 = g.run("G.n.q"); }
    if (q0 == null) { rec("loss", true, { case: `${st} ${pt} seed ${sd}`, note: "did not lose office in 14 quarters (reported)" }); continue; }
    const r = JSON.parse(g.run(`JSON.stringify({off:G.off,title:OFFN(),seated:CHALL.some(c=>members(c).some(m=>m.P)),run:G.run,camp:!!(G.camp&&!G.camp.dead),openAsks:G.inbox.filter(i=>i.st=="open"&&i.k=="sign").length,
      liveBills:G.bills.filter(b=>b.sp.id==0&&!b.req&&b.st!="dead"&&b.st!="law").length,bud:Math.round(G.bud||0),stf:G.stf||0,former:!!(G.me.out||G.me.held||G.me.lost)})`));
    for (let i = 0; i < 8; i++) g.run(STEP);
    const f = sweep(g, g.run("G.n.q"), ["pos.pool", "pos.player-seat", "pos.unique", "elec.chambers", "disp.header", "auth.exec", "int.player"]);
    rec("loss", r.off < 0 && !r.seated && r.liveBills === 0 && r.bud === 0 && r.stf === 0 && f.length === 0, { case: `${st} ${pt} seed ${sd}, office lost at quarter ${q0} (idle player)`, ...r, findingsEightQuartersLater: f.map(x => x.check + ": " + String(x.actual).slice(0, 100)) }); }
}

// ---------------------------------------------------------------------------------------------------------------- real browser: stale load and visible numbers
async function browser(wantStale, wantDom) {
  const { chromium } = require("playwright"), url = "file://" + path.resolve(__dirname, "..", "index.html") + (wantStale ? "?storage=idb" : "");
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), errors = [];
  p.on("pageerror", e => errors.push(String(e.message).slice(0, 160)));
  await p.goto(url); await p.waitForTimeout(500);
  await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 42, se: "safe", nm: "Dana Whitfield", ix: -45, bg: "owner" }); MNU = 0; for (let i = 0; i < 6; i++) tick(1); if (G.en) G.en.seen = 1; try { enClose() } catch (e) { } tab = "Office"; render(); });
  if (wantStale) {
    const ready = await p.evaluate(async () => { for (let i = 0; i < 50 && !SB.ready; i++) await new Promise(r => setTimeout(r, 100)); return !!SB.ready });
    if (!ready) rec("stale", false, { case: "storage not ready", ready });
    else {
      const r = await p.evaluate(async () => {
        const res = {}; res.q0 = G.n.q; res.w1 = await saveBrowserWrite("A", 1);                              // slot A holds quarter q0
        for (let i = 0; i < 3; i++) { tick(1); if (G.en) G.en.seen = 1; try { enClose() } catch (e) { } }       // the career moves on three quarters
        res.q1 = G.n.q; const pend = saveBrowserWrite("A", 1);                                                  // a newer save is now being serialized
        res.pendingFlag = SB.pending; const before = saveText(); res.loadWhilePending = await saveBrowserLoad("A"); res.unchanged = saveText() === before; res.err = SB.errors.A || "";
        res.w2 = await pend; res.pendingAfter = SB.pending;
        res.loadAfter = await saveBrowserLoad("A"); res.qAfterLoad = G.n.q; return res;
      });
      rec("stale", r.w1 === true && r.pendingFlag > 0 && r.loadWhilePending === false && r.unchanged && /pending/i.test(r.err) && r.w2 === true && r.loadAfter === true && r.qAfterLoad === r.q1,
        { case: "real IndexedDB in Chromium (OH D seed 42): a load issued while a newer save is serializing is refused and changes nothing; after the write completes the load returns the NEWER quarter", ...r });
      // after a page reload the slot still holds the newer quarter, not the older one
      await p.reload(); await p.waitForTimeout(600);
      const r2 = await p.evaluate(async () => { for (let i = 0; i < 50 && !SB.ready; i++) await new Promise(r => setTimeout(r, 100)); const ok = await saveBrowserLoad("A"); return { ok, q: G && G.n ? G.n.q : null } });
      rec("stale", r2.ok === true && r2.q === r.q1, { case: "after reload the autosave slot holds the newer quarter", ...r2, expected: r.q1 });
    }
  }
  if (wantDom) {
    const dump = () => p.evaluate(() => {
      const val = k => { const e = document.querySelector(`.dossier-metric[data-metric="${k}"] .dossier-value`); return e ? e.textContent.trim() : null };
      const sub = (document.querySelector(".dossier-person .sub") || {}).textContent || "";
      return { vis: { appr: val("appr"), nid: val("nid"), slots: val("slots"), bud: val("bud"), staff: val("staff"), funds: val("funds"), sub: sub.trim() },
        live: { rating: (pwJob() ? appr() : Math.round(pwNid())) + "%", job: !!pwJob(), slots: G.cap + " / " + slotMax(), bud: "$" + Math.round(G.bud || 0) + "k", staff: String(G.stf || 0), funds: "$" + Math.round(G.cash) + "k", off: OFF(), office: G.off >= 0, home: sn(G.home) },
        elections: (() => { const t = document.body.innerText; return { hasCycle: /ELECTION CYCLE/i.test(t), poll: (t.match(/Polling estimate\s*\n?\s*([\d.]+)%/) || [])[1] || null } })() };
    });
    const cmp = async (label, expectElections) => {
      await p.evaluate(() => { render(); }); const d = await dump(), bad = [];
      const v = d.vis, l = d.live; const rating = l.job ? v.appr : v.nid;
      if (rating !== l.rating) bad.push(`rating ${rating} vs ${l.rating}`); if (v.slots !== l.slots) bad.push(`slots ${v.slots} vs ${l.slots}`); if (l.office ? v.bud !== l.bud : v.bud !== null) bad.push(`budget ${v.bud} vs ${l.office ? l.bud : "hidden (no office)"}`);
      if (l.office ? v.staff !== l.staff : v.staff !== null) bad.push(`staff ${v.staff} vs ${l.office ? l.staff : "hidden (no office)"}`); if (v.funds !== l.funds) bad.push(`funds ${v.funds} vs ${l.funds}`);
      if (!v.sub.includes(l.off) || !v.sub.includes(l.home)) bad.push(`subtitle "${v.sub}" vs ${l.off} · ${l.home}`);
      let polls = null;
      if (expectElections) { await p.evaluate(() => { tab = "Elections"; render(); }); const e = (await dump()).elections; polls = e;
        const live = await p.evaluate(() => (G.camp && !G.camp.dead && G.camp.ph != null && typeof pollOf == "function") ? +pollOf(G.camp, G.camp.k == "pres" ? { st: G.home, dl: G.S[G.home].lean } : {}).sh.toFixed(1) : null);
        if (e.poll != null && live != null && Math.abs(+e.poll - live) > 0.051) bad.push(`Elections poll ${e.poll} vs live ${live}`);
        await p.evaluate(() => { tab = "Office"; render(); }); }
      rec("dom", bad.length === 0, { case: label, visible: v, mismatches: bad, elections: polls });
    };
    await p.evaluate(() => { tab = "Office"; render(); });
    await cmp("after 6 quarters in office (OH D seed 42)");
    await p.evaluate(() => { for (let i = 0; i < 2; i++) { tick(1); if (G.en) G.en.seen = 1; try { enClose() } catch (e) { } } render(); });
    await cmp("two quarters later, with the campaign open", true);
    await p.evaluate(() => { G.cash = 500; G.yrs = 12; G.me.hi = 2; G.me.nid = 60; render(); });
    await cmp("campaign funds and recognition changed by play", true);
    // advance through an election night, whatever happens, and compare again
    await p.evaluate(() => { for (let i = 0; i < 6; i++) { tick(1); G.inbox = []; if (G.en) { G.en.seen = 1; try { enClose() } catch (e) { } } } render(); });
    await cmp("after the election cycle (office: " + await p.evaluate(() => OFF()) + ")", true);
    // lose office in the page: a seed that loses within 14 quarters
    const lost = await p.evaluate(() => { for (const [st, pt, sd] of [["OH", "R", 2], ["TX", "D", 1], ["NY", "R", 1]]) { newGame({ st, pt, sd, se: "comp", nm: "Alex Reed", ix: 0, bg: "owner" }); MNU = 0; for (let i = 0; i < 14 && G.off >= 0; i++) { tick(1); G.inbox = []; if (G.en) { G.en.seen = 1; try { enClose() } catch (e) { } } } if (G.off < 0) { tab = "Office"; render(); return [st, pt, sd, G.n.q] } } return null });
    if (lost) await cmp(`after losing office (${lost.join(" ")})`, true); else rec("dom", true, { case: "losing office", note: "no loss within 14 quarters on the three seeds (reported)" });
  }
  rec(wantDom ? "dom" : "stale", errors.length === 0, { case: "no page errors", errors });
  await b.close();
}

(async () => {
  const run = { discharge, credit, seats, filing, exec, loss };
  for (const k of only) if (run[k]) { const t = Date.now(); try { run[k](); } catch (e) { rec(k, false, { case: "crashed", error: String(e.stack || e).slice(0, 400) }); } out.cases[k] = out.cases[k] || {}; out.cases[k].seconds = Math.round((Date.now() - t) / 1000); }
  if (only.includes("stale") || only.includes("dom")) { try { await browser(only.includes("stale"), only.includes("dom")); } catch (e) { rec("browser", false, { case: "crashed", error: String(e.stack || e).slice(0, 400) }); } }
  const bad = Object.entries(out.cases).filter(([, v]) => v.ok === false).map(([k]) => k);
  console.log(JSON.stringify({ ...out, failed: bad }, null, 1)); process.exit(bad.length ? 1 : 0);
})();
