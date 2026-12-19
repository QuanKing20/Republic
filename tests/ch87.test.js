"use strict";
// CH87: opt-in Courts and Justice workspaces (package-only overlay). Read-only, honest, escaped, identical when off.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process"), vm = require("node:vm"), crypto = require("node:crypto");
const { load } = require("./harness");
const ROOT = path.join(__dirname, "..");
const OV = fs.readFileSync(path.join(ROOT, "tools/qa/ch87/judicial-ch87.js"), "utf8");
const CODE = OV.replace(/^\s*\/\/.*$/gm, "");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
// Same seeded governor career the browser verification uses (tools/qa/ch87/verify.cjs).
const NEWG = `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;PRO=null;`;
const newGame = () => { const g = load(); g.run(NEWG); return g; };
function withOverlay(g, search) {
  g.ctx.URLSearchParams = URLSearchParams;
  g.ctx.location = { search };
  g.ctx.document.documentElement = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
  vm.runInContext(OV, g.ctx, { filename: "judicial-ch87.js" });
  return g;
}
const adv = (g, n) => g.run(`for(let i=0;i<${n};i++)tick(1);G.inbox=[];G.en=null`);

test("overlay source is read-only: no randomness, storage, network or writes to G", () => {
  assert.doesNotMatch(CODE, /Math\.random|\brnd\s*\(|localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest/);
  assert.doesNotMatch(CODE, /\bG\.[A-Za-z_.\[\]]+\s*(=|\+=|-=)[^=]/, "assigns into G");
  assert.doesNotMatch(CODE, /\bG\.[A-Za-z_.]+\.(push|splice|pop|shift|unshift)\(/);
});

test("without the opt-in query the production renderers answer unchanged", () => {
  const g = newGame(); adv(g, 3);
  const before = [g.run("vCt()"), g.run("vJust()")];
  withOverlay(g, "");
  assert.equal(g.ctx.document.documentElement.attrs["data-ch87"], undefined);
  assert.deepEqual([g.run("vCt()"), g.run("vJust()")], before);
  assert.equal(g.run("typeof vCt.original"), "undefined");
});

test("opt-in Courts workspace shows real docket, bench, precedent and honest empty states", () => {
  const g = newGame(); withOverlay(g, "?ch87=1");
  assert.equal(g.ctx.document.documentElement.attrs["data-ch87"], "both");
  g.run("G.ct.cs.length"); // game state exists
  let h = g.run("vCt()");
  assert.match(h, /data-c87-screen="courts"/); assert.match(h, /9 \/ 9/); assert.match(h, /No cases pending and none decided yet/); assert.match(h, /No decisions on record/);
  assert.doesNotMatch(h, /report-hero|court-facade/, "no hero art in the workspace");
  adv(g, 12);
  g.run("CTV='F'");
  assert.ok(g.run("G.ct.cs.filter(c=>c.lv=='F'&&c.st!='closed').length") > 0, "seed 5 has a pending federal case by Q13");
  h = g.run("vCt()");
  assert.equal((h.match(/class="lnk c87-case"/g) || []).length, g.run("G.ct.cs.filter(c=>c.lv==CTV&&c.st!='closed').length") + g.run("Math.min(8,G.ct.cs.filter(c=>c.lv==CTV&&c.st=='closed').length)"));
  for (const c of g.run("G.ct.cs.filter(c=>c.lv==CTV&&c.st!='closed')")) assert.ok(h.includes(c.nm.replace(/&/g, "&amp;")), "docket row for " + c.nm);
  assert.match(h, /onclick="CTV='S';CTC=null;render\(\)"/); assert.match(h, /aria-pressed="true"/);
});

test("Courts workspace lists a vacancy and its real nomination controls", () => {
  const g = newGame(); withOverlay(g, "?ch87=courts"); adv(g, 6);
  const pk = g.run("G.ex.nom.find(n=>n.jud&&n.st=='pick')");
  assert.ok(pk, "seed 5 reaches a nomination awaiting the governor by Q7");
  g.run(`CTV=${JSON.stringify(pk.l)}`);
  const h = g.run("vCt()");
  assert.match(h, /Nominees awaiting the chamber/); assert.match(h, /Vacant seat \d/);
  assert.equal((h.match(/onclick="xNom\(/g) || []).length, pk.cands.length);
  assert.match(h, /Outlook \d+–\d+: likely (confirmed|rejected)/);
  assert.equal(g.run("typeof vJust.original"), "undefined", "justice not opted in with ?ch87=courts");
});

test("player-controlled and model text in the workspaces is escaped", () => {
  const g = newGame(); withOverlay(g, "?ch87=1"); adv(g, 13);
  g.run("const c=G.ct.cs.find(c=>c.lv=='F'&&c.st!='closed')||G.ct.cs[0];c.nm='<img src=x onerror=alert(1)>';CTC=c.id;CTV=c.lv");
  const h = g.run("vCt()");
  assert.match(h, /data-c87-screen="courts"/); assert.match(h, /id="c87-case-/);
  assert.doesNotMatch(h, /<img src=x/); assert.match(h, /&lt;img src=x/);
});

test("Justice workspace states the real comparison sample and never fabricates a rank", () => {
  const g = newGame(); withOverlay(g, "?ch87=justice");
  adv(g, 1); // first quarter: only some systems exist
  const covered = g.run("Object.keys(G.S).filter(i=>G.S[i].jx).length");
  g.run("for(const id of Object.keys(G.S))if(id!==G.home)delete G.S[id].jx"); // isolate the 1-state sample on a scratch game
  let h = g.run("vJust()");
  assert.match(h, /data-c87-screen="justice"/);
  assert.match(h, /<b>1 of 50 states<\/b> have justice data so far: only Ohio\. No rank is shown/);
  assert.doesNotMatch(h, /lowest of 1\b|forty-nine|1st lowest/);
  assert.ok(covered >= 1);
  adv(g, 12);
  g.run("for(const id of Object.keys(G.S))if(!G.S[id].jx)G.S[id].jx=jxInit(G.S[id])");
  h = g.run("vJust()");
  const n = g.run("Object.keys(G.S).filter(i=>G.S[i].jx).length");
  assert.match(h, new RegExp(`<b>${n} of 50 states</b> report justice data`));
  assert.match(h, new RegExp(`\\d+(st|nd|rd|th) lowest of ${n}`));
});

test("Justice charts plot only recorded quarters: one honest point at Q1, a line later", () => {
  const g = newGame(); withOverlay(g, "?ch87=justice");
  const chart = h => (h.match(/<figure class="c87-chart">[\s\S]*?<\/figure>/) || [""])[0];
  let h = g.run("vJust()");
  assert.match(h, /current quarter · offenses per 100,000 residents|the current value only/);
  assert.equal((chart(h).match(/<circle /g) || []).length, 1); assert.doesNotMatch(chart(h), /<polyline/);
  adv(g, 8);
  h = g.run("vJust()");
  const nh = g.run("G.S[G.home].jx.h.length");
  assert.equal((chart(h).match(/<circle /g) || []).length, nh); assert.match(chart(h), /<polyline/); assert.match(h, new RegExp(nh + " recorded quarters"));
  assert.match(h, /id="c87-draft-0"/); assert.match(h, /JSUB='cmp'/);
});

test("rendering both workspaces changes neither the game state nor the random stream", () => {
  const g = newGame(); withOverlay(g, "?ch87=1"); adv(g, 6);
  const hash = () => sha(g.run("JSON.stringify(G)")) + g.run("R");
  const a = hash();
  for (const lv of ["F", "S"]) for (const sub of ["st", "cmp"]) { g.run(`CTV='${lv}';JSUB='${sub}'`); assert.match(g.run("vCt()"), /c87-court/); assert.match(g.run("vJust()"), /c87-just/); assert.match(g.run("nvJust()"), /c87-just/); }
  assert.equal(hash(), a);
});

test("builder: default page is byte-identical, overlay page differs only by the two overlay tags, existing output is refused", () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "ch87-")), dest = path.join(out, "pkg");
  const r = cp.spawnSync("node", ["tools/qa/ch87/build.js", "--out", dest], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(sha(fs.readFileSync(path.join(dest, "Game/index.html"))), sha(fs.readFileSync(path.join(ROOT, "index.html"))));
  const idx = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), j = fs.readFileSync(path.join(dest, "Game/judicial.html"), "utf8");
  assert.equal(j.replace('<link rel="stylesheet" href="ch87/judicial-ch87.css">\n', "").replace('<script src="ch87/judicial-ch87.js"></script>\n', ""), idx);
  const man = JSON.parse(fs.readFileSync(path.join(dest, "CH87-MANIFEST.json"), "utf8"));
  for (const f of ["src/justui.js", "src/govui.js", "src/courts.js", "src/justice.js", "src/sim.js"]) assert.equal(man.files["Game/" + f], sha(fs.readFileSync(path.join(ROOT, f))), f + " must be copied unchanged");
  assert.equal(fs.readFileSync(path.join(dest, "LAUNCH-CH87.html"), "utf8").match(/<li>/g).length, 4);
  const again = cp.spawnSync("node", ["tools/qa/ch87/build.js", "--out", dest], { cwd: ROOT, encoding: "utf8" });
  assert.notEqual(again.status, 0); assert.match(again.stderr, /output exists/);
  fs.rmSync(out, { recursive: true, force: true });
});
