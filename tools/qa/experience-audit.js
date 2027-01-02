#!/usr/bin/env node
"use strict";
// Player-experience audit: plays real careers through the game's own interface functions and records the
// text a player actually reads — inbox items, news, story briefings, bill outcomes and election nights.
// It then measures the experience itself: repeated paragraphs, decisions with no stated consequence,
// items that expire unanswered, and results that never explain why.
//
//   node tools/qa/experience-audit.js                     the standard six careers
//   node tools/qa/experience-audit.js --only=legislator,governor --quarters=40
//   node tools/qa/experience-audit.js --json              machine-readable summary
//
// Exit 0 only when every career runs without an exception. Experience findings are reported, not gated
// here: the gated thresholds live in tests/experience.test.js.
const path = require("node:path");
const { Bot } = require("./play/bot");
const { STRATEGIES } = require("./play/strategies");

const arg = n => { const a = process.argv.find(x => x === "--" + n || x.startsWith("--" + n + "=")); return a === undefined ? null : a.includes("=") ? a.slice(n.length + 3) : true; };

const CAREERS = [
  { name: "legislator", strategy: "legislator", st: "OH", pt: "D", sd: 21, quarters: 48 },
  { name: "statesman", strategy: "statesman", st: "OH", pt: "D", sd: 7, quarters: 48 },
  { name: "cautious", strategy: "cautious", st: "OH", pt: "R", sd: 3, quarters: 48 },
  { name: "grassroots", strategy: "grassroots", st: "OH", pt: "D", sd: 8, quarters: 48 },
  { name: "governor", strategy: "governor", st: "OH", pt: "D", sd: 4, quarters: 40 },
  { name: "president", strategy: "president", st: "OH", pt: "D", sd: 5, quarters: 32 },
  { name: "congress", strategy: "congress", st: "OH", pt: "D", sd: 6, quarters: 32 },
  { name: "comeback", strategy: "comeback", st: "OH", pt: "D", sd: 9, quarters: 40 },
];

// A normalized sentence: names, numbers and money become placeholders, so two items that differ only
// in a name or an amount count as the same template used twice.
const norm = s => String(s || "")
  .replace(/\$[\d.,]+\s?(million|billion|thousand|k|M|B)?/gi, "$#")
  .replace(/\d+(\.\d+)?/g, "#")
  .replace(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+\b/g, "@")
  .replace(/\s+/g, " ").trim();
const sentences = s => String(s || "").split(/(?<=[.!?])\s+/).map(norm).filter(x => x.length >= 45);

const GENERIC_RES = [/^noted\.?$/i, /^passed without action\.?$/i, /^left unanswered\.?$/i, /^you moved on\.?$/i, /^your staff chose the witnesses\.?$/i, /^you declined\.?$/i];
const isGeneric = s => GENERIC_RES.some(r => r.test(String(s || "").trim()));

const CAPTURE = `(()=>{const map=a=>(a||[]).slice();return {q:G.n.q,
  inbox:map(G.inbox).map(i=>({id:i.id,k:i.k,t:i.t,body:i.body,why:i.why,res:i.res,st:i.st,opts:(i.opts||[]).map(o=>o.l||o.id)})),
  news:(G.news||[]).slice(0,24).map(n=>({q:n.q,h:n.h,b:n.b})),
  stories:map(G.sto).map(s=>({id:s.id,k:s.k,stg:s.stg,open:!!s.open,lines:(s.lines||[]).map(l=>l.t)})),
  bills:map((G.done||[]).concat(G.arch||[])).filter(b=>b.sp&&b.sp.id==0&&!b.req).map(b=>({id:b.id,t:b.t,st:b.st,why:b.why})),
  en:G.en&&!G.en.seen?{k:G.en.k,yr:G.en.yr,title:G.en.title,pl:G.en.pl,mine:G.en.mine,myShare:G.en.myShare,cons:G.en.cons,sum:(G.en.sum||[]).length}:null}})()`;

// The live briefing of a story that is waiting for the player, as the screen would show it.
const ASK = `(()=>{const out=[];for(const s of (G.sx&&G.sx.st?G.sx.st:[])){
  if(!s.open||!s.pend||s.sc!==G.home)continue;let a=null;try{a=sxLiveAsk(s)}catch(e){continue}
  if(!a)continue;out.push({id:s.id,k:s.k,stg:s.stg,t:a.t||'',body:a.body||a.d||'',why:a.why||'',opts:(a.opts||[]).map(o=>o.l||o.id)})}return out})()`;

function play(career) {
  const S = STRATEGIES[career.strategy];
  if (!S) throw new Error("unknown strategy " + career.strategy);
  const bot = new Bot({ st: career.st, pt: career.pt, sd: career.sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: career.name, controlled: S.controlled });
  if (bot.dead) return { career: career.name, dead: true, errors: bot.errors };
  if (S.setup) S.setup(bot);
  const seenInbox = new Map(), seenNews = new Set(), seenAsk = new Set();
  const items = [], news = [], asks = [], resolutions = [], bills = [], nights = [];
  const run = { career: career.name, quarters: 0, office: [], errors: bot.errors };
  const collect = q => {
    const now = bot.call("capture", CAPTURE);
    if (!now) return;
    for (const it of now.inbox) {
      const prev = seenInbox.get(it.id);
      if (!prev) { seenInbox.set(it.id, it); items.push({ ...it, posted: q }); }
      else if (prev.st === "open" && it.st !== "open") {
        seenInbox.set(it.id, it);
        resolutions.push({ id: it.id, k: it.k, t: it.t, res: it.res || "", st: it.st, generic: isGeneric(it.res) });
      }
    }
    for (const n of now.news) { const key = n.q + "|" + n.h + "|" + n.b; if (seenNews.has(key)) continue; seenNews.add(key); news.push(n); }
    for (const s of now.stories) if (s.lines.length) { const key = "ev|" + s.id + "|" + s.stg + "|" + s.lines.length; if (!seenAsk.has(key)) { seenAsk.add(key); asks.push({ ...s, q, live: 0 }); } }
    for (const b of now.bills) if (!bills.some(x => x.id === b.id)) bills.push({ ...b, q });
    if (now.en && !nights.some(x => x.yr === now.en.yr && x.k === now.en.k)) nights.push(now.en);
    for (const a of bot.call("ask", ASK) || []) {
      const key = "ask|" + a.id + "|" + a.stg; if (seenAsk.has(key)) continue; seenAsk.add(key); asks.push({ ...a, q, live: 1 });
    }
  };
  collect(0);
  for (let i = 0; i < career.quarters && !bot.dead && !bot.crashed; i++) {
    try { S.quarter(bot, i); } catch (e) { bot.exception("strategy " + career.strategy, e); break; }
    bot.tick();
    if (bot.crashed) break;
    collect(bot.q);
    const st = bot.state(); if (run.office.at(-1) !== st.off) run.office.push(st.off);
  }
  run.quarters = bot.q; run.dead = !!bot.dead; run.crashed = !!bot.crashed;
  run.accepted = !bot.dead && !bot.crashed && bot.errors.length === 0;
  run.counts = { inbox: items.length, decisions: items.filter(i => (i.opts || []).length > 1).length, news: news.length, asks: asks.length, bills: bills.length, nights: nights.length };
  run.raw = { items, news, asks, resolutions, bills, nights };
  return run;
}

// ---- measures over one career's reading material ------------------------------------------------
function measure(run) {
  const { items, news, asks, resolutions, bills, nights } = run.raw;
  const m = { career: run.career, quarters: run.quarters, accepted: run.accepted, counts: run.counts };

  // repeated inbox templates (body and title separately)
  const bodies = new Map(), titles = new Map();
  for (const it of items) { const k = norm(it.body); if (k) bodies.set(k, (bodies.get(k) || 0) + 1); const t2 = norm(it.t); if (t2) titles.set(t2, (titles.get(t2) || 0) + 1); }
  m.repeatBodies = [...bodies].filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => ({ n, text: k.slice(0, 120) }));
  m.repeatTitles = [...titles].filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => ({ n, text: k.slice(0, 100) }));

  // sentence-level repetition across items: the same paragraph printed for two different events
  const sent = new Map();
  for (const it of items) for (const s of sentences(it.body)) sent.set(s, (sent.get(s) || 0) + 1);
  m.repeatSentences = [...sent].filter(x => x[1] > 2).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => ({ n, text: k.slice(0, 120) }));

  // decisions: does the player learn what happened, and why the item was there?
  const dec = items.filter(i => (i.opts || []).length > 1);
  m.decisionsWithoutWhy = dec.filter(i => !String(i.why || "").trim()).length;
  m.decisionsWithConsequence = dec.filter(i => (i.opts || []).length > 1 && String(i.why || "").length >= 40).length;

  // resolutions: generic dismissals are weak feedback
  const resolved = resolutions.filter(x => x.st === "done");
  const expired = resolutions.filter(x => x.st === "expired");
  m.resolved = resolved.length; m.expired = expired.length;
  // Which kinds expired, and what the player was told. A default answer is a design choice; a silent
  // or misleading one is a defect, so the kind and the stated resolution are both recorded.
  m.expiredKinds = {};
  for (const x of expired) m.expiredKinds[x.k] = (m.expiredKinds[x.k] || 0) + 1;
  m.expiredExamples = expired.slice(0, 8).map(x => ({ k: x.k, t: x.t, res: x.res }));
  m.expiredUnstated = expired.filter(x => !String(x.res || "").trim() || /^passed without action\.?$/i.test(String(x.res))).length;
  m.genericResolutions = resolved.filter(x => x.generic).length;
  m.genericExamples = resolved.filter(x => x.generic).slice(0, 6).map(x => ({ k: x.k, t: x.t, res: x.res }));

  // stories: every live briefing must say what is at stake; events are counted separately
  const live = asks.filter(a => a.live);
  m.asks = live.length;
  m.events = asks.length - live.length;
  m.asksWithoutStake = live.filter(a => !String(a.why || "").trim()).length;
  m.askOptions = live.reduce((a, x) => a + (x.opts || []).length, 0);
  m.asksSingleOption = live.filter(a => (a.opts || []).length < 2).length;

  // bills: a lost bill must say why it was lost
  const dead = bills.filter(b => b.st === "dead");
  m.billsDead = dead.length;
  m.billsDeadWithoutReason = dead.filter(b => !String(b.why || "").trim() || String(b.why).length < 25).length;
  m.billsDeadExamples = dead.filter(b => !String(b.why || "").trim() || String(b.why).length < 25).slice(0, 5).map(b => ({ t: b.t, why: b.why }));

  // news: repeated headlines are the same event reported twice; press dedupe should hold the feed
  const heads = new Map();
  for (const n of news) { const k = norm(n.h); if (k) heads.set(k, (heads.get(k) || 0) + 1); }
  m.repeatNews = [...heads].filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => ({ n, text: k.slice(0, 100) }));

  // election nights: the result must carry a consequence line and visible detail
  m.nights = nights.map(n => ({ yr: n.yr, k: n.k, pl: n.pl, cons: String(n.cons || "").length, sum: n.sum }));
  m.nightsWithoutConsequence = nights.filter(n => !String(n.cons || "").trim()).length;
  return m;
}

const only = arg("only") ? String(arg("only")).split(",") : null;
const quarters = arg("quarters") ? +arg("quarters") : null;
const careers = CAREERS.filter(c => !only || only.includes(c.name)).map(c => quarters ? { ...c, quarters } : c);
const runs = careers.map(c => { const r = play(c); const m = measure(r); return { m, errors: r.errors }; });
const failed = runs.filter(r => !r.m.accepted || r.errors.length);
const out = {
  schema: "federalis.experience/1",
  careers: runs.map(r => r.m),
  totals: {
    careers: runs.length,
    quarters: runs.reduce((a, r) => a + r.m.quarters, 0),
    decisions: runs.reduce((a, r) => a + (r.m.counts.decisions || 0), 0),
    decisionsWithoutWhy: runs.reduce((a, r) => a + r.m.decisionsWithoutWhy, 0),
    genericResolutions: runs.reduce((a, r) => a + r.m.genericResolutions, 0),
    resolved: runs.reduce((a, r) => a + r.m.resolved, 0),
    expired: runs.reduce((a, r) => a + r.m.expired, 0),
    asksWithoutStake: runs.reduce((a, r) => a + r.m.asksWithoutStake, 0),
    asks: runs.reduce((a, r) => a + (r.m.counts.asks || 0), 0),
    billsDead: runs.reduce((a, r) => a + r.m.billsDead, 0),
    billsDeadWithoutReason: runs.reduce((a, r) => a + r.m.billsDeadWithoutReason, 0),
    nights: runs.reduce((a, r) => a + r.m.nights.length, 0),
    nightsWithoutConsequence: runs.reduce((a, r) => a + r.m.nightsWithoutConsequence, 0),
    errors: failed.reduce((a, r) => a + r.errors.length, 0),
    expiredKinds: runs.reduce((a, r) => { for (const [k, n] of Object.entries(r.m.expiredKinds || {})) a[k] = (a[k] || 0) + n; return a; }, {}),
    expiredUnstated: runs.reduce((a, r) => a + (r.m.expiredUnstated || 0), 0),
  },
  failures: failed.map(r => ({ career: r.m.career, errors: r.errors.map(e => ({ where: e.key, actual: e.actual })) })),
};
if (arg("json")) { console.log(JSON.stringify(out, null, 1)); process.exit(failed.length ? 1 : 0); }

const fs = require("node:fs");
const dir = path.join(__dirname, "..", "..", "qa-report", "experience");
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, "experience.json"), JSON.stringify(out, null, 1) + "\n");

console.log(`experience audit · ${out.totals.careers} careers · ${out.totals.quarters} quarters · ${out.totals.errors} errors`);
for (const c of out.careers) {
  console.log(`\n${c.career} (${c.quarters} quarters, ${c.counts.inbox} inbox, ${c.counts.asks} briefings, ${c.counts.nights} nights):`);
  if (c.repeatBodies.length) console.log("  repeated bodies: " + c.repeatBodies.map(x => `${x.n}x ${x.text.slice(0, 70)}`).join(" | "));
  if (c.repeatSentences.length) console.log("  repeated sentences: " + c.repeatSentences.map(x => `${x.n}x ${x.text.slice(0, 70)}`).join(" | "));
  if (c.repeatNews.length) console.log("  repeated headlines: " + c.repeatNews.map(x => `${x.n}x ${x.text.slice(0, 60)}`).join(" | "));
  if (c.decisionsWithoutWhy) console.log(`  decisions with no context: ${c.decisionsWithoutWhy}`);
  if (c.genericResolutions) console.log(`  generic resolutions: ${c.genericResolutions}/${c.resolved} ${JSON.stringify(c.genericExamples.slice(0, 3))}`);
  if (c.expired) console.log(`  expired unanswered: ${c.expired} ${JSON.stringify(c.expiredKinds)}`);
  if (c.expiredUnstated) console.log(`  expired with no stated outcome: ${c.expiredUnstated} ${JSON.stringify(c.expiredExamples.slice(0, 3))}`);
  if (c.asksWithoutStake) console.log(`  briefings with no stake: ${c.asksWithoutStake}`);
  if (c.billsDeadWithoutReason) console.log(`  lost bills with no reason: ${c.billsDeadWithoutReason} ${JSON.stringify(c.billsDeadExamples)}`);
  if (c.nightsWithoutConsequence) console.log(`  nights with no consequence: ${c.nightsWithoutConsequence}`);
}
console.log("\ntotals " + JSON.stringify(out.totals));
if (failed.length) { console.log("\nFAILED careers:"); for (const f of out.failures) console.log(`  ${f.career}: ${JSON.stringify(f.errors)}`); }
process.exitCode = failed.length ? 1 : 0;
