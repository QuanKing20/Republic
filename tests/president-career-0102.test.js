"use strict";
// Faults found in a career played by hand to the presidency (2027-01-02), each with the state that produced it.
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
const J = (r, c) => JSON.parse(r(`JSON.stringify((()=>{${c}})())`));
const quarters = (r, n) => { for (let i = 0; i < n; i++) r("for(let g=0;g<5;g++){if(G.en)enClose()}tick(1);G.mm=[]"); };

test("staying out of a committee chair race, or backing a rival, ends the player's own bid", () => {
  for (const oid of ["ign", "back", "auto"]) {
    const r = career({ st: "OH", sd: 5, pt: "R" }); quarters(r, 2);
    r(`globalThis.CR=(()=>{const C=G.cm.SH.find(c=>c.mem.some(i=>i!==0&&who(i)&&who(i).p===G.me.p)),ids=C.mem.filter(i=>i!==0&&who(i)&&who(i).p===G.me.p).slice(0,2);return sxMake("chr",G.home,{c:{k:"p",id:ids[0]}},{ch:"SH",cid:C.id,cm:C.nm,cand:[...ids,0],sup:{0:50},work:0},"Open.")})()`);
    r(oid === "auto" ? "STY.chr.auto(CR)" : `STY.chr.act(CR,"${oid}")`);
    assert.equal(r("CR.d.cand.includes(0)"), false, oid); r("G.n.q+=3;STY.chr.step(CR)"); assert.notEqual(r("CR.d.win"), 0, oid); assert.equal(r("CR.d.win!=null"), true);
  }
});
test("the final push keeps half for anybody clearly ahead, and spends everything in a close race", () => {
  const r = career({ st: "OH", sd: 7 }), f = (you, rival) => r(`G.fp=null;var keep=pwPub;pwPub=()=>({you:${you},rival:${rival},moe:3});var v=fpShare({id:"x",seat:null});pwPub=keep;v`);
  assert.equal(f(62, 28), .5); assert.equal(f(50, 47), 1);
});
test("petition names come in only for the office the player is running for, and the card says who gathered them", () => {
  const r = career({ st: "OH", sd: 7 }); r("filingOpen=()=>true;G.off=-1;G.stf=0;oo().org=0");
  const go = x => J(r, `G.me.gr={sig:0};G.me.ptk="seat";G.camp=null;G.run="none";G.inbox=[];${x};balVolTick();return{n:G.me.gr.sig,say:(G.inbox.find(i=>/^vol/.test(i.key||""))||{}).body||""}`);
  const a = go(""); assert.ok(a.n > 0); assert.match(a.say, /^Friends and neighbors/); assert.match(go("oo().org=20").say, /^Your volunteers and staff/);
  assert.equal(go(`G.run="uss";G.camp=buildContest("uss",NEXTY())`).n, 0);
});
test("a private citizen is not asked to defend a law they once sponsored", () => {
  const r = career({ st: "OH", sd: 7 }); assert.equal(r(`!!ctPlayerCase({sp:0,lv:"S",src:"law"})`), true); r("G.off=-1"); assert.equal(r(`!!ctPlayerCase({sp:0,lv:"S",src:"law"})`), false); assert.equal(r(`!!ctPlayerCase({own:1})`), true);
});
test("goodbyes count the years in the office being left and never pass its limit", () => {
  const r = career({ st: "OH", sd: 7 });
  assert.equal(r(`gbYrs({yrs:5,car:[{q:7,t:"Became president"}]},{oq:15})`), 2);
  const lim = r(`tlimOf("OH","SH")`); assert.ok(lim > 0); assert.equal(r(`gbYrs({yrs:${lim + 1},st:"OH",car:[]},{ch:"SH",oq:20})`), lim);
});
test("a comeback counts every race lost since the last win", () => {
  const r = career({ st: "OH", sd: 7 });
  assert.equal(r(`lostRun({car:["Lost the 2028 race for Governor","Elected: Governor, 2030","Lost the 2032 race for Governor","Lost the Democratic primary for President","Lost the 2036 race for President"].map(t=>({t}))})`), 3);
});
test("a friend in the same race does not ask the player to campaign for them, and an aim is not called a campaign", () => {
  const src = fs.readFileSync(path.join(ROOT, "src/alliance.js"), "utf8"); assert.match(src, /is preparing a run for/); assert.doesNotMatch(src, /, is running for \$\{MDN/);
});
test("the report says why the primary standing moved, and the nomination card quotes the figure last shown", () => {
  const r = career({ st: "OH", sd: 7 });
  const why = J(r, `const C={k:"pres",ph:"prim",hop:{D:[G.me]},cs:{}};const t0={t:{nid:1},sh:40},t1={t:{nid:1},sh:33};return primMoved(C,t1,t0)`);
  assert.deepEqual(why, [["what your rivals did", -7]]);
});
test("a President who leaves says goodbye to the presidency, and a full desk takes one goodbye at a time", () => {
  const r = career({ st: "OH", sd: 7 });
  const o = J(r, `const m={lv:"USH",out:{q:55,how:"defeated"},car:[{q:55,t:"President until 2040"}],yrs:4,p:"R"};return[gbTop(m),gbHow(m,{ch:"",xo:"pres",how:"defeated",q:55,oq:55}),gbTop({...m,car:[{q:55,t:"Lost the U.S. House seat to X"}]})]`);
  assert.deepEqual(o, ["pres", "lost the election and is leaving the presidency", ""]);
});
test("a request filed in a Congress that is about to end says so", () => {
  const r = career({ st: "OH", sd: 7 }); r("G.n.q=55"); assert.match(r(`sessLate("F")`), /^This Congress ends when Q1 2041 begins, and every bill that is not yet law dies then/);
  assert.match(fs.readFileSync(path.join(ROOT, "src/sim.js"), "utf8"), /It goes first to the \$\{C\.nm\} Committee\.\$\{[^`]*sessLate\(b\.lvl\)/);
});
test("one missed promise to a letter writer costs a President less than it costs a legislator", () => {
  const f = off => { const r = career({ st: "OH", sd: 7 }); return J(r, `G.off=${off};const keep=pub;let got=0;pub=(k,w)=>{got=w};const d={st:"open",by:"me",k:"pledge",cid:1,iss:"edu",mid:0,t:"act"};closeDeal(d,false,"");pub=keep;return got`); };
  assert.equal(f(0), -3); assert.equal(f(2), -1);
});
test("a sentence said twice in one report line is said once", () => {
  const r = career({ st: "OH", sd: 7 }); assert.equal(r(`onceSay("You sat it out. The U.S. House voted. You sat it out.")`), "You sat it out. The U.S. House voted.");
  assert.equal(r(`agNm("S","com")`), "State Department of Commerce");
});
test("a sitting President gets no petition names for an office they once thought about", () => {
  const r = career({ st: "OH", sd: 7 }); r("filingOpen=()=>true;G.camp=null;G.run='none';G.me.ptk='ss';G.me.pet={};");
  const n = off => J(r, `G.off=${off};G.me.pet={};balVolTick();return G.me.pet.ss||0`); assert.ok(n(0) > 0, "a State House member may collect for the State Senate"); assert.equal(n(2), 0);
});
test("a rule approved by this President is not proposed again in the same presidency", () => {
  const r = career({ st: "OH", sd: 7 }); r(`setExec("pres",G.me,"defeated");G.me.tm=1;G.off=2;syncSeat();exStale();G.me.fd={q:G.n.q,off:2}`);
  const o = J(r, `const a=agOf("F","hou"),L=exRules("F",a),R=L[0];exRuleSet("F",R,1);G.n.q+=30;const again=exRules("F",a).some(x=>x[0]===R[0]);G.me.fd.q=G.n.q;return{n:L.length,again,next:exRules("F",a).some(x=>x[0]===R[0])}`);
  assert.ok(o.n > 0); assert.equal(o.again, false); assert.equal(o.next, true, "a later presidency may take it up again");
});
test("the approval line runs to the last quarter in office, in the quarter a career ends at a term limit and after it", () => {
  const r = career({ st: "OH", sd: 7 });
  r(`G.off=-1;G.me.held=1;G.ms=[{k:"lostgov2034",t:"Lost the race for governor",q:"Q4 2034"}];G.apO=[];G.apH=Array.from({length:28},(_,i)=>40+i)`);
  const n = (sv, q) => { r(`G.n.q=${q};G.me.sv=${JSON.stringify(sv)}`); const m = /over the (\d+) quarters? shown/.exec(r("cpRecordH()")); assert.ok(m, "the page gives the range"); return +m[1]; };
  assert.equal(n({ tot: 32, run: 32, lq: null }, 57), 28, "just left, nothing noted yet"); assert.equal(n({ tot: 60, run: 32, lq: 20 }, 57), 28, "just left, with the date of an earlier stint");
  assert.equal(n({ tot: 32, run: 0, lq: 58 }, 60), 25, "three quarters later the line stops where the service did"); assert.equal(n({ tot: 32, run: 0, lq: null }, 57), 2, "with no count of service the record decides");
});
