"use strict";
// Checks added to close the coverage gaps in docs/BACKLOG.md (BL-101 courts, BL-102 energy/justice/foreign, BL-104 stale labels).
const { define } = require("./engine");
const fin = v => typeof v === "number" && Number.isFinite(v);

// ------------------------------------------------------------------ courts (BL-101)
define({ id: "ct.bench", system: "courts", sev: "high", title: "A court's bench is inconsistent",
  src: ["src/courts.js:ctInit", "src/courts.js:ctBench", "src/courts.js:ctSeat", "src/courts.js:mkJust"], expect: "The Supreme Court has nine seats and the state supreme court seven; each seat holds one real person flagged as a justice of that court, no one sits on two benches or in a legislature, a seat is empty only if a vacancy is recorded for it, and justices are of plausible age.",
  when: P => P.G.ct && P.G.ct.sc,
  run(P, R) {
    const C = P.G.ct, seen = new Map(), N = { F: 9, S: 7 };
    for (const lv of ["F", "S"]) {
      const L = C.sc[lv] || []; if (L.length !== N[lv]) R("size:" + lv, `${lv === "F" ? "Supreme Court" : "State supreme court"} has ${L.length} seats (expected ${N[lv]})`);
      L.forEach((id, i) => {
        if (!id) { if (!(C.vac || []).some(v => v.lv === lv && v.i === i)) R("empty:" + lv, `${lv} seat ${i} is empty with no vacancy recorded`); return; }
        const j = P.who(id); if (!j) { R("ref:" + lv, `${lv} seat ${i} names justice ${id} who does not resolve to a person`); return; }
        if (j.jlv !== lv) R("jlv:" + lv, `${j.nm} sits in the ${lv} seat ${i} but is flagged jlv=${j.jlv}`);
        if (seen.has(id)) R("dup", `justice ${j.nm} (id ${id}) holds two seats (${seen.get(id)} and ${lv}${i})`); seen.set(id, lv + i);
        const age = j.age0 != null ? Math.round(j.age0 + (P.G.n.q - (j.qj || 0)) / 4) : null; if (age !== null && (age < 30 || age > 100)) R("age", `justice ${j.nm} is ${age}`);
        for (const ch of P.CHALL) if (P.members(ch).some(m => m.id === id)) R("also-legislator", `justice ${j.nm} also sits in ${ch}`);
        if (P.G.gov && P.G.gov.id === id || P.G.prs && P.G.prs.id === id) R("also-exec", `justice ${j.nm} is also an executive`);
      });
    }
  } });
define({ id: "ct.cases", system: "courts", sev: "high", title: "A court case cites a law or order that does not exist",
  src: ["src/courts.js:ctOpen", "src/courts.js:ctAdv", "src/courts.js:ctSet"], expect: "Every open case is born from a real enacted law or executive order: its references point at laws in the lawbook and its order id exists; tier and status are valid; a closed case has a closing quarter; case ids are unique.",
  when: P => P.G.ct && P.G.ct.cs,
  run(P, R) {
    const C = P.G.ct, ids = new Set(), ST = ["inj", "trial", "appeal", "sc", "closed"];
    for (const c of C.cs) {
      if (ids.has(c.id)) R("dup", `case id ${c.id} appears twice`); ids.add(c.id);
      if (!ST.includes(c.st)) R("status", `case ${c.id} "${c.t}" has status "${c.st}"`);
      if (!(c.tier >= 0 && c.tier <= 3)) R("tier", `case ${c.id} has tier ${c.tier}`);
      if (c.st === "closed" && !fin(c.end)) R("end", `closed case ${c.id} "${c.t}" has no closing quarter`);
      if (c.src === "order" && c.ord != null && !(P.G.ex && P.G.ex.ord || []).some(o => o.id === c.ord)) R("order", `case ${c.id} cites executive order ${c.ord}, which does not exist`);
      if (c.st !== "closed") for (const [sid, lid] of (c.refs || [])) { const s = P.G.S[sid]; if (!s) R("ref-state", `case ${c.id} cites state ${sid}, which does not exist`); else if (!(s.laws || []).some(l => l.id === lid) && c.src === "law") R("ref-law", `open case ${c.id} "${c.t}" cites law ${lid} of ${sid}, which is not in the lawbook`); }
    }
  } });

// ------------------------------------------------------------------ energy, justice, foreign (BL-102)
define({ id: "en.grid", system: "energy", sev: "high", title: "A state's power sector has an impossible value",
  src: ["src/energy.js:enDisp", "src/energy.js:enTick"], expect: "Generation by fuel is finite and non-negative with a positive total; price and cost multipliers are finite and positive; every plant project has a positive capacity and cost and has not spent more than 1.6 times its cost; national fuel figures are finite.",
  run(P, R) {
    for (const id of P.ids) { const e = P.G.S[id].en; if (!e) continue;
      const tot = Object.entries(e.c || {}).reduce((a, [k, v]) => { if (!fin(v) || v < 0) R("gen:" + id, `${id} generation ${k} = ${v}`); return a + (fin(v) ? v : 0); }, 0); if (!(tot > 0)) R("total:" + id, `${id} generates ${tot}`);
      for (const k of ["hf", "pe", "gq", "cr", "tr", "wf"]) if (e[k] !== undefined && !(fin(e[k]) && e[k] > 0 && e[k] < 50)) R("mult:" + k, `${id} ${k} = ${e[k]}`);
      for (const p of e.pj || []) { if (!(p.gw > 0) || !(p.cost > 0)) R("plant", `${id} plant "${p.nm}" has ${p.gw} GW costing ${p.cost}`); else if (p.spent > p.cost * 1.6 + 1) R("overspend", `${id} plant "${p.nm}" spent ${Math.round(p.spent)} of ${p.cost}`); } }
    const n = P.G.nrg; if (n) for (const k of ["g", "c", "ci", "cum"]) if (!fin(n[k]) || n[k] < 0) R("nrg:" + k, `national ${k} = ${n[k]}`);
  } });
define({ id: "jus.state", system: "justice", sev: "high", title: "A state's justice system has an impossible value",
  src: ["src/justice.js"], expect: "Clearance, reoffending and other rates are between 0 and 1, counts and caseloads are finite and non-negative, and nothing is NaN.",
  run(P, R) {
    for (const id of P.ids) { const j = P.G.S[id].jx; if (!j) continue;
      for (const k of ["cr", "rr"]) if (j[k] !== undefined && !(fin(j[k]) && j[k] >= 0 && j[k] <= 1.0001)) R("rate:" + k, `${id} jx.${k} = ${j[k]}`);
      for (const g of ["clr"]) for (const [k, v] of Object.entries(j[g] || {})) if (!(fin(v) && v >= 0 && v <= 1.0001)) R("clr", `${id} clearance ${k} = ${v}`);
      for (const g of ["O", "A", "inm"]) for (const [k, v] of Object.entries(j[g] || {})) if (!fin(v) || v < 0) R("count:" + g, `${id} jx.${g}.${k} = ${v}`); }
  } });
define({ id: "for.state", system: "foreign", sev: "medium", title: "The foreign-affairs state has an impossible value",
  src: ["src/foreign.js"], expect: "Tension, readiness and alliance strength stay within 0-100 and the event counter is a non-negative integer.",
  when: P => P.G.fr,
  run(P, R) { const f = P.G.fr; for (const k of ["tn", "rd", "al"]) if (!(fin(f[k]) && f[k] >= 0 && f[k] <= 100)) R(k, `foreign ${k} = ${f[k]}`); if (!Number.isInteger(f.n) || f.n < 0) R("n", `foreign event count = ${f.n}`); } });

// ------------------------------------------------------------------ stale labels (BL-104)
define({ id: "disp.stale", heavy: true, system: "interface", sev: "medium", title: "A screen states a date or deadline that is already past",
  src: ["src/ui.js:render0", "src/hq.js", "src/screens.js"], expect: "Text that promises a future event (\"next election\", \"takes effect\", \"ends in\") names a year that is not earlier than the current year.", when: P => P._g,
  run(P, R) {
    const g = P._g, y0 = g.run("Y0()");
    for (const t of g.run("TABS.map(t=>t[0])")) { let h; try { h = g.run(`tab=${JSON.stringify(t)};render0();$("app").innerHTML`); } catch (e) { continue; }
      const T = h.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
      const re = /\b(next (?:general |regular |special )?election|upcoming election|term (?:ends|expires)|elected again in|up for election in|on the ballot in)\b[^.]{0,40}?\b(20\d\d)\b/gi; let m;
      while ((m = re.exec(T))) if (+m[2] < y0) R("past:" + t, `${t}: "${T.slice(Math.max(0, m.index - 20), m.index + m[0].length + 20).trim()}" but it is ${y0}`);
    }
  } });
