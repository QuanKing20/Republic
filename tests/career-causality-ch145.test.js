"use strict";
// CH145 career causality: promises and endorsements must end in a recorded, explained result; leaving office closes promises that need a seat;
// the replay of the same career is byte-exact. Each test fails on the pre-fix code (see PR).
const test = require("node:test"), assert = require("node:assert/strict"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
// The shipped game is desktop-preview/: load exactly the scripts its index.html loads (as candidate-qa/ch143-long-horizon.cjs does).
function runtime(root) {
  const noop = () => {}, node = { style: { setProperty: noop }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, removeAttribute: noop, getAttribute: () => null, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop };
  const ctx = vm.createContext({ MutationObserver: class { observe() {} disconnect() {} }, console, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, performance, location: { search: "", protocol: "http:", href: "http://localhost/" }, document: { documentElement: node, body: node, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ ...node }) }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, setTimeout: noop, clearTimeout: noop, requestAnimationFrame: noop, addEventListener: noop, innerWidth: 1600, innerHeight: 1000, navigator: {}, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }) });
  ctx.window = ctx;
  for (const m of fs.readFileSync(path.join(root, "index.html"), "utf8").matchAll(/<script src="([^"]+)"/g)) { if (["src/main.js", "src/install.js"].includes(m[1])) continue; vm.runInContext(fs.readFileSync(path.join(root, m[1]), "utf8"), ctx, { filename: m[1] }); }
  return (s, data) => { if (data === undefined) return vm.runInContext(s, ctx); ctx.__qaData = JSON.parse(JSON.stringify(data)); try { return vm.runInContext(s, ctx); } finally { delete ctx.__qaData; } };
}
const ROOT = path.join(__dirname, "..", "desktop-preview");
const game = (seed = 11) => { const run = runtime(ROOT); run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st: "OH", pt: "D", sd: seed, nm: "Causality QA", start: "office", age: 35 }) + ");G.intro=0;MN.on=0"); return { run }; };

test("an endorsed member who loses the race closes the endorsement as Lost, with a cost in the member's memory and in the press", () => {
  const g = game();
  const r = JSON.parse(g.run(`(()=>{const m=G.leg.find(x=>!x.P&&x.id);const d=mkDeal({k:"endorse",by:"me",mid:m.id,yr:2027,t:"endorse "+m.nm});
    const k0=G.rep.k,b0=G.rep.b,p0=G.pub.length;retire(m,"defeated","Lost the State House seat");endorseSettle(2028);
    return JSON.stringify({st:d.st,why:d.why,end:d.end,k:G.rep.k-k0,b:G.rep.b-b0,pub:G.pub.length-p0,mem:(m.mem||[]).some(e=>/lost the race you endorsed/.test(e.t||e.tx||JSON.stringify(e)))})})()`));
  assert.equal(r.st, "lost"); assert.match(r.why, /lost the race/); assert.equal(r.end, 0);
  assert.equal(r.k, 0, "an endorsement is not a promise: credibility is untouched"); assert.equal(r.b, 0);
  assert.ok(r.pub >= 1, "the press records whom you endorsed"); assert.ok(r.mem, "the member remembers");
});

test("an endorsed member who wins a seat closes the endorsement as Won and remembers who helped", () => {
  const g = game();
  const r = JSON.parse(g.run(`(()=>{const m=G.leg.find(x=>!x.P&&x.id);const d=mkDeal({k:"endorse",by:"me",mid:m.id,yr:2027,t:"endorse "+m.nm});
    m.mv=2028;endorseSettle(2028);return JSON.stringify({st:d.st,why:d.why})})()`));
  assert.equal(r.st, "won"); assert.match(r.why, /won/);
});

test("an endorsement that never meets a race is void after twenty quarters, never open forever", () => {
  const g = game();
  const r = JSON.parse(g.run(`(()=>{const m=G.leg.find(x=>!x.P&&x.id);const d=mkDeal({k:"endorse",by:"me",mid:m.id,yr:2027,t:"endorse "+m.nm});
    endorseSettle(2028);const a=d.st;G.n.q+=20;endorseSettle(2048);return JSON.stringify({a,b:d.st,why:d.why})})()`));
  assert.equal(r.a, "open", "an unrelated election does not settle it");
  assert.equal(r.b, "void"); assert.match(r.why, /never entered/);
});

test("a promise tied to a bill that left the docket is void with a reason and an end quarter", () => {
  const g = game();
  const r = JSON.parse(g.run(`(()=>{const m=G.leg.find(x=>!x.P&&x.id);const d=mkDeal({k:"trade",by:"me",mid:m.id,bill:987654,t:"vote for Ghost Act",side:1});
    G.done.unshift({id:987654,st:"dead",sp:{id:m.id},t:"Ghost Act",p:[]});voidDeals();return JSON.stringify({st:d.st,why:d.why,end:d.end})})()`));
  assert.equal(r.st, "void"); assert.match(r.why, /died before the vote/); assert.equal(r.end, 0);
});

test("leaving office closes constituent promises as void instead of breaking them, and no new pledge is accepted", () => {
  const g = game();
  const r = JSON.parse(g.run(`(()=>{const c=G.con[0];const d=mkDeal({k:"pledge",by:"me",mid:0,cid:c.id,iss:c.iss,t:"act on housing for "+c.nm,due:G.n.q+6});
    G.off=-1;const b0=G.rep.b;pledgesDue();
    const it=post("con",{key:"x1",cid:c.id,t:"Letter",body:"b",opts:[{id:"pledge",l:"p"}]});G.off=-1;const n0=G.dl.length;inboxAct(it.id,"pledge");
    return JSON.stringify({st:d.st,why:d.why,broke:G.rep.b-b0,newDeals:G.dl.length-n0,res:it.res})})()`));
  assert.equal(r.st, "void"); assert.match(r.why, /left office/); assert.equal(r.broke, 0);
  assert.equal(r.newDeals, 0); assert.match(r.res, /no office/);
});

test("a twelve-quarter career played without clearing the inbox ends with no promise open past its date and no unexplained void", () => {
  const g = game(1219);
  g.run(`(()=>{for(let q=0;q<12;q++){for(const it of openI().slice()){if(["sx","run","camp","sto"].includes(it.k))continue;inboxAct(it.id,it.opts[0].id)}tick(1)}})()`);
  const bad = JSON.parse(g.run(`JSON.stringify(G.dl.filter(d=>(d.st=="open"&&d.due!=null&&d.due<G.n.q)||(d.st=="void"&&(!d.why||d.end==null))).map(d=>d.k+":"+d.t+":"+d.st))`));
  assert.deepEqual(bad, []);
  assert.ok(g.run("G.dl.length") > 3, "the career actually made promises");
});

test("saving and loading mid-career and playing on reproduces the same bytes and RNG state", () => {
  const g = game(55);
  const play = n => g.run(`(()=>{for(let q=0;q<${n};q++){for(const it of openI().slice()){if(["sx","run","camp","sto"].includes(it.k))continue;inboxAct(it.id,it.opts[0].id)}tick(1)}return saveText()})()`);
  const mid = play(6), a = play(6);
  assert.ok(g.run("loadText(__qaData)", mid));
  const b = play(6);
  assert.equal(a, b);
});

// ---- CH146 integration: duplicates, controlled bill outcomes, old saves
test("settling twice never double-counts: memory, press and ledger change once", () => {
  const g = game();
  const r = JSON.parse(g.run(`(()=>{const m=G.leg.find(x=>!x.P&&x.id);mkDeal({k:"endorse",by:"me",mid:m.id,yr:2027,t:"endorse "+m.nm});
    retire(m,"defeated","Lost");endorseSettle(2028);const p=G.pub.length,d=G.dig.length,mem=(m.mem||[]).length;endorseSettle(2028);endorseSettle(2030);
    return JSON.stringify({p:G.pub.length-p,d:G.dig.length-d,mem:(m.mem||[]).length-mem,n:G.dl.filter(x=>x.k=="endorse"&&x.st=="lost").length})})()`));
  assert.deepEqual(r, { p: 0, d: 0, mem: 0, n: 1 });
});

test("a constituent pledge is kept when a bill on the issue reaches markup, and broken when the date passes without one", () => {
  const g = game(5);
  const r = JSON.parse(g.run(`(()=>{const c=G.con[0];G.n.q=4;
    const k=mkDeal({k:"pledge",by:"me",mid:0,cid:c.id,iss:c.iss,t:"act on it",due:G.n.q+6}),b=mkDeal({k:"pledge",by:"me",mid:0,cid:c.id,iss:c.iss,t:"act again",due:G.n.q+6});
    const bill=mkB("Controlled Act",[{t:"sp",k:c.iss,d:3,o:1}],G.me,h0(),G.bid++);bill.qn=G.n.q;bill.hist=[{ev:"intro"},{ev:"markup"}];G.bills.push(bill);
    pledgesDue();const a=[k.st,b.st];G.bills=G.bills.filter(x=>x!==bill);G.n.q=11;
    const late=mkDeal({k:"pledge",by:"me",mid:0,cid:c.id,iss:c.iss,t:"late",due:G.n.q-1});pledgesDue();return JSON.stringify({a,late:late.st,why:late.why})})()`));
  assert.deepEqual(r.a, ["kept", "kept"]);
  assert.equal(r.late, "broken"); assert.match(r.why, /no bill/);
});

test("a save from before this change (endorsement without a year, void promise without end or reason) loads and settles without drift", () => {
  const g = game(21);
  g.run(`(()=>{const m=G.leg.find(x=>!x.P&&x.id);G.dl.push({id:G.did++,q:0,st:"open",k:"endorse",by:"me",mid:m.id,t:"endorse "+m.nm});
    G.dl.push({id:G.did++,q:0,st:"void",k:"trade",by:"me",mid:m.id,bill:424242,t:"vote for Old Act"})})()`);
  const old = g.run("saveText()");
  const s = JSON.parse(old); assert.ok(s.G.dl.some(d => d.k === "endorse" && d.yr === undefined));
  assert.ok(g.run("loadText(__qaData)", old));
  const before = g.run("R");
  assert.equal(g.run("saveText()"), old, "loading must not change the save");
  assert.equal(g.run("R"), before, "loading must not consume rnd()");
  g.run(`(()=>{for(let q=0;q<4;q++)tick(1)})()`);
  const d = JSON.parse(g.run(`JSON.stringify(G.dl.filter(d=>d.t=="vote for Old Act")[0])`));
  assert.equal(d.st, "void"); assert.equal(typeof d.end, "number"); assert.ok(d.why, "the unexplained void now says why");
});
