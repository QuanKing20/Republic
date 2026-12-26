"use strict";
// An issue moment puts another issue at the center of the race; a player with a message can stay on it or pivot.
const test = require("node:test"), assert = require("node:assert/strict"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
function runtime(root) {
  const noop = () => {}, node = { style: { setProperty: noop }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, removeAttribute: noop, getAttribute: () => null, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop };
  const ctx = vm.createContext({ MutationObserver: class { observe() {} disconnect() {} }, console, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, performance, location: { search: "", protocol: "http:", href: "http://localhost/" }, document: { documentElement: node, body: node, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ ...node }) }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, setTimeout: noop, clearTimeout: noop, requestAnimationFrame: noop, addEventListener: noop, innerWidth: 1600, innerHeight: 1000, navigator: {}, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }) });
  ctx.window = ctx;
  for (const m of fs.readFileSync(path.join(root, "index.html"), "utf8").matchAll(/<script src="([^"]+)"/g)) { if (["src/main.js", "src/install.js"].includes(m[1])) continue; vm.runInContext(fs.readFileSync(path.join(root, m[1]), "utf8"), ctx, { filename: m[1] }); }
  return (s, data) => { if (data === undefined) return vm.runInContext(s, ctx); ctx.__qaData = JSON.parse(JSON.stringify(data)); try { return vm.runInContext(s, ctx); } finally { delete ctx.__qaData; } };
}
const ROOT = path.join(__dirname, "..", "desktop-preview");
function race() {
  const run = runtime(ROOT);
  run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st: "OH", pt: "D", sd: 44, nm: "Bal", start: "office", age: 40, se: "comp" }) + ");G.intro=0;MN.on=0;G.en=null");
  for (let q = 0; q < 3; q++) run("tick(1)");
  run('G.cash=200;setRun("seat")');
  for (let q = 0; q < 6 && !run('G.camp&&G.camp.ph=="gen"'); q++) run("tick(1)");
  assert.equal(run("G.camp&&G.camp.ph"), "gen");
  return run;
}
const sweep = 'const C=G.camp,q0=G.n.q,out=[];for(let q=100;q<200;q++){G.n.q=q;C.im=undefined;G.inbox=G.inbox.filter(i=>i.sub!="iss");const iss0=JSON.stringify(C.iss),r0=R;issueMoment(C);const it=G.inbox.find(i=>i.sub=="iss");if(it)out.push([q,it.k,JSON.stringify(C.iss)!==iss0,r0===R]);C.iss=JSON.parse(iss0)}G.n.q=q0;';
test("nothing happens to a player who has not chosen a message; with one, about one quarter in five brings an issue, drawn from no random numbers", () => {
  const run = race();
  assert.equal(JSON.parse(run("(()=>{" + sweep + "return JSON.stringify(out)})()")).length, 0);
  run("setMessage('hou')");
  const o = JSON.parse(run("(()=>{" + sweep + "return JSON.stringify(out)})()"));
  assert.ok(o.length >= 10 && o.length <= 32, "about 20 of 100 quarters: " + o.length);
  for (const x of o) { assert.notEqual(x[1], "hou"); assert.equal(x[2], true, "the issue's salience rose"); assert.equal(x[3], true, "no random number drawn"); }
});
test("the player can stay on the message or pivot, and a pivot pays the switching cost", () => {
  const run = race();
  run("setMessage('hou')");
  const k = run("(()=>{const C=G.camp;for(let q=100;q<200;q++){G.n.q=q;C.im=undefined;issueMoment(C);if(G.inbox.some(i=>i.sub=='iss'))break}return G.inbox.find(i=>i.sub=='iss').k})()");
  const r = JSON.parse(run("(()=>{const it=G.inbox.find(i=>i.sub=='iss'),C=G.camp,opts=it.opts.map(o=>o.id);campAct(it,'stay');const stay=[C.msg,C.flip||0];it.st='open';campAct(it,'pivot');return JSON.stringify({opts,stay,after:[C.msg,C.flip]})})()"));
  assert.deepEqual(r.opts, ["stay", "pivot"]);
  assert.deepEqual(r.stay, ["hou", 0]);
  assert.deepEqual(r.after, [k, 1]);
});
test("a moment is closed once the message is gone or the race is over", () => {
  const run = race();
  run("setMessage('hou')");
  const r = run("(()=>{const C=G.camp;for(let q=100;q<200;q++){G.n.q=q;C.im=undefined;issueMoment(C);if(G.inbox.some(i=>i.sub=='iss'))break}const it=G.inbox.find(i=>i.sub=='iss'),open=campaignMessageClosed(it,C);C.msg=undefined;return JSON.stringify([open,campaignMessageClosed(it,C)])})()");
  assert.equal(r, "[false,true]");
});
