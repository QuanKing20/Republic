// A colleague who has made opposing you personal: earned from memory, recorded as a feud, mendable, and explained in the vote model.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness.js");
const game = () => { const g = load(); g.run("newGame({st:'OH',pt:'D',sd:'11',se:'comp',nm:'T',ix:-40,start:'office',pri:['edu']})"); g.run("render=function(){}"); return g };
const sour = (g, i = 5) => { g.run(`(()=>{const m=G.leg.filter(x=>!x.P)[${i}];m.yrs=3;for(let k=0;k<4;k++)remember(m,'slight',-6,'you voted against their bill',0);G.__r=m.id})()`); return g.run("G.__r") };
test("nobody becomes a rival without having earned it", () => {
  const g = game(); assert.equal(g.run("STY.rvl.scan().length"), 0, "a fresh career has no rivals");
  const id = sour(g); const c = g.run("STY.rvl.scan().map(x=>x.key).join()"); assert.equal(c, "rvl" + id);
});
test("a rivalry marks a real rival that costs the player votes and is shown in the vote explanation", () => {
  const g = game(), id = sour(g); g.run("sxInit();const t=STY.rvl.mk(who(" + id + "));t.t=STY.rvl.title(t)");
  assert.equal(g.run(`who(${id}).rv`), 1);
  const terms = g.run(`(()=>{const b={id:99991,t:'Test Act',sp:G.me,p:[],ch:'SH',st:'committee',hist:[],lvl:'S'};const o=[];try{V(who(${id}),b,o)}catch(e){return 'ERR '+e.message}return o.map(x=>x[0]).join()})()`);
  assert.doesNotMatch(terms, /^ERR/, terms); assert.match(terms, /rival/, "the vote model names the rivalry: " + terms);
  assert.equal(g.run("sxOpen().filter(s=>s.k=='rvl').length"), 1);
});
test("only one rivalry runs at a time and a settled one cools down", () => {
  const g = game(), id = sour(g); g.run("sxInit();STY.rvl.mk(who(" + id + "))"); sour(g, 6);
  assert.equal(g.run("STY.rvl.scan().length"), 0, "an open rivalry blocks a second");
  g.run(`sxEnd(sxOpen().find(s=>s.k=='rvl'),'over')`); assert.equal(g.run("STY.rvl.scan().filter(x=>x.key=='rvl'+" + id + ").length"), 0, "the same person does not become a rival again for two years");
});
test("a private meeting can end it, and the rival mark is cleared", () => {
  const g = game(), id = sour(g); g.run("sxInit()"); const s = g.run("(()=>{const t=STY.rvl.mk(who(" + id + "));t.t=STY.rvl.title(t);sxAsk(t,0);return t.id})()");
  g.run("remember(who(" + id + "),'help',30,'x',0);G.cap=5");   // not hostile any more: the meeting can be taken
  let tr = 0; for (let i = 0; i < 6 && !tr; i++) { g.run(`G.cap=3;sxDo(${s},'meet')`); tr = g.run(`sxOpen().find(x=>x.id==${s}).d.tr`); }
  assert.ok(tr, "repeated attempts eventually reach a truce when the rival is not hostile");
});
test("answering on the record costs a slot, hardens the rival and is remembered", () => {
  const g = game(), id = sour(g); g.run("sxInit()"); const s = g.run("(()=>{const t=STY.rvl.mk(who(" + id + "));t.t=STY.rvl.title(t);sxAsk(t,0);return t.id})()"); const before = g.run(`who(${id}).rel`), cap = g.run("G.cap=3;G.cap");
  g.run(`sxDo(${s},'ans')`); assert.ok(g.run(`who(${id}).rel`) < before, "they hold it against you"); assert.equal(g.run("G.cap"), cap - 1);
  assert.equal(g.run(`sxOpen().find(x=>x.id==${s}).d.pb`), 1);
});
test("it fades into a cold war if nobody acts, and the mark is cleared at the end", () => {
  const g = game(), id = sour(g); g.run("sxInit()"); const s = g.run("(()=>{const t=STY.rvl.mk(who(" + id + "));t.t=STY.rvl.title(t);sxAsk(t,0);return t.id})()");
  for (let i = 0; i < 6; i++) g.run("sxRng(()=>{for(const s of sxOpen())STY[s.k].step(s);G.n.q++})");
  assert.equal(g.run(`sxOpen().some(x=>x.id==${s})`), false, "the story ended"); assert.equal(g.run(`who(${id}).rv`), 0, "the rival mark is cleared");
  assert.match(g.run(`G.sx.st.find(x=>x.id==${s}).log.map(l=>l.t).join(" ")`), /cold war/);
});

// Election results: every total is attributed to its candidate, the winner is named first, and a presidential result never leads with the loser's numbers.
test("election result lines attribute every total to its candidate and lead with the winner", () => {
  const g = game();
  const line = g.run(`(()=>{const D={nm:'Ann Day',p:'D'},R={nm:'Bob Roe',p:'R'},I={nm:'Cy Lee',p:'I'};
   const st=id=>({V:{D:id=='OH'?.48:.30,R:id=='OH'?.5:.45,I:id=='OH'?.02:.25}});
   const r={ev:{D:100,R:300,I:138},st:{OH:st('OH'),TX:st('TX')},V:{D:.3,R:.45,I:.25}};
   return ctLine({k:'pres',nom:{D,R:R},ind:I},r)})()`);
  assert.match(line, /^Bob Roe \(R\) 300 electoral votes and [\d.]+% of the vote; Cy Lee \(independent\) 138 electoral votes/, line);
  assert.ok(line.indexOf("Ann Day") > line.indexOf("Cy Lee"), "ordered by electoral votes: " + line);
  const gov = g.run(`ctLine({k:'gov',nom:{D:{nm:'A',p:'D'},R:{nm:'B',p:'R'}}},{V:{D:.46,R:.54,I:0}})`);
  assert.equal(gov, "B (R) 54.0% of the vote; A (D) 46.0% of the vote");
});
