"use strict";
// GRAPHICS RECOVERY 07 — real election-night fixtures for V4 comparison checks (reviewed #281 helper, path adapted).
// Every fixture is produced by running the game's own simulation in the Node harness and saving the
// resulting state (saveText). Nothing here invents a result, vote share, state call or election night.
const { newGame } = require("../../../tests/harness.js");

function prep(g) {
  g.run("lbills=function(){};scandal=function(){};G.bills=[];render=function(){}");
}

function earn(g) {
  g.run(`(()=>{const me=G.me;me.acc=[1,2,3,4,5].map(i=>({q:0,t:"Law "+i,iss:["edu"],ch:"SH"}));G.yrs=12;me.hi=2;me.nid=60;
    CHALL.flatMap(members).filter(m=>!m.P&&m.p==me.p).slice(0,20).forEach(m=>remember(m,"help",90,"t",0));
    CHALL.forEach(c=>{const l=G.ld[c];if(!l)return;[l.lead,l.min].forEach(id=>{const m=who(id);if(m&&!m.P)remember(m,"help",90,"t",0)})})})()`);
}

// Start a real campaign for the requested office. Returns the actual kind the game built.
function start(g, office) {
  if (office !== "seat") earn(g);
  g.run(`G.run=${JSON.stringify(office)};G.camp=null;ensureCamp()`);
  return g.run("G.camp&&G.camp.k");
}

// A repeatable, modest campaign: raise money, then spend it on ads and field work. No hidden
// result bias and no direct edit of the vote model.
function playQuarter(g, effort) {
  if (effort !== "none") {
    g.run(`try{G.cap=4;fund();if(G.cash>=hqQuote("mgr",G.camp)?.hire+15)hqHire("mgr",true);if(G.cash>=hqQuote("pol",G.camp)?.hire+15)hqHire("pol",true);}catch(e){}`);
    if (effort === "strong") {
      g.run(`try{if(G.cap>0&&G.cash>=adAmt(G.camp,1,"nat")+10)adBuy("rec",1);if(G.cap>0&&G.cash>=adAmt(G.camp,1,"nat")+10)fieldBuy(1);if(G.cap>0)appear("s");if(G.cap>0)outreach();}catch(e){}`);
    } else if (effort === "modest") {
      g.run(`try{if(G.cap>0&&G.cash>=adAmt(G.camp,0,"nat")+8)adBuy("rec",0);if(G.cap>0)appear("s");}catch(e){}`);
    }
  }
  g.run("G.inbox=[];tick(1);G.inbox=[]");
}

function runToNight(seed, st, pt, office, effort, opts = {}) {
  const g = newGame(st, pt, seed);
  prep(g);
  const kind = start(g, office);
  if (kind !== office) return null;
  const max = opts.max || 10;
  for (let i = 0; i < max; i++) {
    if (g.run("!!G.en")) break;
    playQuarter(g, effort);
  }
  if (!g.run("!!G.en")) return null;
  const en = g.run("JSON.parse(JSON.stringify(G.en))");
  const info = g.run(`(()=>{const en=G.en;return{
    k:en.k,yr:en.yr,title:en.title,pl:en.pl,mine:en.mine,w:en.w,wp:en.wp,D:en.D,R:en.R,I:en.I,
    cons:en.cons,myShare:en.myShare,myPoll:en.myPoll,shares:en.shares,frames:en.fr&&en.fr.length,
    sum:en.sum&&en.sum.map(x=>x[0]),off:G.off,me:G.me.nm,car:(G.me.car||[]).slice(-4),
    playerPrimary:(G.news||[]).some(n=>/primary/i.test(n.h)&&n.h.includes(G.me.nm)),
    primaryNews:(G.news||[]).filter(n=>/primary/i.test(n.h)&&n.h.includes(G.me.nm)).slice(0,2).map(n=>n.h),
    cont:en.k==="pres"?Object.fromEntries(Object.entries(en.res||{}).filter(([id])=>["OH","PA","WI","MI","GA","AZ","NV"].includes(id)).map(([id,v])=>[id,v])):undefined
  }})()`);
  return { g, seed, state: st, party: pt, office, effort, kind, info, en, save: g.run("saveText()") };
}

function find(label, candidates, predicate) {
  for (const c of candidates) {
    for (let seed = c.seedFrom; seed <= c.seedTo; seed++) {
      const r = runToNight(seed, c.st, c.pt || "D", c.office, c.effort, c.opts);
      if (r && predicate(r)) { r.label = label; return r; }
    }
  }
  return null;
}

function discover() {
  const wide = (office, effort, st = "OH") => [{ st, office, effort, seedFrom: 1, seedTo: 90 }];
  const out = {};
  // 1. General win, state legislative seat (sitting member defending).
  out.seatWin = find("seatWin", wide("seat", "strong", "OH"), r => r.info.mine && r.info.w === r.info.me && r.info.myShare != null);
  // 2. General defeat, state legislative seat (sitting member loses).
  out.seatLoss = find("seatLoss", wide("seat", "none", "OH"), r => r.info.mine && r.info.w !== r.info.me && r.info.myShare != null);
  // 3. U.S. House win (three-way race with an independent).
  out.houseWin = find("houseWin", wide("ush", "strong", "OH"), r => r.info.mine && r.info.w === r.info.me && r.info.myShare != null && !!r.info.I);
  // 4. U.S. House defeat (on the November ballot).
  out.houseLoss = find("houseLoss", wide("ush", "modest", "OH"), r => r.info.mine && r.info.w !== r.info.me && r.info.myShare != null);
  // 5. Governor win (VT has a 2028 governor race).
  out.govWin = find("govWin", wide("gov", "strong", "VT"), r => r.info.mine && r.info.w === r.info.me && r.info.myShare != null);
  // 6. U.S. Senate win.
  out.senateWin = find("senateWin", wide("uss", "strong", "OH"), r => r.info.mine && r.info.w === r.info.me && r.info.myShare != null);
  // 7. Presidential win and defeat.
  out.presWin = find("presWin", wide("pres", "strong", "OH"), r => r.info.mine && r.info.w === r.info.me && r.info.myShare != null);
  out.presLoss = find("presLoss", wide("pres", "none", "OH"), r => r.info.mine && r.info.w !== r.info.me && r.info.myShare != null);
  // 8. Lost primary (not on the November ballot): a contested presidential nomination.
  out.primaryLoss = find("primaryLoss", wide("pres", "none", "OH"), r => r.info.mine && r.info.myShare == null && /eliminated before November/.test(r.info.cons || ""));
  // 9. Uncontested nomination: no primary was run for the player, then a real November general.
  out.uncontestedNomination = find("uncontestedNomination", wide("seat", "modest", "OH"), r => {
    return r.info.mine && r.info.myShare != null && !r.info.playerPrimary;
  });
  // 10. No-data / no contest: a new game has no election night result to show.
  {
    const g = newGame("OH", "D", 42); prep(g);
    out.noData = { label: "noData", info: { none: true, cons: "No election-night result has been recorded." }, save: g.run("saveText()") };
  }
  return out;
}

if (require.main === module) {
  const mode = process.argv[2] || "--list";
  const found = discover();
  if (mode === "--list") {
    for (const k in found) {
      const r = found[k];
      if (!r) { console.log(k, "NOT FOUND"); continue; }
      console.log("\n" + k, r.seed ? `seed=${r.seed} st=${r.state} ${r.office} effort=${r.effort}` : "");
      console.log(JSON.stringify(r.info, null, 2));
    }
  }
}
module.exports = { discover, runToNight, newGame, prep, earn, start };
