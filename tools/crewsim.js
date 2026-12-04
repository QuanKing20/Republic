// Contrast of career strategies for a first-time citizen candidate (headless). Usage: node tools/crewsim.js [seeds]
const { load } = require("../tests/harness.js");
const S = +process.argv[2] || 6;
function play(seed, strat, start) {
  const g = load(); g.run(`newGame({st:'OH',pt:'D',sd:'${seed}',se:'comp',nm:'Citizen',ix:-40,start:'${start}',pri:['edu']})`); g.run("render=function(){}");
  let decisions = 0, clicks = 0, res = null;
  for (let q = 0; q < 24 && res == null; q++) {
    const open = () => g.run("sxOpen().filter(s=>s.pend&&s.sc==G.home).map(s=>s.id)");
    for (let guard = 0; guard < 12; guard++) {
      const ids = open(); let did = false;
      for (const id of ids) {
        const a = g.run(`(()=>{const s=G.sx.st.find(x=>x.id==${id});const a=sxLiveAsk(s);return a?{k:s.k,o:a.opts.filter(o=>!o.lock).map(o=>o.id)}:null})()`); if (!a) continue;
        const pick = strat(a, g); if (!pick) continue;
        const r = g.run(`sxDo(${id},'${pick}')`); if (r) { did = true; if (a.k == "crw") decisions++; else clicks++; }
      }
      if (!did) break;
    }
    if (g.run("G.run=='none'&&NEXTY()>=2030&&legal('seat').ok&&filingOpen()")) g.run("G.cap=Math.max(G.cap,1);setRun('seat')");
    g.run("tick(1)");
    if (g.run("G.off")>=0) res = "won";
    if (g.run("G.me.lost")>0) res = "lost";
  }
  return { seed, start, q: g.run("G.n.q"), nid: Math.round(g.run("G.me.nid")), org: +g.run("oo().org").toFixed(1), cash: g.run("G.cash"), crew: g.run("(G.me.crew?G.me.crew.ld.length:0)"), res: res || "pending", decisions, clicks, run: g.run("G.run"), camp: g.run("G.camp?G.camp.ph+':'+G.camp.k:null") };
}
const manual = (a) => { const pri = ["walk", "vol", "door", "fund", "meet", "speak", "party", "adv", "proj", "paper"]; return pri.find((p) => a.o.includes(p)) || (a.o.includes("ign") ? "ign" : a.o[0]) };
const crewy = (a) => { const rc = a.o.find((o) => /^rc/.test(o)); if (rc) return rc; const pri = ["vol", "walk", "crew", "me", "mgr", "keep", "rest", "thank", "med", "meet", "resp", "send", "speak", "party", "adv", "proj", "paper"]; return pri.find((p) => a.o.includes(p)) || (a.o.includes("ign") ? "ign" : null) };
for (const [name, strat] of [["manual", manual], ["crew", crewy]]) { console.log("== " + name); for (let s = 1; s <= S; s++) console.log(JSON.stringify(play(20 + s, strat, "citizen"))) }
