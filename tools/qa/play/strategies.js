"use strict";
// Scripted player strategies. Each has a stable id, a description, whether it is CONTROLLED (touches state to reach a rare situation), and a quarter() routine.
// Natural strategies only use the interface's own functions from the starting conditions the new-game screen offers.
const hash = (...a) => { let h = 2166136261; for (const c of a.join("|")) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

const BILLS = [
  ["Schools Investment Act", "Spend $120 million on schools."], ["Sales Tax Relief Act", "Cut sales tax by 0.3 points."], ["Living Wage Act", "Increase the minimum wage by $1."],
  ["Income Tax Cut Act", "Cut income tax by 0.5 points."], ["Roads and Transit Act", "Spend $80 million on roads. Raise sales tax by 0.1 points."], ["Health Access Act", "Spend $90 million on health care."],
  ["Corporate Tax Act", "Raise corporate tax by 1 point."], ["Housing Supply Act", "Loosen business regulation by 1 point. Spend $40 million on housing."],
];
const pickOpt = (item, pref) => { const ok = item.opts.filter(o => !(item.lk || []).includes(o)); for (const p of pref) if (ok.includes(p)) return p; return ok[0] || null; };
const AFFIRM = ["yes", "y", "go", "accept", "mend", "reach", "call", "ok", "swap"], CAUTIOUS = ["no", "ok", "n", "quiet", "auto", "defend", "ign"];
const SXPRI = ["speak", "pet", "coal", "press", "walk", "vol", "cap", "pledge", "story", "plan", "disc", "expl", "g1", "g2", "ed", "door", "meet", "fund", "party", "adv", "paper", "proj", "inc", "end", "hit", "pos"];
const storyPick = pref => it => { for (const p of pref) if (it.opts.includes(p)) return p; return it.opts.find(o => o !== "ign") || it.opts[0]; };

const { NEXT } = require("../lab/funnel");


/** One quarter of a ladder strategy: the strategist's work in the chamber, a campaign when one is running, and a climb to the next rung of `route` ({office level: [rungs in order]}). */
function ladderQuarter(b, route, o = {}) {
  const I = require("../lab/intel").of(b); I.observe(b); I.decide();
  const s = b.state();
  // an automatic re-election campaign (G.camp.k == the seat) does not stop the player from declaring for another rung; a campaign already aimed at a higher rung does
  const higher = s.camp && !(s.camp === "seat" && s.off >= 0), canClimb = !higher && !(s.off < 0 && s.camp);
  // Ballot access comes first: candidate signatures expire with the election under the lifecycle rule, so finish
  // qualifying before spending the quarter's slots on the old seat's campaign. Once qualified, declare at once.
  const rungs = route[s.off] || (s.off < 0 ? ["seat"] : []);
  const cand = canClimb ? rungs.find(k => b.call("ladder cand", "(()=>{const k=__qaData,a=avail(k,NEXTY());return a.ok&&!eligP(k)&&filingOpen()&&viab(k).s>=.4})()", k)) : null;
  // In the final open filing quarter (Q1 of the election year), ballot access comes before optional campaign work so
  // fresh signatures can finish in time; in other quarters the usual campaign work keeps its slots.
  if (cand && s.q % 4 === 0) {
    b.call("prep1", "(()=>{const K=__qaData;let l=legal(K);if(l.ok||G.cap<1)return;const r=balRoute(K),b=r&&r.b||{};if(b.fee&&G.cash<b.fee&&(!b.sig||(r.have||0)>=b.sig*0.8||G.cash>=b.fee*0.5))fund();else if(b.sig&&!r.ok)balDrive(K);else if(b.fee&&G.cash<b.fee)fund()})()", cand);
    if (b.call("prep1-ready", "legal(__qaData).ok", cand)) { const r = b.climb([cand]); if (r && r.ok) { b.m.declared = b.m.declared || []; b.m.declared.push({ q: s.q, k: cand }); return; } }
  }
  // A statewide challenger needs a presence outside the home district. Use
  // the same schedule slots and district visits available to a human player.
  if (s.camp === "uss" && o.campaign !== false) {
    b.call("statewide field work", `(()=>{
      const C=inC(); if(!C||G.cap<1)return;
      const team=cs(C,G.me);
      if(typeof volunteerDrive==="function" && (team.contacts||0)<4 && G.cap>1)volunteerDrive();
      const area=["u","s","r"].sort((a,b)=>team.pr[a]-team.pr[b])[0];
      if(G.cap>0 && team.pr[area]<1)appear(area);
      if(C.ph==="gen" && G.cap>1){
        const next=["u","s","r"].sort((a,b)=>team.pr[a]-team.pr[b])[0];
        if(team.pr[next]<1)appear(next);
      }
      const ally=endTargets().filter(t=>who(t.id)&&endYes(who(t.id))).sort((a,b)=>b.v-a.v)[0];
      if(ally && G.cap>0 && team.end<3)askEnd(ally.id);
      if(G.cap>1 && !C.debated && team.prep<2)prepDebate();
    })()`);
  }
  if (s.camp && o.campaign !== false) I.campaign(2); if (o.campaign !== false) I.finance();
  if (s.off >= 0 && s.off !== 2) { if (!I.file({ maxLive: 2 })) I.network(); I.work(2); }
  if (s.camp === "uss" && o.campaign !== false) {
    b.call("statewide closing purchases", `(()=>{
      const C=inC(); if(!C||C.yr!==Y0())return;
      const team=cs(C,G.me);
      const floor=G.n.q%4===2?0:adAmt(C,0,"nat");
      if(G.cap>0 && G.cash<floor+adAmt(C,1,"nat"))fund();
      for(const tier of [2,1,0]){
        const cost=adAmt(C,tier,"nat");
        if(cost>0 && G.cash>=floor+cost){
          if(team.gnd<40)fieldBuy(tier);else adBuy("rec",tier,"nat");
        }
      }
    })()`);
  }
  if (!cand) return;
  const p2 = b.prepare(cand) || {}; if (!p2.ready) return;
  const r = b.climb([cand]); if (r && r.ok) { b.m.declared = b.m.declared || []; b.m.declared.push({ q: b.state().q, k: cand }); }
}

const STRATEGIES = {
  idle: { label: "Idle: only advances time (baseline for world stability and the cost of doing nothing)", controlled: false, start: "office",
    quarter(b) { } },
  legislator: { label: "Legislator: works the State House — files varied bills, answers every decision, raises money, seeks re-election", controlled: false, start: "office",
    quarter(b, i) {
      b.answerInbox(it => pickOpt(it, AFFIRM)); b.answerStories(storyPick(SXPRI));
      const s = b.state(); if (s.off >= 0 && i % 2 === 0) { const [t, x] = BILLS[(i / 2 + b.cfg.sd) % BILLS.length | 0]; b.file(x, t); }
      if (s.cap > 0 && s.off >= 0) b.act("fund", "(()=>{try{fund()}catch(e){throw e}})()");
    } },
  climber: { label: "Climber: checks the filing window each quarter and runs for the most competitive reachable office", controlled: false, start: "office",
    quarter(b, i) {
      b.answerInbox(it => pickOpt(it, AFFIRM)); b.answerStories(storyPick(SXPRI));
      const s = b.state();
      if (s.cap > 0) b.act("fund", "fund()");
      // Explore another office during an automatic re-election campaign, before the nomination locks the race.
      if (!s.camp || s.camp === "seat" && s.off >= 0 && s.ph !== "gen") {
        const k = b.call("open higher races", `filingOpen() ? __qaData
          .filter(k => avail(k,NEXTY()).ok && legal(k).ok)
          .sort((a,b) => viab(b).s - viab(a).s)[0] : null`, NEXT[s.off] || []);
        if (k) b.climb([k]);
      }
      if (s.off >= 0 && i % 3 === 0) { const [t, x] = BILLS[(i + b.cfg.sd) % BILLS.length]; b.file(x, t); }
      if (b.state().camp) b.call("campaign", `(()=>{for(const f of [()=>adBuy("rec",1),()=>fieldBuy(1),()=>outreach(),()=>prepDebate()])if(G.cap>=1)f()})()`);
    } },
  networker: { label: "Networker: the climber who also works relationships — asks supportive colleagues (and one from the other party) to co-sponsor, joins a colleague's bill, finds a mentor, meets the mentor each quarter (BL-100)", controlled: false, start: "office",
    quarter(b, i) {
      b.answerInbox(it => pickOpt(it, AFFIRM)); b.answerStories(storyPick(SXPRI));
      const s = b.state(); if (s.off >= 0 && i % 3 === 0) { const [t, x] = BILLS[(i + b.cfg.sd) % BILLS.length]; b.file(x, t); }
      if (s.off >= 0 && !process.env.QA_NO_RELATIONS) b.call("relationships", `(()=>{try{if(typeof wrCard!="function")return;
        const mine=G.bills.filter(x=>x.sp.id==0&&!x.req&&["committee","calendar"].includes(x.st)&&pch()==x.ch);
        for(const bl of mine){if((bl.cos||[]).length>=2)continue;const c=cosCands(bl).filter(x=>x.ok);const x=c.find(y=>y.x)||c[0];if(x&&G.cap>=1)cosAsk(bl.id,x.m.id)}
        if(!(G.me.al&&G.me.al.mt)){const c=mtCands()[0];if(c&&G.cap>=1)mtAsk(c.m.id)}else if(G.cap>=1)mtMeet();
        if(G.cap>=2&&typeof wrRound=="function"&&G.n.q%2==0)wrRound();
        if(G.cap>=2){const o=G.bills.find(x=>x.sp.id&&x.sp.id!=0&&!x.req&&["committee","calendar"].includes(x.st)&&pch()==x.ch&&!(x.cos||[]).includes(0)&&who(x.sp.id)&&who(x.sp.id).p==G.me.p);if(o&&(${i}%4==0))cosJoin(o.id)}
      }catch(e){throw e}})()`);
      if (s.cap > 0) b.act("fund", "(()=>{try{fund()}catch(e){throw e}})()");
      if (s.camp) b.call("campaign", `(()=>{for(const f of [()=>adBuy("rec",1),()=>fieldBuy(1),()=>outreach(),()=>prepDebate()])try{if(G.cap>=1)f()}catch(e){throw e}})()`);
      // climbs only when the game's own checklist says the rung is within reach, highest first (the plain climber never leaves its seat)
      if (i % 4 === 1 && s.off >= 0) b.call("climb", `(()=>{const nx=NEXTY();for(const k of ["pres","gov","uss","ush","ss"]){const a=avail(k,nx);if(a.ok&&!eligP(k)&&filingOpen()&&viab(k).s>=.6&&(!G.camp||G.camp.dead||G.camp.k=="seat"||G.camp.k!=k)){setRun(k);return k}}return null})()`);
    } },
  grassroots: { label: "Grassroots: starts as a private citizen, builds a base through the out-of-office arc, petitions, runs for the State House", controlled: false, start: "citizen", se: "comp",
    quarter(b, i) {
      b.answerInbox(it => pickOpt(it, AFFIRM)); b.answerStories(storyPick(SXPRI));
      const s = b.state();
      if (s.off < 0) {
        b.call("crew", `(()=>{try{const c=(G.me.crew&&G.me.crew.offer)||null;if(typeof crewHire=="function"&&c&&c.length)crewHire(0)}catch(e){throw e}})()`);
        if (!s.camp && s.q >= 8 && i % 2 === 0) b.call("declare", "(()=>{if(legal('seat').ok&&avail('seat',NEXTY()).ok&&filingOpen())setRun('seat')})()");
        if (s.camp) b.call("campaign", `(()=>{for(const f of [()=>adBuy("rec",1),()=>fieldBuy(1),()=>outreach(),()=>prepDebate()])try{if(G.cap>=1)f()}catch(e){throw e}})()`);
      } else { const [t, x] = BILLS[(i + b.cfg.sd) % BILLS.length]; if (i % 3 === 0) b.file(x, t); }
    } },
  organizer: { label: "Organizer: starts with a small volunteer network and delegates routine work to crew leaders", controlled: false, start: "organizer", se: "comp",
    quarter(b, i) { STRATEGIES.grassroots.quarter(b, i); } },
  cautious: { label: "Cautious: declines asks and trades, files one bill a year, never runs for higher office (tests whether passivity is punished or ignored)", controlled: false, start: "office",
    quarter(b, i) { b.answerInbox(it => pickOpt(it, CAUTIOUS)); b.answerStories(it => it.opts.includes("ign") ? "ign" : it.opts[0]); if (i % 4 === 0 && b.state().off >= 0) { const [t, x] = BILLS[(i / 4) % BILLS.length | 0]; b.file(x, t); } } },
  chaos: { label: "Chaos: random legal choices with a seeded stream (exercises odd combinations)", controlled: false, start: "office",
    quarter(b, i) {
      const r = (k) => hash(b.cfg.sd, i, k);
      b.answerInbox(it => { const ok = it.opts.filter(o => !(it.lk || []).includes(o)); return ok.length ? ok[Math.floor(r(it.id) * ok.length)] : null; });
      b.answerStories(it => it.opts[Math.floor(r(it.id + 7) * it.opts.length)]);
      const s = b.state(); if (r(1) < .5 && s.off >= 0) { const [t, x] = BILLS[Math.floor(r(2) * BILLS.length)]; b.file(x, t); }
      if (r(3) < .3 && !s.camp) b.climb(); if (r(4) < .4 && s.cap > 0) b.act("fund", "fund()");
    } },
  // ---- capable natural players: they negotiate with swing members, build ballot access and run for the next rung. No state is edited.
  statesman: { label: "Statesman: experienced (age 45) in a competitive seat; campaigns when an election is near, meets swing members and chairs, trades and compromises to pass bills, builds ballot access and runs when the game itself rates the run 'Competitive'", controlled: false, start: "office", se: "comp", age: 45,
    quarter(b, i) {
      b.answerInbox(it => pickOpt(it, AFFIRM)); b.answerStories(storyPick(SXPRI));
      const s = b.state(), CAMPAIGN = `(()=>{let n=0;for(const f of [()=>prepDebate(),()=>typeof volunteerDrive=="function"&&volunteerDrive(),()=>outreach(),()=>typeof localPress=="function"&&localPress(),()=>fund(),()=>adBuy("rec",1),()=>fieldBuy(1)]){if(G.cap<1||n>=3)break;const c=G.cap;f();if(G.cap<c)n++}})()`;
      // The older root game has no volunteer drive or press round. Only a move that used a slot counts: until 2026-12-30 a refused ad (too little money) counted too, so this strategy hardly campaigned.
      // 1. an election this year comes first: money, name recognition, field work, debate preparation
      if (s.camp && s.ph !== "prim" || s.camp && s.q % 4 >= 2) b.call("campaign", CAMPAIGN);
      // 2. legislate: keep two bills alive and work the gatekeepers and swing members
      if (s.off >= 0 && s.off !== 2) {
        const live = b.call("live", "G.bills.filter(x=>x.sp.id==0&&!x.req&&x.st!='dead'&&x.st!='law').length") || 0;
        // The chamber comes from the office the player holds (introOpts), never from the text. A "Federal." prefix is
        // not a parsed provision, so the draft desk correctly rejected it and this strategy filed nothing for 16 tries.
        if (live < 2 && i % 2 === 0) { const [t, x] = BILLS[(i / 2 + b.cfg.sd) % BILLS.length | 0]; b.file(x, t); }
        b.negotiate(2);
      }
      // 3. higher office only when the game rates it Competitive or better and ballot access is in hand
      const NEXT = { "-1": ["seat"], 0: ["ss", "ush", "gov"], 3: ["uss", "ush", "gov"], 4: ["uss", "gov", "pres"], 5: ["pres"], 1: ["uss", "pres"] }[s.off] || [];
      if (!s.camp || s.camp === "seat" && s.off >= 0) for (const k of NEXT) {
        const ok = b.call("cand", `(()=>{const a=avail(__qaData.k,NEXTY());return a.ok&&!eligP(__qaData.k)&&filingOpen()&&viab(__qaData.k).s>=.65})()`, { k }); if (!ok) continue;
        const r = b.prepare(k) || {}; if (r.ready) b.climb([k]); break; }
      if (s.camp) b.call("campaign", CAMPAIGN);
      if (b.call("cap", "G.cap") > 0) b.act("fund", "fund()");
    } },
  strategist: { label: "Strategist: reads the chamber before filing (chair, committee, floor, other chamber, veto), files only what can move, then works the persuadable members, accepts real compromises, builds co-sponsors and witnesses, keeps a campaign reserve and climbs when the game's checklist says the rung is reachable", controlled: false, start: "office", se: "comp", age: 45,
    quarter(b, i) {
      const I = require("../lab/intel").of(b);
      I.observe(b); I.decide();
      const s = b.state();
      if (s.camp) I.campaign(2);
      I.finance();
      if (s.off >= 0 && s.off !== 2) { if (!I.file({ maxLive: 2 })) I.network(); I.work(2); }
      I.climb();
    } },
  "strategist-citizen": { label: "Citizen strategist: builds ballot access and a base from outside politics, wins the State House, then uses the strategist's chamber analysis and climbs", controlled: false, start: "citizen", se: "comp", age: 45,
    quarter(b, i) {
      const I = require("../lab/intel").of(b);
      I.observe(b); I.decide();
      const s = b.state();
      if (s.off < 0) {
        b.call("crew", `(()=>{try{const c=(G.me.crew&&G.me.crew.offer)||null;if(typeof crewHire=="function"&&c&&c.length)crewHire(0)}catch(e){throw e}})()`);
        if (!s.camp) I.climb(["seat"]);
        else I.campaign(2);
        if (!s.camp && !I.climb(["seat"])) I.network();
        I.finance(30);
      } else { I.finance(); I.file({ maxLive: 2 }); I.work(2); I.climb(); }
    } },
  // ---- ladder strategies (career-coverage audit): they exist to prove that each rung CAN be reached by natural play, which the other natural bots do not.
  // They differ from `strategist` only in the climb: they stand for the next rung of a fixed route even while the automatic re-election campaign is running
  // (the strategist's `if (s.camp) return` can never climb, an incumbent always has one), collect the petition signatures or fee the game asks for, and accept a
  // rung the game rates "Underdog" or better because only legal eligibility locks a rung (viability is information). No state is edited.
  ascender: { label: "Ascender: strategist's legislative work, then runs for State Senate, U.S. Senate and President in turn (ladder route A); collects petition signatures and pays fees through the game's own actions", controlled: false, start: "office", se: "comp", age: 45, route: { 0: ["ss"], 3: ["uss", "ush"], 4: ["uss"], 5: ["pres"], 1: ["pres", "uss"] },
    quarter(b, i) { ladderQuarter(b, STRATEGIES.ascender.route); } },
  "ascender-house": { label: "Ascender (route B): State House, U.S. House, U.S. Senate, President; skips the State Senate", controlled: false, start: "office", se: "comp", age: 45, route: { 0: ["ush"], 3: ["uss", "ush"], 4: ["uss"], 5: ["pres"], 1: ["pres", "uss"] },
    quarter(b, i) { ladderQuarter(b, STRATEGIES["ascender-house"].route); } },
  "ascender-gov": { label: "Ascender (route C): State House, State Senate, Governor, President", controlled: false, start: "office", se: "comp", age: 45, route: { 0: ["ss"], 3: ["gov", "uss"], 4: ["gov", "uss"], 5: ["pres"], 1: ["pres"] },
    quarter(b, i) { ladderQuarter(b, STRATEGIES["ascender-gov"].route); } },
  // the control for the audit: the same chamber work and ladder as `ascender`, but no campaign effort at all (no ads, field work, debate preparation or fundraising)
  coaster: { label: "Coaster (control): ascender's chamber work and route, but never spends a slot or a dollar on campaigning", controlled: false, start: "office", se: "comp", age: 45, route: { 0: ["ss"], 3: ["uss", "ush"], 4: ["uss"], 5: ["pres"], 1: ["pres", "uss"] },
    quarter(b, i) { ladderQuarter(b, STRATEGIES.coaster.route, { campaign: false }); } },
  planner: { label: "Adaptive planner: reads the game, picks a goal office, plans the missing prerequisites (GOAP) and chooses every action and decision by what-if trials on a rewound copy of the game; edits no state", controlled: false, start: "office", se: "comp", age: 45, heavy: true,
    quarter(b, i) { const { Planner } = require("../lab/planner"); (b.__pl = b.__pl || new Planner(b)).quarter(i); } },
  "planner-citizen": { label: "Adaptive planner from a private-citizen start: builds name recognition and a base, petitions, runs for the State House, then climbs; edits no state", controlled: false, start: "citizen", se: "comp", heavy: true,
    quarter(b, i) { const { Planner } = require("../lab/planner"); (b.__pl = b.__pl || new Planner(b)).quarter(i); } },
  "planner-organizer": { label: "Adaptive planner from an organizer start (small volunteer network, crew leaders), then climbs; edits no state", controlled: false, start: "organizer", se: "comp", heavy: true,
    quarter(b, i) { const { Planner } = require("../lab/planner"); (b.__pl = b.__pl || new Planner(b)).quarter(i); } },
  // ---- controlled scenarios: state is edited once, then the strategy plays as a normal player
  governor: { label: "[controlled] Governor from the first quarter: executive decisions, agencies, budgets, state-federal disputes", controlled: true, start: "office",
    setup(b) { b.call("promote", "G.off=1;setExec('gov',G.me);G.me.P=1;syncSeat();refreshDist();CHALL.forEach(organize);G.cap=slotMax()"); },
    quarter(b, i) { b.answerInbox(it => pickOpt(it, AFFIRM)); b.answerStories(storyPick(SXPRI)); if (i % 3 === 0) b.call("order", "(()=>{if(exLv())xOrder(__qaData.kind,__qaData.target)})()", { kind: i % 2 ? "permit" : "surge", target: i % 2 ? null : ["edu", "hlt", "inf"][i % 3] }); } },
  president: { label: "[controlled] President from the first quarter: cabinet, orders, crises, courts, federal budget", controlled: true, start: "office",
    setup(b) { b.call("promote", "G.off=2;setExec('pres',G.me);G.me.P=1;syncSeat();refreshDist();CHALL.forEach(organize);G.cap=slotMax()"); },
    quarter(b, i) { b.answerInbox(it => pickOpt(it, AFFIRM)); b.answerStories(storyPick(SXPRI)); } },
  congress: { label: "[controlled] U.S. House member from the first quarter: federal bills, committees, two-year elections", controlled: true, start: "office",
    setup(b) { b.call("promote", "(()=>{const c='USH',M=members(c),t=M.find(m=>m.st==G.home&&m.p==G.me.p)||M.find(m=>m.st==G.home);const i=G.leg.indexOf(G.me);if(i>=0)G.leg[i]=Object.assign(nmem(G.me.dl,G.me.p),{yrs:0});seatPlayer(c,t);G.off=4;IX=null;syncSeat();refreshDist();CHALL.forEach(organize);G.cap=slotMax()})()"); },
    quarter(b, i) { b.answerInbox(it => pickOpt(it, AFFIRM)); b.answerStories(storyPick(SXPRI)); const s = b.state(); if (s.off >= 0 && i % 2 === 0) { const [t, x] = BILLS[(i / 2 + b.cfg.sd) % BILLS.length | 0]; b.file(x, t); } if (!s.camp && i % 4 === 1) b.climb(["pres", "uss", "ush"]); } },
  comeback: { label: "[controlled] Defeated incumbent: out of office from the first quarter, rebuilding for a comeback", controlled: true, start: "office",
    setup(b) { b.call("lose", "(()=>{const i=G.leg.indexOf(G.me);if(i>=0){G.leg[i]=Object.assign(nmem(G.me.dl,G.me.p),{yrs:3});G.off=-1;G.bud=0;G.stf=0;G.run='none';IX=null;G.me.held=true;G.me.lost=1;syncSeat()}})()"); },
    quarter(b, i) { STRATEGIES.grassroots.quarter(b, i); } },
};
module.exports = { STRATEGIES, BILLS, pickOpt, AFFIRM, CAUTIOUS, SXPRI, storyPick };
