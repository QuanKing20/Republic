"use strict";
// CH77: painted-portrait coverage, measured in the game. Usage: node tools/qa/ch77/coverage.js [out.json]
// "before" = the shipped library (100 identities). "projection" = the same careers if ALL 160 queued identities existed (entries come from docs/ch75/portrait-queue.json).
// The projection is an upper bound that uses NO artwork: it only shows what the queue could change. It is never a claim that any art exists.
const fs = require("fs"), vm = require("vm"), path = require("path");
const ROOT = path.join(__dirname, "..", "..", ".."), { load } = require(path.join(ROOT, "tests", "harness.js"));
const OVER = fs.readFileSync(path.join(ROOT, "tools/qa/ch75/overlay/pid75.js"), "utf8"), LIB = fs.readFileSync(path.join(ROOT, "assets/portraits/index.js"), "utf8");
const Q = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch75/portrait-queue.json"), "utf8"));
const entries = Q.identities.map(i => ({ i: i.id, g: i.g, sk: i.sk, hc: i.hc, fh: i.fh, gl: i.gl, b: i.b, n: i.n }));
function measure(st, seed, withQueue) {
  const g = load(); vm.runInContext(LIB, g.ctx); g.run("PFL=PLIB;ST.pf=1;ST.p75=1"); vm.runInContext(OVER, g.ctx);
  g.run(`newGame({st:'${st}',pt:'D',sd:'${seed}',se:'comp',nm:'T',ix:-40,start:'office',pri:['edu']});render=function(){}`);
  for (let i = 0; i < 2; i++) g.run("tick(1);G.inbox=[]");
  if (withQueue) { const r = g.run("pid75Import(__qaData)", entries); if (r.added !== entries.length || r.rejected.length) throw new Error("queue entries rejected: " + JSON.stringify(r.rejected.slice(0, 3))); }
  return g.run(`(()=>{const R=pid75Roster(),own=R.filter(r=>r[0]<=1.5),has=r=>!!pfPick(r[2]);const w=R.filter(has).length,o=own.filter(has).length;
    return{libraryIdentities:PFL.length,world:{painted:w,of:R.length,pct:+(100*w/R.length).toFixed(1)},ownView:{painted:o,of:own.length,pct:+(100*o/own.length).toFixed(1)},shared:pid75Stats().sharedPeople,error:P75.err}})()`);
}
const out = [];
for (const [st, seed] of [["OH", 7], ["CA", 11], ["TX", 5]]) out.push({ state: st, seed, before: measure(st, seed, false), projectionAll160: measure(st, seed, true) });
const doc = { schema: "republic-ch77-coverage/1", note: "own-view = prominent people, the player's own chamber, the home state's chambers and congressional delegation (roster tiers <= 1.5); world = every person the game can draw. projectionAll160 uses synthetic catalog entries from the queue and NO artwork.", careers: out };
fs.writeFileSync(process.argv[2] || path.join(ROOT, "docs/ch77/coverage.json"), JSON.stringify(doc, null, 1) + "\n");
for (const c of out) console.log(c.state, "before", JSON.stringify(c.before.world), JSON.stringify(c.before.ownView), "| if all 160 existed", JSON.stringify(c.projectionAll160.world), JSON.stringify(c.projectionAll160.ownView), "shared", c.projectionAll160.shared);
