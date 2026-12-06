// QA-fde3cf (#113 run 47690706694): a retired politician still held a seat. Each test but the save/reload guard fails on 1fb4e13.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const CH = ["SH", "SS", "USH", "USS"];

// ---- who sits in a seat ----
const seatProbe = `(()=>{const o=[],seen=new Map();for(const ch of ${JSON.stringify(CH)}){for(const m of members(ch)){if(!m||!m.id)continue;(seen.get(m.id)||seen.set(m.id,[]).get(m.id)).push(ch);const p=G.pool&&G.pool[m.id];if(p&&p.out)o.push(["out-and-seated",m.id,m.nm,ch,p.out.how])}}
 for(const[id,w]of seen)if(w.length>1)o.push(["multi-seat",id,w.join("+")]);return o})()`;
const p0 = g => { g.run("render=function(){}"); return g };

test("the holder of the seat the player contests cannot be moved up, appointed or promoted before the count (QA-fde3cf)", () => {
  const g = p0(newGame("OH", "D", 31)); for (let i = 0; i < 9; i++) g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1");
  // the House member every party would send to the Senate: experienced, ambitious, of the party, eligible
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const yr=Y0(),ps=G.sen.length?G.sen[0].p:'D',M=members('SH'),x=M.find(m=>!m.P&&m.id);const p=x.p;Object.assign(x,{yrs:12,amb:1,int:.9,cash:90,mv:0,cq:0,sc:0});M.forEach(m=>{if(m!==x&&!m.P&&m.p==p){m.yrs=1;m.amb=.3}});
   const out={};const s={st:G.home,dl:x.dl,dist:1,cls:1},pick=()=>{const c=[];for(let i=0;i<40;i++){const w=nominee('SS',p,s,null);c.push(w.w===x?1:0)}return c.reduce((a,b)=>a+b,0)};
   const weak=Object.assign({},G.sen.find(m=>!m.P)||G.sen[0],{p:p=='D'?'R':'D',sc:1,cash:0,yrs:22,P:0}),chal=()=>{const w=mdChallenger('SS',p,weak);return w&&w.w===x?1:0};
   const suc=()=>{const w=mdSucceed(G.sen.find(m=>!m.P&&m.p==p)||G.sen[0],'SS');return w&&w.w===x?1:0};
   out.free={nom:pick(),chal:chal(),suc:suc()};
   G.camp={k:'seat',yr,ch:'SH',seat:x,dead:0,hop:{D:[],R:[]},nom:{D:null,R:null}};out.held={nom:pick(),chal:chal(),suc:suc()};
   G.camp.yr=yr+2;out.later={nom:pick()};G.camp.yr=yr;G.camp.dead=1;out.dead={nom:pick()};return out})())`));
  assert.ok(r.free.nom > 0 && r.free.chal > 0 && r.free.suc > 0, "control: without a campaign this member is the nominee, the challenger and the successor " + JSON.stringify(r.free));
  assert.equal(JSON.stringify(r.held), JSON.stringify({ nom: 0, chal: 0, suc: 0 }), "the contested seat's holder stays: " + JSON.stringify(r.held));
  assert.ok(r.later.nom > 0, "a campaign for a later year does not hold anyone back"); assert.ok(r.dead.nom > 0, "a ended campaign does not hold anyone back");
});

test("when the incumbent a contest names has left the seat, the result applies to whoever sits there: the player is seated and no one is retired twice (QA-fde3cf)", () => {
  const g = p0(newGame("OH", "D", 12)); for (let i = 0; i < 6; i++) g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const yr=Y0();G.off=0;const C=buildContest('ss',yr),x=C.seat,M=members('SS'),i=M.indexOf(x);
   retire(x,'resigned','Resigned amid scandal');const q0=x.out.q;G.n.q+=1;const h=heir(x,'SS');M[i]=Object.assign(h,{st:x.st,dist:x.dist,cls:x.cls});
   C.player=true;C.res={winner:G.me};applyContest(C,[]);
   return{seated:members('SS').some(m=>m.P),off:G.off,want:CHOFF.SS,xHow:G.pool[x.id].out.how,xQ:G.pool[x.id].out.q===q0,xSeated:${JSON.stringify(CH)}.some(c=>members(c).includes(x)),heirOut:!!(G.pool[h.id]&&G.pool[h.id].out),heirSeated:members('SS').includes(h),probe:${seatProbe}}})())`));
  assert.equal(r.seated, true, "the player who won the seat holds it"); assert.equal(r.off, r.want, "the office changed with the seat");
  assert.equal(r.xHow, "resigned", "the person who resigned keeps that history: not rewritten as defeated"); assert.equal(r.xQ, true);
  assert.equal(r.xSeated, false); assert.equal(r.heirSeated, false, "the successor lost the seat to the player"); assert.equal(r.heirOut, true, "the successor is a former member, kept in the pool");
  assert.equal(JSON.stringify(r.probe), "[]");
});

test("careers across states and seeds never leave a retired person in a seat or one person in two seats (QA-fde3cf)", () => {
  // seeds and states include the idle careers on which the check first failed (CA 2026: Marcus Xiong, id 73, quarter 23)
  const runs = [["CA", "D", 2026], ["FL", "R", 1058], ["OH", "D", 77], ["TX", "R", 90], ["NE", "D", 5], ["WA", "R", 41]], bad = [];
  for (const [st, pt, sd] of runs) { const g = p0(newGame(st, pt, sd));
    for (let q = 0; q < 36; q++) { g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1"); for (const f of g.run(seatProbe)) bad.push(`${st} ${sd} q${q}: ${JSON.stringify(f)}`) } }
  assert.deepEqual(bad, []);
});

// ---- the QA's own originals, replayed on the exact configurations ----
const replay = (strategy, st, pt, sd, quarters, checks) => {
  const D = require("../tools/qa/diag"), { STRATEGIES } = require("../tools/qa/play/strategies"), { Bot } = require("../tools/qa/play/bot"), S = STRATEGIES[strategy];
  const bot = new Bot({ st, pt, sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: "seat-bill", controlled: S.controlled }); if (S.setup) S.setup(bot);
  const found = [];
  for (let i = 0; i < quarters && !bot.crashed; i++) { try { S.quarter(bot, i) } catch (e) { bot.exception("strategy", e) } bot.tick(); for (const f of D.sweep(bot.g, { cfg: bot.repro({ strategy }), q: bot.q, only: checks })) found.push(`q${bot.q} ${f.check}: ${String(f.actual).slice(0, 160)}`) }
  return { bot, found };
};
test("QA-fde3cf original: statesman, Florida, Republican, seed 175 keeps Frances Okafor's history and no retired person in a seat", () => {
  const { found } = replay("statesman", "FL", "R", 175, 34, ["pos.pool"]); assert.deepEqual(found, []);
});
test("saving and loading in the middle of the original QA-fde3cf career changes nothing that follows", () => {
  const RL = require("../tools/qa/lab/reload"), { bot } = replay("statesman", "FL", "R", 175, 30, ["pos.pool"]);
  const rep = RL.compare(bot, 6);
  assert.equal(rep.loaded, true); assert.equal(rep.atLoad.paths, 0, "a save stores nothing new at load: " + rep.atLoad.sample); assert.equal(rep.visible, null, JSON.stringify(rep.visible)); assert.equal(rep.state, null, JSON.stringify(rep.state));
  assert.equal(JSON.stringify(bot.g.run(seatProbe)), "[]");
});
