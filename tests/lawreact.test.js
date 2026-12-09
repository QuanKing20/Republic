// Interest groups answer what the player enacts: at passage by their stance on the text, six quarters later by whether the thing they care about improved.
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness.js");
const enactOwn = (g, text) => { g.run("G.cap=9;DR=null;render=function(){}"); g.run(`TXT=${JSON.stringify(text)};ICH="SH";an();intro()`);
  return JSON.parse(g.run(`JSON.stringify((()=>{const b=G.bills.find(x=>x.sp.id==0);if(!b)return null;b.fin=b.fin||b.p;const r0={lab:G.grp.lab.rel,cha:G.grp.cha.rel,ten:G.grp.ten.rel};lawOf(b,0);return{r0,r1:{lab:G.grp.lab.rel,cha:G.grp.cha.rel,ten:G.grp.ten.rel},gs:G.snap[G.snap.length-1].gs,dig:G.dig.map(d=>d.t).join(' | ')}})())`)); };
test("a minimum wage law pleases labor and angers business immediately, in the groups' own words", () => {
  const g = newGame("PA", "D", 21), r = enactOwn(g, "Title: Wage Act\nRaise the minimum wage by $1.50 an hour.");
  assert.ok(r, "the bill was filed"); assert.ok(r.gs.lab > .5 && r.gs.cha < -.5, JSON.stringify(r.gs));
  assert.ok(r.r1.lab > r.r0.lab + 3, "labor warms to you"); assert.ok(r.r1.cha < r.r0.cha - 3, "business cools");
  assert.match(r.dig, /Labor Federation welcomed it/); assert.match(r.dig, /Chamber of Commerce opposed it/);
});
test("six quarters later the groups judge results: a supporter turns on the sponsor when its own measure got worse, and credits it when better", () => {
  const out = {};
  for (const [name, du] of [["worse", 1.2], ["better", -1.2]]) { const g = newGame("PA", "D", 21); enactOwn(g, "Title: Wage Act\nRaise the minimum wage by $1.50 an hour.");
    out[name] = JSON.parse(g.run(`JSON.stringify((()=>{const s=G.snap[G.snap.length-1],before=G.grp.lab.rel;s.lg={6:{q:6,du:0,dp:0,dh:0,ev:{n:3,why:[]}}};const rx=grpJudge(s,{du:${du},dp:0,dh:0});return{d:G.grp.lab.rel-before,rx,cha:G.grp.cha.rel,saved:s.rx}})())`)); }
  assert.ok(out.worse.d < -2, "labor blames you when unemployment rose: " + out.worse.d); assert.match(out.worse.rx[0], /says it is not delivering/);
  assert.ok(out.better.d > 2, "labor credits you when unemployment fell"); assert.match(out.better.rx[0], /credits you/);
  assert.deepEqual(out.worse.saved, out.worse.rx, "the record keeps what was said");
});
test("the real review path applies the judgment once and shows it in the record", () => {
  const g = newGame("PA", "D", 21); enactOwn(g, "Title: Wage Act\nRaise the minimum wage by $1.50 an hour.");
  g.run("for(let i=0;i<8;i++){tick(1);G.inbox=[]}");
  const s = JSON.parse(g.run("JSON.stringify(G.snap.find(x=>x.t=='Wage Act'))"));
  assert.equal(s.done, 1); assert.ok(Array.isArray(s.rx), "reactions recorded after the review"); assert.ok(s.res && typeof s.res.du == "number");
  const rec = g.run("(()=>{const a=G.me.acc[G.me.acc.length-1];return JSON.stringify({a:a.t})})()"); assert.ok(rec.includes("Wage Act"));
});
test("side effects come from the economy model, not a script: a big minimum wage cut hospitality jobs against other states, and a harmless law names nothing", () => {
  const run = prov => { const g = newGame("PA", "D", 7); g.run("G.cap=9;render=function(){}");
    // stories are switched off: a company story ("Meridian Resorts closes its Pennsylvania operations") is a real hospitality shock and would be correctly reported as a side effect of nothing
    g.run("sxTick=function(){}");
    g.run("for(let i=0;i<4;i++){tick(1);G.inbox=[]}");
    g.run(`(()=>{const s=G.S.PA,P=${prov};if(P.length)enact(s,{p:P,dl:0},"Law",G.n.q);G.snap.push({q:G.n.q,t:"Probe",iss:[],u:s.u,pov:s.pov,h:s.h,nu:G.n.u,id:999,gs:{},ie:indNow()})})()`);
    g.run("for(let i=0;i<8;i++){tick(1);G.inbox=[]}"); return JSON.parse(g.run("JSON.stringify(G.snap.find(x=>x.id==999).se||null)")); };
  const mw = run(`[{t:"mw",d:4,o:1}]`), none = run("[]");
  assert.ok(Array.isArray(mw) && mw.some(x => /Hospitality/.test(x[0]) && x[1] < -4), "hospitality shrinks: " + JSON.stringify(mw)); assert.deepEqual(none, [], "a world with no new law shows no side effects");
});
test("the law ledger records effects at 2, 6 and 12 quarters (households, treasury, businesses) and the Almanac shows them", () => {
  const g = newGame("PA", "D", 21); enactOwn(g, "Title: Wage Act\nRaise the minimum wage by $1.50 an hour.");
  const at = n => JSON.parse(g.run(`JSON.stringify((()=>{for(let i=0;i<${n};i++){tick(1);G.inbox=[]}const s=G.snap.find(x=>x.t=='Wage Act');return{lg:s.lg,w:s.w,q:G.n.q-s.q,fi:!!s.fi,ie:!!s.ie}})())`));
  const a = at(3); assert.deepEqual(Object.keys(a.lg || {}), ["2"], "only the two-quarter check exists after three quarters"); assert.equal(a.fi, true); assert.equal(a.ie, true);
  const b = at(4); assert.deepEqual(Object.keys(b.lg).map(Number).sort((x, y) => x - y), [2, 6]); assert.equal(typeof b.w, "number", "the voters' verdict is kept");
  const c = at(6); assert.deepEqual(Object.keys(c.lg).map(Number).sort((x, y) => x - y), [2, 6, 12]);
  for (const k of ["2", "6", "12"]) { const e = c.lg[k]; assert.ok(["du", "dp", "dh", "dr"].every(f => Number.isFinite(e[f])), `${k}: finite measures ${JSON.stringify(e)}`); }
  assert.notDeepEqual(c.lg[2], c.lg[12], "the ledger shows change over time, not one repeated number");
  const html = g.run("(()=>{const s=G.snap.find(x=>x.t=='Wage Act');return lgRows(s)})()"); assert.match(html, /12 quarters/); assert.match(html, /Treasury: reserves against other states/); assert.match(html, /Voters’ verdict/);
});
test("an older save whose law was reviewed before the ledger existed still shows its six-quarter figures", () => {
  const g = newGame("PA", "D", 21);
  const html = g.run(`lgRows({q:0,t:'Old Act',done:1,res:{du:-0.4,dp:0.2,dh:0},rx:[]})`);
  assert.match(html, /−0\.4 pts|-0\.4 pts/); assert.match(html, /not yet/);
});
test("the ledger tells a story: verdict, who gained and who lost, household fifths, and the follow-up opens the drafting desk", () => {
  const g = newGame("PA", "D", 21); enactOwn(g, "Title: Wage Act\nRaise the minimum wage by $1.50 an hour.");
  g.run("for(let i=0;i<14;i++){tick(1);G.inbox=[]}G.en=null");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const s=G.snap.find(x=>x.t=='Wage Act');return{hq:s.lg[12].hq,story:lgStory(s),html:lgRows(s)}})())`));
  assert.equal(r.hq.length, 5); assert.ok(r.hq.every(Number.isFinite), "five household fifths measured");
  assert.ok(["good", "bad", "mixed", "hint", "flat", "thin"].includes(r.story.v.k), "a verdict (or an honest 'inconclusive') after twelve quarters: " + r.story.v.k); assert.equal(r.story.early, false);
  assert.ok(r.story.g.length + r.story.b.length > 0 || ["flat", "thin"].includes(r.story.v.k), "a verdict other than 'flat' names its winners or losers");
  assert.match(r.html, /Evidence: (low|moderate|fair)\./); assert.match(r.html, /Draft a repeal/); assert.match(r.html, /take-home pay by income fifth/);
  g.run("lgFollow(G.snap.find(x=>x.t=='Wage Act').id,'repeal')");
  assert.equal(g.run("tab"), "Draft"); assert.equal(g.run("TXT"), "Repeal the Wage Act."); assert.equal(g.run("TTL"), "Repeal of the Wage Act");
  // the drafted text is understood by the parser as a repeal of that very law
  const a = JSON.parse(g.run("JSON.stringify((()=>{dfSplit();const r=an();return DR?{p:DR.P.map(p=>p.t),bad:DR.bad.length}:null})())")); assert.ok(a && a.p.includes("repeal"), JSON.stringify(a));
});
test("a law enacted six quarters ago is 'too early' at two quarters and the ledger offers no follow-up yet", () => {
  const g = newGame("PA", "D", 21); enactOwn(g, "Title: Wage Act\nRaise the minimum wage by $1.50 an hour.");
  g.run("for(let i=0;i<3;i++){tick(1);G.inbox=[]}");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const s=G.snap.find(x=>x.t=='Wage Act');return{early:lgStory(s).early,v:lgStory(s).v.l,html:lgRows(s)}})())`));
  assert.equal(r.early, true); assert.equal(r.v, "Too early to judge"); assert.ok(!/Draft a repeal/.test(r.html));
});
test("verdicts: a treasury gain alone is not 'working'; losses without gains are 'backfiring'; mixed results name both sides", () => {
  const g = newGame("PA", "D", 21), V = lg => JSON.parse(g.run(`JSON.stringify(lgStory({lg:${JSON.stringify(lg)}}))`));
  const base = { du: 0, dp: 0, dh: 0, hq: [0, 0, 0, 0, 0], se: [] };
  const t = V({ 2: base, 6: { ...base, dr: 3 } }); assert.equal(t.v.k, "flat"); assert.match(t.v.l, /No visible effect on jobs or households/); assert.equal(t.g.length, 1);
  const b = V({ 6: { ...base, du: 0.8, hq: [-2, -1, 0, 0, 0] } }); assert.equal(b.v.k, "bad"); assert.ok(b.b.some(x => /lowest fifth/.test(x)), JSON.stringify(b.b));
  const m = V({ 6: { ...base, dp: -1, du: 0.6 } }); assert.equal(m.v.k, "mixed"); assert.equal(m.g.length, 1); assert.equal(m.b.length, 1);
  assert.equal(V({ 2: base }).v.k, "early");
});
test("colleagues who voted for a law remember whether it worked: credit when it did, blame when it backfired, felt once per verdict", () => {
  const g = newGame("PA", "D", 21); enactOwn(g, "Title: Wage Act\nRaise the minimum wage by $1.50 an hour.");
  // the law's snapshot keeps the final roll call's Yea voters (lawOf), so the reaction knows whom to credit or blame
  const cap = JSON.parse(g.run(`JSON.stringify((()=>{G.cap=9;const ids=members('SH').filter(m=>!m.P).slice(0,5).map(m=>m.id);const b=mkB('Capture Act',[{t:'sp',k:'inf',d:5,o:1}],{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,'SH',false);b.fin=b.p;b.rcl={ch:'SH',y:[...ids,0],n:[],p:[],nv:[]};lawOf(b,0);return{ids,vy:G.snap.find(x=>x.t=='Capture Act').vy}})())`));
  assert.deepEqual(cap.vy, cap.ids, "the player's own id 0 is never stored");
  g.run("G.snap.find(x=>x.t=='Wage Act').vy=members('SH').filter(m=>!m.P).slice(5,15).map(m=>m.id)");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const s=G.snap.find(x=>x.t=='Wage Act');if(!s.vy||!s.vy.length)return{none:1};const id=s.vy.find(i=>who(i)&&!who(i).P),m=who(id),n0=(m.mem||[]).length;
   const mk=(du)=>({...s,lg:{6:{q:6,du,dp:0,dh:0,hq:[0,0,0,0,0],se:[],ev:{n:3,why:[]}}}});
   Object.assign(s,{lg:{6:{q:6,du:.9,dp:.9,dh:0,hq:[0,0,0,0,0],se:[],ev:{n:3,why:[]}}}});lgRemember(s,6);const a=(m.mem||[]).slice(n0);lgRemember(s,6);const again=(m.mem||[]).length-n0;
   Object.assign(s,{lg:{6:{q:6,du:.9,dp:.9,dh:0,hq:[0,0,0,0,0],se:[],ev:{n:3,why:[]}},12:{q:12,du:-.9,dp:-.9,dh:0,hq:[0,0,0,0,0],se:[],ev:{n:3,why:[]}}}});lgRemember(s,12);const b=(m.mem||[]).slice(n0+a.length);
   return{voters:s.vy.length,a:a.map(x=>[x.k,x.w,x.t]),again,b:b.map(x=>[x.k,x.w])}})())`));
  assert.equal(r.none, undefined, "the roll call of the law was stored"); assert.ok(r.voters > 3);
  assert.deepEqual(r.a.map(x => x[0]), ["slight"]); assert.equal(r.a[0][1], -1.5); assert.match(r.a[0][2], /backfired/);
  assert.equal(r.again, 1, "the same verdict is not remembered twice");
  assert.deepEqual(r.b, [["help", .75]], "when the verdict turns, the colleague credits it at half strength");
});
test("placebo: a law that does nothing is rarely judged to work or backfire, and a real shift is detected (the ledger is calibrated, not just confident)", () => {
  const out = { decisive: 0, good: 0, flat: 0, soft: 0, n: 0 }; let power = null;
  for (const [st, pt, sd] of [["OH", "D", 1], ["PA", "D", 2], ["TX", "R", 3], ["NE", "R", 4], ["OH", "D", 5], ["PA", "D", 6], ["TX", "R", 7], ["NE", "R", 8], ["OH", "D", 9], ["PA", "D", 10]]) {
    const g = newGame(st, pt, sd); g.run("render=function(){};lbills=function(){};G.en=null");
    for (let i = 0; i < 12; i++) g.run("tick(1);G.inbox=[]");
    g.run("(()=>{const h=h0();G.snap.push({q:G.n.q,t:'Null Act',iss:[],u:h.u,pov:h.pov,h:h.h,nu:G.n.u,id:999,fi:fiNow(),hq:hhNow(),ie:indNow(),pt:trSlope(),o0:othersAvg(),bv:lgVals(),gs:{},vy:[]})})()");
    for (let i = 0; i < 13; i++) g.run("tick(1);G.inbox=[];G.en=null");
    const k = g.run("lgStory(G.snap.find(x=>x.t=='Null Act')).v.k"); out.n++; if (k == "good" || k == "bad") out.decisive++; else out.soft++; if (k == "good") out.good++; if (k == "flat") out.flat++;
    if (sd == 1) power = JSON.parse(g.run("JSON.stringify((()=>{const s=G.snap.find(x=>x.t=='Null Act');const h=h0();h.u+=3;h.pov+=2.5;const o=lgContext;lgContext=()=>({impl:1,court:0,ov:[],shock:null});lawLedger(s,12);lgContext=o;const t=lgStory(s);return{k:t.v.k,b:t.b.length}})())"));
  }
  assert.ok(out.decisive <= 3, `a null law got a decisive verdict in ${out.decisive} of ${out.n} runs`); assert.ok(out.good <= 1, `a null law was called working in ${out.good} of ${out.n} runs`); assert.ok(out.soft >= 7, `most null laws show no effect or too little evidence: ${out.soft} of ${out.n}`);
  assert.equal(power.k, "bad", "a three-point rise in unemployment with higher poverty is detected as backfiring"); assert.ok(power.b >= 2);
});
test("evidence strength drops when a law is only partly in force, shares its period with other laws, or meets a national swing", () => {
  const g = newGame("PA", "D", 21), lv = c => JSON.parse(g.run(`JSON.stringify((()=>{const h=h0(),s={q:0,t:'T',nu:G.n.u,u:h.u,pov:h.pov,h:h.h};const orig=lgContext;lgContext=()=>(__qaData.c);const e=lawLedger(s,12);lgContext=orig;return e.ev})())`, { c }));
  const base = lv({ impl: 1, court: 0, ov: [], shock: null }), part = lv({ impl: .5, court: 0, ov: [], shock: null }), ov = lv({ impl: 1, court: 0, ov: ["A", "B", "C"], shock: null }), sh = lv({ impl: 1, court: 1, ov: [], shock: 2 });
  assert.ok(part.n < base.n && /50% of its provisions/.test(part.why.join(" "))); assert.ok(ov.n < base.n && /3 other laws/.test(ov.why.join(" "))); assert.ok(sh.n < base.n && /court/.test(sh.why.join(" ")) && /national swing/.test(sh.why.join(" ")));
});

test("weak evidence: colleagues remember nothing when the ledger cannot pin the outcome on the law; shared evidence gives less credit; groups weigh unclear results less (BL-036/037)", () => {
  const g = newGame("PA", "D", 21); enactOwn(g, "Title: Wage Act\nRaise the minimum wage by $1.50 an hour.");
  g.run("G.snap.find(x=>x.t=='Wage Act').vy=members('SH').filter(m=>!m.P).slice(5,15).map(m=>m.id)");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const s=G.snap.find(x=>x.t=='Wage Act'),id=s.vy.find(i=>who(i)&&!who(i).P),m=who(id),n0=(m.mem||[]).length;
   const E=(n,ov)=>({6:{q:6,du:.9,dp:.9,dh:0,hq:[0,0,0,0,0],se:[],ev:{n,why:[]},cx:{ov:ov}}});
   s.lg=E(3,[]);const strong=lgConf(s).w;s.lg=E(3,['A','B']);const shared=lgConf(s).w;s.lg=E(1,[]);const weak=lgConf(s).w;
   s.lg=E(1,[]);delete s.vc;lgRemember(s,6);const a=(m.mem||[]).length-n0;
   s.lg=E(2,['A']);delete s.vc;lgRemember(s,6);const mid=(m.mem||[]).slice(n0)[0];
   s.lg=E(3,[]);delete s.vc;lgRemember(s,6);const b=(m.mem||[]).slice(n0)[1];
   const gl=(n)=>{s.lg=E(n,[]);const b0=G.grp.lab.rel;grpJudge(s,{du:1.2,dp:0,dh:0});const d=G.grp.lab.rel-b0;G.grp.lab.rel=b0;return d};
   return{strong,shared,weak,a,mid:mid&&[mid.k,mid.w],b:b&&[b.k,b.w,b.t],dWeak:gl(1),dStrong:gl(3)}})())`));
  assert.equal(r.strong, 1); assert.ok(r.shared < r.strong && r.shared > 0, "overlapping laws share the credit: " + r.shared); assert.ok(r.weak < .3);
  assert.equal(r.a, 0, "thin evidence: no memory at all");
  assert.equal(r.mid[0], "slight"); assert.ok(Math.abs(r.mid[1]) < 1.5 && Math.abs(r.mid[1]) >= .6, "fair evidence shared with another law: partial blame " + r.mid[1]);
  assert.equal(r.b[1], -1.5); assert.match(r.b[2], /backfired/);
  assert.ok(Math.abs(r.dWeak) < Math.abs(r.dStrong) * .75, "groups weigh unclear results less: " + [r.dWeak, r.dStrong]);
});
test("law.ledger-null: a ledger entry with no baseline estimate cannot claim Working, Backfiring or Mixed; it says the evidence is too thin", () => {
  const g = newGame("PA", "D", 21);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const mk=(n,bv)=>({q:0,t:'A',id:1,iss:[],lg:{6:{q:6,du:-1.2,dp:-1.2,dh:0,hq:[0,0,0,0,0],se:[],ev:{n,why:[]}}}});
    const strong=lgStory(mk(3)),thin=lgStory(mk(1));
    const s=G.snap.find(x=>x)||null;return{strong:strong.v.k,thin:thin.v.k,thinL:thin.v.l,flag:thin.thin}})())`));
  assert.equal(r.strong, "good"); assert.equal(r.thin, "thin"); assert.match(r.thinL, /too thin/); assert.equal(r.flag, true);
  // the real path: lawLedger on a snapshot without a baseline records a low evidence score that says why
  const w = JSON.parse(g.run(`JSON.stringify((()=>{const h=h0();const s={q:G.n.q,t:'Null Act',iss:[],u:h.u,pov:h.pov,h:h.h,nu:G.n.u,id:99998,gs:{},vy:[]};G.snap.push(s);for(let i=0;i<14;i++){tick(1);G.inbox=[]}const e=s.lg&&s.lg[6];return{n:e&&e.ev.n,why:e&&e.ev.why.join('|'),k:lgStory(s).v.k}})())`));
  assert.ok(w.n <= 1, "evidence score: " + w.n); assert.match(w.why, /no baseline estimate/); assert.ok(["thin", "flat", "hint", "early"].includes(w.k), "never a causal verdict: " + w.k);
});

test("an unmatched ledger entry cannot attribute a signal even with a complete baseline", () => {
  const g = newGame("PA", "D", 21);
  const result = g.run(`JSON.stringify((()=>{const h=h0(),s={q:G.n.q,t:"Unlinked Act",id:99999,iss:[],u:h.u,pov:h.pov,h:h.h,nu:G.n.u,pt:{u:0,p:0,h:0},o0:othersAvg(),bv:lgVals()};
    const e=lawLedger(s,6);Object.assign(e,{du:3,dp:0,dh:0,dr:0,hq:[],se:[]});
    return {matched:e.cx.matched, confidence:lgConf(s), actual:lgStory(s).v.k, recordedSignal:lgStory(s).b[0]}})())`);
  const parsed = JSON.parse(result);
  assert.equal(parsed.matched, false);
  assert.equal(parsed.confidence.w, 0);
  assert.equal(parsed.actual, "thin");
  assert.match(parsed.recordedSignal, /unemployment rose/);
});
