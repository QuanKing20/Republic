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
  /* two worlds pooled: one seed's economy can sit a point or two off the middle without anything being inflated */
  const ap = [11, 12].flatMap(sd => { const g = newGame("OH", "D", sd); idle(g, 120); return JSON.parse(g.run("JSON.stringify(Object.values(G.sx.gv).map(id=>who(id).ap))")); });
  assert.ok(Math.max(...ap) < 75, "no governor sits near the cap: " + Math.max(...ap));
  const avg = ap.reduce((a, b) => a + b, 0) / ap.length; assert.ok(avg > 38 && avg < 58, "average approval stays near the middle: " + avg);
});

test("M14 legislature leaders are persistent people who swap roles when control flips", () => {
  const g = newGame("OH", "D", 9); idle(g, 8);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const st=Object.keys(G.S).find(x=>x!=G.home&&chUpC(x,'SH',2028)&&chUpC(x,'SH',2030)),L=alLeg(st,1),sp=L.sp,mn=L.mn;const p0=L.p;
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
// A controlled experiment: after six idle quarters the state is copied, the law is enacted on the copy only, and the copy's economy and justice system run forty
// quarters with nothing else changing (no elections, shocks, other laws or court-ordered releases, which the crowding rule would otherwise trigger in some scenarios and not others), so the only difference between scenarios is the law under test.
const jrun1 = (prov, seed, ex = "") => { const g = newGame("OH", "D", seed); g.run("delete OVR.OH;delete G.cal"); idle(g, 6);
  return JSON.parse(g.run(`JSON.stringify((()=>{const s=JSON.parse(JSON.stringify(G.S.OH));const P=${prov};${ex}if(P.length)enact(s,{p:P,dl:0},"Test law",G.n.q);for(let i=0;i<40;i++){G.n.q++;if(s.laws)sched(s,G.n.q);stepS(s,G.n);jxStep(s,G.n);if(s.jx)s.jx.over=0}const J=s.jx;return{v:J.O.v,p:J.O.p,d:J.O.d,inm:jsum(J.inm),dinm:J.inm.d,bl:J.bl,cr:J.cr,oc:J.oc,rr:J.rr}})())`)); };
// each scenario is the mean of three identical-seed experiments
const jrun = (prov, ex = "") => { const R = (process.env.JSEEDS ? process.env.JSEEDS.split(",").map(Number) : [7, 8, 9]).map(sd => jrun1(prov, sd, ex)), o = {}; for (const k of Object.keys(R[0])) o[k] = R.reduce((a, r) => a + r[k], 0) / R.length; return o; };
test("M14 justice counterfactuals: police, prevention, sentencing, beds and decriminalisation do different things", () => {
  const base = jrun("[]"), police = jrun(`[{t:"jus",k:"police",d:jb(s,"p",.3)}]`),
    prev = jrun(`[{t:"jus",k:"prev",d:jb(s,"v",.8)},{t:"jus",k:"rehab",d:jb(s,"r",.8)}]`),
    harsh = jrun(`[{t:"sent",cat:"v",m:1.4},{t:"mand",cat:"d"}]`), beds = jrun(`[{t:"sent",cat:"v",m:1.4},{t:"mand",cat:"d"},{t:"prison",beds:Math.round(s.jx.cap0*.55),len:8}]`),
    dec = jrun(`[{t:"decrim"},{t:"divert",cats:["d","p"]}]`);
  assert.ok(police.v < base.v - 10, `more police, less violent crime: ${base.v} -> ${police.v}`);
  assert.ok(police.d > base.d, "more officers also catch and record more drug offenses (enforcement, not prevention)");
  assert.ok(prev.rr < base.rr - .05 && prev.v < base.v, `prevention and rehabilitation cut re-offending and crime: ${base.rr}/${base.v} -> ${prev.rr}/${prev.v}`);
  assert.ok(harsh.inm > base.inm * 1.08 && harsh.oc > base.oc + .08, `harsh sentencing fills and crowds prisons: ${base.inm} -> ${harsh.inm}, ${base.oc} -> ${harsh.oc}`);
  assert.ok(harsh.rr > base.rr, "crowded prisons without rehabilitation raise re-offending");
  assert.ok(beds.oc < harsh.oc - .05, `new beds ease crowding: ${harsh.oc} -> ${beds.oc}`); assert.ok(beds.inm > harsh.inm, `and they fill: ${harsh.inm} -> ${beds.inm}`);
  // decriminalisation is measured with courts that are not the bottleneck (capacity x3 in both scenarios): the law then acts on drug cases and the prison numbers they feed
  const U = "s.jx.A0*=3;", baseU = jrun("[]", U), decU = jrun(`[{t:"decrim"},{t:"divert",cats:["d","p"]}]`, U);
  assert.ok(decU.d < baseU.d * .6 && decU.inm < baseU.inm * .95 && decU.dinm < baseU.dinm * .5, `decriminalising and diverting shrinks drug cases, drug prisoners and prison numbers: ${baseU.d}/${baseU.dinm}/${baseU.inm} -> ${decU.d}/${decU.dinm}/${decU.inm}`);
  // with the courts as they are, a bad economy congests them (more arrests than capacity); drug cases are a share of that load, so diverting them clears the backlog and lets other convictions through
  assert.ok(base.bl > .2 && dec.bl < base.bl * .5 && dec.cr > base.cr + .05, `diverting drug cases relieves congested courts: backlog ${base.bl} -> ${dec.bl}, conviction rate ${base.cr} -> ${dec.cr}`);
  assert.ok(dec.d < base.d * .6 && dec.dinm < base.dinm * .5, "and drug cases and drug prisoners fall in the congested system too");
});

test("M14 justice jurisdiction and honesty: federal justice bills and unmodelled drug markets are rejected with reasons", () => {
  const g = newGame("OH", "D", 3);
  const r = (t, fed) => JSON.parse(g.run(`JSON.stringify((()=>{const r=parse(__qaData.v0,${fed ? "natView(G.S.OH)" : "G.S.OH"});return{p:r.P.length,bad:r.bad.map(b=>b.why)}})())`, { v0: "Title: X\n" + t }));
  const a = r("Legalize marijuana and tax its sale."); assert.equal(a.p, 0); assert.ok(a.bad.length && /not modeled/.test(a.bad.join()), "legal sale is not silently dropped: " + a.bad);
  const b = r("Hire 1,000 police officers.", true); assert.equal(b.p, 0, "a federal bill cannot staff state police: " + JSON.stringify(b));
  const c = r("Hire 1,000 police officers."); assert.equal(c.p, 1);
});

test("M14 jurisdiction: Congress never passes police, prison or sentencing provisions", () => {
  const g = newGame("OH", "D", 12); idle(g, 80);
  const n = g.run(`(()=>{let c=0;for(const id in G.S)for(const L of G.S[id].laws)if(L.fed)for(const it of L.items)if(["jus","prison","sent","mand","decrim","divert"].includes(it.p.t))c++;return c})()`);
  assert.equal(n, 0, "federal laws contain no state-justice provisions");
});

test("M14 phase 2: archive is durable beyond 1,500 and overflow becomes per-decade counts", () => {
  const g = newGame("OH", "D", 5); idle(g, 2);
  for (let i = 0; i < 9000; i++) g.run(`alog('elect','Landmark ${i}',{w:3})`);
  assert.ok(g.run("G.al.ev.length") <= 1000);
  const n = g.run("G.al.arc.length"), s = g.run("Object.values(G.al.sm||{}).reduce((a,o)=>a+Object.values(o).reduce((x,y)=>x+y,0),0)");
  assert.ok(n > 1500 && n <= 6000, "archive holds well over the old 1,500 cap: " + n);
  assert.equal(n + s + g.run("G.al.ev.length"), 9000 + g.run("G.al.ev.filter(e=>e.t.indexOf('Landmark')!=0).length"), "every landmark is in the live record, the archive or the decade counts");
});

test("M14 phase 2 justice accounting: prison admissions come from processed cases, never from arrests", () => {
  const g = newGame("AL", "D", 5); idle(g, 4);
  g.run(`(()=>{const s=G.S.AL,J=s.jx;enact(s,{p:[{t:"jus",k:"courts",d:-J.b0.c*.9}],dl:0},"Court cuts",G.n.q)})()`);
  for (let i = 0; i < 24; i++) {
    idle(g, 1);
    const r = JSON.parse(g.run(`JSON.stringify((()=>{const J=G.S.AL.jx;return{adm:J.adm,cv:J.cvA,pr:J.prA,cap:J.capC,cr:J.cr,bl:J.bl}})())`));
    assert.ok(r.pr <= r.cap * 1.0001, `processed ${r.pr} <= court capacity ${r.cap}`);
    assert.ok(r.cv <= r.pr * r.cr * 1.0001 + 1e-6, "convictions come from processed cases");
    assert.ok(r.adm <= r.cv * 1.0001 + 1e-6, `admissions ${r.adm} <= convictions ${r.cv}`);
  }
  const J = JSON.parse(g.run("JSON.stringify(G.S.AL.jx)"));
  assert.ok(J.bl > 1, "starving the courts builds a large backlog: " + J.bl);
  const base = newGame("AL", "D", 5); idle(base, 28);
  assert.ok(J.adm < base.run("G.S.AL.jx.adm") * 0.5, "far fewer prison admissions with 10% courts: " + J.adm + " vs " + base.run("G.S.AL.jx.adm"));
});

test("M14 phase 2 justice scope: substances, categories, places and zero units are honoured or refused", () => {
  const g = newGame("AL", "D", 3);
  const P = t => JSON.parse(g.run(`JSON.stringify((()=>{const r=parse(__qaData.v0,G.S.AL);return{p:r.P.map(p=>({t:p.t,cat:p.cat,sub:p.sub,cats:p.cats,rm:p.rm,m:p.m})),bad:r.bad.map(b=>b.why)}})())`, { v0: "Title: X\n" + t }));
  assert.deepEqual(P("Decriminalize possession of marijuana.").p.map(p => p.sub), ["m"]);
  assert.deepEqual(P("Decriminalize possession of hard drugs.").p.map(p => p.sub), ["h"]);
  assert.deepEqual(P("Decriminalize possession of drugs.").p.map(p => p.sub), ["all"]);
  assert.ok(/cannot tell cocaine/.test(P("Decriminalize possession of cocaine.").bad.join()), "a single hard drug is refused, not widened");
  assert.ok(/possession can be decriminalized/.test(P("Decriminalize drug trafficking.").bad.join()));
  assert.deepEqual(P("Divert violent offenders to probation.").p.map(p => p.cats), [["v"]], "violent diversion is violent only");
  assert.deepEqual(P("Divert non-violent offenders to treatment.").p.map(p => p.cats), [["p", "d"]]);
  assert.deepEqual(P("Increase sentences for violent and property crimes by 20%.").p.map(p => p.cat), ["v", "p"], "both categories are changed");
  assert.ok(/place inside the state/.test(P("Hire 500 police officers for Birmingham.").bad.join()), "geography is refused, not made statewide");
  assert.ok(/above zero/.test(P("Build 0 prison beds.").bad.join()) && /above zero/.test(P("Hire 0 police officers.").bad.join()));
  assert.ok(/nothing to end/.test(P("End mandatory minimum sentences for property crimes.").bad.join()), "cannot end a rule that is not in force");
  assert.ok(/already in force/.test(P("Impose mandatory minimums for violent crime.").bad.join()));
  assert.equal(P("End mandatory minimum sentences for drug offenses.").p.length, 1);
});

test("M14 phase 2 justice effects: substance scope, violent-only diversion, mandatory-minimum repeal semantics", () => {
  const run = (prov, q = 28) => { const g = newGame("AL", "D", 7); idle(g, 4); g.run(`(()=>{const s=G.S.AL;const P=${prov};if(P.length)enact(s,{p:P,dl:0},"Law",G.n.q)})()`); idle(g, q);
    return JSON.parse(g.run(`JSON.stringify((()=>{const J=G.S.AL.jx;return{d:J.O.d,inm:J.inm,len:J.len,mm:jxMM(G.S.AL)}})())`)); };
  const base = run("[]"), mj = run(`[{t:"decrim",sub:"m"}]`), all = run(`[{t:"decrim",sub:"all"}]`);
  assert.ok(mj.d < base.d && all.d < mj.d, `marijuana-only cuts drug offenses less than all drugs: ${base.d} > ${mj.d} > ${all.d}`);
  assert.ok(base.inm.d - mj.inm.d < base.inm.d - all.inm.d, "and empties fewer drug prison places");
  /* compared at 16 quarters, before the state's own legislature passes justice laws of its own (the base world gets "Safe Streets" at quarter 17, the other one at 31), which would move every category */
  const base16 = run("[]", 16), dv = run(`[{t:"divert",cats:["v"]}]`, 16);
  assert.ok(dv.inm.v < base16.inm.v * .85 && Math.abs(dv.inm.p - base16.inm.p) < base16.inm.p * .06 && Math.abs(dv.inm.d - base16.inm.d) < base16.inm.d * .06, "violent-only diversion changes violent prison places only");
  const endProp = run(`[{t:"mand",cat:"p",rm:1}]`);
  assert.ok(Math.abs(endProp.len - base.len) < 1e-9 && Math.abs(endProp.inm.p - base.inm.p) < 1e-6, "ending a mandatory minimum that is not in force changes nothing");
  assert.deepEqual(base.mm, { v: 1, p: 0, d: 1 });
  const endDrug = run(`[{t:"mand",cat:"d",rm:1}]`); assert.ok(endDrug.inm.d < base.inm.d, "ending a real one shortens drug sentences");
  // repeal restores the baseline rule
  const g = newGame("AL", "D", 7); idle(g, 4);
  const id = g.run(`(()=>{const s=G.S.AL;return enact(s,{p:[{t:"mand",cat:"d",rm:1}],dl:0},"End",G.n.q).id})()`); idle(g, 2);
  assert.equal(g.run("jxMM(G.S.AL).d"), 0); g.run(`repealLaw(G.S.AL,${id})`); assert.equal(g.run("jxMM(G.S.AL).d"), 1, "repeal brings the mandatory minimum back");
});

test("M14 phase 2 justice history stores the capacity of each quarter, not today's", () => {
  const g = newGame("AL", "D", 5); idle(g, 4);
  g.run(`(()=>{const s=G.S.AL;enact(s,{p:[{t:"prison",beds:Math.round(s.jx.cap0*.2),len:8}],dl:0},"Beds",G.n.q)})()`); idle(g, 14);
  const caps = JSON.parse(g.run("JSON.stringify(G.S.AL.jx.h.map(r=>r[8]))"));
  assert.ok(caps.every(c => c > 0) && caps[0] == caps[3] && caps[caps.length - 1] > caps[0] * 1.15, "history shows the beds opening: " + caps.join(","));
  g.run("tab='Justice';JSUB='st';G.home='AL';render()"); assert.ok(!/NaN|undefined/.test(g.el("app").innerHTML));
});
