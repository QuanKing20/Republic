"use strict";
// A computer-run President who dies in office is succeeded at once, with a news item and an almanac entry; never in an election year, never for the player.
const test = require("node:test"), assert = require("node:assert/strict"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
function runtime(root) {
  const noop = () => {}, node = { style: { setProperty: noop }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, removeAttribute: noop, getAttribute: () => null, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop };
  const ctx = vm.createContext({ MutationObserver: class { observe() {} disconnect() {} }, console, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, performance, location: { search: "", protocol: "http:", href: "http://localhost/" }, document: { documentElement: node, body: node, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ ...node }) }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, setTimeout: noop, clearTimeout: noop, requestAnimationFrame: noop, addEventListener: noop, innerWidth: 1600, innerHeight: 1000, navigator: {}, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }) });
  ctx.window = ctx;
  for (const m of fs.readFileSync(path.join(root, "index.html"), "utf8").matchAll(/<script src="([^"]+)"/g)) { if (["src/main.js", "src/install.js"].includes(m[1])) continue; vm.runInContext(fs.readFileSync(path.join(root, m[1]), "utf8"), ctx, { filename: m[1] }); }
  return (s, data) => { if (data === undefined) return vm.runInContext(s, ctx); ctx.__qaData = JSON.parse(JSON.stringify(data)); try { return vm.runInContext(s, ctx); } finally { delete ctx.__qaData; } };
}
const ROOT = path.join(__dirname, "..", "desktop-preview");


const setup = sd => { const run = runtime(ROOT); run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st: "OH", pt: "D", sd, nm: "Succ", start: "office", age: 35 }) + ");G.intro=0;MN.on=0"); return run; };
test("a very old NPC President dies in a non-election year and the Vice President succeeds, with news and an almanac entry", () => {
  const run = setup(7);
  const r = JSON.parse(run(`(()=>{const old=G.prs,q0=G.n.q;old.birthYear=Y0()-99;let used=-1;for(const q of [0,1,2,3,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23]){if(G.prs!==old)break;G.n.q=q;used=q;presExit()}
    const yr=Y0();G.n.q=used;const out=JSON.stringify({changed:G.prs!==old,same:G.prs.p===old.p,yr:2027+Math.floor(used/4),hasNews:G.news.some(n=>/dies$/.test(n.h)&&/Vice President/.test(n.b)),al:JSON.stringify(G.al).includes("dies in office")});G.n.q=q0;return out})()`));
  assert.ok(r.changed, JSON.stringify(r)); assert.ok(r.same, "same party succeeds"); assert.ok(r.hasNews, "the news says who takes over"); assert.ok(r.al, "the almanac records it"); assert.notEqual(r.yr % 4, 0);
});
test("it never fires in an election year and never for the player", () => {
  const run = setup(8);
  const r = JSON.parse(run(`(()=>{const p=G.prs;p.birthYear=Y0()-99;let moved=0;for(let q=0;q<8;q++){const y=Y0(),before=G.prs;tick(1);if(y%4===0&&G.news.slice(0,6).some(n=>/^President .* dies$/.test(n.h)))moved=1}
    const me=G.prs;G.prs=G.me;G.me.P=1;G.me.id=0;const n0=G.news.length;presExit();G.prs=me;return JSON.stringify({moved,noPlayerNews:G.news.length===n0})})()`));
  assert.equal(r.moved, 0, "no death of a President in an election year"); assert.equal(r.noPlayerNews, true);
});

const QS = "[0,1,2,3,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23]";
test("a death with a bill waiting for the executive leaves it to resolve under the successor", () => {
  const run = setup(9);
  const r = JSON.parse(run(`(()=>{let found=[];for(let q=0;q<14&&!found.length;q++){tick(1);found=G.bills.filter(b=>b.st=="exec").map(b=>b.id)}
    const old=G.prs,q0=G.n.q;old.birthYear=Y0()-99;let died=false;for(const q of ${QS}){G.n.q=q;presExit();if(G.prs!==old){died=true;break}}G.n.q=q0;
    for(let q=0;q<8;q++)tick(1);
    return JSON.stringify({died,hadExec:found.length,left:found.filter(id=>G.bills.some(b=>b.id==id&&b.st=="exec")).length})})()`));
  assert.ok(r.died, "the President died in the test: " + JSON.stringify(r)); assert.ok(r.hadExec >= 1, "a bill was waiting for the executive: " + JSON.stringify(r)); assert.equal(r.left, 0, "no bill is stuck waiting for the dead President: " + JSON.stringify(r));
});
test("a President named in the player's live race is never removed (and is removed without the race)", () => {
  const trial = camp => { const run = setup(10);
    return JSON.parse(run(`(()=>{const old=G.prs,q0=G.n.q;old.birthYear=Y0()-99;${camp ? 'G.camp={k:"pres",yr:Y0()+1,dead:0,seat:old,nom:{D:null,R:null},hop:{D:[],R:[]},ph:"prim"};' : ""}let died=false;for(const q of ${QS}){G.n.q=q;presExit();if(G.prs!==old){died=true;break}}G.n.q=q0;return JSON.stringify({died})})()`)); };
  assert.equal(trial(true).died, false); assert.equal(trial(false).died, true);
});
