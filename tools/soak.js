// Soak test: many careers (state x party x seed) played for years with a simple player that answers mail, drafts bills, runs for higher office and renders every tab.
// It reports exceptions and broken invariants. Run: node tools/soak.js [quarters=48] [firstSeed=1] [count=6]
const { newGame } = require("../tests/harness");
const Q = +process.argv[2] || 48, S0 = +process.argv[3] || 1, N = +process.argv[4] || 6;
const STATES = (process.env.SOAK_STATES ? process.env.SOAK_STATES.split(",") : ["OH", "TX", "CA", "NE", "VT", "AL", "FL", "NY", "WY", "MI"]), PARTIES = ["D", "R"], TABS = ["Office", "Stories", "Legislature", "People", "Draft", "State", "Economy", "Justice", "Energy", "Laws", "Elections", "News", "Executive", "Courts", "History"];
const problems = new Map();
// editorial lint (docs/STYLE.md), applied to the visible text of every rendered tab
const LINT = [[/\b(\w{3,}) \1\b/i, "repeated word"], [/\s[,.;:!?](\s|$)/, "space before punctuation"], [/[a-z][.,;:][A-Z][a-z]/, "missing space after punctuation"], [/\$-\d|\+-\d|\+\+/, "malformed sign"],
  [/\b1 (quarters|years|bills|laws|members|promises|votes)\b/, "plural after 1"], [/\b[02-9]\d* (quarter|year|bill|law|member)\b(?!s)/, "singular after a count"],
  [/\b(Yes|No) votes?\b|\bvoted (yes|no)\b/, "yes/no in an official count"], [/\b(colour|favour|neighbour|labour|organis\w+|defence|offence|programme|licence|analyse)\b/i, "British spelling"], [/ {2,}/, "double space"], [/\.\.(?!\.)/, "double period"]];
const lint = (tag, q, t, html) => { const text = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, "\n").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"'); for (const line of text.split("\n")) if (line.trim()) for (const [re, why] of LINT) { const m = line.match(re); if (m) note(tag, q, "[" + why + "] " + t, line.trim().slice(Math.max(0, (m.index || 0) - 30), (m.index || 0) + 60)); } };
const note = (cfg, q, what, e) => { const k = what + ": " + (e && e.message || e); if (!problems.has(k)) problems.set(k, { cfg, q, stack: e && e.stack ? e.stack.split("\n").slice(0, 4).join(" | ") : "" }); };
for (let i = 0; i < N; i++) {
  const one = process.env.CFG && process.env.CFG.split(","), cfg = one ? { st: one[0], pt: one[1], sd: +one[2] } : { st: STATES[(S0 + i) % STATES.length], pt: PARTIES[(S0 + i) % 2], sd: S0 + i * 7 }, g = newGame(cfg.st, cfg.pt, cfg.sd);
  g.run("render=function(){}");
  try {
    for (let q = 0; q < Q; q++) {
      const tag = `${cfg.st}/${cfg.pt}/${cfg.sd}`;
      // answer mail: first option, so that decisions are exercised
      try { g.run("G.inbox.filter(i=>i.st=='open').slice(0,4).forEach(i=>{try{inboxAct(i.id,i.opts[0].id)}catch(e){globalThis.__e=e}});globalThis.__e&&(()=>{const e=globalThis.__e;globalThis.__e=null;throw e})()"); } catch (e) { note(tag, q, "inbox", e); }
      // sometimes declare for the next office up
      if (q % 8 == 3) try { g.run("G.me.age0=Math.max(G.me.age0||0,36);(()=>{const nx=NEXTY();for(const k of ['pres','gov','uss','ush','ss']){if(avail(k,nx).ok&&!eligP(k)&&filingOpen()){setRun(k);break}}})()"); } catch (e) { note(tag, q, "declare", e); }
      if (q % 6 == 1) try { g.run("for(const k of ['fund','outreach'])try{G.cap=Math.max(G.cap,1);globalThis[k]&&globalThis[k]()}catch(e){throw e}"); } catch (e) { note(tag, q, "campaign action", e); }
      if (q % 5 == 2) for (const t of TABS) try { g.run(`tab='${t}';render0()`); const h = g.el("app").innerHTML; lint(tag, q, t, h); if (/undefined|NaN|\[object/.test(h.replace(/<script[\s\S]*?<\/script>/g, ""))) note(tag, q, "bad text on " + t, h.match(/.{30}(undefined|NaN|\[object).{30}/) && h.match(/.{30}(undefined|NaN|\[object).{30}/)[0]); } catch (e) { note(tag, q, "render " + t, e); }
      try { g.run("tick(1);if(G.en)G.en.seen=1"); } catch (e) { note(tag, q, "tick", e); break; }
      // invariants
      try {
        const bad = g.run(`(()=>{const o=[];for(const b of G.bills){const C=cmte(b.ch,b.cm);if(!C||!who(C.chair))o.push('chair '+b.id)}const ids=new Set();for(const c of CHALL)for(const m of members(c)){if(m.id&&ids.has(m.id+c))o.push('dup '+m.id+' '+c+' '+(who(m.id)||{}).nm);ids.add(m.id+c)}
          if(!G.gov||!who(G.gov.id))o.push('governor');if(!G.prs)o.push('president');if(!Number.isFinite(G.cash)&&G.cash!==undefined)o.push('cash');if(!Number.isFinite(appr()))o.push('approval');if(!Number.isFinite(R))o.push('R');return o.slice(0,3).join(',')})()`);
        if (bad) note(tag, q, "invariant", bad);
        if (q % 12 == 11) { const j = g.run("saveStored()"); /* what the browser actually stores: packed once large (sv -> saveStored) */ if (j.length > 4.5e6) note(tag, q, "stored save size", j.length); if (!g.run("loadText(saveText())")) note(tag, q, "reload", "failed"); }
      } catch (e) { note(tag, q, "invariant check", e); }
    }
  } catch (e) { note(`${cfg.st}/${cfg.pt}/${cfg.sd}`, -1, "outer", e); }
  process.stdout.write(`${cfg.st}/${cfg.pt}/${cfg.sd} done; year ${g.run("2027+Math.floor(G.n.q/4)")}, office ${g.run("G.off")}, run ${g.run("G.run")}\n`);
}
console.log(problems.size ? "PROBLEMS:\n" + [...problems].map(([k, v]) => `- ${k}\n    [${v.cfg} q${v.q}] ${v.stack}`).join("\n") : "no problems found");
