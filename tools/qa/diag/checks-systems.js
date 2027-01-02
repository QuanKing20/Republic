"use strict";
// Checks: legislative procedure, political memory and relationships, references, state-versus-display contradictions, saves, integration.
const { define, hooks } = require("./engine"), { htmlToText } = require("../html-text");
const isNum = v => typeof v === "number";
const STAGES = ["committee", "calendar", "conference", "exec", "law", "dead"];
const fedCh = c => c === "USH" || c === "USS";

// ------------------------------------------------------------------ legislative procedure
define({ id: "leg.bill-state", system: "legislature", sev: "high", title: "Bill is in an impossible procedural state",
  src: ["src/congress.js:procTick", "src/congress.js:fileBill", "src/congress.js:floor"], expect: "Every live bill has a valid stage, a chamber, a committee with a chair who is a real person, and a sponsor who resolves; enacted bills are archived as law with every required chamber's passage recorded.",
  run(P, R) {
    const all = [...P.G.bills.map(b => [b, "live"]), ...P.G.done.map(b => [b, "done"])];
    for (const [b, where] of all) {
      if (!STAGES.includes(b.st)) R("stage", `bill ${b.id} "${b.t}" has stage "${b.st}"`);
      if (!P.CHALL.includes(b.ch)) R("ch", `bill ${b.id} is in chamber ${b.ch}`);
      if (where === "live" && (b.st === "law" || b.st === "dead")) R("live-final", `bill ${b.id} "${b.t}" is ${b.st} but still on the live calendar`);
      if (where === "done" && b.st !== "law" && b.st !== "dead") R("done-live", `bill ${b.id} "${b.t}" is archived with stage ${b.st}`);
      if (b.sp && b.sp.id !== 0 && !P.who(b.sp.id)) R("sponsor", `bill ${b.id} sponsor ${b.sp.id} does not resolve to a person`);
      if (where === "live" && b.st === "committee") { const C = P.cmte(b.ch, b.cm); if (!C) R("cmte", `bill ${b.id} sits in missing committee ${b.ch}/${b.cm}`); else if (!P.who(C.chair)) R("chair", `committee ${b.ch}/${b.cm} has no chair who resolves (id ${C.chair})`); }
      if (b.st === "law") { const org = b.org || b.ch; if (b.pass && org && !b.pass[org] && !b.req) R("law-pass", `law "${b.t}" never passed its originating chamber ${org}`); }
      if (!Array.isArray(b.p) || !b.p.length) R("provs", `bill ${b.id} "${b.t}" has no provisions`);
      if (b.lvl && !["S", "F"].includes(b.lvl)) R("lvl", `bill ${b.id} has level ${b.lvl}`);
    }
    const ids = new Map(); for (const [b] of all) { if (ids.has(b.id)) R("dup", `bill id ${b.id} appears twice`); ids.set(b.id, 1); }
  } });

// Provision signature with bookkeeping fields removed: two bills with the same signature do the same thing.
// the text a bill carries now: committees amend it, so two bills filed with the same text are only duplicates while their live versions in the chamber are still identical
const sigOf = b => JSON.stringify(((b.ver && b.ver[b.ch]) || b.p || []).map(p => { const q = { ...p }; delete q.o; delete q.id; return JSON.stringify(Object.keys(q).sort().map(k => [k, q[k]])); }).sort());
define({ id: "leg.duplicate-bills", system: "legislature", sev: "medium", title: "Two live bills in the same chamber do exactly the same thing",
  src: ["src/congress.js:fileBill", "src/drafting.js"], expect: "Filing a bill whose provisions are identical to one already moving through the same chamber is blocked or merged, whatever its title or sponsor.",
  run(P, R) {
    // identical, or (on builds that have provNear) the same measure apart from amounts within 1%: the chamber must not run both (QA-9720bf)
    const live = [], ver = b => (b.ver && b.ver[b.ch]) || b.p;
    for (const b of P.G.bills) { if (b.st === "dead" || b.st === "law" || !b.p || !b.p.length) continue;
      const first = live.find(x => x.ch === b.ch && (typeof P.provNear === "function" ? P.provNear(ver(x), ver(b)) : sigOf(x) === sigOf(b)));
      if (first) R("dup:" + b.ch, `bills ${first.id} "${first.t}" and ${b.id} "${b.t}" (sponsors ${first.sp.id}, ${b.sp.id}) carry ${sigOf(first) === sigOf(b) ? "identical" : "nearly identical"} provisions in ${b.ch}`, { sev: "medium" }); else live.push(b); }
  } });

define({ id: "leg.credit", system: "legislature", sev: "medium", title: "Credit for enacted bills is recorded wrongly",
  src: ["src/congress.js:lawOf", "src/congress.js:fileBill"], expect: "Every enacted bill the player sponsored on their own initiative is in the player's record exactly once; bills filed at an executive's request (req) are recorded only as flagged administration achievements (ex), never as the player's own sponsored bills; the record lists no law that does not exist.",
  run(P, R) {
    const acc = P.G.me.acc || [], laws = P.G.done.filter(b => b.st === "law");
    const mine = laws.filter(b => b.sp && b.sp.id === 0 && !b.req), req = laws.filter(b => b.req);
    for (const b of mine) { if (!acc.some(a => a.t === b.t)) R("missing", `enacted bill "${b.t}" (id ${b.id}) is not in the player's record`); }
    // lawOf records a law the player asked for as Governor or President as an administration achievement (entry flagged ex:1, with the sponsor in "by"); that is the design. It is a defect only when such a law is credited as if it were the player's own bill (no ex flag).
    // The player's own earlier bill with the same title may already have left G.done for the archive (a repeated "Roads and Transit Act", found by tools/sim-long.js on a Governor/Senator career): look in both.
    const mineAll = [...P.G.done, ...(P.G.arch || [])].filter(b => b.st === "law" && b.sp && b.sp.id === 0 && !b.req);
    for (const b of req) { const tt = acc.filter(a => a.t === b.t && !a.ex).length; if (tt && !mine.some(m => m.t === b.t) && !mineAll.some(m => m.t === b.t)) R("req-credited", `executive-requested law "${b.t}" (id ${b.id}) is counted as the player's own achievement (not flagged as an administration request)`); }
    const titles = new Set(laws.map(b => b.t)); for (const a of acc) if (!titles.has(a.t) && !(P.G.arch || []).some(b => b.t === a.t && b.st === "law")) R("phantom", `record lists "${a.t}" but no enacted bill has that title`, { sev: "low" });
    // Credit is per enacted bill: a player may legitimately pass two different bills with the same title (a repeated appropriation, an amended re-filing) in one quarter. It is double credit
    // only when a title is credited more often than enacted bills carry that title (the enacted lists are G.done plus the archive).
    const lawsAll = [...P.G.done, ...(P.G.arch || [])].filter(b => b.st === "law"), nLaw = t => { const ids = new Set(); for (const b of lawsAll) if (b.t === t) ids.add(b.id); return ids.size; };
    const byT = {}; for (const a of acc) (byT[a.t] = byT[a.t] || []).push(a);
    for (const t in byT) if (byT[t].length > nLaw(t) && nLaw(t) > 0) R("twice", `"${t}" is credited ${byT[t].length} times but ${nLaw(t)} enacted bill(s) carry that title (quarter ${byT[t][byT[t].length - 1].q})`);
  } });

define({ id: "mem.premature", system: "relationships", sev: "medium", title: "A memory describes an achievement that did not happen",
  src: ["src/projects.js:prjDo", "src/projects.js:finish"], expect: "People remember an opening, a ribbon cutting or a shared stage only if the project actually opened; no more such memories exist than completed projects (out-of-office record `oo.proj`).",
  run(P, R) {
    const re = /(shared the stage at the opening|opened your project without them)/; let n = 0;
    const people = []; for (const ch of P.CHALL) for (const m of P.members(ch)) people.push(m); for (const id in (P.G.pool || {})) people.push(P.G.pool[id]);
    const seen = new Set(); for (const m of people) { if (!m || seen.has(m)) continue; seen.add(m); for (const e of (m.mem || [])) if (re.test(e.t || "")) n++; }
    const done = ((P.G.me.oo || {}).proj || 0) + (P.G.me.held ? 99 : 0);
    if (n > done) R("project-opening", `${n} memories of a project opening, but only ${(P.G.me.oo || {}).proj || 0} project(s) opened`);
  } });

define({ id: "leg.rollcall", system: "legislature", sev: "high", title: "Recorded roll call does not follow the chamber's rule",
  src: ["src/congress.js:carried", "src/congress.js:chamberVote", "src/congress.js:quorum"], expect: "Federal: quorum (more than half of members voting Yea, Nay or Present) and Yeas > Nays. State: Yeas are a majority of all members elected, or of those voting or present where the state says so. A recorded passage that carried must satisfy this; vote codes are Yea=1, Nay=0, Present=2, Not Voting=3.",
  run(P, R) {
    const all = [...P.G.bills, ...P.G.done];
    for (const b of all) for (const rc of b.rc || []) {
      for (const k of ["y", "n", "p", "nv"]) if (!Number.isInteger(rc[k]) || rc[k] < 0) R("count", `bill ${b.id} roll call has ${k} = ${rc[k]}`);
      const tot = rc.y + rc.n + rc.p + rc.nv; const size = P.members(rc.ch).length;
      if (tot > size + 5 || tot < 1) R("size", `bill ${b.id} ${rc.ch} roll call counts ${tot} votes in a chamber of ${size}`);
    }
    for (const b of all) { if (!b.pass) continue;
      for (const ch of Object.keys(b.pass)) { if (!b.pass[ch]) continue; const rcs = (b.rc || []).filter(r => r.ch === ch && (r.kind === "passage")); const rc = rcs[rcs.length - 1]; if (!rc) continue;
        // pr is the state's own counting rule, kept with the vote (docs/research/state-votes.md): v of those voting, p of those present, e of members elected; an older record has none
        const stateOk = (r, n, q) => { const s = r.pr || { b: ["NM", "WI"].includes(P.G.home) ? "p" : "e" }, of = s.b === "e" ? n : r.y + r.n + (s.b === "p" ? r.p : 0); return (s.b === "e" || q) && r.y >= Math.max(s.min ? Math.ceil(n * s.min) : 0, Math.floor(of / 2) + 1); };
        const tot = rc.y + rc.n + rc.p + rc.nv, quorum = rc.y + rc.n + rc.p >= Math.floor(tot / 2) + 1;
        let ok = fedCh(ch) ? (quorum && (rc.y > rc.n || (ch === "USS" && rc.y === rc.n))) : stateOk(rc, tot, quorum);
        if (!ok && rc.q !== undefined) R("passed-without-votes:" + ch, `bill ${b.id} "${b.t}" is recorded as passed in ${ch} on Yeas ${rc.y}, Nays ${rc.n}, Present ${rc.p}, Not Voting ${rc.nv}`); } }
    for (const ch of P.CHALL) for (const m of P.members(ch)) if (m.v !== undefined && ![0, 1, 2, 3].includes(m.v)) R("vote-code", `${ch} member ${m.id} has vote code ${m.v}`);
  } });

define({ id: "leg.committees", system: "legislature", sev: "high", title: "Committee membership is inconsistent",
  src: ["src/congress.js:organize"], expect: "Every committee has a chair who is on the committee and in the chamber; members resolve to people in that chamber; no member is listed twice.", when: P => P.G.cm,
  run(P, R) {
    for (const ch of P.CHALL) { const M = P.members(ch), ids = new Set(M.map(m => m.id)); for (const C of P.G.cm[ch] || []) {
      if (!ids.has(C.chair)) R("chair-out:" + ch, `${ch} ${C.id}: chair ${C.chair} is not in the chamber`); if (!(C.mem || []).includes(C.chair)) R("chair-notmem:" + ch, `${ch} ${C.id}: chair ${C.chair} is not a committee member`);
      const seen = new Set(); for (const id of C.mem || []) { if (!ids.has(id)) R("mem-out:" + ch, `${ch} ${C.id}: member ${id} is not in the chamber`); if (seen.has(id)) R("mem-dup:" + ch, `${ch} ${C.id}: member ${id} listed twice`); seen.add(id); } } }
  } });

// BL-045: mentors may persist outside a legislature. Behavior is verified in tests/alliance.test.js.

// ------------------------------------------------------------------ memories and relationships
define({ id: "mem.entries", system: "relationships", sev: "medium", title: "Political memory is malformed",
  src: ["src/office.js:remember", "src/office.js:wt"], expect: "Each memory has an integer quarter no later than now, a finite bounded weight, a kind and a text; a person's memory list stays bounded; the stored relationship is finite and within -100..100.",
  run(P, R) {
    const seen = new Set(), people = [];
    for (const ch of P.CHALL) for (const m of P.members(ch)) people.push(m); for (const id in (P.G.pool || {})) people.push(P.G.pool[id]); if (P.G.gov) people.push(P.G.gov); if (P.G.prs) people.push(P.G.prs);
    for (const m of people) { if (!m || seen.has(m)) continue; seen.add(m);
      if (m.rel !== undefined && (!Number.isFinite(m.rel) || m.rel < -100 || m.rel > 100)) R("rel", `${m.nm} (id ${m.id}) relationship is ${m.rel}`);
      const mem = m.mem || []; if (mem.length > 120) R("bounded", `${m.nm} (id ${m.id}) keeps ${mem.length} memories`);
      for (const e of mem) { if (!Number.isInteger(e.q) || e.q > P.G.n.q) R("q", `${m.nm}: memory dated quarter ${e.q} (now ${P.G.n.q})`); if (!Number.isFinite(e.w) || Math.abs(e.w) > 30) R("w", `${m.nm}: memory weight ${e.w}`); if (!e.k || typeof e.t !== "string" || !e.t.trim()) R("text", `${m.nm}: memory without kind or text (${JSON.stringify(e).slice(0, 80)})`); }
    }
  } });

define({ id: "mem.rel-stale", system: "relationships", sev: "low", title: "Stored relationship disagrees with the memories that define it",
  src: ["src/office.js:relOf"], expect: "relOf() is a pure function of the dated memories; a stored `rel` should match it (within rounding) after the quarter's updates.",
  run(P, R) {
    let off = 0, n = 0; for (const m of P.members("USH").slice(0, 200)) { if (!m.mem || !m.mem.length) continue; n++; const rel = P.relOf({ mem: m.mem }); if (Math.abs(rel - (m.rel || 0)) > 3) off++; }
    if (off > 0) R("stale", `${off} of ${n} House members with memories have a stored relationship that differs from the memory sum by more than 3`);
  } });

// ------------------------------------------------------------------ references
define({ id: "ref.inbox", system: "inbox", sev: "high", title: "Inbox item cannot be acted on or points at nothing",
  src: ["src/office.js:post", "src/office.js:inboxAct"], expect: "Every open inbox item has at least one action, a text, a due date no earlier than now, and references (member, bill) that resolve.",
  run(P, R) {
    const ids = new Set(); for (const b of [...P.G.bills, ...P.G.done]) ids.add(b.id);
    for (const i of P.G.inbox) { if (i.st !== "open") continue;
      if (!i.opts || !i.opts.length) R("no-actions:" + i.k, `open ${i.k} item "${i.t}" has no actions`);
      if (!i.t || !String(i.t).trim()) R("no-title", `open ${i.k} item ${i.id} has no title`);
      if (i.due !== undefined && i.due < P.G.n.q - 1) R("overdue:" + i.k, `open ${i.k} item "${i.t}" was due quarter ${i.due} (now ${P.G.n.q}) and is still open`);
      if (i.mid && !P.who(i.mid)) R("mid:" + i.k, `item "${i.t}" names member ${i.mid} who does not resolve`);
      if (i.bill && !ids.has(i.bill) && i.k !== "sx") R("bill:" + i.k, `item "${i.t}" refers to bill ${i.bill} that does not exist`);
      if (/undefined|NaN|\[object|Infinity/.test(String(i.t) + String(i.body))) R("text", `inbox item "${String(i.t).slice(0, 50)}" contains a placeholder`); }
  } });

define({ id: "ref.people", system: "people", sev: "high", title: "Stored person id does not resolve",
  src: ["src/campaign.js:prunePool", "src/stories.js", "src/courts.js"], expect: "Ids kept in leadership, caucuses, courts, bills and the press resolve through who() (or the story-person table).",
  run(P, R) {
    const sx = new Set(); const pr = P.G.sx && P.G.sx.pr; if (pr) for (const k of Object.keys(pr)) sx.add(+k); if (P.G.sx && Array.isArray(P.G.sx.cs)) for (const c of P.G.sx.cs) if (c && c.id) sx.add(c.id);
    const ok = id => id === 0 || !!P.who(id) || sx.has(id) || (P.G.sx && P.G.sx.pr && (Array.isArray(P.G.sx.pr) ? P.G.sx.pr.some(p => p && p.id === id) : false));
    for (const c of P.G.cau || []) { if (!ok(c.lead)) R("cau-lead", `caucus "${c.nm}" leader ${c.lead} does not resolve`); for (const id of c.mem || []) if (!ok(id)) R("cau-mem", `caucus "${c.nm}" member ${id} does not resolve`); }
    for (const ch of P.CHALL) for (const m of P.members(ch)) if (m.fd != null && !ok(m.fd)) R("friend", `${ch} member ${m.id}'s friend ${m.fd} does not resolve`);
    if (P.G.ct) for (const j of (Array.isArray(P.G.ct.sc) ? P.G.ct.sc : Object.values(P.G.ct.sc || {}))) { if (j && j.id && !ok(j.id)) R("justice", `justice ${j.id} does not resolve`); }
    for (const o of (P.G.ex && P.G.ex.ord) || []) if (o.by && !ok(o.by)) R("order-by", `order "${o.nm}" was signed by ${o.by}, who does not resolve`);
  } });

// ------------------------------------------------------------------ simulation state vs displayed information
define({ id: "disp.header", heavy: true, system: "interface", sev: "high", title: "Top bar contradicts the simulation state",
  src: ["src/ui.js:render0", "src/ui.js:chip"], expect: "The top bar shows the player's real campaign funds, office budget, staff and schedule; the bottom bar shows the current quarter.", when: P => P._g,
  run(P, R) {
    const g = P._g, h = g.run(`(()=>{const a=$("app"),b=$("bar");render0();return{app:a.innerHTML,bar:b.innerHTML}})()`), txt = s => htmlToText(s, { drop: [], squash: true });
    const T = txt(h.app), G = P.G;
    const m = re => { const x = T.match(re); return x ? x[1] : null; };
    // Missing metrics are defects too; no silent pass after a visual redesign.
    const job=g.run("pwJob()"),expected={[job?"appr":"nid"]:g.run("pwJob()?appr():Math.round(pwNid())")+"%",slots:G.cap+" / "+g.run("slotMax()"),funds:"$"+Math.round(G.cash)+"k"};
    if(job||(G.bud||0)>0||(G.stf||0)>0){expected.bud="$"+Math.round(G.bud||0)+"k";expected.staff=String(G.stf||0)}
    if(!job){expected.org=g.run("String(Math.round((G.me.oo?.org||0)*100)/100)");expected.allies=g.run("String(CHALL.flatMap(members).filter(m=>!m.P&&m.p===G.me.p&&m.rel>=8).length)")}
    for(const [key,value] of Object.entries(expected)){
      const match=h.app.match(new RegExp('data-metric="'+key+'"[^>]*>[\\s\\S]*?class="dossier-value">([^<]*)<'));
      if(!match||match[1]!==value)R(key==="bud"?"budget":key,"dossier "+key+" shows "+(match?match[1]:"missing")+"; state says "+value);
    }
    const when = T.match(/Q[1-4] 20\d\d/); const bar = txt(h.bar); const bw = bar.match(/Q([1-4]) (20\d\d)/); const want = "Q" + (G.n.q % 4 + 1) + " " + (2027 + Math.floor(G.n.q / 4));
    if (bw && bw[0] !== want) R("date", `bottom bar shows ${bw[0]}, state says ${want}`);
    if (/undefined|NaN|\[object|Infinity/.test(T)) R("token", "top-level screen contains a placeholder: " + (T.match(/.{25}(undefined|NaN|\[object|Infinity).{25}/) || [""])[0]);
  } });

define({ id: "disp.render-pure", heavy: true, system: "interface", sev: "medium", title: "Rendering a screen changed the game or consumed random numbers",
  src: ["src/ui.js:render0"], expect: "Rendering must not create people, consume rnd() or mutate G (CLAUDE.md rule).", when: P => P._g && P._g.run("typeof TABS!='undefined'"),
  run(P, R) {
    const g = P._g, before = g.run("JSON.stringify(G)"), r0 = g.run("R"), tab0 = g.run("tab");
    for (const t of g.run("TABS.map(t=>t[0])")) { try { g.run(`tab=${JSON.stringify(t)};render0()`); } catch (e) { if (!/reading '(style|innerHTML)'/.test(String(e.message))) R("throw:" + t, `rendering ${t} threw: ${e.message}`); continue; }
      const after = g.run("JSON.stringify(G)"), r1 = g.run("R");
      if (r1 !== r0) { R("rnd:" + t, `rendering ${t} consumed the random stream`); }
      if (after !== before) { let i = 0; while (i < before.length && before[i] === after[i]) i++; R("mutate:" + t, `rendering ${t} changed saved state near: ...${after.slice(Math.max(0, i - 50), i + 40)}`); break; }
    }
    g.run(`tab=${JSON.stringify(tab0)}`);
  } });

define({ id: "disp.tokens", heavy: true, system: "interface", sev: "medium", title: "A screen shows a placeholder such as undefined, NaN or [object Object]",
  src: ["src/ui.js:render0"], expect: "No rendered tab contains undefined, NaN, Infinity or [object.", when: P => P._g,
  run(P, R) {
    const g = P._g;
    for (const t of g.run("TABS.map(t=>t[0])")) { let h; try { h = g.run(`tab=${JSON.stringify(t)};render0();$("app").innerHTML`); } catch (e) { continue; }
      const T = htmlToText(h, { gone: ["svg"], decode: false, squash: true });
      const m = T.match(/.{0,40}(\bundefined\b|\bNaN\b|\[object |\bInfinity\b).{0,40}/); if (m) R("tok:" + t, `${t}: "${m[0].trim()}"`); }
  } });

define({ id: "disp.seats", heavy: true, system: "interface", sev: "high", title: "Displayed party seat counts differ from the chamber",
  src: ["src/screens.js:vL", "src/art.js:hemi"], expect: "Any 'D n, R n' seat summary shown on the Legislature tab matches the members.", when: P => P._g && P.G.off >= -1,
  run(P, R) {
    const g = P._g; let h; try { h = g.run(`tab="Legislature";render0();$("app").innerHTML`); } catch (e) { return; }
    const T = htmlToText(h, { drop: [], gone: ["svg"], decode: false, squash: true });
    const m = T.match(/Democrats \((\d+)\)\s+Republicans \((\d+)\)/); if (!m) return;
    const sums = P.CHALL.map(ch => { const M = P.members(ch); return [M.filter(x => x.p === "D").length, M.filter(x => x.p === "R").length]; });
    if (!sums.some(([d, r]) => d === +m[1] && r === +m[2])) R("seats", `Legislature tab says Democrats ${m[1]}, Republicans ${m[2]}; no chamber has that split (${sums.map(x => x.join("-")).join(", ")})`);
  } });

// ------------------------------------------------------------------ opinion and polls
define({ id: "poll.sums", system: "polling", sev: "medium", title: "Published poll is internally inconsistent",
  src: ["src/polling.js:pwRecord"], expect: "Name recognition, favorability, ballot shares and undecideds are percentages; for a head-to-head poll you + opponent + undecided = 100 (rounding up to 2).", when: P => P.G.pw,
  run(P, R) {
    for (const p of P.G.pw) { for (const k of ["nid", "fav", "unf", "job", "you", "opp", "und"]) if (p[k] !== undefined && p[k] !== null && (!Number.isFinite(p[k]) || p[k] < 0 || p[k] > 100)) R("range:" + k, `poll ${p.rk || p.q}: ${k} = ${p[k]}`);
      if (p.you !== undefined && p.opp !== undefined && p.und !== undefined && Math.abs(p.you + p.opp + p.und - 100) > 2.5 && !(p.f && p.f.length > 2)) R("sum", `poll ${p.rk}: you ${p.you} + opponent ${p.opp} + undecided ${p.und} = ${p.you + p.opp + p.und}`);
      if (p.fav !== undefined && p.unf !== undefined && p.nid !== undefined && p.fav + p.unf > p.nid + 3) R("known", `poll ${p.rk}: favorable ${p.fav} + unfavorable ${p.unf} exceeds name recognition ${p.nid}`);
      if (p.moe !== undefined && !(p.moe > 0 && p.moe < 25)) R("moe", `poll ${p.rk}: margin of error ${p.moe}`); }
  } });

// ------------------------------------------------------------------ saves
define({ id: "save.roundtrip", heavy: true, system: "saves", sev: "medium", title: "Save and load do not reproduce the same game",
  src: ["src/sim.js:saveText", "src/sim.js:loadText", "src/sim.js:migrate"], expect: "Loading a save into a fresh game and saving again produces identical state; the save fits in browser storage.", when: P => P._g && P.saveText,
  run(P, R) {
    const txt = P.saveText();
    // What the browser stores is the packed text once a save is large (sv() -> saveStored()), so the quota is measured on that, not on the plain JSON.
    const stored = P.saveStored ? P.saveStored() : txt;
    if (stored.length > 4.9e6) R("size", `save is ${(stored.length / 1e6).toFixed(2)} MB as stored (plain ${(txt.length / 1e6).toFixed(2)} MB; browser storage limit about 5 MB)`, { sev: "high" });
    const g2 = hooks.load(); const ok = g2.run(`loadText(${JSON.stringify(txt)})`); if (!ok) { R("load", "a save written by this game version could not be loaded again: " + g2.run("msg"), { sev: "critical" }); return; }
    const a = JSON.parse(txt), b = JSON.parse(g2.run("saveText()")); const keyDiff = (x, y, p = "", d = 0, out = []) => { if (out.length > 2 || d > 5) return out; if (x === y) return out; if (typeof x !== typeof y || x === null || y === null || typeof x !== "object") { out.push(p + ": " + String(JSON.stringify(x)).slice(0, 40) + " vs " + String(JSON.stringify(y)).slice(0, 40)); return out; } for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) keyDiff(x[k], y[k], p + "." + k, d + 1, out); return out; };
    const d = keyDiff(a, b); if (d.length) R("diff", "reloaded game differs from the saved one at " + d.join("; "), { sev: "medium" });
  } });

define({ id: "save.corrupt", heavy: true, system: "saves", sev: "high", title: "Damaged save replaced or broke the running game",
  src: ["src/sim.js:loadText", "src/sim.js:saveOk"], expect: "Loading garbage, truncated or structurally wrong text fails with a message and leaves the current game unchanged (transactional load).", when: P => P._g && P.saveText,
  run(P, R) {
    const txt = P.saveText(), g2 = hooks.load(); g2.run(`loadText(${JSON.stringify(txt)})`); const ref = g2.run("JSON.stringify(G)");
    const bad = { garbage: "not json at all {{{", truncated: txt.slice(0, Math.floor(txt.length / 2)), empty: "", wrongShape: JSON.stringify({ v: 11, G: { S: {}, n: {} } }), nullG: JSON.stringify({ v: 11, G: null }), future: JSON.stringify({ v: 9999, G: JSON.parse(txt).G }) };
    for (const [name, t] of Object.entries(bad)) { let ok; try { ok = g2.run(`loadText(${JSON.stringify(t)})`); } catch (e) { R("throw:" + name, `loading ${name} text threw ${e.message}`); continue; } if (ok) R("accepted:" + name, `${name} text was accepted as a save`); if (g2.run("JSON.stringify(G)") !== ref) R("clobber:" + name, `loading ${name} text changed the running game`); }
  } });

// ------------------------------------------------------------------ cross-system integration
define({ id: "int.player", system: "integration", sev: "high", title: "Player resources are invalid",
  src: ["src/sim.js:tick"], expect: "Schedule slots are between 0 and the maximum; money, budget and staff are finite and not negative beyond overdraft; name recognition and favorability are percentages.",
  run(P, R) {
    const G = P.G, mx = P._g ? P._g.run("slotMax()") : 9;
    if (!Number.isFinite(G.cap) || G.cap < 0 || G.cap > mx) R("cap", `schedule slots ${G.cap} (maximum ${mx})`);
    for (const k of ["cash", "bud", "stf"]) if (G[k] !== undefined && !Number.isFinite(G[k])) R(k, `${k} = ${G[k]}`);
    if (G.stf < 0) R("stf", `staff ${G.stf}`); if (G.cash < -500) R("debt", `campaign funds ${G.cash}`);
    if (G.me.nid !== undefined && (G.me.nid < 0 || G.me.nid > 1.0001 && G.me.nid > 100)) R("nid", `name recognition ${G.me.nid}`);
    if (P.appr) { const a = P.appr(); if (!Number.isFinite(a) || a < 0 || a > 100) R("appr", `approval ${a}`); }
  } });

define({ id: "int.federal-split", system: "integration", sev: "high", title: "Federal revenue disagrees with the states' own federal-tax base (double count or missing)",
  src: ["src/fiscal.js:fedStep", "src/econ.js"], expect: "Federal income, payroll, corporate and excise revenue equal the sum over states of per-capita federal tax (ec.ft) times population: taxes are counted once, from the cohort model.", when: P => P.G.F && P.G.F.rev && P.ids.every(id => P.G.S[id].ec && P.G.S[id].ec.ft),
  run(P, R) {
    for (const k of ["inc", "pay", "corp", "exc"]) { const want = P.ids.reduce((a, id) => a + P.G.S[id].ec.ft[k] * P.G.S[id].pop / 1000, 0), got = P.G.F.rev[k]; if (!Number.isFinite(want) || want <= 0) continue; if (Math.abs(got - want) / want > 0.12) R(k, `federal ${k} revenue is ${got.toFixed(0)} but the states' base adds up to ${want.toFixed(0)} (${((got / want - 1) * 100).toFixed(0)}% off)`); }
  } });
