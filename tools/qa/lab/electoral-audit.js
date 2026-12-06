"use strict";
// Electoral audit: who a first-time candidate actually faces, and how competitive the seats are over a long run.
//
//   node tools/qa/lab/electoral-audit.js --sd=3,8,12 --st=OH,TX --pt=D,R --q=24
//   node tools/qa/lab/electoral-audit.js --json
//
// Part 1 (first race): builds the contest a private citizen would get today, with the game's own buildContest,
// and reports who holds the seat, whether they stand again, the field size and the player's primary share.
// Part 2 (long run): plays an idle career and counts, from the real chamber elections, how many seats changed
// hands and how many incumbents were defeated. Nothing is injected and no outcome is forced.
const { Bot } = require("../play/bot");
const { STRATEGIES } = require("../play/strategies");

const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const list = (x, d) => String(x || d).split(",").filter(Boolean);
const seeds = list(opt.sd, "3,8,12").map(Number);
const states = list(opt.st, "OH,TX");
const parties = list(opt.pt, "D,R");
const Q = +(opt.q || 24);

// installed inside the game: counts chamber-race seat changes and incumbent defeats without changing behaviour
const WRAP = `(()=>{
 const F=globalThis.__ea={ch:{}};
 const wrap=(name,fn)=>{const o=globalThis[name];globalThis[name]=function(){const r=o.apply(this,arguments);try{fn.apply(this,[...arguments,r])}catch(e){}return r}};
 wrap("chamberRace",(ch,mood,ps,filt,res)=>{const s=F.ch[ch]||(F.ch[ch]={races:0,seats:0,def:0,ret:0});
  s.races++;const t=(res&&res.t)||{};s.seats+=(t.D||0)+(t.R||0);s.def+=(res&&res.def)||0;s.ret+=(res&&res.ret)||0;});
})()`;

function firstRace(spec) {
  const bot = new Bot({ st: spec.st, pt: spec.pt, sd: spec.sd, start: "citizen", se: spec.se || "comp", ix: spec.pt === "D" ? -45 : 45 }, { label: "first-race" });
  if (bot.dead || bot.errors.length) return { ...spec, error: (bot.errors[0] || {}).actual || "newGame failed" };
  const out = bot.call("firstRace", `(()=>{
    const C=buildContest("seat",2028,{}),me=G.me,p=me.p,L=C.hop[p]||[],inc=C.seat;
    const sh=primShares(C,C.hop[p]||[me],p);
    const riv=L.filter(x=>x!==me).sort((a,b)=>pScore(C,b,p)-pScore(C,a,p))[0];
    const incRunning=!!(inc&&!inc.P&&L.includes(inc));
    return {off:G.off,seatP:inc&&inc.p,seatYrs:inc&&inc.yrs,runs:!!C.runs,dl:Math.round(C.dl),
      open:!!(inc&&!inc.P&&!C.runs),incumbentInPrimary:incRunning,
      seatInOtherParty:!!(inc&&!inc.P&&inc.p!==p),
      field:L.length,myShare:+(sh[me.id]||0).toFixed(1),
      rival:(riv&&riv.nm)||null,rivalShare:riv?+(sh[riv.id]||0).toFixed(1):null,
      vuln:inc&&!inc.P?+mdVuln(inc).toFixed(2):null,
      seatId:inc&&inc.id}})()`);
  return { ...spec, ...(out || {}) };
}

function longRun(spec) {
  const S = STRATEGIES.idle || { start: "office", se: "comp" };
  const bot = new Bot({ st: spec.st, pt: spec.pt, sd: spec.sd, start: S.start, se: S.se || "comp" }, { label: "idle" });
  if (bot.dead) return { ...spec, error: "newGame failed" };
  bot.g.run(WRAP);
  for (let i = 0; i < Q && !bot.crashed; i++) bot.tick();
  const ch = bot.call("ea", "globalThis.__ea.ch") || {};
  return { ...spec, q: bot.q, ch, errors: bot.errors.length, crashed: !!bot.crashed };
}

const first = [];
for (const st of states) for (const pt of parties) for (const sd of seeds) first.push(firstRace({ st, pt, sd, se: opt.se || "comp" }));
const runs = [];
for (const st of states) for (const pt of parties) for (const sd of seeds) runs.push(longRun({ st, pt, sd }));

if (opt.json) console.log(JSON.stringify({ first, runs }, null, 2));
else {
  const pad = (x, w) => String(x).padEnd(w).slice(0, w);
  console.log("first race (private citizen, buildContest as the game builds it)");
  console.log([pad("st", 4), pad("pt", 3), pad("seed", 5), pad("seat", 5), pad("lean", 5), pad("open", 5), pad("vsInc", 6), pad("field", 6), pad("mySh", 6), pad("vuln", 6), "rival"].join(" "));
  for (const r of first) {
    if (r.error) { console.log(pad(r.st, 4), pad(r.pt, 3), pad(r.sd, 5), r.error); continue; }
    console.log([pad(r.st, 4), pad(r.pt, 3), pad(r.sd, 5), pad(r.seatP, 5), pad(r.dl, 5), pad(r.open ? "yes" : "no", 5),
      pad(r.incumbentInPrimary ? "yes" : "no", 6), pad(r.field, 6), pad(r.myShare, 6), pad(r.vuln == null ? "-" : r.vuln, 6), r.rival || "-"].join(" "));
  }
  const open = first.filter(r => r.open).length, incP = first.filter(r => r.incumbentInPrimary).length, n = first.filter(r => !r.error).length;
  const avg = first.filter(r => !r.error && r.incumbentInPrimary).map(r => r.myShare);
  console.log(`\nsummary: ${n} samples, open seat ${open}, incumbent in the player's own primary ${incP}` +
    (avg.length ? `, mean primary share when challenging ${Math.round(avg.reduce((a, b) => a + b, 0) / avg.length)}%` : ""));

  console.log("\nlong run (idle player) — seats changing hands in the home state's chamber elections");
  console.log([pad("st", 4), pad("pt", 3), pad("seed", 5), pad("q", 4), "chamber races: seats changed / incumbents defeated / retired"].join(" "));
  for (const r of runs) {
    if (r.error) { console.log(pad(r.st, 4), pad(r.pt, 3), pad(r.sd, 5), r.error); continue; }
    const sh = r.ch.SH || {};
    console.log([pad(r.st, 4), pad(r.pt, 3), pad(r.sd, 5), pad(r.q, 4), `${sh.seats || 0} / ${sh.def || 0} / ${sh.ret || 0}`].join(" "));
  }
}
