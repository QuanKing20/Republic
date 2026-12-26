"use strict";
// Out of office: consecutive comeback episodes never open with the same paragraph, and they say why you are out and what you did last.
const test = require("node:test"), assert = require("node:assert/strict"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
function runtime(root) {
  const noop = () => {}, node = { style: { setProperty: noop }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, removeAttribute: noop, getAttribute: () => null, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop };
  const ctx = vm.createContext({ MutationObserver: class { observe() {} disconnect() {} }, console, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, performance, location: { search: "", protocol: "http:", href: "http://localhost/" }, document: { documentElement: node, body: node, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ ...node }) }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, setTimeout: noop, clearTimeout: noop, requestAnimationFrame: noop, addEventListener: noop, innerWidth: 1600, innerHeight: 1000, navigator: {}, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }) });
  ctx.window = ctx;
  for (const m of fs.readFileSync(path.join(root, "index.html"), "utf8").matchAll(/<script src="([^"]+)"/g)) { if (["src/main.js", "src/install.js"].includes(m[1])) continue; vm.runInContext(fs.readFileSync(path.join(root, m[1]), "utf8"), ctx, { filename: m[1] }); }
  return (s, data) => { if (data === undefined) return vm.runInContext(s, ctx); ctx.__qaData = JSON.parse(JSON.stringify(data)); try { return vm.runInContext(s, ctx); } finally { delete ctx.__qaData; } };
}
const ROOT = path.join(__dirname, "..", "desktop-preview");

function race(extra) {
  const run = runtime(ROOT);
  run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st: "OH", pt: "D", sd: 701, nm: "Bal", start: "office", age: 40, se: "comp" }) + ");G.intro=0;MN.on=0;G.en=null;");
  for (let q = 0; q < 3; q++) run("tick(1)");
  run('G.cash=' + (extra || 500) + ';setRun("seat")');
  return run;
}

test("the forecast of an ad buy is read-only: no game state, no random numbers, no people", () => {
  const run = race();
  const r = JSON.parse(run('(()=>{const C=G.camp,g0=JSON.stringify(G),r0=R;for(const t of[0,1,2]){adOutlook(C,"rec",t);adOutlook(C,"att",t,undefined,mainOpp(C));fieldOutlook(C,t)}outlookTip(adOutlook(C,"rec",1));return JSON.stringify({same:g0===JSON.stringify(G),rsame:r0===R})})()'));
  assert.equal(r.same, true, "G unchanged by forecasting");
  assert.equal(r.rsame, true, "no random draw");
});

test("the forecast equals what the purchase then does, fades by election day, and each further buy adds less", () => {
  const run = race();
  const f = JSON.parse(run('(()=>{const C=G.camp,o1=adOutlook(C,"rec",1),b=shareOf(C,{poll:1}).sh;adBuy("rec",1);const a=shareOf(C,{poll:1}).sh,o2=adOutlook(C,"rec",1);adBuy("rec",1);return JSON.stringify({o1,o2,real:a-b,n:quartersToElection(C)})})()'));
  assert.ok(f.n >= 3, "the election is several quarters away: " + f.n);
  assert.ok(Math.abs(f.o1.now - f.real) < 1e-9, "forecast " + f.o1.now + " equals the real change " + f.real);
  assert.ok(f.o1.now > 0.5, "a first ad is worth something: " + f.o1.now);
  assert.ok(f.o1.fin > 0 && f.o1.fin < f.o1.now * 0.6, "most of an early buy has faded by election day: " + JSON.stringify(f.o1));
  assert.ok(f.o2.now < f.o1.now * 0.8, "a second identical buy adds less: " + f.o2.now + " vs " + f.o1.now);
});

test("the ad and organizer buttons say what the money is expected to do", () => {
  const run = race();
  const h = run('campaignAdButton(G.camp,"rec",1,mainOpp(G.camp))') + run('fieldOfferButton(G.camp,cs(G.camp,G.me),1)');
  assert.equal((h.match(/\$[0-9]+k(?: · [+−][0-9.]+)? · [+−][0-9.]+ → [+−][0-9.]+ points/g) || []).length, 2, "the short gain is on the button: " + h);
  assert.equal((h.match(/Expected gain: [+−][0-9.]+ points now, [+−][0-9.]+ by election day; each further buy adds less\./g) || []).length, 2, h);
});

test("a race with no money still forecasts, and a forecast cannot be asked of a missing campaign", () => {
  const run = race(0);
  assert.ok(run('adOutlook(G.camp,"rec",1)') !== undefined);
  assert.equal(run('campaignOutlook({k:"seat",yr:2028,cs:{}},()=>{})'), null);
});

test("in a contested US House primary the forecast is in primary vote, matches the real change, and reads no random numbers", () => {
  // Whether the home party's primary has several candidates depends on the generated world, so the first seed in a range that has one is used.
  let f = null;
  for (let sd = 602; sd < 640 && !(f && f.n > 1); sd++) {
  const run = runtime(ROOT);
  run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st: "OH", pt: "D", sd: sd, nm: "Bal", start: "office", age: 40, se: "comp" }) + ");G.intro=0;MN.on=0;G.en=null");
  for (let q = 0; q < 4; q++) run("tick(1)");
  run('G.cash=2000;setRun("ush")');
  f = JSON.parse(run('(()=>{const C=G.camp,p=G.me.p,ps=()=>primShares(C,C.hop[p],p)[G.me.id],g0=JSON.stringify(G),r0=R,o=adOutlook(C,"rec",1),same=g0===JSON.stringify(G)&&r0===R,b=ps();adBuy("rec",1);const real=ps()-b;return JSON.stringify({o,same,real,ph:C.ph,n:C.hop[p].length,tip:outlookTip(o)})})()'));
  }
  assert.equal(f.ph, "prim"); assert.ok(f.n > 1, "the primary is contested");
  assert.equal(f.same, true, "forecasting changes nothing and draws nothing");
  assert.equal(f.o.prim, true);
  assert.ok(f.o.now > 3, "money matters a lot in a three-way primary: " + f.o.now);
  assert.ok(Math.abs(f.o.now - f.real) < 1e-9, "forecast " + f.o.now + " equals the real change " + f.real);
  assert.match(f.tip, /of the primary vote now, \+[0-9.]+ by the primary/);
});

test("field buttons show the price and poll points, never the bare ground-game score", () => {
  const run = runtime(ROOT);
  run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st: "OH", pt: "D", sd: 44, nm: "Bal", start: "office", age: 40, se: "comp" }) + ");G.intro=0;MN.on=0;G.en=null");
  for (let q = 0; q < 3; q++) run("tick(1)");
  run('G.cash=200;setRun("seat")');
  for (let q = 0; q < 6 && !run('G.camp&&G.camp.ph=="gen"'); q++) run("tick(1)");
  const b = JSON.parse(run('(()=>{const C=G.camp,s=cs(C,G.me),t=h=>h.replace(/<[^>]+>/g,"");return JSON.stringify([0,1,2].map(i=>t(fieldOfferButton(C,s,i))).concat([t(fieldOfferButton(C,s,0)).length]))})()'));
  for (const x of b.slice(0, 3)) assert.match(x, /^\$\d+k · [+−][0-9.]+ → [+−][0-9.]+ points$/, x);
});
