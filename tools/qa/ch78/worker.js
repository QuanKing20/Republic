"use strict";
// CH78 one-job worker. Loads only the extracted revision's src and natural policy; never edits game state.
const path = require("node:path"), crypto = require("node:crypto"), fs = require("node:fs");
const arg = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, ...v] = a.slice(2).split("="); return [k, v.join("=") || true]; }));
const job = JSON.parse(arg.job), revRoot = arg["rev-root"], rev = arg.rev || "?";
if (!revRoot) throw Error("--rev-root required");
const { newGame } = require(path.join(revRoot, "tests", "harness.js"));
const sha = file => { const p = path.join(revRoot, file); return fs.existsSync(p) ? crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex").slice(0, 16) : null; };
const keys = ["q","R","sxr","prod","consR","cons","cpi","u","inf","gdp","debt","def","revF","outF","gap","r","pr","off","held","cash","bills","done","newsN","newsH","sxN","sxH","won","lost","elections","camp"];
const snapExpr = `(()=>{const st=G.S[G.home],ec=st.ec||{};
const hh=(arr,f)=>{let h=2166136261;for(const x of arr||[]){const s=String(typeof f==="function"?f(x):x);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}}return h>>>0};
const held=["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length+(G.gov&&G.gov.P?1:0)+(G.prs&&G.prs.P?1:0);
return [G.n.q, R, G.sx&&G.sx.r!=null?G.sx.r:null, ec.prod, ec.consR, ec.cons, ec.cpi, G.n.u, G.n.inf,
 ec.gdp!=null?ec.gdp:G.F.gdp, G.F.dpt, G.F.def, G.F.rev&&G.F.rev.tot!=null?G.F.rev.tot:0, G.F.out&&G.F.out.tot!=null?G.F.out.tot:0, G.n.gap, G.n.r, G.n.pr,
 G.off, held, G.cash, G.bills.length, G.done.length, (G.news||[]).length, hh(G.news,x=>x.h+"|"+x.b),
 (G.sx&&G.sx.st||[]).length, hh(G.sx&&G.sx.st||[],x=>x.k+"|"+(x.t||"")+"|"+(x.acted||0)),
 (G.me&&G.me.won||0), (G.me&&G.me.lost||0), (G.en&&G.en.yr?1:0), G.camp&&!G.camp.dead?G.camp.k:null];})()`;
const snap = g => { const v = g.run(snapExpr); const o = {}; keys.forEach((k, i) => o[k] = v[i] === undefined ? null : v[i]); return o; };
const finiteCheck = s => keys.filter(k => ["prod","consR","cons","cpi","u","inf","gdp","debt","def","revF","outF","gap","r","pr"].includes(k) && (typeof s[k] !== "number" || !Number.isFinite(s[k])));
const t0 = Date.now();
let snaps = [], errors = [], crashed = false, dead = false, final = {}, policy = job.strategy, bot = null, g = null, S = null;
try {
  if (job.strategy === "fixture601") {
    g = newGame(job.st, job.pt, job.sd); g.run("render=function(){}");
    for (let i = 0; i < job.horizon; i++) {
      g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1");
      const s = snap(g); snaps.push(s);
      if (finiteCheck(s).length) errors.push("nonfinite@" + s.q + ":" + finiteCheck(s).join(","));
    }
    const stt = g.run(`(()=>{const c=["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length+(G.gov&&G.gov.P?1:0)+(G.prs&&G.prs.P?1:0);return {held:c,cash:G.cash,off:G.off,age:plAge(),won:G.me&&G.me.won||0,lost:G.me&&G.me.lost||0,elect:G.me&&G.me.elect||0}})()`);
    final = { ...stt, top: null, topName: "Citizen", first: {}, wonOffices: [], lostOffices: [], bills: {}, funnel: {}, ladder: {}, declared: [], reach: {}, office: [], repeat: null, story: null, heldMax: Math.max(...snaps.map(s => s.held || 0)) };
  } else {
    const { Bot } = require(path.join(revRoot, "tools", "qa", "play", "bot.js"));
    const { STRATEGIES } = require(path.join(revRoot, "tools", "qa", "play", "strategies.js"));
    S = STRATEGIES[job.strategy]; if (!S) throw Error("unknown strategy " + job.strategy);
    const cfg = { st: job.st, pt: job.pt, sd: job.sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) };
    bot = new Bot(cfg, { label: `${job.id}/${job.strategy}/${job.st}/${job.pt}/${job.sd}`, controlled: !!S.controlled });
    if (S.setup) S.setup(bot);
    for (let i = 0; i < job.horizon && !bot.dead && !bot.crashed; i++) {
      try { S.quarter(bot, i); } catch (e) { bot.exception("strategy " + job.strategy, e); }
      const before = bot.errors.length; bot.tick();
      if (bot.errors.length > before) { crashed = true; errors.push(...bot.errors.slice(before).map(e => e.actual)); break; }
      const s = snap(bot.g); snaps.push(s);
      const fc = finiteCheck(s); if (fc.length) errors.push("nonfinite@" + s.q + ":" + fc.join(","));
    }
    dead = !!bot.dead;
    bot.finish();
    const m = bot.m, stt = bot.state() || {};
    const ranks = { "-1": 0, 0: 1, 3: 2, 4: 3, 5: 4, 1: 5, 2: 6 }, rname = ["Citizen", "State House", "State Senate", "U.S. House", "U.S. Senate", "Governor", "President"];
    const top = Math.max(0, ...m.office.map(o => ranks[o.off] || 0)), first = {};
    for (const o of m.office) if (!(o.name in first)) first[o.name] = o.q;
    const won = m.elections.filter(e => e.won), lost = m.elections.filter(e => !e.won);
    const offices = [...new Set(m.office.map(o => o.name).filter(x => x && x !== "?"))];
    let reentries = 0, prev = null; for (const o of m.office) { if (o.off >= 0 && prev != null && prev < 0) reentries++; if (o.off != null) prev = o.off; }
    const story = bot.call("storysum", `(()=>{const st=(G.sx&&G.sx.st)||[];const hs=(G.sx&&G.sx.hist)||[];const nw=G.news||[];
      const uniq=a=>[...new Set(a)].length;return {stories:st.length,storyKinds:uniq(st.map(s=>s.k)),storyTitles:uniq(st.map(s=>s.t||"")),storyActed:st.filter(s=>s.acted).length,storyHist:hs.length,news:nw.length,newsUnique:uniq(nw.map(n=>n.h)),inbox:(G.inbox||[]).length}})()`);
    final = {
      held: snaps.length ? snaps[snaps.length - 1].held : null, cash: Math.round(stt.cash || 0), off: stt.off, age: stt.age, top, topName: rname[top], first,
      won: won.length, lost: lost.length, elections: m.elections.length, wonOffices: won.map(e => e.office), lostOffices: lost.map(e => e.office),
      bills: { ...m.bills }, funnel: JSON.parse(JSON.stringify(m.funnel || {})), ladder: JSON.parse(JSON.stringify(m.ladder || {})),
      declared: JSON.parse(JSON.stringify(m.declared || [])), reach: JSON.parse(JSON.stringify(m.reach || {})), office: JSON.parse(JSON.stringify(m.office || [])),
      offices, reentries, repeat: m.repeat ? { total: m.repeat.total, unique: m.repeat.unique, ratio: m.repeat.ratio } : null, story: story || null,
      heldMax: Math.max(0, ...snaps.map(s => s.held || 0)), slotUse: m.slotUse, errors: bot.errors.slice(0, 5).map(e => e.actual),
    };
    if (bot.errors.length) errors.push(...bot.errors.slice(0, 5).map(e => e.actual));
  }
} catch (e) { crashed = true; errors.push(String(e && e.stack || e)); }
let save = null, roundTrip = null;
try {
  const obj = g || (bot ? bot.g : null);
  if (obj) {
    save = obj.run(`(()=>{const t=saveText();return {text:t,kb:Math.round(t.length/1024)}})()`);
    const t = save.text, s0 = Date.now();
    const rt = obj.run(`(()=>{const t0=Date.now();let ok=false,err=null;try{ok=!!loadText(__qaData)}catch(e){err=String(e&&e.message||e)}const t1=saveText();return {ok,same:t1===__qaData,ms:Date.now()-t0,err}})()`, t);
    roundTrip = { ok: rt.ok, same: rt.same, ms: rt.ms, err: rt.err };
    delete save.text;
  }
} catch (e) { roundTrip = { ok: false, same: false, err: String(e && e.message || e) }; }
const mem = process.memoryUsage();
const snapDigest = crypto.createHash("sha256").update(JSON.stringify(snaps)).digest("hex");
const out = {
  schema: "republic-ch78-run/1", era: "simulation", job: { ...job, policy }, rev, revRootBasename: path.basename(revRoot),
  node: process.version, ms: Date.now() - t0, crashed, dead, errors: errors.slice(0, 8), snapKeys: keys, snaps, snapDigest,
  final, save: save ? { kb: save.kb } : null, roundTrip, mem: { rssKb: Math.round(mem.rss / 1024), heapUsedKb: Math.round(mem.heapUsed / 1024) },
  policyHashes: { harness: sha("tests/harness.js"), bot: sha("tools/qa/play/bot.js"), strategies: sha("tools/qa/play/strategies.js") },
  panelSha256: arg["panel-sha"] || null,
};
process.stdout.write(JSON.stringify(out) + "\n");
