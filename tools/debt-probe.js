// Long-run federal debt probe (no player action). Usage: node tools/debt-probe.js [years] [seed ...]
const { newGame } = require("../tests/harness.js");
const yrs = +process.argv[2] || 40, seeds = process.argv.slice(3).map(Number); if (!seeds.length) seeds.push(1, 2, 3, 54, 55, 56, 57, 58);
for (const sd of seeds) {
  const g = newGame("OH", sd % 2 ? "D" : "R", sd); const row = [];
  for (let y = 1; y <= yrs; y++) { for (let i = 0; i < 4; i++) { try { g.run("tick()"); } catch (e) { row.push("ERR " + e.message); y = 999; break; } } if (y % 10 == 0 && y <= yrs) row.push(g.run("Math.round(G.F.dpt)+'%/'+G.F.def.toFixed(1)+'/ar'+G.F.ar.toFixed(1)")); }
  console.log("seed", sd, "dpt%/def/interest:", row.join("  "), "| cons", g.run("(G.F.cons||0).toFixed(2)"), "deals", g.run("G.F.deals"), "rev%", g.run("(G.F.rev.tot/G.F.gdp*100).toFixed(1)"), "out%", g.run("(G.F.out.tot/G.F.gdp*100).toFixed(1)"), "int%", g.run("(G.F.out.int/G.F.gdp*100).toFixed(1)"));
}
