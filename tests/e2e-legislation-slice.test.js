/* D03/D04/D06 acceptance slice: ask a colleague to co-sponsor, negotiate, pass the bill, read the ledger
   (effects and side effects), see the relationship change a later vote, and keep all of it across save/load. */
const test = require("node:test"), assert = require("node:assert/strict");
const { Bot } = require("../tools/qa/play/bot");

const TITLE = "Learning Fund Act";
function play() {
  const bot = new Bot({ st: "CA", pt: "D", sd: 12, start: "office", se: "safe", age: 45 }, { label: "e2e", controlled: false });
  const R = (c) => bot.g.run(c); R("render=function(){}");
  const out = { bot, R };
  out.filed = bot.file("Spend $60 million on schools. Raise sales tax by 0.3 points.", TITLE);
  out.bid = R(`(G.bills.find(b=>b.sp.id==0&&b.t=='${TITLE}')||{}).id`);
  const cand = JSON.parse(R(`JSON.stringify(cosCands(bOf(${out.bid})).filter(x=>x.ok).slice(0,1).map(x=>[x.m.id,relOf(x.m)]))`));
  out.cid = cand[0] && cand[0][0]; out.rel0 = cand[0] && cand[0][1];
  R(`G.cap=3;cosAsk(${out.bid},${out.cid})`);
  out.relAsk = R(`relOf(who(${out.cid}))`);
  out.askMem = JSON.parse(R(`JSON.stringify((who(${out.cid}).mem||[]).filter(e=>/co-sponsor/.test(e.t)).map(e=>e.t))`));
  for (let q = 0; q < 14 && !out.law; q++) {
    try { bot.negotiate(2); } catch (e) {}
    R("(()=>{for(const b of G.bills)if(b.sp.id==0&&!b.req&&b.st=='calendar'&&!b.disch&&!G.act['d'+b.id]){const w=whipN(b,b.ch);if(w.y>=w.need*.9)discharge(b.id)}})()");
    bot.tick();
    out.law = R(`(G.me.acc||[]).some(a=>a.t=='${TITLE}')`);
  }
  for (let k = 0; k < 14; k++) bot.tick();
  return out;
}
const probe = (R, id) => R(`(()=>{const m=who(${id});const b=mkB('Probe',[{t:'sp',k:'hlt',d:30}],{id:0,p:G.me.p},G.S[G.home],-1);b.ch=pch();b.org=b.ch;b.ver={};const o=[];V(m,bv(b,b.p),o);return JSON.stringify(o.map(x=>[x.k||x[0],x.v!=null?+x.v.toFixed(3):x[1]]))})()`);
const view = (R, id) => R(`JSON.stringify({rel:relOf(who(${id})),mem:(who(${id}).mem||[]).map(e=>e.t),
  snap:(G.snap||[]).filter(s=>s.t=='${TITLE}').map(s=>({lg:s.lg&&Object.keys(s.lg),res:s.res,se:s.se})),acc:(G.me.acc||[]).filter(a=>a.t=='${TITLE}').length})`);

test("co-sponsor ask, negotiation, passage, ledger and a later vote explanation form one traceable chain", () => {
  const s = play();
  assert.equal(s.filed, true, "the bill was filed");
  assert.ok(s.cid != null, "a colleague was available to ask");
  assert.ok(s.askMem.length >= 1, "the colleague remembers agreeing to co-sponsor: " + JSON.stringify(s.askMem));
  assert.ok(s.relAsk > s.rel0, "the ask moved the relationship (" + s.rel0 + " -> " + s.relAsk + ")");
  assert.equal(s.law, true, "the bill became law within 14 quarters");
  const v = JSON.parse(view(s.R, s.cid));
  assert.ok(v.rel >= 3, "passing the bill together left a lasting relationship: " + v.rel);
  assert.ok(v.mem.some((t) => /voted for your/.test(t)), "the colleague remembers voting for the bill: " + JSON.stringify(v.mem));
  assert.equal(v.acc, 1, "the law is credited to the player once");
  assert.equal(v.snap.length, 1, "exactly one ledger entry for the law");
  assert.deepEqual(v.snap[0].lg, ["2", "6", "12"], "follow-up readings at 2, 6 and 12 quarters");
  assert.ok(v.snap[0].res && typeof v.snap[0].res.dp === "number", "the ledger records the resident outcome");
  assert.ok(v.snap[0].se && v.snap[0].se.length, "the ledger records who gained or lost (side effects)");
  const t = JSON.parse(probe(s.R, s.cid)).map((x) => x[0]);
  assert.ok(t.includes("sponsor") || t.includes("record"), "a later vote explanation cites the sponsor or record: " + t);
});

test("relationships, memories and the ledger survive an exact save and load", () => {
  const s = play();
  const before = { v: view(s.R, s.cid), p: probe(s.R, s.cid), text: s.R("saveText()") };
  assert.equal(s.R(`loadText(${JSON.stringify(before.text)})`), true, "the save loads");
  s.R("render=function(){}");
  assert.equal(s.R("saveText()"), before.text, "a loaded game saves byte-identically");
  assert.equal(view(s.R, s.cid), before.v, "relationship, memories and ledger are the same after loading");
  assert.equal(probe(s.R, s.cid), before.p, "the vote explanation is the same after loading");
});

test("without the co-sponsor ask there is no co-sponsor memory (the chain is caused, not ambient)", () => {
  const bot = new Bot({ st: "CA", pt: "D", sd: 12, start: "office", se: "safe", age: 45 }, { label: "e2e0", controlled: false });
  const R = (c) => bot.g.run(c); R("render=function(){}");
  assert.equal(bot.file("Spend $60 million on schools. Raise sales tax by 0.3 points.", TITLE), true);
  bot.tick(); bot.tick();
  assert.equal(R("members(G.me.ch||'SH').some(m=>!m.P&&(m.mem||[]).some(e=>/agreed to co-sponsor your Learning/.test(e.t)))"), false);
});
