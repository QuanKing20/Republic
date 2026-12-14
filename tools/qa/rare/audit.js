"use strict";
// node tools/qa/rare/audit.js --set=audit --islands=24 [--workers=4] [--out=qa-report/rare]
// Gameplay audit careers: three procedural personas and two existing bots per island, played for 60 quarters with
//   - the diagnostic sweeps of tools/qa/diag every 12 quarters (invariant violations in states the usual bots never reach),
//   - per-quarter timelines (office, approval, laws, cash, campaign) for progression and repetition measures,
//   - counterfactual decision probes: at a decision, each unlocked option is tried on a rewound copy of the game (lab/fork.js), four quarters are played with
//     no further decisions, and the visible consequences are compared. A decision whose options leave every measure identical is reported as inert.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies"), F = require("../lab/fork"), D = require("../diag");
const S = require("./situations"), P = require("./persona"), L = require("./lab"), { hash } = P;
const SIG = `(()=>{const t=(f,d)=>{try{return f()}catch(e){return d}};let rel=0,mem=0;for(const m of G.leg){rel+=m.rel||0;mem+=(m.mem||[]).length}let gr=0;for(const k of Object.keys(G.grp||{}))gr+=(G.grp[k]&&G.grp[k].rel)||0;
 return [t(()=>appr(),0),Math.round(G.me.nid||0),Math.round(G.me.fav||0),Math.round(G.cash/100),(G.me.acc||[]).length,Math.round(rel*10),mem,Math.round(gr*10),(G.dl||[]).length,G.did,G.cap,G.bud,G.stf,G.bills.filter(b=>b.sp.id==0).map(b=>b.st+(b.carry||'')+((b.cos||[]).length)).join(),(G.me.mem||[]).length,G.off,G.rep?G.rep.k*100+G.rep.b:0,(G.me.al&&G.me.al.mt)?1:0]})()`;
const OPEN = `(()=>{const o=[];for(const i of openI())if(i.opts&&i.opts.length&&i.k!='sx'){const u=i.opts.filter(x=>!x.lock).map(x=>x.id);if(u.length>1)o.push({t:'i',id:i.id,k:i.k,u})}
 for(const s of sxOpen())if(s.pend&&s.sc==G.home){const a=sxLiveAsk(s);if(a){const u=a.opts.filter(x=>!x.lock).map(x=>x.id);if(u.length>1)o.push({t:'s',id:s.id,k:'sx.'+s.k,u})}}return o})()`;
const APPLY = `(()=>{const d=__qaData;if(d.t=='i')inboxAct(d.id,d.pick);else sxDo(d.id,d.pick)})()`;
/** try every option of one decision on a rewound copy; returns {k, n, sigs:[...], inert1, inert4} */
function probe(b, dec) {
  const h = F.save(b), out = { k: dec.k, n: dec.u.length, s1: [], s4: [] };
  try {
    for (const pick of dec.u) {
      F.restore(b, h); b.quiet = true; b.call("apply", APPLY, { ...dec, pick });
      let ok = true; for (let i = 0; i < 4 && ok; i++) { b.call("tick", "tick(1)"); if (b.errors.length > (b.__ne || 0)) { ok = false; b.__ne = b.errors.length; } b.call("close", "(()=>{try{if(G.en&&!G.en.seen)enSkip();if(G.en)enClose()}catch(e){}})()"); if (i === 0) out.s1.push(JSON.stringify(b.call("sig", SIG))); }
      out.s4.push(JSON.stringify(b.call("sig", SIG)));
    }
  } finally { F.restore(b, h); F.drop(b, h); b.quiet = false; }
  out.inert1 = new Set(out.s1).size === 1; out.inert4 = new Set(out.s4).size === 1; delete out.s1; delete out.s4; return out;
}
function run(spec) {
  const out = { spec, careers: [], decisions: [], findings: [], ms: 0 }, t0 = Date.now(), L0 = spec.start === "citizen" ? ["grassroots", "strategist-citizen"] : ["legislator", "climber", "networker", "statesman", "strategist", "cautious", "chaos", "idle"];
  const who = [0, 1, 2].map(k => ({ kind: "persona", p: P.make(spec.ix * 1000 + 300 + k, "a") })).concat([0, 1].map(k => ({ kind: "bot", name: L0[(spec.ix + k) % L0.length] })));
  who.forEach((w, k) => {
    const st = w.name ? STRATEGIES[w.name] : null, cfg = { st: spec.st, pt: spec.pt, sd: spec.sd + k * 101, start: st ? st.start : spec.start, se: "comp", ...(st && st.age ? { age: st.age } : {}) };
    const b = new Bot(cfg, { label: "rare/audit", controlled: false }); if (b.dead) return;
    const col = b.col, tl = [], el = []; let prev = null;
    for (let i = 0; i < L.QMAX && !b.crashed; i++) {
      if (i % 6 === 2) { const open = b.call("open", OPEN) || []; for (const dec of open.slice(0, 2)) { try { out.decisions.push({ ...probe(b, dec), career: k, q: b.q, kind: w.kind }); } catch (e) { b.quiet = false; } } }
      try { if (st) st.quarter(b, i); else P.quarter(b, w.p, b.q); } catch (e) { b.exception("audit policy", e); }
      const f = L.step(b); if (!f) break;
      tl.push([f.off, f.ap, f.laws, Math.round(f.cash / 1000), f.camp ? 1 : 0, f.rb, f.rk]);
      const e = f.en, pe = prev && prev.en; if (e && e.mine && e.pl && !(pe && pe.yr === e.yr && pe.k === e.k)) el.push({ k: e.k, w: e.w ? 1 : 0, sh: e.sh, off: prev ? prev.off : f.off, q: f.q });
      prev = f; if ((i + 1) % 12 === 0) col.add(D.sweep(b.g, { cfg: b.repro({ who: w.name || w.p.id }), q: b.q, label: "rare/audit", light: (i + 1) % 36 !== 0 }));
    }
    b.finish(); out.careers.push({ k, kind: w.kind, who: w.name || w.p.id, genes: w.p ? w.p.g : null, tl, el, repeat: b.m.repeat, crashed: !!b.crashed, errors: b.errors.map(e => e.actual.slice(0, 200)) });
    for (const f of col.list()) out.findings.push({ check: f.check, key: f.key, sev: f.sev, title: f.title, actual: String(f.actual).slice(0, 240), count: f.count, example: f.examples && f.examples[0] });
  });
  out.ms = Date.now() - t0; return out;
}
if (require.main === module) {
  const arg = (k, d) => { const a = process.argv.find(x => x.startsWith("--" + k + "=")); return a ? a.slice(k.length + 3) : d; };
  if (process.env.RARE_AUDIT) { const spec = JSON.parse(process.env.RARE_AUDIT); fs.writeFileSync(spec.file, JSON.stringify(run(spec))); process.exit(0); }
  const { islands } = require("./run"), N = +arg("islands", 24), W = +arg("workers", 4), dir = path.join(arg("out", "qa-report/rare"), "audit-" + arg("set", "holdout")); fs.mkdirSync(dir, { recursive: true });
  const jobs = islands(arg("set", "holdout"), N, 0).map(i => ({ ...i, file: path.join(dir, `audit-${i.ix}.json`) })).filter(j => !fs.existsSync(j.file)); let run_ = 0, done = 0; const t0 = Date.now();
  const next = () => { if (!jobs.length) return; const j = jobs.shift(); run_++; const c = cp.spawn(process.execPath, ["--max-old-space-size=3000", __filename], { env: { ...process.env, RARE_AUDIT: JSON.stringify(j) }, stdio: ["ignore", "inherit", "inherit"] }); c.on("exit", code => { run_--; done++; if (code) console.log("job failed", j.ix, code); process.stdout.write(`\r${done} done, ${Math.round((Date.now() - t0) / 1000)}s`); next(); }); };
  for (let i = 0; i < W; i++) next();
}
module.exports = { run, probe };
