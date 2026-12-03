const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const idle = (g, q) => { for (let i = 0; i < q; i++) g.run("tick(1);G.inbox=[];G.cap=4"); };

test("M14 justice tab renders, drafts parse, and the comparison lists every state", () => {
  const g = newGame("OH", "D", 4); idle(g, 6);
  for (const sub of ["st", "cmp"]) { g.run(`JSUB='${sub}';tab='Justice';render()`); const h = g.el("app").innerHTML; assert.ok(h.includes("Justice") && !/NaN|undefined/.test(h), sub); }
  assert.ok(g.run("(g=>g)(0)") === 0);
  for (let i = 0; i < 9; i++) {
    const r = JSON.parse(g.run(`(()=>{const t=jTpl(G.S.OH)[${i}];const r=parse("Title: "+t[1]+"\\n"+t[2],G.S.OH);return JSON.stringify({p:r.P.length,bad:r.bad})})()`));
    assert.ok(r.p == 1 && r.bad.length == 0, "template " + i + " parses: " + JSON.stringify(r));
  }
  g.run("jDraft(0)"); assert.equal(g.run("tab"), "Draft"); assert.ok(/police officers/.test(g.run("TXT")));
});

test("M14 lawbook: other states pass real laws with votes, authority and no repeats while in force", () => {
  const g = newGame("OH", "D", 11); idle(g, 60);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const lb=G.al.lb,o={laws:0,real:0,dup:0,stmt:0,stmtLaw:0,badvote:0,noAuth:0,crime:0};
   for(const st in lb){const act=new Set();for(const e of lb[st]){if((e.r=="signed"||e.r=="override")&&e.st=="active"){o.laws++;if(e.lid&&G.S[st].laws.some(l=>l.id==e.lid))o.real++;if(!e.bg&&(e.y+e.n<60||e.y<=e.n))o.badvote++;if(!e.au||!e.en)o.noAuth++;if(e.a=="crime")o.crime++;
     if(e.st=="active"&&G.S[st].laws.some(l=>l.id==e.lid&&l.st!="repealed")){const k=e.t;if(act.has(k))o.dup++;act.add(k)}}
    if(e.r=="statement"){o.stmt++;if(e.lid)o.stmtLaw++}}}return o})())`));
  assert.ok(r.laws > 40, "legislatures enact laws: " + JSON.stringify(r));
  assert.equal(r.real, r.laws, "every law the lawbook calls in force exists in the state's real law list");
  assert.equal(r.dup, 0, "no identical law is in force twice in a state");
  assert.equal(r.badvote, 0, "every named bill carries a recorded majority");
  assert.equal(r.noAuth, 0, "every law names its authority and who carries it out");
  assert.ok(r.stmt > 5 && r.stmtLaw == 0, "areas the game does not model become non-binding resolutions, never laws: " + JSON.stringify(r));
  assert.ok(r.crime > 5, "criminal-justice laws are real laws: " + r.crime);
});

test("M14 governors' approval is not inflated by passing laws", () => {
  const g = newGame("OH", "D", 11); idle(g, 120);
  const ap = JSON.parse(g.run("JSON.stringify(Object.values(G.sx.gv).map(id=>who(id).ap))"));
  assert.ok(Math.max(...ap) < 75, "no governor sits near the cap: " + Math.max(...ap));
  const avg = ap.reduce((a, b) => a + b, 0) / ap.length; assert.ok(avg > 38 && avg < 58, "average approval stays near the middle: " + avg);
});

test("M14 legislature leaders are persistent people who swap roles when control flips", () => {
  const g = newGame("OH", "D", 9); idle(g, 8);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const st=Object.keys(G.S).find(x=>x!=G.home),L=alLeg(st,1),sp=L.sp,mn=L.mn;const p0=L.p;
   G.n.q=G.n.q-(G.n.q%8)+7;const L2=alLeg(st,1);let flipped=false;for(let i=0;i<400&&!flipped;i++){G.n.q+=8;const was=L2.p;alElecState();flipped=was!=L2.p&&L2.sp!=null}
   return{sp,mn,a:L2.sp,b:L2.mn,flipped,pa:who(sp).p,pb:who(mn).p,nowSp:who(L2.sp).p==L2.p}})())`));
  assert.ok(r.flipped, "a legislature eventually flips");
  assert.ok(r.a != null && r.b != null && who_ok(g, r.a) && who_ok(g, r.b), "leaders remain real people");
  assert.ok(r.nowSp, "the Speaker belongs to the majority party");
});
const who_ok = (g, id) => g.run(`!!who(${id})`);

test("M14 landmark history is archived, not deleted, when the record fills", () => {
  const g = newGame("OH", "D", 5); idle(g, 4);
  for (let i = 0; i < 1600; i++) g.run(`alog('elect','Landmark ${i}',{w:${i % 40 == 0 ? 3 : 2}})`);
  assert.ok(g.run("G.al.ev.length") <= 1000, "live record is bounded");
  const arc = g.run("G.al.arc.length"), lost = g.run("[0,40,80,120,160].filter(i=>!G.al.ev.some(e=>e.t=='Landmark '+i)&&!G.al.arc.some(a=>a[3]=='Landmark '+i)).length");
  assert.ok(arc > 0, "landmarks moved to the archive: " + arc); assert.equal(lost, 0, "no landmark is lost");
  assert.ok(g.run("alRows().some(e=>e.arc)"), "the archive is searchable from the History tab");
});

test("M14 bloc cache never shows the wrong chamber after an office change", () => {
  const g = newGame("OH", "D", 8); idle(g, 6);
  const a = g.run("(()=>{const b=alBlocs();return b?b.ch:null})()");
  assert.ok(a, "blocs exist in the player's chamber");
  const other = a == "SH" ? "SS" : "SH";
  const b = g.run(`(()=>{const o=G.off;G.off=${other=='SS'?3:0};const r=alBlocs();G.off=o;return r?r.ch:null})()`);
  assert.equal(b, other, "a changed chamber rebuilds the cache even in the same quarter");
});

test("M14 save and load keep the justice system and lawbook exactly", () => {
  const g = newGame("OH", "D", 6); idle(g, 12);
  const txt = g.run("saveText()"), h = newGame("OH", "D", 6);
  h.run(`loadText(${JSON.stringify(txt)})`);
  assert.equal(h.run("JSON.stringify(G.S.OH.jx)"), g.run("JSON.stringify(G.S.OH.jx)"));
  assert.equal(h.run("JSON.stringify(G.al.lb)"), g.run("JSON.stringify(G.al.lb)"));
  idle(g, 8); idle(h, 8);
  assert.equal(h.run("JSON.stringify(G.S.OH.jx.O)"), g.run("JSON.stringify(G.S.OH.jx.O)"), "same future after loading");
});

// identical seeded worlds, one structural change each, forty quarters later
const jrun1 = (prov, seed) => { const g = newGame("OH", "D", seed); idle(g, 6);
  g.run(`(()=>{const s=G.S.OH;const P=${prov};if(P.length)enact(s,{p:P,dl:0},"Test law",G.n.q)})()`); idle(g, 40);
  return JSON.parse(g.run(`JSON.stringify((()=>{const J=G.S.OH.jx;return{v:J.O.v,p:J.O.p,d:J.O.d,inm:jsum(J.inm),oc:J.oc,rr:J.rr}})())`)); };
// the world beyond the justice system is chaotic (elections, shocks), so each scenario is the mean of three identical-seed pairs
const jrun = (prov) => { const R = [7, 8, 9].map(sd => jrun1(prov, sd)), o = {}; for (const k of Object.keys(R[0])) o[k] = R.reduce((a, r) => a + r[k], 0) / R.length; return o; };
test("M14 justice counterfactuals: police, prevention, sentencing, beds and decriminalisation do different things", () => {
  const base = jrun("[]"), police = jrun(`[{t:"jus",k:"police",d:jb(s,"p",.3)}]`),
    prev = jrun(`[{t:"jus",k:"prev",d:jb(s,"v",.8)},{t:"jus",k:"rehab",d:jb(s,"r",.8)}]`),
    harsh = jrun(`[{t:"sent",cat:"v",m:1.4},{t:"mand",cat:"d"}]`), beds = jrun(`[{t:"sent",cat:"v",m:1.4},{t:"mand",cat:"d"},{t:"prison",beds:Math.round(s.jx.cap0*.55),len:8}]`),
    dec = jrun(`[{t:"decrim"},{t:"divert",cats:["d","p"]}]`);
  assert.ok(police.v < base.v - 10, `more police, less violent crime: ${base.v} -> ${police.v}`);
  assert.ok(police.d > base.d, "more officers also catch and record more drug offences (enforcement, not prevention)");
  assert.ok(prev.rr < base.rr - .05 && prev.v < base.v, `prevention and rehabilitation cut re-offending and crime: ${base.rr}/${base.v} -> ${prev.rr}/${prev.v}`);
  assert.ok(harsh.inm > base.inm * 1.08 && harsh.oc > base.oc + .08, `harsh sentencing fills and crowds prisons: ${base.inm} -> ${harsh.inm}, ${base.oc} -> ${harsh.oc}`);
  assert.ok(harsh.rr > base.rr, "crowded prisons without rehabilitation raise re-offending");
  assert.ok(beds.oc < harsh.oc - .05, `new beds ease crowding: ${harsh.oc} -> ${beds.oc}`); assert.ok(beds.inm > harsh.inm, `and they fill: ${harsh.inm} -> ${beds.inm}`);
  assert.ok(dec.d < base.d * .6 && dec.inm < base.inm * .95, `decriminalising and diverting shrinks drug cases and prison numbers: ${base.d}/${base.inm} -> ${dec.d}/${dec.inm}`);
});

test("M14 justice jurisdiction and honesty: federal justice bills and unmodelled drug markets are rejected with reasons", () => {
  const g = newGame("OH", "D", 3);
  const r = (t, fed) => JSON.parse(g.run(`JSON.stringify((()=>{const r=parse(${JSON.stringify("Title: X\n" + t)},${fed ? "natView(G.S.OH)" : "G.S.OH"});return{p:r.P.length,bad:r.bad.map(b=>b.why)}})())`));
  const a = r("Legalize marijuana and tax its sale."); assert.equal(a.p, 0); assert.ok(a.bad.length && /not modeled/.test(a.bad.join()), "legal sale is not silently dropped: " + a.bad);
  const b = r("Hire 1,000 police officers.", true); assert.equal(b.p, 0, "a federal bill cannot staff state police: " + JSON.stringify(b));
  const c = r("Hire 1,000 police officers."); assert.equal(c.p, 1);
});

test("M14 jurisdiction: Congress never passes police, prison or sentencing provisions", () => {
  const g = newGame("OH", "D", 12); idle(g, 80);
  const n = g.run(`(()=>{let c=0;for(const id in G.S)for(const L of G.S[id].laws)if(L.fed)for(const it of L.items)if(["jus","prison","sent","mand","decrim","divert"].includes(it.p.t))c++;return c})()`);
  assert.equal(n, 0, "federal laws contain no state-justice provisions");
});
