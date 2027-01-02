// The stage: one big subject at the top of a page, one question, and a few large answers, built like the private meeting.
// Everything here only reads the career: it creates nobody, draws no random number and saves nothing.
const stgPc = m => m.aff === "I" || m.p === "I" ? "I" : m.p, stgPn = p => p === "D" ? "Democrat" : p === "R" ? "Republican" : "Independent";
const stgUp = t => { t = String(t || ""); return t.charAt(0).toUpperCase() + t.slice(1); };
// o: {k: page, scene, poster, kick, h, say, facts: [[label, value]], ask, acts: [{t, n, on, main}], foot}; h, say, values, t and n are finished HTML, already escaped by the caller.
function stgH(o) {
  const facts = (o.facts || []).filter(f => f && f[1]), acts = (o.acts || []).filter(Boolean);
  return `<section class="bst bst-${o.k}" aria-label="${esc(o.lab || o.kick || "")}">${o.scene ? scenePaintH(o.scene, "bst-art") : ""}${o.poster || ""}
  <div class="bst-t">${o.kick ? `<small class="bst-k">${o.kick}</small>` : ""}<h2${/* a long bill title takes smaller type, so the page below keeps its place */String(o.h).replace(/<[^>]*>|&[a-z#0-9]+;/g, "x").length > 40 ? ' class="bst-long"' : ""}>${o.h}</h2>${o.say || ""}
   ${facts.length ? `<dl class="bst-f">${facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>` : ""}
   ${acts.length ? `<div class="bst-a">${o.ask ? `<h3>${o.ask}</h3>` : ""}<div class="bst-c">${acts.map(a => `<button type="button" class="${a.main ? "" : "s"}" onclick="${a.on}"><b>${a.t}</b>${a.n ? `<small>${a.n}</small>` : ""}</button>`).join("")}</div></div>` : ""}${o.foot || ""}</div></section>`;
}
// A person as a campaign poster: the picture, and a plate in the party's color with the name.
// The band under a face has the color of the picture above it: party colors only for people who stand for a party here, slate for constituents, staff and nominees.
const stgTone = m => { const t = stgPc(m); return t !== "I" && typeof ppPal === "function" && ppPal(m) === "N" ? "N" : t; };
const stgPosterH = (m, lines) => `<aside class="bst-p p-${stgTone(m)}"><div class="bst-pic">${portrait(m, 190, "priority")}</div><div class="bst-n"><b>${esc(m.nm)}</b>${lines.filter(Boolean).map(l => `<em>${esc(l)}</em>`).join("")}</div></aside>`;

// The first n sentences of a briefing, and the rest: the stage says the first part large and folds the other away.
function stgLead(t, n) { const S = String(t || "").trim().split(/(?<=[.!?][”"’)]?)(?<!\b(?:Gov|Sen|Rep|Dr|Mr|Ms|St|Jr|Sr|Lt|U\.S)\.)\s+(?=[A-Z“$\d])/); return [S.slice(0, n).join(" "), S.slice(n).join(" ")]; }

// A picture for a bill or a law, by what it is about (the drawings of the setup pages, printart.js).
const STG_ART = [[/veteran/i, "veteran"], [/safe streets|police|policing|crime|sentenc/i, "patrol"], [/regulatory relief/i, "tape"], [/property tax/i, "porch"], [/sales tax/i, "till"], [/\bdam\b/i, "dam"], [/\blevee\b/i, "levee"], [/\bplant\b/i, "factory"], [/permit|construct|housing supply|building/i, "broker"], [/tax|budget|spend|debt/i, "cpa"], [/school|teach|educat|college|student/i, "teacher"], [/health|hospital|medic|insur|doctor|care for all/i, "nurse"], [/hous|rent|home/i, "advocate"], [/road|bridge|transit|infrastruct/i, "bridge"], [/famil|child|welfare|veteran|senior/i, "porch"], [/energy|power|permit|construct|build/i, "broker"], [/union|labor/i, "organizer"], [/tariff|factor|manufact|industr|\bplant\b/i, "factory"], [/wage|business|regulat|job/i, "owner"]];
const stgArtOf = (text, more) => (STG_ART.find(x => x[0].test(text)) || more && STG_ART.find(x => x[0].test(more)) || [0, "office"])[1]; // the title decides, then what the law does
function stgPrintH(text, name, line, kind) {
  const k = kind || stgArtOf(text);
  return `<aside class="bst-p bst-print" data-subject="${esc(k)}" style="${esc(paVars(G.me && G.me.p))}"><div class="bst-pic">${paTall(k)}</div><div class="bst-n"><b>${esc(name)}</b>${line ? `<em>${esc(line)}</em>` : ""}</div></aside>`;
}

const stgDeskKind = x => { const t = x.tag, o = x.o || x.t; return /campaign|your election/i.test(t) && !/endorse/i.test(o) ? "stump" : /endorse/i.test(t + o) ? "organizer" : /interest group/i.test(t) ? stgArtOf(o) : /constituent|letter/i.test(t) ? "porch" : /budget/i.test(o) ? "cpa" : /cabinet/i.test(t + o) ? "table" : /\baddress\b|state of the/i.test(o) ? "podium" : /signature issue/i.test(t) ? "organizer" : /^orders you may sign/i.test(o) ? "order" : /executive|cabinet|only you|governor/i.test(t) ? "office" : ""; };
const STG_JOBS = s => s.d && s.d.jobs ? `${s.d.jobs.toLocaleString("en-US")} jobs` : "A new plant";
// The matter being read on the Office desk: who brings it, or a picture of what it is about. Shown where the window has room (stage.css).
function stgDeskH(x) {
  if (x.k[0] === "b") return ""; // a bill to sign has its own votes and choices, and needs the whole width
  if (x.k[0] === "s") { const s = G.sx.st.find(y => "s" + y.id === x.k); if (s && s.k === "site") return stgPrintH(x.t, STG_JOBS(s), "", "factory"); } // the decision is about the plant, not about the rival governor in it
  if (x.face && x.face !== G.me) return stgPosterH(x.face, [x.k[0] === "s" ? "" : postSay(x.face)]); // in a story the person's part is told in the text
  return stgPrintH(x.t, x.tag, "", stgDeskKind(x));
}

// ---- People: one colleague at a time. The cards under the stage (peopleCoalitionH) choose who stands on it.
let STGP = null;
function stgWho(id) {
  STGP = id; render();
  const b = document.querySelector(`#main-content .pc-face[data-who="${Number(id)}"]`); if (b && b.offsetParent) b.focus({ preventScroll: true }); else { const a = document.querySelector("#main-content .bst-people .bst-c button"); if (a) a.focus({ preventScroll: true }); }
}
const stgCoalitionH = (h, id) => h.replace(/class="pc-face" onclick="openPro\((\d+)\)"/g, (x, i) => `class="pc-face" data-who="${i}" aria-pressed="${+i === id}" onclick="stgWho(${i})"`).replace(/<small class="pc-go">Open their file<\/small>/g, "");
// A memory as one full sentence, with the colleague named: "You never answered Silas’s request", "Thea voted for your “Clean Water Act”".
// Memories are stored without a subject. The two lists say who acted; anything they do not cover gets no sentence, so nobody is credited with somebody else's act.
const STG_YOUDID = /^(?:backed (?:them|their opponent) in the leadership fight|stood by them during|called for their resignation|stayed neutral in the leadership|called about the chair vote|asked for a trade they|promised to sign their bill)/;
const STG_THEYDID = /^(?:agreed to (?:co-sponsor|sponsor|mentor) you|worked with you to pass|stood with you (?:on|to pass)|gave you a (?:commitment|vote)|joined you when|backed you when|endorsed your|voted (?:for|against|Present on) your|took over your|accepted your|rebuffed your|broke their promise on your|repaid (?:you|a favor with a commitment on your)|heard that you|worked out a compromise on your|met you off|ran your column|struck a vote trade with you)/;
function stgMem(m, e) {
  let t = String(e && e.t || "").trim().replace(/\s*\([^)]*\)\.?$/, "").replace(/\.$/, ""); if (!t || !m || !m.nm) return "";
  const n = m.nm.split(" ")[0], b = [...G.bills, ...(G.done || [])].filter(y => y.t && t.includes(" " + y.t)).sort((a, c) => c.t.length - a.t.length)[0], v = /^you (kept|broke) your word: (.+)$/.exec(t);
  // the first word that stands for the colleague becomes the name, the later ones he or she; what is inside a title is left alone
  const name = s => { let done = 0; const p = s.split(/(“[^”]*”)/).map((x, i) => i % 2 || done ? x : x.replace(/\b(?:(their|them)\b|they ([a-z]+))/, (w, a, v) => { done = 1; return a === "their" ? n + "’s" : a ? n : n + " " + heV(v); })).join(""); const at = p.indexOf(n); return done ? p.slice(0, at + n.length) + heT(m, p.slice(at + n.length)) : p; };
  if (b && !t.includes("“" + b.t)) t = t.replace(" " + b.t, () => " “" + b.t + "”");
  if (t === "your farewell speech") return n + " was in the room for your farewell speech";
  if (v) return `You ${v[1]} your word to ${n}: ${t.slice(t.indexOf(": ") + 2)}`;
  if (STG_YOUDID.test(t)) t = "you " + t;
  if (/^(?:you|your)\b/.test(t)) return stgUp(name(t));
  if (/^they /.test(t)) return n + " " + heT(m, t.slice(5));
  if (STG_THEYDID.test(t)) return n + " " + heT(m, t);
  if (/^[A-Z].* vouched for you$/.test(t)) return t + " with " + n;
  if (/^(?!The )[A-Z][^“]* (?:told|warned|asked) them\b.*\byour?\b/.test(t)) return name(t);
  return "";
}
// The newest dealing that makes a sentence.
const stgLast = (m, ok) => (m.mem || []).filter(e => e && e.t && (!ok || ok(e))).reverse().map(e => stgMem(m, e)).find(Boolean) || "";
function stgPeopleH(T) {
  const x = T.find(y => y.id === STGP) || T[0], m = x && who(x.id); if (!m || m.P) return "";
  const ch = chOf(m), ld = G.ld[ch] || {}, cm = (G.cm[ch] || []).find(c => c.chair === m.id), my = G.me.cit && !G.me.held, exec = G.off === 1 || G.off === 2, first = esc(m.nm.split(" ")[0]);
  const role = m.id === ld.lead ? LEADN[ch] || "Leader" : m.id === ld.min ? "Minority leader" : cm ? "Chairs " + cm.nm : ((G.cm[ch] || []).filter(c => (c.mem || []).includes(m.id)).map(c => c.nm)[0] || "");
  const goal = m.obj && m.obj.t ? heT(m, m.obj.t.replace(/^(wants to|hopes to|is determined to|is using the gavel to)\s+/, "")) : "", rel = relLbl(m).replace(/\s*\(.*\)$/, "");
  const said = x.q && /^We should/.test(x.q), say = said ? `<blockquote>“${esc(x.q)}”</blockquote>` : "";
  const where = Math.max(2, Math.min(98, 50 + (m.rel || 0) / 2)), n = (m.mem || []).filter(e => e && e.t).length;
  const claim = /^They are /.test(x.t) ? x.t.replace("They are", m.nm.split(" ")[0] + " is") : x.t === stgUp(rel) ? `${m.nm.split(" ")[0]} is ${rel} toward you` : x.t;
  const mine = my || exec ? [] : G.bills.filter(b => b.sp && b.sp.id == 0 && !b.req && b.ch === ch), b = mine.find(y => y.id == G.foc) || mine[0], free = (m.rel || 0) >= 30, away = b ? null : G.bills.find(y => y.sp && y.sp.id == 0 && !y.req && y.org === ch && y.ch !== ch);
  // the same call the Office offers (wrReach): only when it would be taken
  const last = ((G.me.al || {}).rc || {})[m.id], hour = G.off >= 0 && G.cap > 0 && !(last != null && G.n.q - last < 4) && !(m.rv && (m.rel || 0) < -30);
  // the newest thing this colleague did or saw is the headline; without one, what you share or dispute
  const did = x.q && !said && x.q.length < 110 ? x.q : "";
  return stgH({ k: "people", scene: "people-hall", lab: "One person to know", poster: stgPosterH(m, [stgPn(stgPc(m)) + (jobSay(m) ? " · " + jobSay(m) : ""), FNAME(m.fac)]),
    kick: esc(x.k), h: esc(did || claim), say: did ? (t => t ? `<p class="bst-lead">${esc(t)}.</p>` : "")((/ (agree|differ) on .+?(?=\. )/.exec(chShared(m, 0) + " ") || [""])[0].replace(/^ /, "You ")) : say,
    facts: [["In the chamber", esc(role)], ["Where you stand", `<span class="bst-bar" role="img" aria-label="${esc(trustLabel(m.rel || 0))}"><i style="left:${where}%"></i></span><em class="bst-barl"><i>Wary</i><i>Friendly</i></em>${n ? esc(stgUp(rel)) + ", after " + (n === 1 ? "one dealing" : n + " dealings") : "No dealings yet"}`], ["Wants", esc(stgUp(goal))]],
    ask: "What do you do?",
    acts: [b || !hour ? null : { main: 1, t: `Spend an hour with ${first}`, n: "Uses a schedule slot. They will remember that you made time for them.", on: `wrReach(${m.id})` },
      b ? { main: 1, t: `Talk about “${proTitle(b.t)}”`, n: free ? `${first} takes your call. No schedule slot.` : "Uses a schedule slot. Their view of the bill can change.", on: `talk(${m.id},${b.id});proMeet(${m.id})` }
      : !my && !exec && chOf(G.me) === ch ? { main: !hour, t: `Write a bill ${first} could back`, n: away ? `“${proTitle(away.t)}” has moved on to the ${CHN[away.ch] || "other chamber"}. Here you need a new one.` : "Nothing of yours is before this chamber. A bill gives you something to ask for.", on: "tab='Draft';render()" } : null,
    { main: !hour && (my || exec || chOf(G.me) !== ch), t: `Read ${first}’s file`, n: "Votes, committees, allies and what they remember of you.", on: `S80open(${m.id})` }] });
}

// The private meeting: what the other person says takes whatever room the answers leave above the bottom bar, no more and no less.
// Fixed limits in the styles cut a long reply while space stood empty, and pushed the last answers under the bar in others.
function stgMeetFit() {
  const t = typeof document !== "undefined" && document.querySelector && document.querySelector(".meeting-room .meeting-transcript"), R = t && t.closest(".meeting-room"); if (!t || !R.getBoundingClientRect || !t.offsetHeight) return;
  const D = R.querySelector(".meeting-dialogue"), a = document.querySelector("header.top"), b = document.querySelector("#bar"), w = innerWidth + "x" + innerHeight; if (!D || !a || !b) return;
  if (t.dataset.fit !== w) { t.dataset.fit = w; for (const k of ["max-height", "min-height"]) t.style.removeProperty(k); R.classList.remove("mt-tight"); D.style.setProperty("max-height", "none", "important"); }
  const room = b.getBoundingClientRect().top - a.getBoundingClientRect().bottom - 16, end = () => { const y = R.getBoundingClientRect().top; return Math.max(...[...R.querySelectorAll("button,.meeting-response>*")].filter(e => e.offsetHeight).map(e => e.getBoundingClientRect().bottom)) - y; };
  const go = () => { const has = t.offsetHeight, need = t.scrollHeight + (has - t.clientHeight), h = Math.floor(Math.max(72, Math.min(need, has + room - end()))); if (Math.abs(h - has) > 1) for (const k of ["min-height", "max-height"]) t.style.setProperty(k, h + "px", "important"); return t.scrollHeight - t.clientHeight; };
  if (go() > 1 && !R.classList.contains("mt-tight")) { R.classList.add("mt-tight"); go(); }
  // At the top of the page the room starts a little lower than after the page has gone to it: go those few dots further, only while the meeting opens.
  const n = +(t.dataset.n || 0), over = R.getBoundingClientRect().top + end() - b.getBoundingClientRect().top + 6, m = typeof appMain === "function" && appMain(); if (n < 3) { t.dataset.n = n + 1; if (m && over > 0 && over <= 26) m.scrollTop += over; }
}
