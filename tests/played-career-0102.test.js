"use strict";
// Faults a reviewer met while playing whole careers by hand on 2027-01-02. Each test fails on the version they played.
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
const BILL = (id, more = "") => `G.bills.push(Object.assign({},G.bills.find(b=>b.ch=="SH"&&b.p&&b.p.length),{id:${id},sp:{id:0,p:G.me.p,nm:G.me.nm},t:"My Act",cos:[],cmt:{},hist:[],st:"committee"${more}}))`;

test("a first campaign that is entered later in the quarter is never called too late to file", () => {
  for (const st of ["VA", "NJ"]) {
    const run = career({ st, sd: 9 }); run(BILL(9001)); run("tick(1)");
    assert.equal(run("G.camp&&G.camp.yr"), 2027, st + ": the campaign runs");
    assert.equal(run('G.inbox.filter(i=>/not on the November ballot/.test(i.body||"")).length'), 0, st + ": no card says otherwise");
  }
});

test("a promise your own law answered is never called unanswered", () => {
  const cards = law => { const run = career({ st: "PA", sd: 303 });
    run('globalThis.SRC=[{t:"sp",k:"edu",d:44,o:1}];globalThis.ISS=[...bx({p:SRC}).iss][0];G.plat=[ISS];G.pls={};G.inbox=[];'); assert.ok(run("ISS"), "the bill is about an issue");
    if (law) run('G.done.unshift({id:9002,t:"My Act",sp:{id:0,p:G.me.p},p:SRC,fin:SRC,ver:{},qn:4,st:"law",hist:[{ev:"law",q:"Q4 2028",t:"signed"}]})');
    for (const q of [15, 19, 23]) run(`G.n.q=${q};platTick()`);
    return JSON.parse(run('JSON.stringify(G.inbox.filter(i=>/^pl/.test(i.key||"")).map(i=>i.body))')).join(" | "); };
  assert.match(cards(false), /Three years have passed with your promise on .* unanswered/, "without a law the card says so");
  const w = cards(true); assert.doesNotMatch(w, /unanswered/); assert.match(w, /Three years have passed since you last acted on your promise on /);
});

test("the money the final push spends is named, and a gift really leaves the account", () => {
  const run = career({ st: "PA", sd: 303 }); while (run("G.n.q") < 6) run("tick(1)");
  run("G.cr=52;tick(1)"); const left = run("G.cr*1000");
  assert.ok(left > 1000 && left < 52000, "an incumbent well ahead keeps part of it: " + left);
  const card = run('JSON.stringify(G.inbox.find(i=>i.sub=="left"))'), it = JSON.parse(card);
  assert.match(it.body, /Your final push spent \$26k on advertising/);
  assert.ok(run("G.E").some(e => /final push spent/.test(e[1])), "and the election result says so too");
  assert.equal(run("G.left"), null, "the next campaign has already taken the money in");
  run(`inboxAct(${it.id},"charity")`);
  assert.ok(run("G.cr") < 1, "the gift left the account: " + run("G.cr"));
  assert.match(run(`G.inbox.find(i=>i.id==${it.id}).res`), /gave \$26k to charity/);
});

test("the price on a rally button is the price it charges", () => {
  const run = career({ st: "PA", sd: 303 }); run("G.cr=100;" + BILL(9003));
  const before = run("G.cr"); run("rally(9003)"); const paid = Math.round((before - run("G.cr")) * 1000);
  assert.equal(run("mny(8)"), run(`mnyF(${paid})`), "mny(8) is what was paid");
  for (const f of ["screens.js", "deskview.js", "office.js"]) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, "src", f), "utf8"), /\$8k/, f + " has no fixed price");
});

test("the office budget line names the ceiling the budget really stops at", () => {
  for (const staff of [0, 1]) {
    const run = career({ st: "PA", sd: 303 }); run(`G.stf=${staff};for(let i=0;i<8;i++)budgetTick()`);
    const line = run("dkLineH()"), top = run("omny(G.bud)"); assert.ok(line.includes("holds at most " + top), line + " | " + top);
  }
});

test("an answer that needs a schedule slot is refused without one, and the card stays", () => {
  const run = career({ st: "PA", sd: 303 }); run("tick(1);" + BILL(9004));
  run(`G.cap=0;post("lt",{key:"x1",sub:"ltbill",bill:9004,t:"Your last bill",body:"",opts:[{id:"ltpress",l:"Press it to a vote"},{id:"ltride",l:"Let it ride"}]});post("ask",{key:"x2",mid:members("SH").find(m=>!m.P).id,sub:"rsfav",t:"A favor",body:"",opts:[{id:"yes",l:"Stand with them (1 slot)"},{id:"no",l:"No"}]})`);
  for (const [key, oid] of [["x1", "ltpress"], ["x2", "yes"]]) {
    run(`msg="";inboxAct(G.inbox.find(i=>i.key=="${key}").id,"${oid}")`);
    assert.equal(run(`G.inbox.find(i=>i.key=="${key}").st`), "open", key + " is still waiting"); assert.match(run("msg"), /schedule is full/);
  }
  assert.match(run('itemH(G.inbox.find(i=>i.key=="x2"))'), /disabled[^>]*>Stand with them/, "the button cannot be pressed");
  run('G.cap=1;inboxAct(G.inbox.find(i=>i.key=="x1").id,"ltpress")'); assert.equal(run('G.inbox.find(i=>i.key=="x1").st'), "done", "with a slot it works");
});

test("cards close when the bill is decided or the race is left", () => {
  const run = career({ st: "PA", sd: 303 }); run("tick(1)");
  run(`post("chair",{key:"fh77",sub:"fbhold",bill:77777,t:"A vote within reach",body:"",opts:[{id:"ok",l:"Noted"}]});post("camp",{key:"season9",sub:"season",race:-9,t:"Your 2030 campaign",body:"",opts:[{id:"later",l:"Not now"}]});staleInbox()`);
  assert.equal(run('G.inbox.find(i=>i.key=="fh77").res'), "The bill has already been decided.");
  assert.equal(run('G.inbox.find(i=>i.key=="season9").res'), "You are no longer in that race.");
});

test("the site story says whether you wrote in a clawback", () => {
  const src = fs.readFileSync(path.join(ROOT, "src/stories.js"), "utf8");
  assert.doesNotMatch(src, /only if you wrote them in/); assert.match(src, /d\.term\?"if it employs fewer people than promised/);
});

test("a jump in friendly colleagues is explained when many stand close to the line", () => {
  const run = career({ st: "PA", sd: 303 }); run("tick(1);globalThis.S0=qrSnap();members(pch()).filter(m=>!m.P).slice(0,14).forEach(m=>m.rel=16)");
  const R = JSON.parse(run('JSON.stringify(qrBuild(S0,1,[],[],"").rows.find(r=>r.lab=="Friendly colleagues"))'));
  assert.equal(R.b - R.a, 14); assert.match(R.why, /^14 colleagues are close to the line/);
});
