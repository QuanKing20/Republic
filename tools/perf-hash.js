// Determinism check for performance work (BL-034): play one seeded career and print an md5 of the saved game
// at fixed quarters. Optimization changes must leave every hash identical. Reuses the Node harness only, so it
// measures nothing and writes nothing into the repository.
//   node tools/perf-hash.js [quarters=200] [state=OH] [party=D] [seed=42] [from=save.json]
// Note: hashes cover G and R exactly as a save stores them (not the autosave pack). With [from], the save is loaded
// first and the same number of quarters is played from that snapshot, so an optimization is checked from a mid-career
// state as well as from a new game.
const crypto = require("crypto"), fs = require("fs");
const { newGame } = require("../tests/harness");

const Q = +process.argv[2] || 200, ST = process.argv[3] || "OH", PT = process.argv[4] || "D", SD = +process.argv[5] || 42, FROM = process.argv[6];
const g = newGame(ST, PT, SD);
g.run("render=function(){}");
if (FROM) {
  const text = fs.readFileSync(FROM, "utf8");
  if (!g.run(`loadText(${JSON.stringify(text)})`)) { console.error("the snapshot could not be loaded"); process.exit(2); }
  g.run("render=function(){}");
}
const base = g.run("G.n.q"), marks = [20, 60, 100, 140, 200, 400].map(x => base + x).filter(x => x <= base + Q);
const rows = base ? [{ q: base, md5: crypto.createHash("md5").update(g.run("saveText()")).digest("hex"), note: "snapshot" }] : [];
for (let q = 1; q <= Q; q++) {
  try { g.run("G.inbox.filter(i=>i.st=='open').slice(0,3).forEach(i=>{try{inboxAct(i.id,i.opts[0].id)}catch(e){}})"); } catch (e) { }
  try { g.run("tick(1);if(G.en)G.en.seen=1"); } catch (e) { rows.push({ q, error: String(e.message).slice(0, 200) }); break; }
  if (marks.includes(base + q)) {
    const text = g.run("saveText()");
    rows.push({ q: base + q, md5: crypto.createHash("md5").update(text).digest("hex"), chars: text.length, people: g.run("Object.keys(G.pool||{}).length"), laws: g.run("G.laws.length"), bills: g.run("G.bills.length"), inbox: g.run("(G.inbox||[]).length"), news: g.run("(G.news||[]).length") });
  }
}
console.log(JSON.stringify({ cfg: { Q, ST, PT, SD, from: FROM ? true : false }, rows }, null, 1));
