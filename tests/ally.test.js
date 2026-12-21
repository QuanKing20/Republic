// An ally under fire: standing with them costs something and is repaid; keeping away is remembered.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const setup = (seed = 61) => {
  const g = newGame("OH", "D", seed); g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[]");
  const id = g.run("(()=>{const m=members(pch()).find(x=>!x.P&&x.p==G.me.p);m.rel=40;m.yrs=5;remember(m,'help',4,'you backed their transit bill',0);m.rel=40;return m.id})()");
  return { g, id };
};
const start = (g, id) => g.run(`(()=>{const t=STY.ald.mk(who(${id}));return t.id})()`);
const story = (g) => JSON.parse(g.run("JSON.stringify(G.sx.o?G.sx.o.filter(s=>s.k=='ald').map(s=>({id:s.id,st:s.st,d:s.d,t0:s.t0})):[])"));
test("the scan only offers allies with a real positive memory, and not twice in two years", () => {
  const { g, id } = setup();
  assert.ok(g.run("STY.ald.scan().some(c=>c.key=='ald'+" + id + ")"), "the ally is offered");
  g.run(`G.sx.ad={${id}:G.n.q}`);
  assert.ok(!g.run("STY.ald.scan().some(c=>c.key=='ald'+" + id + ")"), "not again within 24 quarters");
});
test("the story names the thing the ally did for you", () => {
  const { g, id } = setup(62); g.run(`STY.ald.mk(who(${id}))`);
  const body = g.run("JSON.stringify(G.sx.st.find(s=>s.k=='ald'))");
  assert.match(body, /transit bill/);
});
test("standing with them in public is remembered by the ally and costs you with their opponents", () => {
  const { g, id } = setup(63); g.run(`STY.ald.mk(who(${id}))`); g.run("G.cap=9");
  const foe = g.run(`members(pch()).find(x=>!x.P&&x.p!=who(${id}).p).id`);
  const f0 = g.run(`who(${foe}).mem.length`), a0 = g.run(`who(${id}).mem.length`);
  g.run("(()=>{const s=G.sx.st.find(s=>s.k=='ald'&&s.open);sxAsk(s);sxDo(s.id,'stand')})()");
  assert.ok(g.run(`who(${id}).mem.length`) > a0, "the ally remembers"); assert.ok(g.run(`who(${foe}).mem.length`) > f0, "opponents remember too");
  assert.ok(g.run(`who(${id}).mem.some(x=>/stood with them in public/.test(x.t))`));
});
test("later the ally repays you with a firm commitment on your bill", () => {
  const { g, id } = setup(64); g.run(`STY.ald.mk(who(${id}))`); g.run("G.cap=9");
  g.run("TXT='Raise sales tax by 0.2 points';ICH='';an();G.fl=0;intro()");
  g.run("(()=>{const s=G.sx.st.find(s=>s.k=='ald'&&s.open);sxAsk(s);sxDo(s.id,'stand')})()");
  for (let i = 0; i < 4; i++) g.run("(()=>{const s=G.sx.st.find(s=>s.k=='ald'&&s.open);if(s)STY.ald.step(s);G.n.q++})()");
  assert.equal(g.run(`!!(G.bills[0].cmt&&G.bills[0].cmt[${id}])`), true, "committed to the bill");
  assert.ok(g.run(`G.dl.some(d=>d.mid==${id}&&d.k=='vote'&&d.by=='them')`));
});
test("keeping your distance costs the friendship", () => {
  const { g, id } = setup(65); g.run(`STY.ald.mk(who(${id}))`);
  g.run("(()=>{const s=G.sx.st.find(s=>s.k=='ald'&&s.open);sxAsk(s);sxDo(s.id,'away');STY.ald.step(s)})()");
  assert.ok(g.run(`who(${id}).mem.some(x=>/kept your distance/.test(x.t))`));
  assert.equal(g.run("G.sx.st.filter(s=>s.k=='ald'&&s.open).length"), 0, "the story is closed");
});
test("a governor of another state who becomes President is never retired from the office they now hold", () => {
  const g = newGame("OH", "D", 66); g.run("render=function(){};lbills=function(){};scandal=function(){}");
  const r = g.run(`(()=>{const st=Object.keys(G.sx.gv).find(k=>k!=G.home),m=who(G.sx.gv[st]);G.prs=m;m.now='President';m.gq=0;m.ap=20;for(let i=0;i<6;i++){G.n.q=G.n.q-G.n.q%4+3;while(!govUpC(st,2027+Math.floor(G.n.q/4)))G.n.q+=4;govTick()}return JSON.stringify({now:m.now,out:m.out||null,pres:G.prs===m,gv:G.sx.gv[st]!=m.id})})()`);
  const o = JSON.parse(r); assert.equal(o.now, "President"); assert.equal(o.out, null); assert.equal(o.pres, true); assert.equal(o.gv, true, "the state got a new governor");
});
