"use strict";
// Checks: economy and finance, elections and electoral totals, people in offices, institutional authority.
const { define } = require("./engine");
const isNum = v => typeof v === "number";
// walk every number under an object (bounded), calling f(path, value)
function walk(o, f, path = "", depth = 0, seen = new Set()) {
  if (o === null || typeof o !== "object" || depth > 6 || seen.has(o)) return; seen.add(o);
  if (Array.isArray(o)) { const n = Math.min(o.length, 400); for (let i = 0; i < n; i++) { const v = o[i]; if (isNum(v)) f(path + "[" + i + "]", v); else walk(v, f, path + "[" + i + "]", depth + 1, seen); } return; }
  for (const k of Object.keys(o)) { const v = o[k]; if (isNum(v)) f(path + "." + k, v); else walk(v, f, path + "." + k, depth + 1, seen); }
}
const stripIdx = p => p.replace(/\[\d+\]/g, "[]");

// ------------------------------------------------------------------ economy and finance
define({ id: "eco.finite", system: "economy", sev: "critical", title: "Non-finite number (NaN or Infinity) in economic or fiscal state",
  src: ["src/econ.js:stepS", "src/macro.js:natStep", "src/fiscal.js:fedStep"], expect: "Every number in state economies, national aggregates, the federal ledger and the Fed is finite.",
  fix: "Find the first quarter where the value appears (qa.js repro) and guard the division or the log/sqrt that produced it.",
  run(P, R) {
    for (const [name, root] of [["S", P.G.S], ["n", P.G.n], ["F", P.G.F], ["fed", P.G.fed], ["nrg", P.G.nrg], ["ex.bud", P.G.ex && P.G.ex.bud], ["cash", P.G.cash], ["bud", P.G.bud]]) {
      if (isNum(root)) { if (!Number.isFinite(root)) R(name, name + " = " + root); continue; }
      const seen = new Set(); walk(root, (p, v) => { if (!Number.isFinite(v)) { const key = name + stripIdx(p).replace(/\.[A-Z]{2}\./, ".<st>."); if (!seen.has(key)) { seen.add(key); R(key, name + p + " = " + v); } } });
    }
  } });

define({ id: "eco.ranges", system: "economy", sev: "high", title: "Economic value outside its plausible range",
  src: ["src/econ.js:stepS", "src/macro.js:natStep"], expect: "Unemployment 0-60%, poverty 0-100%, population > 0, tax rates 0-100%, minimum wage >= 0, inflation -15..60%, interest rate 0..40%.",
  run(P, R) {
    const lim = (k, v, lo, hi, what) => { if (isNum(v) && Number.isFinite(v) && (v < lo || v > hi)) R(k, `${what} = ${+v.toFixed(3)} (allowed ${lo}..${hi})`); };
    for (const id of P.ids) {
      const s = P.G.S[id];
      lim("u", s.u, 0, 60, id + " unemployment"); lim("pov", s.pov, 0, 100, id + " poverty"); lim("pop", s.pop, 0.01, 60, id + " population (millions)"); lim("mw", s.mw, 0, 60, id + " minimum wage");
      lim("w", s.w, 1, 1000, id + " average wage (k$)");
      if (s.tx) for (const k of Object.keys(s.tx)) lim("tx." + k, s.tx[k], 0, 100, id + " tax rate " + k);
      lim("res", s.res, -2000, 1e5, id + " reserves");
    }
    const n = P.G.n; lim("inf", n.inf, -15, 60, "inflation"); lim("r", n.r, 0, 40, "policy rate"); lim("nu", n.u, 0, 60, "national unemployment"); lim("gdp", n.gdp, 1, 1e6, "GDP");
  } });

define({ id: "fed.ledger", system: "fiscal", sev: "high", title: "Federal ledger does not add up",
  src: ["src/fiscal.js:fedStep"], expect: "Federal revenue total equals the sum of its components; outlay total equals the sum of its components; debt is not negative.",
  when: P => P.G.F && P.G.F.rev && P.G.F.out,
  run(P, R) {
    const F = P.G.F, near = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b)) + 0.01;
    const sum = (o, skip) => Object.keys(o).filter(k => !skip.includes(k) && isNum(o[k])).reduce((a, k) => a + o[k], 0);
    const rt = sum(F.rev, ["tot", "GDP"]), ot = sum(F.out, ["tot"]);
    if (!near(rt, F.rev.tot)) R("rev", `revenue components sum to ${rt.toFixed(2)}, total says ${F.rev.tot.toFixed(2)}`);
    if (!near(ot, F.out.tot)) R("out", `outlay components sum to ${ot.toFixed(2)}, total says ${F.out.tot.toFixed(2)}`);
    if (F.debt < 0) R("debt", "federal debt is negative: " + F.debt);
  } });

define({ id: "fed.debt-bounded", system: "fiscal", sev: "medium", title: "Federal debt outside the documented bound",
  src: ["src/fiscal.js:fedStep"], expect: "Debt stays below 260% of GDP in 50 years (DEVELOPMENT.md M17 rule).", when: P => P.G.F && P.G.n,
  run(P, R) { const r = P.G.F.debt / P.G.n.gdp * 100; if (r > 260) R("debt", `debt is ${r.toFixed(0)}% of GDP`); } });

define({ id: "eco.sectors", system: "economy", sev: "medium", title: "Sector employment shares do not sum to one",
  src: ["src/econ.js:ecInit"], expect: "A state's sector shares sum to about 1.", when: P => P.G.S[P.ids[0]].ec,
  run(P, R) { for (const id of P.ids) { const ec = P.G.S[id].ec; if (!ec || !ec.ind) continue; const t = ec.ind.reduce((a, x) => a + (x.sh || 0), 0); if (Math.abs(t - 1) > 0.02) R("sh", `${id}: sector shares sum to ${t.toFixed(3)}`); const e = ec.ind.reduce((a, x) => a + (x.e || 0), 0); if (e < 0.2 || e > 1.5) R("e", `${id}: employment index sums to ${e.toFixed(3)}`); } } });

// ------------------------------------------------------------------ elections and totals
define({ id: "elec.apportion", system: "elections", sev: "critical", title: "House apportionment or Electoral College total is wrong",
  src: ["src/congress.js:apportion", "src/congress.js:initInst"], expect: "435 House seats (at least 1 per state), 538 electoral votes (435 + 100 + 3 for D.C.).", when: P => P.G.ap && P.G.ev,
  run(P, R) {
    const ap = Object.values(P.G.ap), s = ap.reduce((a, b) => a + b, 0); if (s !== 435) R("house", `apportionment sums to ${s}, not 435`);
    if (ap.some(v => v < 1)) R("min", "a state has no House seat");
    const ev = Object.values(P.G.ev).reduce((a, b) => a + b, 0); if (ev + 3 !== 538) R("ev", `state electoral votes sum to ${ev} (+3 for D.C. = ${ev + 3}), not 538`);
    for (const id of P.ids) if (P.G.ev[id] !== P.G.ap[id] + 2) R("ev-state", `${id}: ${P.G.ev[id]} electoral votes but ${P.G.ap[id]} House seats`);
  } });

define({ id: "elec.chambers", system: "elections", sev: "critical", title: "Chamber composition is wrong",
  src: ["src/congress.js:initInst", "src/campaign.js:chamberRace"], expect: "435 U.S. House members matching each state's apportionment, 100 senators (two per state, distinct classes), state chambers at their legal size, no empty seats.", when: P => P.G.USH,
  run(P, R) {
    if (P.G.USH.length !== 435) R("ush", `U.S. House has ${P.G.USH.length} members`);
    if (P.G.USS.length !== 100) R("uss", `U.S. Senate has ${P.G.USS.length} members`);
    const cnt = {}, scnt = {};
    for (const m of P.G.USH) { cnt[m.st] = (cnt[m.st] || 0) + 1; if (!m.p) R("ush-party", "House member without party: " + m.id); }
    for (const id of P.ids) if ((cnt[id] || 0) !== P.G.ap[id]) R("ush-state", `${id} has ${cnt[id] || 0} House members, apportionment says ${P.G.ap[id]}`);
    for (const m of P.G.USS) scnt[m.st] = (scnt[m.st] || 0) + 1; for (const id of P.ids) if (scnt[id] !== 2) R("uss-state", `${id} has ${scnt[id] || 0} senators`);
    if (P.SIZES && P.SIZES[P.G.home]) { const [h, s] = P.SIZES[P.G.home]; if (P.G.leg.length !== h) R("sh", `state house has ${P.G.leg.length} members, ${P.G.home} law says ${h}`); if (P.G.home !== "NE" && P.G.sen.length !== s) R("ss", `state senate has ${P.G.sen.length} members, ${P.G.home} law says ${s}`); }
    for (const ch of P.CHALL) { const M = P.members(ch), d = {}; for (const m of M) { if (!m || !m.id && m.id !== 0) R("hole-" + ch, ch + " has an empty or id-less seat"); } const key = ch === "USH" ? m => m.st + "/" + m.dist : ch === "USS" ? m => m.st + "/" + m.cls + "/" + m.id : m => "d" + m.dist; for (const m of M) { if (m.dist === undefined && ch !== "USS") continue; const k = key(m); if (d[k]) R("dupdist-" + ch, `${ch} district ${k} has two members (${d[k]}, ${m.id})`); d[k] = m.id; } }
  } });

define({ id: "elec.leaders", system: "legislature", sev: "high", title: "Chamber leadership or party counts disagree with the members",
  src: ["src/congress.js:organize"], expect: "G.ld[ch].seats matches the actual party counts; the leaders sit in their chamber and belong to the right party.", when: P => P.G.ld,
  run(P, R) {
    for (const ch of P.CHALL) { const L = P.G.ld[ch]; if (!L) continue; const M = P.members(ch), c = p => M.filter(m => m.p === p).length;
      if (L.seats && (L.seats.D !== c("D") || L.seats.R !== c("R"))) R("seats-" + ch, `${ch}: leadership table says D ${L.seats.D}, R ${L.seats.R}; members say D ${c("D")}, R ${c("R")}`, { stale: true });
      const lead = M.find(m => m.id === L.lead), min = M.find(m => m.id === L.min);
      if (!lead) R("lead-" + ch, `${ch}: majority leader id ${L.lead} is not a member`); else if (lead.p !== L.maj) R("leadp-" + ch, `${ch}: majority leader is ${lead.p} but the majority is ${L.maj}`);
      if (!min) R("min-" + ch, `${ch}: minority leader id ${L.min} is not a member`);
    }
  } });

define({ id: "elec.night", system: "elections", sev: "critical", title: "Election-night totals are inconsistent",
  src: ["src/career.js:mkNight", "src/contest.js:resolve"], expect: "A presidential night reports exactly 538 electoral votes; the winner has the most and (unless no one has 270) at least 270; every state result has a winner among D/R/I and shares of 0-100; the last live frame equals the final total.",
  when: P => P.G.en && P.G.en.k === "pres" && P.G.en.res,
  run(P, R) {
    const en = P.G.en, ev = en.ev || {}, tot = (ev.D || 0) + (ev.R || 0) + (ev.I || 0);
    if (tot !== 538) R("total", `election night ${en.yr}: electoral votes total ${tot} (D ${ev.D || 0}, R ${ev.R || 0}, I ${ev.I || 0}), expected 538`);
    const top = Object.entries(ev).sort((a, b) => b[1] - a[1]); if (top[0] && en.wp && en.wp !== top[0][0] && top[0][1] > (top[1] ? top[1][1] : 0)) R("winner", `${en.yr}: winner party ${en.wp} but ${top[0][0]} has more electoral votes (${JSON.stringify(ev)})`);
    if (top[0] && top[0][1] < 270 && !en.close) R("270", `${en.yr}: nobody reached 270 (${JSON.stringify(ev)}) and no contingent election is flagged`);
    for (const [id, r] of Object.entries(en.res)) { if (!["D", "R", "I"].includes(r.w)) R("state-w", `${id}: winner ${r.w}`); if (!(r.sh >= 0 && r.sh <= 100)) R("state-sh", `${id}: share ${r.sh}`); }
    const last = en.fr[en.fr.length - 1]; if (last && last.ev && (last.ev.D !== ev.D || last.ev.R !== ev.R || (last.ev.I || 0) !== (ev.I || 0))) R("frames", `live total ${JSON.stringify(last.ev)} differs from final total ${JSON.stringify(ev)}`);
    const n = Object.keys(en.res).length; if (n !== 50 && n !== 51) R("states", `${n} state results reported`);
  } });

define({ id: "elec.night-seats", system: "elections", sev: "high", title: "Election-night vote shares do not add up",
  src: ["src/career.js:mkNight", "src/contest.js:resolve"], expect: "In a candidate race the D/R/I shown shares sum to 100%.", when: P => P.G.en && P.G.en.k && P.G.en.k !== "pres" && P.G.en.fr && P.G.en.fr.length,
  run(P, R) { const f = P.G.en.fr[P.G.en.fr.length - 1], t = (f.D || 0) + (f.R || 0) + (f.I || 0); if (Math.abs(t - 100) > 0.6) R("sum", `${P.G.en.title}: final shares sum to ${t.toFixed(2)}%`); } });

// ------------------------------------------------------------------ people in offices
define({ id: "pos.unique", system: "people", sev: "critical", title: "One person holds incompatible positions",
  src: ["src/campaign.js:seatIn", "src/campaign.js:setExec", "src/campaign.js:retire"], expect: "A person sits in at most one legislative seat, is not simultaneously a legislator and the governor or President, and the same person never fills two executive roles.",
  run(P, R) {
    const at = new Map(), put = (id, where) => { if (!id && id !== 0) return; const a = at.get(id) || []; a.push(where); at.set(id, a); };
    for (const ch of P.CHALL) for (const m of P.members(ch)) put(m.id, ch);
    if (P.G.gov && P.G.gov.id !== undefined) put(P.G.gov.id, "Governor"); if (P.G.prs && P.G.prs.id !== undefined) put(P.G.prs.id, "President");
    for (const [id, where] of at) { if (where.length < 2) continue; const w = where.join("+"); if (w === "Governor+President" && P.G.gov === P.G.prs) { R("gov+pres", `person ${id} is both Governor and President`); continue; }
      const nm = (P.who(id) || {}).nm; R("multi:" + w, `${nm || id} (id ${id}) holds ${w} at once`); }
  } });

define({ id: "pos.pool", system: "people", sev: "high", title: "Retired or defeated person still holds a seat, or a sitting member is in the retired pool",
  src: ["src/campaign.js:retire", "src/campaign.js:reinstate"], expect: "People in G.pool with an `out` record hold no seat; people with `now` (Governor/President) are the actual holders.", when: P => P.G.pool,
  run(P, R) {
    const seated = new Set(); for (const ch of P.CHALL) for (const m of P.members(ch)) seated.add(m.id);
    for (const id in P.G.pool) { const m = P.G.pool[id]; if (m.out && seated.has(m.id)) R("out-and-seated", `${m.nm} (id ${m.id}) left office (${m.out.how}) but still holds a seat`);
      if (m.now === "Governor" && P.G.gov !== m && P.G.gov && P.G.gov.id !== m.id) R("stale-now-gov", `${m.nm} is flagged Governor but ${P.G.gov.nm} is governor`);
      if (m.now === "President" && P.G.prs !== m && P.G.prs && P.G.prs.id !== m.id) R("stale-now-pres", `${m.nm} is flagged President but ${P.G.prs.nm} is President`);
      if (String(m.id) !== id) R("id-key", `pool key ${id} holds person ${m.id}`); }
  } });

define({ id: "pos.eligible", system: "people", sev: "medium", title: "Officeholder fails a constitutional qualification",
  src: ["src/campaign.js:eligible", "src/campaign.js:MINAGE"], expect: "Presidents are at least 35, governors 30, senators 30, representatives 25; no governor beyond the state's limit on terms (13 states have none); no one elected President more than twice.",
  run(P, R) {
    const age = m => (m.age0 != null ? m.age0 : (m.age != null ? m.age : null));
    for (const m of P.G.USS) { const a = age(m); if (a !== null && a < 30 && m.P) R("uss-age", `player is ${a} and sits in the Senate`); }
    // NPCs carry no age field: the game derives it (art.js ageOf from years served and the person's id), so the question is put to the game, with the minimum age of each office (campaign.js MINAGE).
    // Before batch 008 this check read m.age0 / m.age, which only the player has, so its claim about presidents, governors and every NPC legislator was never tested.
    if (P._g) {
      const young = P._g.run(`(()=>{const o=[],C={SH:"seat",SS:"ss",USH:"ush",USS:"uss"};for(const ch in C)for(const m of members(ch)){if(m.P||m===G.me)continue;const a=ageOf(m);if(a<MINAGE[C[ch]])o.push([ch,m.id,m.nm,a,MINAGE[C[ch]]])}
        for(const [x,k,w] of [[G.gov,"gov","Governor"],[G.prs,"pres","President"]])if(x&&!x.P&&x!==G.me){const a=ageOf(x);if(a<MINAGE[k])o.push([w,x.id,x.nm,a,MINAGE[k]])}return o.slice(0,20)})()`);
      for (const [w, id, nm, a, min] of young) R("age-" + w, `${w} ${nm || id} (id ${id}) is ${a}, below the minimum age of ${min}`);
    }
    if (P.G.prs && P.G.prs.pt > 2) R("pres-terms", `President ${P.G.prs.nm} has been elected ${P.G.prs.pt} times`);
    // NPC governors: `tr` counts terms already returned for (the story engine reuses `tm` for the quarter a term ends; reading it as a term count was this check's own bug in BL-008)
    // the limit is state law and differs by state (campaign.js:govCap, govLife); ask the game, never assume two
    const cap = st => (P._g ? P._g.run(`govCap(${JSON.stringify(st)})`) : 2);
    if (P.G.gov && !P.G.gov.P && P.G.gov.tr + 1 > cap(P.G.home)) R("gov-terms", `Governor ${P.G.gov.nm} is serving consecutive term number ${P.G.gov.tr + 1}; ${P.G.home} allows ${cap(P.G.home)} in a row (campaign.js:govCap)`);
    for (const id in (P.G.pool || {})) { const m = P.G.pool[id]; if (m && m.gv && m.now && /^Governor/.test(m.now) && m.tr + 1 > cap(m.st)) R("gov-terms", `Governor ${m.nm} of ${m.st} is serving consecutive term number ${m.tr + 1}; ${m.st} allows ${cap(m.st)} in a row`); }
    for (const ch of P.CHALL) for (const m of P.members(ch)) if (!["D", "R", "I"].includes(m.p)) R("party", `${ch} member ${m.id} has party ${m.p}`);
    for (const x of [P.G.gov, P.G.prs]) if (x && !["D", "R", "I"].includes(x.p)) R("party-exec", `executive ${x.id} has party ${x.p}`);
  } });

define({ id: "pos.player-seat", system: "people", sev: "critical", title: "The player's office and the chambers disagree",
  src: ["src/sim.js:syncSeat", "src/career.js:campElection"], expect: "G.off names the office held: 0/3/4/5 means the player sits in that chamber, 1 means Governor, 2 means President, -1 means no seat anywhere.",
  run(P, R) {
    const off = P.G.off, ch = { 0: "SH", 3: "SS", 4: "USH", 5: "USS" }, where = P.CHALL.filter(c => P.members(c).some(m => m.P || m === P.G.me));
    if (off >= 0 && ch[off]) { if (!where.includes(ch[off])) R("missing", `office ${off} but the player is not in ${ch[off]}`); if (where.length > 1) R("many", "player sits in " + where.join(" and ")); }
    else if (off === 1) { if (!(P.G.gov && (P.G.gov === P.G.me || P.G.gov.P || P.G.gov.id === 0))) R("gov", "office is Governor but G.gov is not the player"); if (where.length) R("gov+seat", "player is Governor and also sits in " + where.join(",")); }
    else if (off === 2) { if (!(P.G.prs && (P.G.prs === P.G.me || P.G.prs.P || P.G.prs.id === 0))) R("pres", "office is President but G.prs is not the player"); if (where.length) R("pres+seat", "player is President and also sits in " + where.join(",")); }
    else if (off < 0) { if (where.length) R("ghost", "player holds no office but sits in " + where.join(",")); if ((P.G.gov && (P.G.gov === P.G.me || P.G.gov.P)) || (P.G.prs && (P.G.prs === P.G.me || P.G.prs.P))) R("ghost-exec", "player holds no office but is an executive"); }
    if (P.G.me.id !== 0) R("id", "player id is " + P.G.me.id);
  } });

// ------------------------------------------------------------------ institutional authority
define({ id: "auth.bill-level", system: "legislature", sev: "high", title: "Bill filed at the wrong level of government",
  src: ["src/congress.js:fileBill", "src/sim.js:an"], expect: "State chambers (SH/SS) carry state bills (lvl S); U.S. chambers carry federal bills (lvl F); federal-only provisions (tariff, immigration, defense) never sit in a state bill; Congress cannot authorise plants or set retail rates.",
  run(P, R) {
    const fed = c => c === "USH" || c === "USS", FO = ["tariff", "immig", "defense"];
    for (const b of P.G.bills) {
      const lvl = fed(b.ch) ? "F" : "S"; if (b.lvl && b.lvl !== lvl) R("lvl", `bill "${b.t}" is in ${b.ch} but has level ${b.lvl}`);
      if (b.lvl === "S") for (const p of b.p) if (FO.includes(p.t)) R("fo", `state bill "${b.t}" carries federal-only provision ${p.t}`);
      if (b.lvl === "F") for (const p of b.p) if (["eplant", "erate"].includes(p.t)) R("energy", `federal bill "${b.t}" carries ${p.t}, which Congress cannot set`);
    }
  } });

define({ id: "auth.laws", system: "policy", sev: "high", title: "Law in force sits at the wrong level or under the wrong state",
  src: ["src/policy.js:enact"], expect: "A law titled [Federal] is flagged fed; a law not flagged fed does not carry federal-only provisions; tariff/immigration/defense laws are federal.",
  run(P, R) {
    const FO = ["tariff", "immig", "defense"];
    for (const id of P.ids) for (const L of P.G.S[id].laws || []) {
      const fedT = /^\[Federal\]/.test(L.title || ""); if (fedT !== !!L.fed && !L.ord) R("fedflag", `${id}: "${L.title}" fed flag = ${!!L.fed} but title says ${fedT ? "federal" : "state"}`);
      if (!L.fed) for (const it of L.items || []) if (it.p && FO.includes(it.p.t)) R("fo-law", `${id}: state law "${L.title}" enacts ${it.p.t}`);
      if (L.st === "active" && (L.items || []).length && L.items.every(it => it.st === "void")) R("active-void", `${id}: "${L.title}" is active but every provision is void`);
    }
  } });

define({ id: "auth.exec", system: "executive", sev: "high", title: "Executive structure is inconsistent",
  src: ["src/exec.js:exInit", "src/exec.js:exAct"], expect: "Every agency has a leader who resolves to a person who is not a sitting legislator; orders reference real authority; federal agencies sit at level F.", when: P => P.G.ex && P.G.ex.ag,
  run(P, R) {
    const seated = new Set(); for (const ch of P.CHALL) for (const m of P.members(ch)) seated.add(m.id);
    const ags = Array.isArray(P.G.ex.ag) ? P.G.ex.ag : Object.values(P.G.ex.ag).flat();
    for (const a of ags) { if (!a || a.head === undefined) continue; if (a.head === null || a.head === 0 && !P.G.me) continue; const h = P.who(a.head); if (!h && a.head) R("head", `agency ${a.id} (${a.lv}): head ${a.head} does not resolve to a person`); else if (h && seated.has(h.id) && a.head) R("head-seat", `agency ${a.id} head ${h.nm} is also a sitting legislator`);
      if (!Number.isFinite(a.stf) || a.stf < 0) R("stf", `agency ${a.id}: staffing ${a.stf}`); if (a.perf !== undefined && (a.perf < 0 || a.perf > 100)) R("perf", `agency ${a.id}: performance ${a.perf}`); }
  } });

// A causal-claim check for the law ledger (History tab): a "law" that changes nothing must not be judged as having worked or backfired. The ledger compares a state with the
// other states, and states drift apart for their own reasons, so a threshold set below that natural drift hands out verdicts at random (and, since colleagues remember the
// verdict and opponents campaign on it, random consequences). Method: put an empty entry (no provisions) in the ledger of fresh worlds, play 14 quarters, read the verdict.
// Only runs on builds that have the ledger verdict (lgStory); on others it does not apply.
define({ id: "law.ledger-null", heavy: true, system: "legislation", sev: "high", title: "The law ledger judges a law that does nothing",
  src: ["src/almanac.js:lgStory", "src/office.js:lawLedger", "src/office.js:lgRemember"], expect: "A law with no provisions shows \"No visible effect\" or \"Too early\" in at least 80% of worlds: the verdict only claims what exceeds the natural difference between a state and the other states.",
  when: P => P._g && P._g.run("typeof lgStory=='function'&&typeof hhNow=='function'"),
  run(P, R) {
    // the experiment builds its own worlds and does not depend on the probed game: do it once per process, report the same finding at every sweep
    if (!LEDGER_NULL.done) LEDGER_NULL.done = true, LEDGER_NULL.res = ledgerNull(); if (LEDGER_NULL.res) R("verdict", LEDGER_NULL.res);
  } });
const LEDGER_NULL = {};
function ledgerNull(prep, data) {
    // Real snapshot fields (trend slope, other-state averages, baseline values) and 40 yes-voters, as a signed law would carry; 12 quarters of history first so the trend record exists.
    const { newGame } = require("../../../tests/harness.js"), worlds = [["PA", 1], ["TX", 2], ["OH", 3], ["CA", 4], ["NY", 5], ["FL", 6]], tally = {}; let n = 0, mem = 0, vul = 0, weak = 0, ex = [];
    for (const [st, sd] of worlds) {
      const g = newGame(st, "D", sd); g.run("render=function(){}"); if (prep) { if (data === undefined) g.run(prep); else g.run(prep, data); } for (let i = 0; i < 12; i++) g.run("tick(1);G.inbox=[]");
      g.run(`(()=>{const h=h0(),f=n=>typeof n=="function"?n():undefined;G.snap.push({q:G.n.q,t:"Null Act",iss:[],u:h.u,pov:h.pov,h:h.h,nu:G.n.u,id:99999,gs:{},ie:indNow(),fi:fiNow(),hq:hhNow(),vy:members('SH').filter(m=>!m.P).slice(0,40).map(m=>m.id),pt:f(typeof trSlope=="function"&&trSlope),o0:f(typeof othersAvg=="function"&&othersAvg),bv:f(typeof lgVals=="function"&&lgVals)})})()`);
      for (let i = 0; i < 14; i++) g.run("tick(1);G.inbox=[];G.cap=4");
      const r = JSON.parse(g.run(`JSON.stringify((()=>{const s=G.snap.find(x=>x.id==99999),t=s&&lgStory(s);if(!t)return null;let m=0;for(const c of ["SH","SS"])for(const p of members(c))for(const e of (p.mem||[]))if(/voted for Null Act/.test(e.t))m++;const v1=typeof mdVuln=="function"?mdVuln(G.me):0,keep=G.snap;G.snap=G.snap.filter(x=>x.id!=99999);const v0=typeof mdVuln=="function"?mdVuln(G.me):0;G.snap=keep;return{k:t.v.k,l:t.v.l,g:t.g,b:t.b,m,dv:+(v1-v0).toFixed(3),ev:t.ev?t.ev.n:0}})())`)); if (!r) continue; n++; const lab = r.k === "thin" ? "No visible effect" : r.l; /* an "inconclusive" verdict is not a causal claim */ tally[lab] = (tally[lab] || 0) + 1;
      if (r.m > 0 || r.dv !== 0) weak++; mem += r.m; vul += Math.abs(r.dv);
      if (r.k !== "flat" && r.k !== "early" && r.k !== "thin" && ex.length < 2) ex.push(`${st}: ${r.l} (${[...r.g, ...r.b].slice(0, 1).join("")})`);
    }
    ledgerNull.last = { n, mem, vul: +vul.toFixed(3), weak, tally };
    const quiet = (tally["No visible effect"] || 0) + (tally["No visible effect on jobs or households"] || 0) + (tally["Too early to judge"] || 0);
    return n && quiet / n < 0.8 ? `a law with no provisions was judged ${Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(", ")} in ${n} worlds after 14 quarters (e.g. ${ex.join("; ")}); colleagues formed ${mem} "voted for it" memories and the player's vulnerability moved in ${weak} of ${n} worlds` : null;
}

module.exports = { ledgerNull };
