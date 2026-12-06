"use strict";
// Favor ledger probe: how many NPC-to-NPC debts are created, collected, left open and broken in an idle career.
// Before this sprint the ledger was keyed backwards, so 97 recorded favors were never repaid. Run:
//   node tools/qa/lab/favor-audit.js --st=OH --pt=D --seeds=3,8,12 --q=48
const { load } = require("../../../tests/harness.js");
const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const seeds = String(opt.seeds || "3,8,12").split(",").map(Number);
const st = opt.st || "OH", pt = opt.pt || "D", q = +(opt.q || 48);
const rows = [];
for (const sd of seeds) {
  const g = load();
  g.run(`newGame({st:${JSON.stringify(st)},pt:${JSON.stringify(pt)},sd:${sd},start:"office",se:"comp",nm:"QA Player",age:45})`);
  for (let i = 0; i < q; i++) g.run("tick(1)");
  const r = g.run(`(()=>{const b=G.buzz||[];return{made:G.favMade||0,paid:G.favPaid||0,broken:G.favBroken||0,open:(G.fav||[]).length,
    deals:b.filter(x=>x.k=="deal").length,favor:b.filter(x=>x.k=="favor").length,broke:b.filter(x=>x.k=="broke").length,
    feuds:(G.fd||[]).length,errors:0}})()`);
  rows.push({ sd, ...r });
}
const sum = k => rows.reduce((a, r) => a + (r[k] || 0), 0);
console.log(JSON.stringify(rows, null, 1));
console.log(`across ${rows.length} careers: ${sum("made")} favors made, ${sum("paid")} collected (${sum("made") ? Math.round(100 * sum("paid") / sum("made")) : 0}%), ${sum("broken")} broken, ${sum("open")} still open; ${sum("feuds")} feuds`);
