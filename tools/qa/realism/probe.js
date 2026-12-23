"use strict";
// CH149 realism probe: scripted careers on the shipped build (desktop-preview), measuring what a player would feel:
// promise accounting, who remembers what, rivalries, losing and returning to office, and exact replay.
// usage: node tools/qa/realism/probe.js [--q=80] [--out=file.json] [--root=desktop-preview]
const crypto = require("node:crypto"), fs = require("node:fs");
const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies"), { previewLoader } = require("../play/preview-load");
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith("--" + k + "=")); return a ? a.slice(k.length + 3) : d };
const Q = +arg("q", 80), ROOT = arg("root", undefined), OUT = arg("out", null);
const MATRIX = [["OH", "D"], ["TX", "R"], ["CA", "R"], ["AL", "D"], ["PA", "D"], ["FL", "R"], ["NY", "R"], ["MT", "D"]];
const STRATS = ["statesman", "climber", "strategist", "cautious", "chaos", "networker"];
const load = previewLoader(ROOT);
const SNAP = `(()=>{
 const me=G.me,dl=G.dl||[],cnt=f=>dl.filter(f).length,mine=dl.filter(d=>d.by=="me");
 const mems=[];for(const m of Object.values(pool()))for(const e of (m.mem||[]))mems.push(e);
 const rivals=Object.values(pool()).filter(m=>m.rv).length;
 return {q:G.n.q,off:G.off,rep:G.rep,run:G.run,deals:{open:cnt(d=>d.st=="open"),kept:cnt(d=>d.st=="kept"),broken:cnt(d=>d.st=="broken"),void:cnt(d=>d.st=="void"),lost:cnt(d=>d.st=="lost"),won:cnt(d=>d.st=="won"),total:dl.length,mineOpen:mine.filter(d=>d.st=="open").length},
  memories:mems.length,rivals,oo:!!(me.oo),appr:appr(),word:+word().toFixed(3)}})()`;
function one(job) {
  const S = STRATEGIES[job.strategy];
  const b = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: `${job.strategy}/${job.st}/${job.pt}/${job.sd}`, load: previewLoader(ROOT), controlled: S.controlled });
  const rows = []; let outStreak = 0, outMax = 0, outEpisodes = 0, returned = 0, wasOut = false, everHeld = false;
  for (let i = 0; i < Q && !b.dead && !b.crashed; i++) {
    try { S.quarter(b, i); } catch (e) { b.exception("strategy", e); }
    b.tick(); if (b.crashed) break;
    const s = b.call("snap", SNAP); if (!s) break;
    const out = s.off < 0; if (!out) everHeld = true;
    if (out && everHeld) { if (!wasOut) outEpisodes++; outStreak++; outMax = Math.max(outMax, outStreak) } else { if (wasOut && !out) returned++; outStreak = 0 }
    wasOut = out && everHeld; rows.push(s);
  }
  const fin = rows[rows.length - 1] || {}, el = b.m.elections;
  const save = b.call("save", "saveText()") || "";
  return { job, quarters: rows.length, crashed: !!b.crashed, errors: b.errors.length, errs: b.errors.slice(0, 3).map(e => String(e.actual).slice(0, 160)),
    elections: el.length, won: el.filter(e => e.won).length, lost: el.filter(e => !e.won).length, offices: [...new Set(b.m.office.map(o => o.name))],
    outEpisodes, outMax, returned, deals: fin.deals, rep: fin.rep, appr: fin.appr, word: fin.word, memories: fin.memories, rivals: fin.rivals, hash: crypto.createHash("sha256").update(save).digest("hex").slice(0, 16) };
}
const jobs = []; STRATS.forEach((s, si) => MATRIX.forEach(([st, pt], mi) => { if ((si + mi) % 2 === 0 || process.argv.includes("--all")) jobs.push({ strategy: s, st, pt, sd: 500 + si * 17 + mi * 3 }) }));
const res = []; const t0 = Date.now();
for (const j of jobs) { const r = one(j); res.push(r); console.log(`${j.strategy.padEnd(10)} ${j.st} ${j.pt} sd${j.sd} q${r.quarters} err${r.errors} el ${r.won}W/${r.lost}L out${r.outEpisodes}ep/max${r.outMax} ret${r.returned} deals ${JSON.stringify(r.deals && { o: r.deals.open, k: r.deals.kept, b: r.deals.broken, v: r.deals.void, t: r.deals.total })} rep ${JSON.stringify(r.rep)} mem${r.memories} rv${r.rivals} ${r.offices.join(">")}`) }
const sum = k => res.reduce((a, r) => a + (k(r) || 0), 0);
const agg = { jobs: res.length, seconds: Math.round((Date.now() - t0) / 1000), errors: sum(r => r.errors), won: sum(r => r.won), lost: sum(r => r.lost), outEpisodes: sum(r => r.outEpisodes), returned: sum(r => r.returned), kept: sum(r => r.rep && r.rep.k), brokenRep: sum(r => r.rep && r.rep.b), dealsKept: sum(r => r.deals && r.deals.kept), dealsBroken: sum(r => r.deals && r.deals.broken), dealsVoid: sum(r => r.deals && r.deals.void), dealsOpen: sum(r => r.deals && r.deals.open), dealsTotal: sum(r => r.deals && r.deals.total), rivals: sum(r => r.rivals), meanApproval: +(sum(r => r.appr) / Math.max(1, res.length)).toFixed(1), meanWord: +(sum(r => r.word) / Math.max(1, res.length)).toFixed(3) };
console.log(JSON.stringify(agg));
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ agg, res }, null, 1));
