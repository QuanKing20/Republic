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
    out[name] = JSON.parse(g.run(`JSON.stringify((()=>{const s=G.snap[G.snap.length-1],before=G.grp.lab.rel;const rx=grpJudge(s,{du:${du},dp:0,dh:0});return{d:G.grp.lab.rel-before,rx,cha:G.grp.cha.rel,saved:s.rx}})())`)); }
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
