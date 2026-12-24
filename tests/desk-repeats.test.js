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
function career(off, st, sd, quarters) {
  const run = runtime(ROOT);
  run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st, pt: sd % 2 ? "D" : "R", sd, nm: "Bal", start: "office", age: 40, se: "safe" }) + ");G.intro=0;MN.on=0;G.en=null;" + (off === "gov" ? 'G.off=1;syncSeat();setExec("gov",G.me);' : "") + "var __seen=new Set(),__L=[],__r=" + sd + ";");
  for (let q = 0; q < quarters; q++) run(`tick(1);for(const it of G.inbox.slice()){if(!__seen.has(it.id)){__seen.add(it.id);__L.push({q:G.n.q,k:it.k,sub:it.sub,mid:it.mid,sid:it.sid,t:it.t,b:it.body||""})}}for(const it of G.inbox.slice()){if(it.st=="open"&&it.opts&&it.opts.length){__r=(__r*1103515245+12345)%2147483647;const os=it.opts.filter(o=>o.id!="ign");const o=os.length?os[__r%os.length]:it.opts[0];try{inboxAct(it.id,o.id)}catch(e){}}}`);
  return JSON.parse(run("JSON.stringify(__L)"));
}

test("a platform promise you keep ignoring escalates and is never repeated word for word", () => {
  const L = career("leg", "OH", 301, 80).filter(x => /platform|without action|running against your record/.test(x.t));
  assert.ok(L.length >= 4, "the platform item appears: " + L.length);
  for (let i = 1; i < L.length; i++) assert.notEqual(L[i].t + "|" + L[i].b, L[i - 1].t + "|" + L[i - 1].b, "back-to-back repeat: " + L[i].t);
  assert.ok(L.some(x => /second year/.test(x.t)), "a second year is named");
  assert.ok(L.some(x => /running against your record/.test(x.t)), "a third year escalates");
  assert.ok(L.slice(1).every(x => /filed|no (bill|proposal)s/.test(x.b)), "later items say what you did instead");
  assert.ok(new Set(L.map(x => x.t + "|" + x.b)).size === L.length, "no exact repeats at all in a career");
});

test("the same court ruling is not presented again within three years", () => {
  const L = career("gov", "TX", 305, 80).filter(x => /court ruling creates/.test(x.t));
  assert.ok(L.length >= 3, "rulings appear: " + L.length);
  const seen = {};
  for (const x of L) { const law = x.b.replace(/ \(.*$/, ""); if (seen[law] && seen[law].sid !== x.sid) assert.ok(x.q - seen[law].q >= 12, "a second story on the same ruling after " + (x.q - seen[law].q) + " quarters: " + law); if (!seen[law]) seen[law] = { q: x.q, sid: x.sid }; }
  assert.ok(L.some(x => /Rule:/.test(x.b) ? /businesses it covers/.test(x.b) : true), "rules name businesses, not enrollees");
  assert.ok(!L.some(x => /Rule:/.test(x.b) && /already enrolled/.test(x.b)), "a regulation does not enrol anyone");
});

test("an endorsement request from the same person is not repeated within four years", () => {
  let n = 0;
  for (const sd of [301, 302, 303, 306]) {
    const L = career("leg", "OH", sd, 80).filter(x => /wants your endorsement/.test(x.t));
    const last = {};
    for (const x of L) { n++; if (last[x.mid] != null) assert.ok(x.q - last[x.mid] >= 16, "repeat after " + (x.q - last[x.mid]) + " quarters: " + x.t); last[x.mid] = x.q; }
  }
  assert.ok(n >= 6, "requests appear: " + n);
});

test("supporters do not ask an out-of-office player to run again every other quarter", () => {
  const run = runtime(ROOT);
  run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st: "TX", pt: "D", sd: 305, nm: "Out", start: "office", age: 40, se: "safe" }) + ");G.intro=0;MN.on=0;G.off=-1;G.run='none';syncSeat();var __s=new Set(),__Q=[]");
  for (let q = 0; q < 60; q++) run(`tick(1);for(const it of G.inbox){if(it.k=="run"&&!__s.has(it.id)){__s.add(it.id);__Q.push(G.n.q);if(it.st=="open")try{inboxAct(it.id,"no")}catch(e){}}}`);
  const Q = JSON.parse(run("JSON.stringify(__Q)"));
  assert.ok(Q.length >= 3, "the request appears: " + Q.length);
  for (let i = 1; i < Q.length; i++) assert.ok(Q[i] - Q[i - 1] >= 6, "asked again after " + (Q[i] - Q[i - 1]) + " quarters");
});

test("a group states its position on a bill of the same title at most once a year", () => {
  let n = 0;
  for (const sd of [301, 303, 304]) {
    const L = career("leg", "OH", sd, 80).filter(x => /position on/.test(x.t)), last = {};
    for (const x of L) { n++; if (last[x.t] != null) assert.ok(x.q - last[x.t] >= 12, "same group and title after " + (x.q - last[x.t]) + " quarters: " + x.t); last[x.t] = x.q; }
  }
  assert.ok(n >= 15, "group positions still appear: " + n);
});
