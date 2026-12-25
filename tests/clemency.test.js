// Governors and Presidents receive clemency petitions; the choice has public and delayed consequences.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = (role, seed) => { const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:${seed},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  g.run("lbills=function(){};scandal=function(){};G.bills=[];render=function(){}");
  g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('${role}',w,"defeated");G.off=${role == "gov" ? 1 : 2}})()`); g.run(`tick(1);xNomAll('${role == "gov" ? "S" : "F"}')`); return g; };
const petition = (g, tries = 60) => { for (let i = 0; i < tries && !g.run("openI().find(i=>i.sub=='pdn')"); i++) g.run("G.n.q++;exClemency()"); return g.run("openI().find(i=>i.sub=='pdn')"); };
test("a governor and a President both receive petitions for offenses that fit their courts", () => {
  const a = mk("gov", 24), p = mk("pres", 24); const x = petition(a), y = petition(p);
  assert.ok(x && y); assert.equal(x.l, "S"); assert.equal(y.l, "F"); assert.match(x.t, /Clemency petition/); assert.ok(!/tax evasion|wire fraud|bank fraud/.test(x.pn.off) && !/armed robbery|arson|manslaughter/.test(y.pn.off));
  assert.deepEqual(x.opts.map(o => o.id), ["pardon", "commute", "deny"]);
});
test("only one petition is open at a time, and none reach a citizen or legislator", () => {
  const g = mk("gov", 24); petition(g); const n = g.run("openI().filter(i=>i.sub=='pdn').length"); for (let i = 0; i < 40; i++) g.run("G.n.q++;exClemency()"); assert.equal(g.run("openI().filter(i=>i.sub=='pdn').length"), n); assert.equal(n, 1);
  const h = load(); h.run(`newGame({st:"OH",pt:"D",sd:24,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0;G.ex&&0`); h.run("exInit()"); for (let i = 0; i < 40; i++) h.run("G.n.q++;exClemency()"); assert.ok(!h.run("openI().some(i=>i.sub=='pdn')"));
});
test("denying changes nothing but opinion and news; a pardon is judged three quarters later", () => {
  const g = mk("gov", 24), it = petition(g); g.run(`inboxAct(${it.id},'deny')`); assert.ok(g.run("G.news.some(n=>/denies clemency/.test(JSON.stringify(n)))")); assert.equal(g.run("G.ex.cr.filter(c=>c.k=='pdn').length"), 0);
  const h = mk("gov", 24), jt = petition(h); const q = h.run("G.n.q"); h.run(`inboxAct(${jt.id},'pardon')`); assert.equal(h.run("G.ex.cr.filter(c=>c.k=='pdn').length"), 1); assert.equal(h.run("G.ex.cr.find(c=>c.k=='pdn').due"), q + 3);
  assert.ok(h.run("G.news.some(n=>/pardons/.test(JSON.stringify(n)))"));
});
test("a freed petitioner can offend again and cost the governor trust; the roll is deterministic", () => {
  const g = mk("gov", 24); let bad = 0, good = 0;
  for (let i = 0; i < 80; i++) { g.run(`G.n.q=${100 + i};G.ex.cr=[{k:'pdn',due:0,l:'S',full:true,pn:{nm:'A B',off:'arson',vio:1,yrs:14,srv:8,good:false,vic:true}}];G.news=[];exCr()`); if (g.run("G.news.some(n=>/arrested again/.test(JSON.stringify(n)))")) bad++; }
  for (let i = 0; i < 80; i++) { g.run(`G.n.q=${300 + i};G.ex.cr=[{k:'pdn',due:0,l:'S',full:true,pn:{nm:'A B',off:'check fraud',vio:0,yrs:6,srv:4,good:true,vic:false}}];G.news=[];exCr()`); if (g.run("G.news.some(n=>/rebuilds a life/.test(JSON.stringify(n)))")) good++; }
  assert.ok(bad >= 5 && bad < 40, "violent, poor record: " + bad); assert.ok(good >= 50, "clean record, nonviolent: " + good);
});
test("leaving office voids the petition", () => {
  const g = mk("gov", 24), it = petition(g); g.run("G.off=0;G.ex.cr=[]"); const r = g.run(`inboxAct(${it.id},'pardon');G.ex.cr.length`); assert.equal(r, 0);
});
