// How much of what one player reads over a long career is a line they have already read with only the names and numbers changed.
// This counts what is really on the page: the three newspapers as printed (not the simulation's own record of events), and the letters on the desk.
// Buttons are counted apart: the same choice should keep the same words. Run from the repository root:
//   node tools/ailook/career.js [quarters=40] [how many of the worst lines to list=0] [only this kind]
const fs = require("fs"), path = require("path"), root = path.resolve(__dirname, "../..");
const { sentences } = require("./text.js");
// one old line with new names and figures: "Gov. Hale vetoes the Fair Pay Act, 52–48" and "Gov. Ortiz vetoes the Clean Air Act, 61–39"
const mold = s => { const w = s.split(/\s+/); return w.length < 5 ? null : w.map((x, i) => /\d/.test(x) ? "#" : i && /^["“(]?[A-Z]/.test(x) ? "N" : x.toLowerCase()).join(" ").replace(/(N )+N\b/g, "N"); };
const CAREERS = [["OH", "D", 1, "office"], ["GA", "R", 2, "office"], ["WI", "D", 3, "governor"], ["AZ", "R", 4, "president"], ["PA", "D", 5, "citizen"]];
const ANSWER = `for(const i of G.inbox.filter(i=>i.st==="open"&&(i.id*7+G.n.q)%5)){const O=(i.opts||[]).filter(o=>!/^(?:go|sxfile|file|see|open)$/.test(o.id)&&!CXISNAV(o.id));if(O.length&&i.st==="open")inboxAct(i.id,O[(i.id+G.n.q)%O.length].id)}`;
function measure(quarters = 40, careers = CAREERS) {
  const c = fs.readFileSync(path.join(root, "candidate-qa/campaign-depth-calibration.cjs"), "utf8"), g = new Function("require", "process", c.slice(0, c.indexOf("const root=")) + "\nreturn runtime;")(require, process)(path.join(root, "desktop-preview"));
  const tot = {}, lines = new Map();
  for (const [st, pt, sd, role] of careers) {
    g(`render=()=>{};startFresh();newGame(${JSON.stringify({ st, pt, sd, nm: "Avery Reed", start: role === "citizen" ? "citizen" : "office", age: 42 })});G.mm=[]`);
    if (role === "governor" || role === "president") g(`setExec("${role === "governor" ? "gov" : "pres"}",G.me,"x");G.off=${role === "governor" ? 1 : 2};`);
    const seen = {}, had = new Set();
    const take = (kind, id, text, from, stem) => { if (typeof text !== "string") return; for (const s of stem ? [text] : sentences(text.replace(/\b(U\.S|Gov|Sen|Rep|St|Jr|v)\. /g, "$1.~"))) {
      const k = kind + "|" + id + "|" + s; if (had.has(k)) continue; had.add(k); const m = mold(s); if (!m) continue;
      const t = tot[kind] = tot[kind] || { n: 0, old: 0, by: {} }, b = t.by[role] = t.by[role] || [0, 0], S = seen[kind] = seen[kind] || new Set(), key = kind + "|" + m, L = lines.get(key) || lines.set(key, { kind, n: 0, s, from }).get(key);
      t.n++; b[1]++; if (S.has(m)) { t.old++; b[0]++; L.n++; } S.add(m); } };
    for (let q = 0; q < quarters; q++) {
      // a player answers the mail: a different choice each time, and about one letter in five is left to lapse
      try { g(ANSWER); } catch (e) { console.error(role, q, "answering:", e.message); }
      try { g('G.mm=[];G.run="seat";tick(1);if(G.en)enClose()'); } catch (e) { console.error(role, q, e.message); break; }
      const d = JSON.parse(g('JSON.stringify({L:G.inbox||[],N:PDO.map(o=>[o,pdDay(dt())[o].map(x=>{const f=framed(x,o);return[x.q+x.h+x.b,f.h,f.b]})])})'));
      for (const it of d.L) { const f = it.k + (it.sub ? "/" + it.sub : ""); for (const k of ["t", "body", "why", "res"]) take("letters", it.id, it[k], f + "." + k, k === "t"); for (const o of it.opts || []) take("buttons", it.id, o.l, f, 1); }
      for (const [o, N] of d.N) for (const [id, h, b] of N) { take("paper " + o, id, h, "headline", 1); take("paper " + o, id, b, "story"); }
    }
  }
  return { tot, lines: [...lines.values()].filter(l => l.n).sort((a, b) => b.n - a.n) };
}
module.exports = { measure, mold };
if (require.main === module) {
  const { tot, lines } = measure(+process.argv[2] || 40), top = +process.argv[3] || 0, only = process.argv[4];
  for (const k in tot) console.log(k.padEnd(10), (tot[k].old / tot[k].n * 100).toFixed(1) + "% of " + tot[k].n + " lines already read", "(" + Object.entries(tot[k].by).map(([r, x]) => r + " " + Math.round(x[0] / x[1] * 100) + "%").join(", ") + ")");
  if (top) for (const k in tot) if (!only || k === only) { console.log("\n== " + k); for (const l of lines.filter(l => l.kind === k).slice(0, top)) console.log(l.n, l.from, "|", l.s.replace(/\.~/g, ". ").slice(0, 200)); }
}
