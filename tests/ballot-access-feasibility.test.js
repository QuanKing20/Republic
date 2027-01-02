"use strict";
// Play-it-out check: for every state and office that asks for petition signatures, a new career that starts at the usual time (first quarter of 2027)
// and spends its schedule slots on signatures reaches the number before filing closes. Uses the real drive actions, not the game's yield formula.
const test = require("node:test"), assert = require("node:assert/strict"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
function runtime(root) {
  const noop = () => {}, node = { style: { setProperty: noop }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, removeAttribute: noop, getAttribute: () => null, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop };
  const ctx = vm.createContext({ MutationObserver: class { observe() {} disconnect() {} }, console, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, performance, location: { search: "", protocol: "http:", href: "http://localhost/" }, document: { documentElement: node, body: node, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ ...node }) }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, setTimeout: noop, clearTimeout: noop, requestAnimationFrame: noop, addEventListener: noop, innerWidth: 1600, innerHeight: 1000, navigator: {}, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }) });
  ctx.window = ctx;
  for (const m of fs.readFileSync(path.join(root, "index.html"), "utf8").matchAll(/<script src="([^"]+)"/g)) { if (["src/main.js", "src/install.js"].includes(m[1])) continue; vm.runInContext(fs.readFileSync(path.join(root, m[1]), "utf8"), ctx, { filename: m[1] }); }
  return (s) => vm.runInContext(s, ctx);
}

const ROOT = path.join(__dirname, "..", "desktop-preview");
const STATES = "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
// 2027-01-02: signatures are wiped after every election, so names count only from the quarter in which the office is on the NEXT ballot. This test used to count
// every quarter since January 2027, across elections, and so missed that Virginia's governor could not be reached at all.
test("every office that asks for signatures can be reached before filing closes, from the first quarter in which they count", () => {
  const rows = [], bad = [], paid = [];
  for (const st of STATES) {
    const run = runtime(ROOT);
    run('render=()=>{};startFresh();newGame(' + JSON.stringify({ st, pt: "D", sd: 81, nm: "Feas", start: "office", age: 40, se: "comp" }) + ');G.intro=0;MN.on=0;G.en=null;G.inbox=[];');
    for (const k of ["ss", "ush", "uss", "gov"]) {
      const need = run(`balOf("${st}","${k}").sig`); if (!need) continue;
      const yr = run(`calNext("${k}")`), from = run(`(()=>{const q=G.n.q;let i=0;for(;i<60;i++){G.n.q=i;if(NEXTY()===${yr})break}G.n.q=q;return i})()`), close = (yr - 2027) * 4 + run(`filQ("${st}",${yr})`), quarters = Math.max(0, close - from + 1), avail = quarters * run("slotMax()");
      run('G.me.pet={};G.me.nid=0;G.stf=0;G.cr=0;G.n.q=' + from); let used = 0;
      const open = run("filingOpen"); run("filingOpen=()=>true");
      for (let i = 0; i < 400 && run(`petHave(balKey("${k}"))`) < need; i++) { run('G.cap=9'); run(`balDrive("${k}")`); used++; }
      // Volunteers add names each quarter on their own once the first drive has started the petition (balVolTick): the slots a candidate still needs are
      // those the volunteers do not cover. Measured with the real functions: one drive's yield, and balVol() per quarter for the quarters after the first.
      const yieldPer = need / used, vol = run(`balVol("${k}")`), covered = Math.max(0, quarters - 1) * vol, slots = Math.max(1, Math.ceil(Math.max(0, need - covered) / yieldPer));
      rows.push([st, k, need, yr, used, avail, slots, vol]);
      run("G.n.q=0");
      // Virginia and New Jersey vote every year, so names count for two quarters only (Virginia's law is stricter still: from January 1 of the election year, Va. Code 24.2-506).
      // A newcomer with no staff and no name cannot do that alone there: a petition firm has to cover the rest, at a price a campaign can raise.
      if (quarters <= 2 && used > avail) { const rest = need - Math.floor(avail * yieldPer), price = run("FIRM$") * rest; paid.push(`${st} ${k}`); assert.ok(run(`(()=>{const q=G.n.q;G.n.q=${from};G.me.pet={};const f=balFirm("${k}");G.n.q=q;return!!f})()`), `${st} ${k}: no petition firm is offered`); if (price > (need > 5000 ? 80 : 20)) bad.push(`${st} ${k}: a petition firm asks $${Math.round(price)}k for the rest`); continue; }
      if (used > avail) bad.push(`${st} ${k}: ${need} names need ${used} slots alone, ${avail} exist`);
      if (quarters > 1 && slots > avail * 0.5) bad.push(`${st} ${k}: ${slots} of ${avail} slots even with volunteers (limit half)`);
      run('filingOpen=function(){const ny=NEXTY();return G.n.q-(ny-2027)*4<=filQ(G.home,ny)}');
    }
  }
  assert.ok(rows.length >= 80, "checked " + rows.length + " offices");
  assert.deepEqual(bad, [], "offices that cannot be reached in time");
  assert.deepEqual(paid, ["NJ ush", "NJ uss", "NJ gov", "VA ush", "VA uss", "VA gov"], "only these leave two quarters, so they need a petition firm as well");
  if (process.env.FEAS_TABLE) console.log(rows.map(r => r.join(" ")).join("\n"));
});
test("a citizen can collect the seat's signatures before filing closes in every state", () => {
  const bad = [];
  for (const st of STATES) {
    const run = runtime(ROOT);
    run('render=()=>{};startFresh();newGame(' + JSON.stringify({ st, pt: "D", sd: 82, nm: "Cit", start: "citizen", age: 40, se: "comp" }) + ');G.intro=0;MN.on=0;G.en=null;G.inbox=[];');
    const need = run("grSigNeed()"); if (!need) continue;
    const yr = run('calNext("seat")'), dl = (yr - 2027) * 4 + run(`filQ("${st}",${yr})`), have = () => run("(G.me.gr&&G.me.gr.sig)||0");
    for (let q = 0; q <= dl && have() < need; q++) {
      run("G.cap=slotMax()");
      for (let t = 0; t < 9 && have() < need && run("G.cap>0"); t++) { const b = have(); run('grPetition("walk")'); if (have() === b) break; }
      if (have() < need) run("G.inbox=[];tick(1);G.inbox=[]");
    }
    if (have() < need) bad.push(`${st}: ${have()} of ${need} names by the close of filing for ${yr}`);
  }
  assert.deepEqual(bad, [], "citizens who cannot qualify in time");
});
test("volunteers add names each quarter by themselves once a drive has started, and stop when the petition is complete or filing has closed", () => {
  const run = runtime(ROOT);
  run('render=()=>{};startFresh();newGame(' + JSON.stringify({ st: "TX", pt: "D", sd: 83, nm: "Vol", start: "office", age: 40, se: "comp" }) + ');G.intro=0;MN.on=0;G.en=null;G.inbox=[];G.me.pet={};G.stf=0;');
  assert.equal(run('balVolTick(),petHave("ss")'), 0, "no names before the player has started collecting");
  run('G.cap=9;balDrive("ss")'); const after = run('petHave("ss")'), per = run('balVol("ss")');
  assert.ok(per > 0);
  run("G.inbox=[];tick(1);G.inbox=[]"); assert.equal(run('petHave("ss")'), after + per, "one quarter adds the volunteers' names");
  run('G.stf=2'); assert.ok(run('balVol("ss")') > per, "staff add names");
  run('G.me.pet.ss=balOf(G.home,"ss").sig'); const full = run('petHave("ss")'); run("G.inbox=[];tick(1);G.inbox=[]"); assert.equal(run('petHave("ss")'), full, "nothing added once the petition is complete");
});
test("a newcomer in North Dakota, which elects half its House at a time, is recruited for a seat on that year's ballot", () => {
  const run = runtime(ROOT);
  for (const sd of [81, 82, 83, 84]) {
    run('render=()=>{};startFresh();newGame(' + JSON.stringify({ st: "ND", pt: "D", sd, nm: "Cit", start: "citizen", age: 40, se: "comp" }) + ');G.intro=0;MN.on=0;G.en=null;G.inbox=[];');
    for (const y of [2028, 2030, 2032]) assert.equal(run(`seatUpC("ND","SH",${y},recruitSeat(G.me,${y}))`), true, sd + " " + y);
  }
});
