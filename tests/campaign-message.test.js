"use strict";
// The player chooses a campaign message; it is worth what the issue, the party that owns it and the two records make it worth.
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
  assert.equal(run('G.camp&&G.camp.ph'), "gen");
  return run;
}
const sh = 'shareOf(G.camp,{poll:1}).sh';
test("no message set: no message term, and the options are priced without touching the game or the random stream", () => {
  const run = race();
  const r = JSON.parse(run('(()=>{const C=G.camp,g0=JSON.stringify(G),r0=R,labels=shareOf(C,{poll:1}).P.map(p=>p[0]),o=msgOpts(C);return JSON.stringify({labels,n:o.length,same:g0===JSON.stringify(G)&&r0===R,ks:o.map(x=>x.k)})})()'));
  assert.ok(!r.labels.some(l => /Campaign message/.test(l)));
  assert.ok(r.n >= 2); assert.equal(r.same, true);
});
test("a message on the issue your party owns helps, on the issue the other party owns it backfires, and the quoted points are the real change", () => {
  const run = race();
  const r = JSON.parse(run('(()=>{const C=G.camp,b=' + sh + ',o=msgOpts(C),out=[];for(const x of o){C.msg=x.k;C.flip=0;out.push({k:x.k,own:x.own,pts:x.pts,real:' + sh + '-b})}C.msg=undefined;return JSON.stringify(out)})()'));
  const mine = r.filter(x => x.own > .1), theirs = r.filter(x => x.own < -.1);
  assert.ok(mine.length && theirs.length, "the race offers both kinds of issue: " + JSON.stringify(r));
  for (const x of mine) assert.ok(x.real > 0.1, x.k + " helps: " + x.real);
  for (const x of theirs) assert.ok(x.real < -0.1, x.k + " backfires: " + x.real);
  for (const x of r) assert.ok(Math.abs(x.real - x.pts) < .06, x.k + ": quoted " + x.pts + ", real " + x.real);
});
test("a record on the issue raises its worth and the advertising credibility; switching message costs credibility", () => {
  const run = race();
  const r = JSON.parse(run('(()=>{const C=G.camp,p0=msgOpts(C).find(x=>x.k=="tax").pts;setMessage("tax");const t0=theme();G.me.acc=[{iss:["tax"]},{iss:["tax"]}];const p2=msgOpts(C).find(x=>x.k=="tax").pts,t2=theme();const a=' + sh + ';setMessage("hou");const flip=C.flip,b=' + sh + ';C.msg="hou";C.flip=0;const clean=' + sh + ';return JSON.stringify({p0,p2,t0:[t0.kind,t0.cred],t2:[t2.kind,t2.cred],flip,lost:+(clean-b).toFixed(2)})})()'));
  assert.ok(r.p2 > r.p0 + .25, "two laws raise the worth: " + r.p0 + " to " + r.p2);
  assert.deepEqual(r.t0, ["none", .3]); assert.equal(r.t2[0], "delivered"); assert.ok(r.t2[1] > .9);
  assert.equal(r.flip, 1); assert.ok(Math.abs(r.lost - .4) < .02, "the flip costs 0.4: " + r.lost);
});
test("the Elections tab offers the choice and the buttons set the message", () => {
  const run = race();
  const h = run('elMsgH(G.camp)');
  assert.match(h, /Run on/); assert.match(h, /setMessage\('hou'\)/); assert.match(h, /data-t="[^"]*salience/);
  run("setMessage('hou')");
  assert.equal(run("G.camp.msg"), "hou");
  assert.match(run("elMsgH(G.camp)"), /aria-pressed="true"/);
});
