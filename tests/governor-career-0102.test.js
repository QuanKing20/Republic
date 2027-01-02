"use strict";
// Faults found in a career played by hand as governor of Pennsylvania (2027-01-02), each with the state that produced it.
const test = require("node:test"), assert = require("node:assert/strict"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const ROOT = path.join(__dirname, "..", "desktop-preview");
function career(cfg) {
  const noop = () => {}, node = { style: { setProperty: noop }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, removeAttribute: noop, getAttribute: () => null, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop };
  const ctx = vm.createContext({ MutationObserver: class { observe() {} disconnect() {} }, console, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, performance, location: { search: "", protocol: "http:", href: "http://localhost/" }, document: { documentElement: node, body: node, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => node }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop, requestAnimationFrame: noop, addEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }), navigator: {} });
  ctx.window = ctx;
  for (const m of fs.readFileSync(path.join(ROOT, "index.html"), "utf8").matchAll(/<script src="([^"]+)"/g)) { if (["src/main.js", "src/install.js"].includes(m[1])) continue; vm.runInContext(fs.readFileSync(path.join(ROOT, m[1]), "utf8"), ctx, { filename: m[1] }); }
  const run = s => vm.runInContext(s, ctx);
  run("render=()=>{};startFresh();newGame(" + JSON.stringify({ nm: "Bal", pt: "D", start: "office", age: 40, se: "safe", ...cfg }) + ");G.intro=0;MN.on=0;G.en=null;");
  return run;
}
const start = (st = "PA", sd = 7, pt = "R") => career({ st, pt, sd, nm: "Nora Whitlock", age: 45 });
const gov = (st, sd, pt) => { const r = start(st, sd, pt); r(`setExec("gov",G.me,"defeated");G.me.tm=1;G.off=1;syncSeat();exStale();officeStaffing();G.mm=[]`); return r; };
// Since 2027-01-02 a Senate of the other party confirms about three in four names, as real ones do (docs/research/cabinet-and-attorney-general.md), so a refusal needs a Senate that is at odds with this governor as well:
// every member of the other party, well to its side, and on bad terms with them.
const HOSTILE = `members("SS").forEach(m=>{if(!m.P){m.p="D";m.ideo=-.9;m.rel=-70}});G.ld.SS.maj="D";for(const a of ags("S")){a.head=null;openNom("S",a)}`;
const J = (r, c) => JSON.parse(r(`JSON.stringify((()=>{${c}})())`));

test("staff send only names with the votes, and say which posts they leave and why", () => {
  let left = 0, sent = 0;
  for (const sd of [5, 6, 7, 8]) {
    const r = gov("PA", sd, "R"); r(HOSTILE);
    const before = J(r, `return G.ex.nom.filter(n=>n.l=="S"&&n.st=="pick"&&!n.jud).length`);
    const out = J(r, `const x=staffFill("S");return{x,open:G.ex.nom.filter(n=>n.l=="S"&&n.st=="pick"&&!n.jud).length,cross:ags("S").filter(a=>{const h=headOf(a);return h&&h.p!=="R"}).length}`);
    assert.ok(before >= 5); assert.deepEqual(out.x.no, [], "staff walked a nominee into a defeat they could count");
    assert.equal(out.open, before - out.x.yes.length, "a post left to the player keeps its list"); assert.ok(out.cross <= 1);
    left += out.open; sent += out.x.yes.length; if (out.open) assert.match(out.x.say, /Your staff sent nobody for .+(has the votes)/);
  }
  assert.ok(left > 0 && sent > 0, `left ${left}, sent ${sent}`);
});
test("a governor who did not run is not called defeated, and was nobody's opponent", () => {
  const r = start(); let seen = 0;
  for (const own of [0, 1]) {
    const o = J(r, `const old=mkExec("Governor","D",0);old.car=[];G.gov=old;const a=mkExec("Governor","D",0),b=mkExec("Governor","R",0),C=buildContest("gov",2030,{npc:1});C.seat=old;C.runs=${own ? "true" : "false"};C.hop={D:[${own ? "old" : "a"}],R:[b]};C.nom={D:${own ? "old" : "a"},R:b};C.ind=null;regCand(C,a);regCand(C,b);regCand(C,old);resolve(C);C.res.winner=b;C.res.w="R";applyContest(C,[]);return old.out.how`);
    assert.equal(o, own ? "defeated" : "retired"); seen++;
  }
  assert.equal(seen, 2);
  const m = J(r, `const old=mkExec("Governor","D",0);old.mem=[];G.gov=old;const b=mkExec("Governor","D",0),C=buildContest("gov",2034,{});b.mem=[];C.player=1;C.seat=old;C.runs=false;C.nom={D:b,R:G.me};C.hop={D:[b],R:[G.me]};C.ind=null;regCand(C,b);resolve(C);C.res.winner=G.me;C.res.w="R";applyContest(C,[]);return[old.mem.map(x=>x.t),b.mem.map(x=>x.t)]`);
  assert.ok(!m[0].some(t => /defeated them|ran against them/.test(t)), m[0].join()); assert.ok(m[1].some(t => /you defeated them for Governor/.test(t)), m[1].join());
  const p = J(r, `const w=mkExec("Governor","D",0);w.mem=[];const C=buildContest("gov",2034,{}),o=mkExec("Governor","R",0);C.player=1;C.out="primary";C.seat=w;C.runs=true;C.nom={D:w,R:o};C.hop={D:[w],R:[o]};C.ind=null;regCand(C,w);regCand(C,o);resolve(C);C.res.winner=w;C.res.w="D";G.gov=w;G.off=-1;applyContest(C,[]);return w.mem.map(x=>x.t)`);
  assert.ok(!p.some(t => /ran against them/.test(t)), "lost in the primary, so never faced the winner: " + p.join());
});
test("a governor's years in office follow the calendar", () => {
  const r = start(); // Pennsylvania elected its governor in November 2026
  const y = J(r, `const o=[];for(const q of [0,8,15]){G.n.q=q;o.push(servedYrs(G.gov))}G.n.q=23;const g=mkExec("Governor","D",0);g.car=[{q:15,t:"Became governor"}];G.gov=g;o.push(servedYrs(g));return o`);
  assert.deepEqual(y, [0, 2, 3, 1]);
});
test("the budget that passed is in the report, and no standoff follows it", () => {
  const r = gov("PA", 7, "R");
  const o = J(r, `G.dig=[];G.n.q=9;G.ex.bud={l:"S",fy:2030,st:"talks",req:Object.fromEntries(BAREA.map(k=>[k,0])),rd:1};bEnact(1,1);const d=G.dig.map(x=>x.t);for(const c of ["SH","SS"])members(c).forEach(m=>{if(!m.P)m.p="D"});const on=()=>{let n=0;for(let id=1;id<60;id++){G.me.id=id;G.me.budq=null;G.S.PA.res=-50;const k=G.sx.st.length;budTick();n+=G.sx.st.length-k;G.sx.st.length=k}G.me.id=0;return n};G.n.q=10;const near=on();G.n.q=14;const far=on();return{d,near,far}`);
  assert.ok(o.d.some(t => /The legislature passed your FY2030 budget after negotiation\./.test(t)), o.d.join()); assert.equal(o.near, 0); assert.ok(o.far > 0, "a later dispute can still come");
});
test("volunteers do not collect names for an election that is not next", () => {
  const r = gov("PA", 7, "R");
  const o = J(r, `G.me.ptk="gov";const run=q=>{G.n.q=q;G.me.pet={};for(let i=0;i<2;i++)balVolTick();return G.me.pet.gov||0};return[run(4),run(12),filingOpen(),balOf("PA","gov").sig]`);
  assert.equal(o[0], 0, "2028 elects no governor in Pennsylvania"); assert.ok(o[1] > 0, "in 2030 the drive goes on: " + o);
});
test("the reporter counts the governor's own laws, and the money button says what filing changes", () => {
  const r = gov("PA", 7, "R");
  const o = J(r, `G.done.push({id:9001,t:"Care Act",sp:{id:0},p:[{t:"sp",k:"hlt",d:50}],hist:[{ev:"law"}],st:"law",q:1});return[ownLawOn("hlt"),ownLawOn("edu")]`); assert.deepEqual(o, [true, false]);
  const s = start("PA", 7, "R"); assert.match(s(`fundNote("gov")`), /brings about \$\d+k now, and about \$\d+(\.\d+)?( million|k) once you have filed for governor\./); assert.equal(s(`fundNote("seat")`), "");
});
test("money the committee holds is shown at the top", () => {
  const r = gov("PA", 7, "R"); r(`G.cr=0;G.left={usd:26000,k:"gov",st:"PA",yr:2030,q:3}`);
const h = r(`dossierRibbonH(50)`); assert.match(h, /\$26k/);
});
test("a call about a nominee goes to someone who can be moved and says what it changed", () => {
  const r = gov("PA", 7, "R"); r(HOSTILE);
  const o = J(r, `const n=G.ex.nom.find(n=>n.l=="S"&&n.st=="pick"&&!n.jud),no=members("SS").filter(m=>!m.P).map(m=>({id:m.id,x:nomV(m,n.cands[0],"S",false).x})).filter(z=>z.x<=0).sort((a,b)=>b.x-a.x);return[pnClose(n.cands[0],"S"),no.map(z=>z.id),no.length]`);
  assert.ok(o[2] > 1); assert.equal(o[0][0], o[1][0]); assert.equal(o[0].length, o[2]);
});
test("a finding after the dismissal speaks for the governor", () => {
  const src = fs.readFileSync(path.join(ROOT, "src/stories.js"), "utf8"); assert.match(src, /f\.why==="the contract allegations"\)f\.fx=2/);
  const r = gov("PA", 7, "R"); assert.match(r(`firedSays({why:"the contract allegations",fx:2})`), /finding against them is public/); assert.match(r(`firedSays({why:"the contract allegations",fx:0})`), /before anything was proved/);
});
test("the home House district stays the same while leanings drift, until the map changes", () => {
  const r = start("TX", 7, "D");
  const o = J(r, `homeHDset();const a=homeHD().dist;for(const m of G.USH)if(m.st==="TX"&&m.dist===a)m.dl+=40;const b=homeHD().dist,near=homeHDnear().dist;G.ap.TX++;const c=homeHD().dist;return{a,b,near,c}`);
  assert.equal(o.b, o.a); assert.notEqual(o.near, o.a, "the drift would have moved them before"); assert.equal(o.c, o.near);
});
test("the whip's count is the count every other card shows", () => {
  const r = start("PA", 7, "R"); let seen = 0;
  for (let q = 4; q < 60 && seen < 3; q++) {
    const o = J(r, `G.n.q=${q};G.inbox=[];const b=mkB("Road Safety Act",[{t:"sp",k:"inf",d:44,o:1}],G.me,h0(),G.bid++);fileBill(b,"SH",false);G.bills=[b];worldTick();const it=G.inbox.find(i=>/now has \\d+ Yea/.test(i.body||""));return it?{t:it.body,w:whipN(b,b.ch)}:null`);
    if (!o) continue; seen++; const m = /now has (\d+) Yeas?(?: and (\d+) undecided)?/.exec(o.t); assert.ok(Math.abs(+m[1] - o.w.yf) <= 1, o.t + JSON.stringify(o.w));
  }
  assert.ok(seen > 0, "no whip card came");
});
test("the approval chart draws nothing over quarters without an office", () => {
  const r = gov("PA", 7, "R");
  const h = r(`G.n.q=20;G.yrs=5;G.apH=Array.from({length:20},(_,i)=>50+i%3);G.apO=[8,9,10,11];cpRecordH()`);
  const L = [...h.matchAll(/<polyline points="([^"]+)" class="cp-line"/g)].map(m => m[1].split(" ").length); assert.deepEqual(L, [7, 9]);
});
test("whoever carried a bill is not called its missing vote", () => {
  const r = start("PA", 7, "R");
  const o = J(r, `const c=members("SS").find(m=>!m.P),d=members("SS").find(m=>!m.P&&m!==c),f=h=>fbEnd({id:1,sp:{id:0},org:"SH",ch:"SS",pass:{SH:1},carry:c.id,fbh:h,hist:[],why:"",p:[],ver:{},rc:[]},"SS");return[f(c.id),f(d.id)]`);
  assert.match(o[0], /carried it in the State Senate/); assert.doesNotMatch(o[0], /did not come/); assert.match(o[1], /did not come/);
});
