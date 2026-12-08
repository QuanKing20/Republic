"use strict";
// Property-based testing and systematic edge-case discovery.
// A property is a rule that must hold for EVERY input (not only the ones a person thought of). The engine draws many inputs from a seeded generator
// (never Math.random: a failure is reproducible from its seed), and when one breaks the rule it SHRINKS the input to the smallest case that still
// breaks it, so a developer reads "state NE, 3 quarters, empty name" instead of a 40-quarter career. Shrunk failures are kept in
// tools/qa/corpus/props.json and replayed first on every later run, so a fixed defect can never silently return.
const fs = require("node:fs"), path = require("node:path");
const CORPUS = process.env.REPUBLIC_QA_CORPUS || path.join(__dirname, "../corpus/props.json"); // the override lets tests prove the replay path without touching a real corpus

class Rng { // xorshift32, seeded
  constructor(seed) { this.s = (seed >>> 0) || 0x9e3779b9; }
  next() { let x = this.s; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; this.s = x; return x / 4294967296; }
  int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }
  pick(l) { return l[Math.floor(this.next() * l.length)]; }
  bool(p = 0.5) { return this.next() < p; }
}
const STATES = "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
const DEFAULT = { st: "OH", pt: "D", aff: "", sd: 1, start: "office", se: "comp", ix: 0, nm: "Pat Doe", q: 2, acts: [] };
const NAMES = ["Pat Doe", "", " ", "Zoë Ångström", "<img src=x onerror=alert(1)>", "\"quoted\" & 'single'", "A".repeat(80), "O'Brien-Smith III", "漢字名", "&amp;&lt;already escaped&gt;"];
const ACTS = ["idle", "file", "fund", "answer", "stories", "campaign", "climb", "outreach"];

// ------------------------------------------------------------------------------------------------ the engine
/** gen(r)->value; shrinks(v)->array of simpler values (simplest first); test(v)->null when the rule holds, else a short string that names the failure */
function check(prop, { runs = 20, seed = 1, budgetMs = 0, onCase } = {}) {
  const r = new Rng(seed * 7919 + 13), t0 = Date.now(), tried = [];
  const fails = v => { try { return prop.test(v); } catch (e) { return "exception: " + String(e && e.message || e).slice(0, 160); } };
  for (let i = 0; i < runs; i++) {
    if (budgetMs && Date.now() - t0 > budgetMs) break;
    const v = prop.gen(r); tried.push(v); if (onCase) onCase(i, v);
    const why = fails(v); if (!why) continue;
    return { ok: false, runs: i + 1, original: v, ...shrink(prop, v, why, fails, budgetMs ? Math.max(8000, budgetMs / 2) : 60000) };
  }
  return { ok: true, runs: tried.length, ms: Date.now() - t0 };
}
/** greedy shrinking: keep the first simpler candidate that still fails the SAME way, until none does. "Same way" is the leading word of the message,
 *  except for exceptions, where it is the start of the exception text (digits ignored): every exception used to share the tag "exception", so shrinking could
 *  slide from the defect that was found to an unrelated one that a smaller input happens to hit, and report that as the counterexample. */
function shrink(prop, v, why, fails, ms) {
  const t0 = Date.now(), tag = s => /^exception:/.test(s) ? String(s).slice(0, 60).replace(/\d+/g, "#") : String(s).split(":")[0].slice(0, 40); let steps = 0, improved = true;
  while (improved && Date.now() - t0 < ms && steps < 200) {
    improved = false;
    for (const c of prop.shrinks ? prop.shrinks(v) : []) { steps++; if (JSON.stringify(c) === JSON.stringify(v)) continue; const w = fails(c); if (w && tag(w) === tag(why)) { v = c; why = w; improved = true; break; } if (Date.now() - t0 > ms) break; }
  }
  return { counterexample: v, why, shrinkSteps: steps };
}
// ---- shrinkers
const shrinkInt = (n, to = 0) => n === to ? [] : [to, Math.trunc((n + to) / 2), n > to ? n - 1 : n + 1].filter((x, i, a) => x !== n && a.indexOf(x) === i);
const shrinkStr = s => !s ? [] : ["", s.slice(0, Math.ceil(s.length / 2)), s.slice(1), s.slice(0, -1)].filter((x, i, a) => x !== s && a.indexOf(x) === i);
const shrinkList = l => { const o = []; if (l.length) { o.push([]); if (l.length > 1) { o.push(l.slice(0, Math.ceil(l.length / 2)), l.slice(Math.floor(l.length / 2))); } for (let i = 0; i < Math.min(l.length, 12); i++) o.push(l.filter((_, j) => j !== i)); } return o; };
/** field-by-field shrinking of a record toward `def` */
function shrinkRec(v, def, special = {}) {
  const out = [];
  for (const k of Object.keys(def)) { if (JSON.stringify(v[k]) === JSON.stringify(def[k])) continue; out.push({ ...v, [k]: def[k] }); const sp = special[k]; if (sp) for (const x of sp(v[k])) out.push({ ...v, [k]: x }); }
  return out;
}

// ------------------------------------------------------------------------------------------------ game helpers
const { Bot } = require("../play/bot"), D = require("../diag");
const BILLS = ["Spend $120 million on schools.", "Cut sales tax by 0.3 points.", "Increase the minimum wage by $1.", "Raise corporate tax by 1 point.", "Loosen business regulation by 1 point."];
const cfgOf = v => ({ st: v.st, pt: v.pt, aff: v.aff || "", sd: v.sd, start: v.start, se: v.se, nm: v.nm, ix: v.ix, pri: ["edu", "hlt"] });
/** play a generated career through the interface only; returns the bot */
function play(v) {
  const b = new Bot(cfgOf(v), { label: "prop" }); if (b.dead) return b;
  for (let i = 0; i < v.q && !b.crashed; i++) {
    for (const a of v.acts.slice(0, 40)) { // each action is a harmless interface call; unavailable ones are skipped by the game itself
      if (a === "file") b.file(BILLS[(v.sd + i) % BILLS.length], "Test Act " + i); else if (a === "fund") b.act("fund", "fund()"); else if (a === "answer") b.answerInbox(it => it.opts.find(o => !(it.lk || []).includes(o)) || null);
      else if (a === "stories") b.answerStories(it => it.opts.find(o => o !== "ign") || it.opts[0]); else if (a === "climb") b.climb(); else if (a === "outreach") b.act("outreach", "outreach()");
      else if (a === "campaign") b.call("campaign", "(()=>{for(const f of [()=>adBuy('rec',1),()=>fieldBuy(1),()=>prepDebate()])try{if(G.cap>=1)f()}catch(e){throw e}})()");
    }
    b.tick();
  }
  return b;
}
// a defect already triaged in the backlog for a whole check (known-issues.json entry without a key) is not a new property failure
const KNOWN_CHECKS = (() => { try { return new Set(JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "known-issues.json"), "utf8")).issues.filter(i => !i.key).map(i => i.check)); } catch (e) { return new Set(); } })();
const seriousOf = list => list.filter(f => D.SEV[f.sev] <= 1 && !KNOWN_CHECKS.has(f.check));

const PROPS = [
  { id: "career-sound", system: "game code", sev: "high", title: "Any starting configuration plays several quarters without an exception or a serious inconsistency",
    expect: "For every state, party, seed, start type, seat quality, ideology, player name and action mix, new game + N quarters throws nothing and no diagnostic check of high severity or worse fires.",
    gen: r => ({ st: r.pick(STATES), pt: r.pick(["D", "R"]), aff: r.pick(["", "", "I"]), sd: r.int(1, 99999), start: r.pick(["office", "office", "citizen"]), se: r.pick(["safe", "comp", "up"]), ix: r.int(-100, 100), nm: r.pick(NAMES), q: r.int(1, 8), acts: Array.from({ length: r.int(0, 6) }, () => r.pick(ACTS)) }),
    shrinks: v => shrinkRec(v, DEFAULT, { q: shrinkInt, sd: n => shrinkInt(n, 1), ix: shrinkInt, nm: shrinkStr, acts: shrinkList }),
    test(v) {
      const b = play(v); if (b.errors.length) return "exception: " + b.errors[0].actual.slice(0, 150);
      if (b.dead) return "exception: newGame failed";
      const nm = b.g.run("G.me.nm"); if (/[<>"]/.test(nm)) return "unescaped name: " + nm.slice(0, 40);
      const f = seriousOf(D.sweep(b.g, { cfg: b.repro(), q: b.q })); if (f.length) return "check " + f[0].check + ": " + String(f[0].actual).slice(0, 120); return null;
    } },
  { id: "save-roundtrip", system: "save/load", sev: "medium", title: "Saving a game and loading it back reproduces exactly the same game",
    expect: "saveText() after loadText(saveText()) is identical to the first save, for any state reached by normal play.",
    gen: r => ({ st: r.pick(STATES), pt: r.pick(["D", "R"]), sd: r.int(1, 99999), start: "office", se: r.pick(["safe", "comp", "up"]), ix: r.int(-100, 100), nm: "Pat Doe", q: r.int(0, 6), acts: Array.from({ length: r.int(0, 4) }, () => r.pick(ACTS)) }),
    shrinks: v => shrinkRec(v, DEFAULT, { q: shrinkInt, sd: n => shrinkInt(n, 1), ix: shrinkInt, acts: shrinkList }),
    test(v) {
      const b = play(v); if (b.dead || b.errors.length) return null; // crashes are the other property's business
      const a = b.g.run("saveText()"); b.g.run("loadText(__qaData.a)", { a }); const c = b.g.run("saveText()");
      if (a === c) return null; let i = 0; while (i < a.length && a[i] === c[i]) i++; return `differs at byte ${i}: ${a.slice(Math.max(0, i - 30), i + 30)} | ${c.slice(Math.max(0, i - 30), i + 30)}`;
    } },
  { id: "parser-accounts", system: "bill parser", sev: "high", title: "Every sentence of a bill is either understood or reported as unsupported; none is silently dropped",
    expect: "For any sentence with letters in it, parse() returns at least one provision or at least one entry in `bad` with a reason, and never throws.",
    gen: r => { const F = ["Spend $%N million on schools.", "Cut sales tax by %D points.", "Raise income tax by %D points.", "Increase the minimum wage by $%N.", "Abolish the %W.", "Frobnicate the %W.", "Ban %W within the state.", "Fund %W by taxing %W.", "Cut corporate tax by %D points.", "Require every %W to register.", "Spend $%N billion on %W."], W = ["zebra", "highways", "coal", "hospital", "rent", "school", "ferry", "police", "<b>bold</b>", "ünïcode", "taxes", "gravity", "wages"];
      return { s: Array.from({ length: r.int(1, 5) }, () => r.pick(F).replace(/%N/g, String(r.int(0, 900))).replace(/%D/g, (r.int(0, 40) / 10).toFixed(1)).replace(/%W/g, () => r.pick(W))), fed: r.bool(0.2) }; },
    shrinks: v => [...shrinkList(v.s).filter(l => l.length).map(s => ({ ...v, s })), ...(v.fed ? [{ ...v, fed: false }] : [])],
    test(v) {
      const g = parserGame(); for (const sent of v.s) { const r = g.run(`(()=>{const x=parse(__qaData.sent,G.S[G.home],__qaData.fed);return JSON.stringify({p:(x.P||[]).length,b:(x.bad||[]).length,w:(x.warn||[]).length})})()`, { sent, fed: v.fed }), o = JSON.parse(r); if (!o.p && !o.b) return `silently dropped: "${sent}"`; } return null;
    } },
  { id: "parser-decimal-forms", system: "bill parser", sev: "high", title: "A decimal amount means the same thing with or without its leading zero",
    expect: "\"by 0.2 points\" and \"by .2 points\" (and \"$0.50\" / \"$.50\") parse to identical provisions; the old parser read \".2\" as 2, a tax change ten times too large.",
    gen: r => ({ tenths: r.int(1, 99), tax: r.pick(["income", "sales", "corporate"]) }),
    shrinks: v => shrinkInt(v.tenths, 1).map(tenths => ({ ...v, tenths })),
    test(v) {
      const g = parserGame(), pts = v.tenths / 10, a = `Raise ${v.tax} tax by ${pts.toFixed(1)} points.`, b = a.replace(/by 0\./, "by ."), sig = sent => g.run("JSON.stringify(parse(__qaData.s,G.S[G.home],false).P||[])", { s: sent });
      if (b === a) return null; // a whole number of points has no ".d" spelling
      const x = sig(a), y = sig(b); if (x === "[]") return `the control sentence was not understood: "${a}"`;
      return x === y ? null : `"${a}" parses as ${x} but "${b}" parses as ${y}`;
    } },
  { id: "esc-safe", system: "interface", sev: "high", title: "Escaping player-typed text leaves no raw markup characters",
    expect: "esc(text) contains no raw < > \" ' and no bare ampersand, for any text, and escaping twice changes nothing more.",
    gen: r => { const A = ["<", ">", "&", "\"", "'", "a", "b", " ", "&amp;", "&lt;", "&#39;", "<script>", "é", "\n", "&", "&x;"]; return { t: Array.from({ length: r.int(0, 14) }, () => r.pick(A)).join("") }; },
    shrinks: v => shrinkStr(v.t).map(t => ({ t })),
    test(v) { const g = parserGame(), o = g.run("esc(__qaData.t)", { t: v.t }); if (/[<>"']/.test(o)) return "raw character survived: " + o; if (/&(?!(amp|lt|gt|quot|#39);)/.test(o)) return "bare ampersand: " + o; return g.run("esc(__qaData.t)", { t: o }) === o ? null : "not idempotent: " + o; } },
];
let _pg = null; function parserGame() { if (_pg) return _pg; const { load } = require("../../../tests/harness.js"); _pg = load(); _pg.run(`newGame({st:"OH",pt:"D",sd:5,start:"office",se:"comp",nm:"X",ix:0,pri:["edu"]});render=function(){}`); return _pg; }

// ------------------------------------------------------------------------------------------------ corpus and running
const loadCorpus = () => { try { return JSON.parse(fs.readFileSync(CORPUS, "utf8")).cases || []; } catch (e) { return []; } };
const saveCorpus = cases => fs.writeFileSync(CORPUS, JSON.stringify({ _note: "Shrunk counterexamples found by tools/qa/lab/props.js. Each is replayed on every run so a fixed defect cannot return unnoticed. Remove an entry only when the rule itself changes.", cases }, null, 1));
/** the command that reproduces one counterexample. The JSON is base64url encoded: the old form stripped every apostrophe (so a name such as O'Brien replayed as a different input)
 *  and put raw JSON in single quotes, which cmd.exe and PowerShell do not treat as quotes. Base64url has no quote, space or "=" characters at all. */
const replayCmd = (prop, value) => "node tools/qa/qa.js props --replay-b64=" + Buffer.from(JSON.stringify({ prop, value }), "utf8").toString("base64url");
function replayCorpus(only) { // returns failures among saved cases
  const out = []; for (const c of loadCorpus()) { const p = PROPS.find(x => x.id === c.prop); if (!p || (only && !only.includes(p.id))) continue; let why = null; try { why = p.test(c.value); } catch (e) { why = "exception: " + e.message; } if (why) out.push({ prop: p, value: c.value, why, saved: true }); } return out;
}
/** run every property (or `only`); returns diagnostic-format findings plus a summary. record:true adds new shrunk failures to the corpus. */
function runAll({ runs = 12, seed = 1, only, budgetMs = 0, record = false, say = () => { } } = {}) {
  const findings = [], summary = [], mk = (p, value, why, saved) => ({ check: "prop." + p.id, key: p.id + "|" + String(why).split(":")[0].slice(0, 30), system: p.system, sev: p.sev, title: p.title, expect: p.expect,
    actual: `${why}${saved ? " (a case saved in the corpus)" : ""}; smallest input: ${JSON.stringify(value)}`, src: [], fix: "Replay with `" + replayCmd(p.id, value) + "`, fix the cause, add a regression test.",
    repro: replayCmd(p.id, value), cfg: null, q: null, label: "prop" });
  for (const f of replayCorpus(only)) { findings.push(mk(f.prop, f.value, f.why, true)); }
  const cases = loadCorpus();
  for (const p of PROPS) {
    if (only && !only.includes(p.id)) continue;
    const res = check(p, { runs, seed, budgetMs: budgetMs ? budgetMs / PROPS.length : 0 }); summary.push({ id: p.id, ok: res.ok, runs: res.runs, shrinkSteps: res.shrinkSteps || 0 });
    say(`  ${res.ok ? "ok  " : "FAIL"} ${p.id.padEnd(18)} ${res.runs} inputs${res.ok ? "" : `, shrunk in ${res.shrinkSteps} steps: ${res.why}`}`);
    if (!res.ok) { findings.push(mk(p, res.counterexample, res.why, false)); if (record && !cases.some(c => c.prop === p.id && JSON.stringify(c.value) === JSON.stringify(res.counterexample))) { cases.push({ prop: p.id, value: res.counterexample, why: res.why, found: new Date().toISOString().slice(0, 10) }); saveCorpus(cases); } }
  }
  return { findings, summary, corpus: loadCorpus().length };
}
module.exports = { replayCmd, Rng, check, shrink, shrinkInt, shrinkStr, shrinkList, shrinkRec, PROPS, runAll, replayCorpus, loadCorpus, saveCorpus, play, STATES, DEFAULT };
