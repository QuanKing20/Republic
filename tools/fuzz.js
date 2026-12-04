// Nested-interaction fuzz: random but legal player behaviour for many quarters; reports exceptions in ticks and in every screen.
// Usage: node tools/fuzz.js [seeds=6] [quarters=24]
const { load } = require("../tests/harness.js");
const SEEDS = +process.argv[2] || 6, QS = +process.argv[3] || 24;
let X = 12345; const r = () => (X = (X * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, pick = a => a[Math.floor(r() * a.length)];
const STS = ["OH", "TX", "NH", "ID", "KY", "CA", "GA"], STARTS = ["office", "citizen", "organizer"];
const bad = [], seen = new Set(), stat = { dec: 0, inbox: 0, bills: 0, runs: 0 };
const note = (tag, e) => { const k = tag + String(e && e.message).slice(0, 80); if (seen.has(k)) return; seen.add(k); bad.push(tag + ": " + (e && e.stack ? e.stack.split("\n").slice(0, 4).join(" | ") : e)); };
for (let s = 0; s < SEEDS; s++) {
  const st = pick(STS), start = pick(STARTS), pt = pick(["D", "R"]), tag = `${st}/${start}/${pt}/${s}`;
  const g = load(); try { g.run(`newGame({st:'${st}',pt:'${pt}',sd:'${40 + s}',se:'${pick(["safe", "comp", "up"])}',nm:'Fuzz ${s}',ix:-40,start:'${start}',pri:['edu','hlt']})`); g.run("render=function(){}"); } catch (e) { note(tag + " newGame", e); continue }
  // some careers govern: promote the player to governor or President so executive, court and agency decisions are exercised too
  const rank = start == "office" && s % 3 == 2 ? "pres" : start == "office" && s % 3 == 1 ? "gov" : "";
  if (rank) try { g.run(rank == "pres" ? "G.off=2;G.prs=G.me;G.me.P=1;syncSeat();G.cap=slotMax()" : "G.off=1;syncSeat();G.cap=slotMax()"); } catch (e) { note(tag + " promote " + rank, e); }
  for (let q = 0; q < QS; q++) {
    // answer open decisions at random
    for (let k = 0; k < 6; k++) {
      let ids; try { ids = g.run("sxOpen().filter(s=>s.pend&&s.sc==G.home).map(s=>s.id)"); } catch (e) { note(tag + " sxOpen", e); break }
      if (!ids.length) break; const id = pick(ids);
      try { const o = g.run(`(()=>{const s=G.sx.st.find(x=>x.id==${id});const a=sxLiveAsk(s);return a?a.opts.filter(o=>!o.lock).map(o=>o.id):[]})()`); if (!o.length) continue; g.run(`sxDo(${id},'${pick(o)}')`); stat.dec++; } catch (e) { note(tag + " sxDo q" + q, e) }
    }
    // inbox decisions
    try { const its = g.run("openI().filter(i=>i.opts&&i.k!='sx').map(i=>[i.id,i.opts.map(o=>o.id)])"); for (const [id, os] of its.slice(0, 3)) if (os.length) { g.run(`inboxAct(${id},'${pick(os)}')`); stat.inbox++ } } catch (e) { note(tag + " inbox q" + q, e) }
    // run for office sometimes
    if (r() < .25) try { g.run(`if(G.off<0){G.cap=Math.max(G.cap,1);setRun('seat')}`); stat.runs++ } catch (e) { note(tag + " setRun", e) }
    // draft and introduce a bill
    if (g.run("G.off>=0") && r() < .5) try { g.run(`TXT=${JSON.stringify(pick(["Title: Fuzz Act\nSpend $50 million on schools.", "Raise sales tax by 0.2 points.", "Increase the minimum wage by $1.", "Cut income tax by 0.5 points. Spend $20 million on roads."]))};dfSplit&&dfSplit()`); g.run("G.cap=Math.max(G.cap,1);tab='Draft';an();intro()"); stat.bills++ } catch (e) { note(tag + " draft q" + q, e) }
    try { g.run("tick(1)") } catch (e) { note(tag + " tick q" + q, e); break }
    for (const t of g.run("TABS.map(t=>t[0])")) { try { g.run(`tab='${t}';render0()`) } catch (e) { if (!/Cannot read properties of (null|undefined) \(reading '(style|innerHTML)'\)/.test(String(e.message))) note(tag + " view " + t + " q" + q, e) } }
    try { const nn = g.run("[G.cash,G.cap,G.me.nid,G.me.fav,(G.me.oo&&G.me.oo.org)||0,G.n.q,G.bud].map(v=>v===undefined||v===null?0:v).some(v=>!Number.isFinite(v))"); if (nn) note(tag + " nonfinite", new Error("non-finite player number at q" + q)) } catch (e) { }
  }
}
console.log(JSON.stringify(stat));console.log(bad.length ? bad.join("\n") : "fuzz: no exceptions");
