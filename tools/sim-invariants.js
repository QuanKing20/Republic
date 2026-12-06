// Long-run invariant scan for the simulation lane (economy, fiscal, Fed). Plays idle careers and checks accounting identities and plausible ranges every quarter.
//   node tools/sim-invariants.js [quarters=120] [seeds=8] [rootDir=.]
// Prints each distinct violation once with a replay hint (state/party/seed/quarter). Exit 1 if any violation is found. Deterministic; never edits the game.
const path = require("path"), root = path.resolve(process.argv[4] || path.join(__dirname, ".."));
const { newGame } = require(path.join(root, "tests", "harness"));
const Q = +process.argv[2] || 120, N = +process.argv[3] || 8, STATES = ["OH", "TX", "CA", "NE", "VT", "AL", "FL", "NY", "WY", "MI"];
const seen = new Map(), bad = (cfg, q, k, d) => { if (!seen.has(k)) seen.set(k, { cfg, q, d, n: 0 }); seen.get(k).n++; };
const probe = `(()=>{const o=[],S=Object.values(G.S),n=G.n,F=G.F,fin=(v,l)=>{if(typeof v==='number'&&!Number.isFinite(v))o.push(['nonfinite '+l,String(v)])};
 for(const s of S){for(const k of ['res','rv','tot','u','w','pop','pov','h','cutT','cutq'])fin(s[k],'state.'+k);for(const k in s.sp)fin(s.sp[k],'sp.'+k);
  if(s.u<0||s.u>35)o.push(['unemployment out of range '+s.id,s.u]);{const rw=s.w/((s.ec&&s.ec.cpi)||1);if(rw<5||rw>400)o.push(['real pay out of range '+s.id,rw])} // real, not nominal: 50 idle years of ordinary inflation carry nominal pay past any fixed bound
  if(s.pop<=0)o.push(['population '+s.id,s.pop]);
  if(s.cutq<0||s.cutq>.25+1e-9)o.push(['cut outside 0..25% '+s.id,s.cutq]);if(s.cutT<0)o.push(['negative cumulative cut',s.cutT]);
  for(const k in s.sp)if(s.sp[k]<-1e-9)o.push(['negative programme '+s.id+'.'+k,s.sp[k]]);
  if(s.res<-1.5*s.tot)o.push(['arrears above 1.5 years of spending '+s.id,s.res/s.tot]);}
 for(const k of ['u','inf','r','mr','gap','cr','bk','tp'])fin(n[k],'nation.'+k);
 if(n.inf<-.1||n.inf>12)o.push(['inflation',n.inf]);if(n.r<.2||n.r>12.1)o.push(['policy rate',n.r]);if(n.mr<2.4||n.r>16.1)o.push(['mortgage rate',n.mr]);
 if(F){for(const k of ['debt','def','dpt','ar','tpx','cons'])fin(F[k],'fed.'+k);if(F.debt<0)o.push(['negative federal debt',F.debt]);if(F.dpt>400)o.push(['debt above 400% of GDP',F.dpt]);if(F.rev&&F.out&&F.rev.tot<0)o.push(['negative federal revenue',F.rev.tot])}
 if(G.fed){if(G.fed.hawk<-1||G.fed.hawk>1)o.push(['Fed lean outside -1..1',G.fed.hawk]);if(n.q>G.fed.end+(G.fed.pend?FEDWAIT+1:0))o.push(['Fed chair term lapsed without handover',n.q-G.fed.end])}
 return o})()`;
for (let i = 0; i < N; i++) {
  const cfg = { st: STATES[i % STATES.length], pt: i % 2 ? "R" : "D", sd: 301 + i * 17 }, g = newGame(cfg.st, cfg.pt, cfg.sd);
  g.run("render=function(){}");
  let prevDebt = null, prevBal = null;
  for (let q = 0; q < Q; q++) {
    try { g.run("tick(1);if(G.en)G.en.seen=1"); } catch (e) { bad(cfg, q, "tick threw: " + String(e.message).slice(0, 80), ""); break; }
    for (const [k, d] of g.run(probe)) bad(cfg, q, k, d);
    // federal identity: debt moves by exactly the booked deficit (floor at zero)
    const f = g.run("G.F?{debt:G.F.debt,bal:G.F.out.tot-G.F.rev.tot}:null");
    if (f && prevDebt != null && Math.abs(Math.max(0, prevDebt + f.bal / 4) - f.debt) > 1e-6 * Math.max(1, prevDebt)) bad(cfg, q, "federal debt does not move by the booked deficit", `${prevDebt}+${f.bal}/4 vs ${f.debt}`);
    if (f) prevDebt = f.debt;
  }
}
for (const [k, v] of seen) console.log(`- ${k} x${v.n}; first at ${v.cfg.st}/${v.cfg.pt}/${v.cfg.sd} q${v.q} ${v.d}`);
console.log(seen.size ? `${seen.size} distinct violations` : `no violations in ${N} careers x ${Q} quarters`);
process.exit(seen.size ? 1 : 0);
