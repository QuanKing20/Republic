// The place a page stands in, drawn across the whole window instead of a strip in the corner (pictures: tools/scenes/wide.js, styles: back.css).
// Only looks: it reads the page that was drawn, creates nobody, draws no random number and saves nothing.
const BK_WIDE = k => `url("assets/scenes/wide-${k}.webp")`;
const bkRoom = () => { const o = officeSceneOff(G.off); return o === 2 ? "president" : o === 1 ? "governor" : o < 0 ? "home" : "legislator"; };
function bkOffice(m) {
  const head = m.querySelector(".dk-hero"), body = m.querySelector(".dk-triage"); if (!head || !body) return;
  const b = document.createElement("div"); b.className = "bk bk-desk"; b.setAttribute("aria-hidden", "true"); b.dataset.room = bkRoom();
  b.innerHTML = `<i class="bk-wall" style='background-image:${BK_WIDE(bkRoom())}'></i><i class="bk-top" style='background-image:${BK_WIDE("desk")}'></i>`;
  m.prepend(b); m.classList.add("bk-on");
  // a vote or a signature is the act on this desk: green for yes, oxblood for no, as on the count above it
  for (const x of m.querySelectorAll(".dk-read .chx>button")) { const t = x.textContent.trim(); if (/^(Vote Yea|Sign\b)/.test(t)) x.parentElement.classList.add("bk-yes"); else if (/^(Vote Nay|Veto\b)/.test(t)) x.parentElement.classList.add("bk-no"); }
  // voting present or by instinct is the lesser answer, and what the advisers say lies on the desk as their own notes (back.css, where the window has room)
  for (const x of m.querySelectorAll(".dk-read .chx>button")) if (/^(Vote Present|Follow your instincts)/.test(x.textContent.trim())) x.parentElement.classList.add("bk-alt");
  const say = [...m.querySelectorAll(".dk-read .desk-context>.say")]; if (say.length) { const w = document.createElement("div"); w.className = "bk-says"; say[0].before(w); w.append(...say); for (const p of say) { const c = p.textContent.indexOf(": “"); if (c > 0 && p.childNodes.length === 1 && c < 70) { const t = p.textContent, h = document.createElement("b"); h.textContent = t.slice(0, c + 1); p.textContent = t.slice(c + 1); p.prepend(h); } } }
  if (m.querySelectorAll(".dk-read .opts>.chx").length > 4) m.querySelector(".dk-read .opts").classList.add("bk-many");
  const put = () => { if (b.isConnected) bkEdge(m, b, Math.round(body.getBoundingClientRect().top - m.getBoundingClientRect().top + 6)); };
  BK_PUT.push(put); if (typeof ResizeObserver !== "undefined") new ResizeObserver(put).observe(head);
}
// Stories: the place the open story happens in fills the page behind the question.
const BK_STORY = [[/^(con|hou|bur)$/, "street"], [/^(site|clo|ind|plant)$/, "plant"], [/^inf$/, "river"], [/^(crt|frc|fed)$/, "court"], [/^(pcl|sec|pnf)$/, "sea"], [/^(grid|rate)$/, "power"], [/^(sig|out|spe|gr.|crw|prj|pro)$/, "hall"]];
const bkScene = k => (BK_STORY.find(x => x[0].test(k)) || [0, "corridor"])[1];
const BK_CAUSE = [[/hous|rent|home/i, "advocate"], [/job|wage|work|unemploy/i, "factory"], [/crime|safe|police/i, "night"], [/generalist|no issue/i, "road"], [/school|educat/i, "teacher"], [/health|hospital/i, "nurse"], [/tax|budget|spend|debt/i, "cpa"], [/energy|power|climate|clean/i, "levee"], [/road|bridge|infra/i, "bridge"], [/poverty|welfare|famil/i, "porch"], [/farm|small bus/i, "owner"]];
function bkStory(m) {
  const pane = m.querySelector(".sty-pane"), card = pane && pane.querySelector("[data-sk]"); if (!card || !pane.getClientRects().length) return;
  const b = document.createElement("div"); b.className = "bk bk-stage"; b.setAttribute("aria-hidden", "true"); b.innerHTML = `<i class="bk-pic" style='background-image:${BK_WIDE(bkScene(card.dataset.sk))}'></i>`;
  m.prepend(b); m.classList.add("bk-on");
  const put = () => { if (b.isConnected) bkEdge(m, b, Math.round(pane.getBoundingClientRect().bottom - m.getBoundingClientRect().top + 8)); };
  BK_PUT.push(put); if (typeof ResizeObserver !== "undefined") new ResizeObserver(put).observe(pane);
  // a signature issue: every cause has its own drawing
  if (card.dataset.sk === "sig") for (const o of card.querySelectorAll(".opts>.chx,.opts>button")) { const t = o.matches("button") ? o : o.querySelector("button"), k = t && BK_CAUSE.find(x => x[0].test(t.textContent)); if (!k || o.querySelector(".bk-print")) continue; const i = document.createElement("i"); i.className = "bk-print"; i.setAttribute("aria-hidden", "true"); i.style.cssText = paVars(G.me && G.me.p); i.innerHTML = paArt(k[1]); o.prepend(i); o.classList.add("bk-has"); }
}
// Every other page that stands in a drawn place: k is the picture, to is the part of the page the picture reaches down to.
// Pages are measured once, after everything on them is in place (BK_PUT, emptied by bkGo): measuring in between made the browser work the whole page out again each time.
const BK_PUT = [], BK_EDGE = {};
// How far down the picture reaches. The last figure of the same page is used at once, because a change of it has the page laid out a second time.
const bkEdge = (m, b, v) => { BK_EDGE[m.dataset.screen] = v; if (b.style.getPropertyValue("--edge") !== v + "px") b.style.setProperty("--edge", v + "px"); };
// Something above it can also go away later (a note, the strip with an answer): then the page gets shorter, so the page is watched too.
let BK_SEE = null;
const bkTop = (m, b, el, pad) => { const put = () => { if (b.isConnected) bkEdge(m, b, Math.round(el.getBoundingClientRect().bottom - m.getBoundingClientRect().top + pad)); }; BK_PUT.push(put); if (BK_SEE) BK_SEE.disconnect(); BK_SEE = typeof ResizeObserver !== "undefined" ? new ResizeObserver(put) : null; if (BK_SEE) { BK_SEE.observe(el); BK_SEE.observe(m); } };
function bkPlace(m, k, el, pad = 0, desk) {
  const b = document.createElement("div"); b.className = "bk " + (desk ? "bk-desk" : "bk-stage"); b.setAttribute("aria-hidden", "true"); b.dataset.room = k;
  b.innerHTML = desk ? `<i class="bk-wall" style='background-image:${BK_WIDE(k)}'></i><i class="bk-top" style='background-image:${BK_WIDE("desk")}'></i>` : `<i class="bk-pic" style='background-image:${BK_WIDE(k)}'></i>`;
  m.prepend(b); m.classList.add("bk-on"); if (el) bkTop(m, b, el, pad);
}
// Energy: each source in the bar is drawn as what it is, at dusk, as wide as its share. The line on the ground keeps the color of the key.
const bkSrc = (k, c) => {
  const R = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`, P = (d, f) => `<path d="${d}" fill="${f}"/>`, L = (d, f, w) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}"/>`, A = "#33475f", B = "#1f2f45", H = "#ffd98a", U = "#efd9b0";
  const win = (x, y, n) => Array.from({ length: n }, (_, i) => R(x + i * 15, y, 8, 9, i % 3 === 1 ? "#4d627a" : H)).join("");
  const tr = (x, s) => P(`M${x - 2 * s} 152v-${18 * s}h${4 * s}v${18 * s}z`, "#2b2018") + P(`M${x - 13 * s} ${152 - 14 * s}L${x} ${152 - 52 * s}l${13 * s} ${38 * s}z`, "#2c5142") + P(`M${x} ${152 - 52 * s}l${13 * s} ${38 * s}h-${13 * s}z`, "#1f3c34");
  const hs = (x, h, c, d, r) => R(x, 152 - h, 46, h, c) + R(x + 26, 152 - h, 20, h, d) + P(`M${x - 5} ${152 - h}l28-20 28 20z`, r) + R(x + 8, 160 - h, 10, 12, H) + R(x + 30, 160 - h, 9, 12, "#4d627a") + R(x + 9, 134, 11, 18, B);
  const D = {
    coal: [330, R(66, 62, 96, 90, A) + R(116, 62, 46, 90, B) + win(74, 76, 3) + win(74, 98, 3) + P("M176 152l7-136h22l7 136z", "#8f5a45") + P("M194 16h11l7 136h-18z", "#63382c") + R(181, 28, 26, 9, U) + P("M186 14q-12-8 6-10 20 6 40-4 22 2 36-3-6 16-36 15-28 11-46 2z", "#d8a58c") + L("M70 74L250 146", "#4d627a", 8) + P("M216 152l44-34 30 12 32 22z", "#0f1826") + P("M260 118l30 12 32 22h-40z", "#1a2536") + R(20, 118, 46, 34, B)],
    gas: [900, R(24, 92, 138, 60, A) + P("M24 92l20-16h138l-20 16z", "#5b7690") + R(104, 92, 58, 60, B) + win(34, 110, 4) + [0, 1, 2].map(i => R(50 + i * 38, 30, 16, 56, "#c9b795") + R(58 + i * 38, 30, 8, 56, "#94805f") + R(48 + i * 38, 40, 20, 5, "#a3473a")).join("") + P("M50 28q-4-14 10-16 22-4 40-10-2 16-22 18-12 4-28 8z", "#e3b596") + L("M162 132h34v-12h24", "#c9b795", 7) + `<circle cx="244" cy="118" r="27" fill="#8fa9b8"/>` + P("M244 91a27 27 0 0 1 0 54z", "#5f7d92") + R(222, 138, 5, 14, B) + R(262, 138, 5, 14, B) + L("M226 108q18-10 36 0", U, 3) + tr(318, 1) + tr(338, .75) + hs(352, 48, "#8f5a45", "#63382c", "#33405a") + hs(410, 60, "#c9b795", "#94805f", "#7c2f28") + tr(472, .8) + hs(486, 44, "#5b7f88", "#436069", "#33405a") + L("M556 152L564 60l8 92M546 78h36M550 94h28M559 110l12 20M571 110l-14 20", "#141c2e", 3) + tr(600, 1.1) + tr(622, .8) + R(642, 100, 104, 52, A) + R(706, 100, 40, 52, B) + win(652, 116, 3) + P("M746 82h60v70h-60z", "#4d627a") + P("M778 82h28v70h-28z", "#33475f") + R(768, 14, 17, 68, "#c9b795") + R(777, 14, 8, 68, "#94805f") + R(766, 22, 21, 6, "#a3473a") + P("M768 14q-4-9 10-10 18-1 38-3-4 10-22 11-12 1-22 4z", "#e3b596") + L("M806 126h26", "#c9b795", 7) + R(830, 108, 26, 44, "#8fa9b8") + R(843, 108, 13, 44, "#5f7d92") + R(862, 108, 26, 44, "#8fa9b8") + R(875, 108, 13, 44, "#5f7d92") + R(828, 104, 62, 6, U)],
    nuc: [170, `<g transform="translate(-4 45.6) scale(.7)">` + P("M20 152Q52 96 40 44h66Q94 96 126 152z", "#b9b0a6") + P("M73 44h33Q94 96 126 152H73z", "#857f83") + P("M38 50h70v6H38z", U) + P("M46 40q-14-18 10-24 10-16 34-8 30-8 44 6 24 4 14 16-20 2-44 2z", "#e9bd9c") + R(140, 92, 50, 60, A) + P("M140 92a25 25 0 0 1 50 0z", "#5b7690") + P("M165 67a25 25 0 0 1 25 25v60h-25z", B) + R(192, 120, 34, 32, B) + win(197, 128, 2) + "</g>" + tr(163, .5)],
    win: [76, L("M38 152V58", U, 4) + P("M38 58L34 12l8 0zM38 58l40 22-5 7zM38 58L-2 80l5 7z", U) + `<circle cx="38" cy="58" r="5" fill="#c99a47"/>`],
    sol: [88, [0, 1].map(i => P(`M${6 + i * 42} 148l12-44h34l-12 44z`, "#2b6392") + L(`M${12 + i * 42} 126h34M${20 + i * 42} 148l12-44`, "#9fc6dd", 2) + P(`M${6 + i * 42} 148l12-44h6l-12 44z`, "#5b93bd")).join("")],
    hyd: [180, R(0, 70, 180, 20, "#4c86a8") + P("M0 84h180v68H0z", "#a59c90") + P("M90 84h90v68H90z", "#7d756d") + [20, 70, 120].map(x => R(x, 96, 24, 56, "#cfe3e6") + R(x + 12, 96, 12, 56, "#8db8c8")).join("")]
  }[k]; if (!D) return "";
  const w = D[0]; return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="200" viewBox="0 0 ${w} 200"><g>${D[1]}</g>${R(0, 152, w, 48, "#16202e")}${R(0, 152, w, 6, c)}</svg>`)}")`;
};
function bkEnergy(m) {
  const st = m.querySelector(".ch76-stack"), pipe = m.querySelector(".cpe-pipe"); bkPlace(m, "power", st || m.querySelector(".economic-report .subnav"), st ? -40 : 260);
  for (const g of m.querySelectorAll(".ch76-seg")) { const pic = bkSrc(g.dataset.src, g.style.backgroundColor); if (!pic || !g.querySelector("b")) { g.classList.add("bk-drawn"); g.style.setProperty("--line", g.style.backgroundColor); continue; } const i = document.createElement("i"); i.className = "bk-src"; i.setAttribute("aria-hidden", "true"); i.style.backgroundImage = pic; g.prepend(i); g.classList.add("bk-drawn"); }
  // the land behind the plants, and where the small sources end the line, a few of them far off
  const bar = m.querySelector(".ch76-sbar"); if (bar && !bar.querySelector(".bk-far")) { const h = document.createElement("i"); h.className = "bk-far"; h.setAttribute("aria-hidden", "true"); const mill = (x, y, k, a) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-1.500 46L-.8 0h1.600l.7 46z" fill="#e8dcc8"/><g transform="rotate(${a})" fill="#e8dcc8"><path d="M0 0l-2-24q2-5 3 0z"/><path d="M0 0l-2-24q2-5 3 0z" transform="rotate(120)"/><path d="M0 0l-2-24q2-5 3 0z" transform="rotate(240)"/></g></g>`, n = k => [...m.querySelectorAll(".ch76-seg")].some(g => g.dataset.src === k); h.innerHTML = `<svg viewBox="0 0 1410 152" preserveAspectRatio="none"><path fill="#7a5a70" opacity=".7" d="M0 118Q130 74 300 102Q460 124 640 88Q820 60 980 104Q1120 128 1230 96Q1330 74 1410 100V152H0z"/><path fill="#4a4660" opacity=".75" d="M0 132Q220 100 420 128Q640 146 840 118Q1020 98 1160 130Q1300 142 1410 122V152H0z"/></svg>` + (n("win") ? `<svg class="bk-mills" viewBox="0 0 90 60">${mill(30, 30, .7, 12)}${mill(56, 22, .86, 74)}</svg>` : ""); bar.prepend(h); }
  // the slivers of the bar are too thin to read as pictures, so the key draws them
  const thin = [...m.querySelectorAll(".ch76-seg")].filter(g => !g.querySelector("b")), key = [...m.querySelectorAll(".ch76-legend li:not(.mid)")];
  { const seg = [...m.querySelectorAll(".ch76-seg")].filter(g => g.querySelector("b.mid")), li = [...m.querySelectorAll(".ch76-legend li.mid")]; if (seg.length === li.length) li.forEach((l, i) => { const pic = bkSrc(seg[i].dataset.src, seg[i].style.backgroundColor), d = l.querySelector("i"); if (pic && d) { d.style.backgroundImage = pic; d.classList.add("bk-keypic"); } }); }
  if (thin.length === key.length) key.forEach((l, i) => { const pic = bkSrc(thin[i].dataset.src, thin[i].style.backgroundColor), d = l.querySelector("i"); if (pic && d) { d.style.backgroundImage = pic; d.classList.add("bk-keypic"); } });
  if (pipe) { pipe.classList.add("bk-blue"); const d = document.createElement("i"); d.className = "bk-plan"; d.setAttribute("aria-hidden", "true"); d.innerHTML = `<svg viewBox="0 0 220 120"><path d="M8 104h204M20 104V58h84v46M20 58l14-12h84l-14 12M104 104V58l14-12v46zM38 46V14h11v32M62 46V14h11v32M86 46V14h11v32M36 22h15M60 22h15M84 22h15M30 70h12v10H30zM50 70h12v10H50zM70 70h12v10H70zM118 84h22v-10h12"/><circle cx="174" cy="74" r="22"/><path d="M160 91l-4 13M188 91l4 13M152 74h44" /><path class="bk-dim" d="M20 114h98M20 110v8M118 110v8M206 52v52M202 52h8M202 104h8"/></svg>`; pipe.append(d); }
}
// Justice: the hundred are counted the way a cell wall counts, in strokes of five, and the five figures lie in a case file.
function bkJustice(m) {
  bkPlace(m, "justice", m.querySelector(".economic-report .subnav"), 500);
  const wall = m.querySelector(".cpj-hundred svg"), hn1 = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
  if (wall) {
    const c = [...wall.querySelectorAll("path")].map(p => p.getAttribute("class")), g = 10, rows = Math.ceil(c.length / 5 / g);
    wall.setAttribute("viewBox", `0 0 480 ${rows * 74}`);
    wall.innerHTML = c.map((k, i) => { const f = i / 5 | 0, x = f % g * 48 + 5, y = (f / g | 0) * 74 + 6, j = i % 5, w = hn1(i) * 3 - 1.5, v = hn1(i + 500) * 4 - 2;
      return j < 4 ? `<path class="bk-tally ${k}" d="M${(x + 3 + j * 9 + w).toFixed(1)} ${(y + 2 + v).toFixed(1)}q${(w + 1).toFixed(1)} 28 ${(-w).toFixed(1)} ${(56 - v).toFixed(1)}"/>` : `<path class="bk-tally ${k}" d="M${x - 3} ${(y + 44 + v).toFixed(1)}q18-12 40-${(28 + w).toFixed(1)}"/>`; }).join("");
  }
  if (typeof jTpl === "function") for (const b of m.querySelectorAll(".cpj-do button")) {
    const i = /^jDraft\((\d+)\)$/.exec(b.getAttribute("onclick") || ""), t = i && jTpl(G.S[G.home])[+i[1]]; if (!t) continue;
    const $ = (/\$[\d,.]+ (?:million|billion)/.exec(t[2]) || [])[0], e = document.createElement("span"); e.className = "bk-does"; e.textContent = t[3].split(/(?<=\.) /)[0]; const cost = $ ? `Costs ${$} a year` : /^(Divert|End mand|Decrim)/.test(t[2]) ? "Needs no new money" : ""; if (cost) { const x = document.createElement("strong"); x.textContent = cost; e.append(x); } b.append(e); b.classList.add("bk-bill");
  }
  const lead = m.querySelector(".cpj-do>small"); if (lead && m.querySelector(".bk-bill") && !/open/.test(lead.textContent)) { const x = document.createElement("i"); x.className = "bk-opens"; x.textContent = ". Each opens on your drafting desk first."; lead.append(x); }
  const r = m.querySelector(".cpj-row"); if (!r) return; r.classList.add("bk-file");
  const pen = (c, d, v) => { const i = document.createElement("i"); i.className = "bk-pen " + c; i.setAttribute("aria-hidden", "true"); i.innerHTML = `<svg viewBox="${v}" preserveAspectRatio="none"><path d="${d}"/></svg>`; return i; };
  // three inked fingers, as on any arrest card
  // how the figure has moved since the career began, drawn with the same pen on squared paper
  const H = ((typeof G !== "undefined" && G.S[G.home] && G.S[G.home].jx || {}).h || []).map(x => x[5] * 100), rise = document.createElement("i"); rise.className = "bk-rise"; rise.setAttribute("aria-hidden", "true");
  // a scale of whole tens, so a small change is not drawn as a steep one
  const ink = H.length > 3 ? (() => { const lo = Math.floor(Math.min(...H) / 10) * 10, hi = Math.max(lo + 10, Math.ceil(Math.max(...H) / 10) * 10), P = H.map((v, i) => [(46 + i * 244 / (H.length - 1)).toFixed(1), (78 - (v - lo) / (hi - lo) * 62).toFixed(1)]), z = P[P.length - 1];
    return `<svg viewBox="0 0 300 108"><path class="bk-grid" d="M40 16H300M40 47H300M40 78H300"/><text x="32" y="21" text-anchor="end">${hi}%</text><text x="32" y="82" text-anchor="end">${lo}%</text>${hi - lo === 10 ? `<text x="32" y="51" text-anchor="end">${lo + 5}%</text>` : ""}<path d="M${P.map(q => q.join(" ")).join("L")}"/><circle cx="${P[0][0]}" cy="${P[0][1]}" r="4"/><circle class="bk-now" cx="${z[0]}" cy="${z[1]}" r="6"/><text x="40" y="102">${qlab(Math.max(0, G.n.q - H.length))}</text><text x="300" y="102" text-anchor="end">now</text></svg>`; })() : "";
  rise.innerHTML = ink;
  // what the headline and the hundred people already say stays small in the file
  // fifty bunks, each one in fifty of the state's prison beds, slept in or free
  { const J = typeof G !== "undefined" && G && G.S && G.S[G.home] && G.S[G.home].jx, cell = r.querySelectorAll(".cpj-s")[3]; if (J && J.oc > 0 && cell) { const full = Math.min(50, Math.round(J.oc * 50)), d = document.createElement("i"); d.className = "bk-beds"; d.setAttribute("aria-hidden", "true"); d.innerHTML = `<svg viewBox="0 0 400 150">${Array.from({ length: 50 }, (_, i) => { const on = i < full, x = i % 10 * 40 + 2, y = (i / 10 | 0) * 30 + 2; return `<path d="M${x} ${y}v22M${x + 34} ${y + 8}v14M${x} ${y + 17}h34" fill="none" stroke="${on ? "#5b4a33" : "#b9a985"}" stroke-width="2.5"/>` + (on ? `<path d="M${x + 11} ${y + 15}q2-8 10-8h11v8z" fill="#8a4b00"/><circle cx="${x + 6.5}" cy="${y + 10}" r="4" fill="#8a4b00"/>` : ""); }).join("")}</svg>`; cell.append(d); } }
  const told = (m.querySelector(".cpj-hundred p b") || {}).textContent; for (const c of r.querySelectorAll(".cpj-s")) if (told && parseInt(c.querySelector("b").textContent, 10) === +told && /bad|warn/.test(c.className)) { c.classList.add("bk-told"); if (rise.firstChild) { c.append(rise); c.classList.add("bk-trend"); const e = c.querySelector("em"), w = /^(Up|Down) from (\d+)% in (\d+)/.exec(e.textContent), n = w && Math.abs(told - w[2]); if (n) e.textContent = `${w[1]} ${n} point${n === 1 ? "" : "s"} since ${w[3]}`; } c.querySelector("b").append(pen("bk-ring", "M68 1C34-4 5 8 3 32 2 57 36 66 72 62 109 57 125 42 121 24 115 3 74-5 34 3", "0 0 124 66")); }
  // property crime is a figure of its own, so it gets a line of its own where the file is large enough
  const off = r.querySelector(".cpj-s em"), px = off && /^(.*?)\. Property crime: ([\d,]+)$/.exec(off.textContent);
  const p0 = G.S[G.home].jx && G.S[G.home].jx.P0, pn = px && +px[2].replace(/,/g, ""), pd = p0 && pn ? Math.round((pn / p0 - 1) * 100) : null, pxSay = pd == null || G.n.q < 2 ? "" : Math.abs(pd) <= 2 ? "About the same as in " + qlab(0) : (pd > 0 ? "Up " : "Down ") + Math.abs(pd) + "% since " + qlab(0);
  if (px) { off.innerHTML = `${esc(px[1])}<i class="bk-px">. Property crime: ${esc(px[2])}</i>`; const e = document.createElement("li"); e.className = "bk-prop"; e.setAttribute("aria-hidden", "true"); e.innerHTML = `<small>Property crime</small><b>${esc(px[2])}</b><span>per 100,000 residents</span><em>${esc(pxSay)}</em>`; r.append(e); r.querySelector(".cpj-s small").insertAdjacentHTML("beforeend", '<i class="bk-vi" aria-hidden="true">Violent crime</i>'); }
  const un = r.querySelector(".cpj-s>span"); if (un && /^violent, /.test(un.textContent)) un.innerHTML = '<i class="bk-viol" style="font-style:normal">violent, </i>per 100,000 residents';
  // the stamp says how many beds are missing, which the percentage does not
  for (const c of r.querySelectorAll(".cpj-s")) { const e = c.querySelector("em"), n = /^([\d,]+) of ([\d,]+) beds$/.exec(c.querySelector("span").textContent); if (n && /^Over capacity$/.test(e.textContent)) { const k = +n[1].replace(/,/g, "") - +n[2].replace(/,/g, ""); if (k > 0) e.textContent = `${k.toLocaleString("en-US")} ${k === 1 ? "bed" : "beds"} short`; } }
  // the folder, and in it the sheet of ordinary figures with the sheet of trouble clipped over it: each sheet takes the columns of the figures it holds
  const sheet = (c, d) => { const e = document.createElement("li"); e.className = "bk-folder " + c; e.setAttribute("aria-hidden", "true"); e.innerHTML = d; r.append(e); }, svg = d => `<svg viewBox="0 0 1000 200" preserveAspectRatio="none">${d}</svg>`;
  sheet("bk-back", svg('<path fill="#9a743a" d="M1 3L998 0l2 196L3 200z"/><path fill="#c69f5d" d="M0 6L996 2l3 192L2 197z"/><path fill="#d8b87c" d="M0 6L996 2v2L0 8.500z"/><path fill="#b48c4a" d="M0 6L9 6 7 60 10 120 6 197 2 197zM700 190l260 0 20-8 19-2v14L2 197v-6l300 2z" opacity=".7"/><path fill="#d9ba80" d="M966 2.500l30-.5 2 36z"/><path fill="#ad8646" d="M958 2.500l8 0 32 36v9z" opacity=".55"/><defs><radialGradient id="bkDoor" cx=".61" cy="0" r=".3" gradientTransform="matrix(1 0 0 .9 0 0)"><stop offset="0" stop-color="#ffe9ae" stop-opacity="1"/><stop offset="1" stop-color="#ffe9ae" stop-opacity="0"/></radialGradient></defs><path fill="url(#bkDoor)" d="M0 6L996 2v40H0z"/>'));
  sheet("bk-under", svg('<path fill="#00000030" d="M6 14L1000 4v188L4 198z"/><path fill="#ece0c5" d="M2 8L1000 0v186L0 192z"/>'));
  sheet("bk-over", svg('<path fill="#00000030" d="M8 16L996 20l-4 178L0 200z"/><path fill="#dfd0ae" d="M10 6L992 14l-5 180L4 188z"/><path fill="#00000038" d="M4 14L1000 6v184L8 200z"/><path fill="#fbf4e2" d="M0 6L996 0l4 186L4 194z"/>') + '<svg class="bk-clip" viewBox="0 0 30 74"><path d="M9 20v36a6 6 0 0 0 12 0V14a8.500 8.500 0 0 0-17 0v44" fill="none" stroke="#0003" stroke-width="3" transform="translate(2 2)"/><path d="M9 20v36a6 6 0 0 0 12 0V14a8.500 8.500 0 0 0-17 0v44" fill="none" stroke="#6f7f88" stroke-width="2.600"/><path d="M4.500 13a8.300 8.300 0 0 1 8-7.500" fill="none" stroke="#dfe7ea" stroke-width="1.200"/></svg>');
}
// The President's race: the country itself, each state in the color of whoever leads it, close ones outlined and numbered, and the count laid along the 270 line.
function bkRace(m) {
  const box = m.querySelector(".pc-ev"), d = typeof rkData === "function" && rkData(), g = d && d.gp;
  bkPlace(m, "race", box, 14);
  for (const v of m.querySelectorAll(".camp-plan .cp-art svg")) v.setAttribute("preserveAspectRatio", "xMidYMid slice");
  for (const c of m.querySelectorAll(".camp-plan")) if (/Raise money/.test(c.textContent)) { const v = c.querySelector(".cp-art svg"); if (v) v.setAttribute("viewBox", "112 0 110 150"); }
  if (!g || !g.states || !box) return;
  // the party in words, not by color alone
  const pn = p => p === "D" ? "Democrat" : p === "R" ? "Republican" : "Independent", them = d.riv && d.riv[0] && (d.riv[0].m || d.riv[0]) || d.opp;
  [[".pc-person:not(.pc-away)", G.me], [".pc-away", them]].forEach(([q, who]) => { const t = box.querySelector(q + " small"); if (t && who && who.p && !/Democrat|Republican|Independent/.test(t.textContent)) t.append(" · " + pn(who.p)); });
  const arc = m.querySelector(".pc-arc"); if (arc) { const k = document.createElement("div"); k.className = "bk-key"; k.innerHTML = [["safe", "Safe"], ["lean", "Leaning"], ["near", "Close, with its electoral votes"]].map(([c, t]) => `<span class="bk-k-${c}"><i></i><i></i>${t}</span>`).join(""); arc.append(k); }
  const say = m.querySelector(".career-brief-head p"); if (say && g.nat) { const u = document.createElement("span"); u.className = "bk-unit"; u.textContent = ` ${G.cap > 1 ? `You have ${G.cap} slots: mix plans. ` : ""}One point lifts ${g.nat.toFixed(1)}% nationally to ${(g.nat + 1).toFixed(1)}%.`; say.append(u); }
  const near = new Set((g.close || []).map(x => x[0])), R = g.states, at = 975 * g.ev / g.total, goal = 975 * g.majority / g.total;
  const one = id => { const r = R[id]; return r ? `<path d="${MAPD[id].d}" class="${r.win ? "bk-us" : "bk-them"}${near.has(id) ? " bk-near" : Math.abs(r.mg) < 12 ? "" : " bk-safe"}"><title>${esc(sn(id))}: ${r.win ? "you lead" : "you trail"}, ${r.ev} electoral votes</title></path>` : ""; };
  const ids = Object.keys(MAPD).sort((a, b) => near.has(a) - near.has(b));
  const old = box.querySelector(".pc-arc>svg"); if (!old) return;
  old.outerHTML = `<svg class="bk-us-map" viewBox="-4 2 1010 682" role="img" aria-label="Electoral map: you lead in states worth ${g.ev} of ${g.total} electoral votes; ${g.majority} win. Closest: ${[...near].map(i => esc(sn(i))).join(", ")}."><defs><linearGradient id="bkLit"><stop offset="0" stop-color="#9fdcff" stop-opacity=".34"/><stop offset=".42" stop-color="#9fdcff" stop-opacity="0"/><stop offset=".6" stop-color="#1a0503" stop-opacity="0"/><stop offset="1" stop-color="#1a0503" stop-opacity=".3"/></linearGradient><g id="bkLand">${ids.map(i => `<path d="${MAPD[i].d}"/>`).join("")}</g></defs><use href="#bkLand" class="bk-drop" transform="translate(10 24)"/>${[12, 9, 6, 3].map(y => `<use href="#bkLand" class="bk-side" transform="translate(0 ${y})"/>`).join("")}${ids.map(one).join("")}<use href="#bkLand" class="bk-lit"/>${MAPD.NH && near.has("NH") ? `<path class="bk-lead" d="M${MAPD.NH.c[0] + 6} ${MAPD.NH.c[1]}L${MAPD.NH.c[0] + 62} ${MAPD.NH.c[1] + 26}"/>` : ""}${[...near].filter(i => MAPD[i]).map(i => `<text${i === "NH" ? ' class="bk-off"' : ""} x="${MAPD[i].c[0] + (i === "NH" ? 76 : 0)}" y="${MAPD[i].c[1] + (i === "NH" ? 40 : 10)}">${R[i] ? R[i].ev : ""}</text>`).join("")}<path class="bk-them" d="M0 640H975V668H0z"/><path class="bk-us" d="M0 640H${at.toFixed(1)}V668H0z"/><path class="bk-goal" d="M${goal.toFixed(1)} 624V678"/><text class="bk-270" x="${goal.toFixed(1)}" y="615">${g.majority}</text></svg>`;
}
// Nation: a sheet from an atlas. Rings of shallow water round the coast, a compass, the folds of the paper; and the report beside it carries the shape of the state it is about.
// Mountains drawn by hand are never the same twice: some marks left out, the rest of uneven height, each with a shaded flank.
const bkPeaks = (d, names) => { let line = "", dark = ""; [...d.matchAll(/M(\d+) (\d+)l5-8/g)].forEach((m, i) => { const r = n => { const x = Math.sin((i + 1) * n) * 43758.5; return x - Math.floor(x); }; if (r(3.1) < .34) return; const k = .55 + r(7.7) * .95, w = 6 * k, h = 9.5 * k, x = +m[1] + r(5.3) * 9 - 4, y = +m[2] + r(9.1) * 7 - 3, q = (r(2.3) - .5) * 2.4; if (names.some(([a, b]) => Math.abs(a - x) < 22 && y > b - 16 && y - h < b + 5)) return; const f = n => n.toFixed(1); line += `M${f(x - w)} ${f(y)}l${f(w * .5)} ${f(-h * .55)} ${f(w * .18)} ${f(h * .06)} ${f(w * .32 + q)} ${f(-h * .51)} ${f(w * .4 - q)} ${f(h * .42)} ${f(w * .16)} ${f(-h * .04)} ${f(w * .5)} ${f(h * .62)}`; dark += `M${f(x + q)} ${f(y - h)}l${f(w * .4 - q)} ${f(h * .42)} ${f(w * .16)} ${f(-h * .04)} ${f(w * .5)} ${f(h * .62)}-${f(w * .7)} 0 ${f(-w * .5)} ${f(-h * .5)}z`; }); return `<path class="bk-mt-d" d="${dark}"/><path class="bk-mt" d="${line}"/>`; };
const BK_LAND = { box: {} };
function bkNation(m) {
  bkPlace(m, "atlas", m.querySelector("header.scene"), 24, 1);
  const map = m.querySelector("svg.atlas-map"), land = map && map.querySelector(".atlas-states"); if (!land) return;
  const ns = h => { const t = document.createElementNS("http://www.w3.org/2000/svg", "g"); t.setAttribute("aria-hidden", "true"); t.setAttribute("pointer-events", "none"); t.innerHTML = h; return t; };
  // The coast, rivers and ranges never change, so each is made into one picture the first time: as live shapes they were laid out again on every draw.
  if (!BK_LAND.sea) {
    const all = Object.keys(MAPD).map(i => `<path d="${MAPD[i].d}"/>`).join(""), pic = h => URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-60 -60 1095 730" width="1095" height="730">${h}</svg>`], { type: "image/svg+xml" }));
    BK_LAND.sea = pic(`<defs><g id="c">${all}</g></defs>${[[34, "#b4cabf"], [27, "#c9d8cb"], [20, "#a9c2b8"], [13, "#c9d8cb"], [7, "#93b0a8"]].map(([w, c]) => `<use href="#c" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`).join("")}<g transform="translate(905 520)"><circle r="44" fill="none" stroke="#6d6242" stroke-width="1.500"/><circle r="38" fill="none" stroke="#6d6242" stroke-width=".8"/><path fill="#6d6242" d="M0-56L9-9 0 0zM0 56L-9 9 0 0zM56 0L9 9 0 0zM-56 0L-9-9 0 0z"/><path fill="#efe3c8" stroke="#6d6242" stroke-width=".8" d="M0-56L-9-9 0 0zM0 56L9 9 0 0zM56 0L9-9 0 0zM-56 0L-9 9 0 0z"/><path d="M-6-62v-13l12 13v-13" fill="none" stroke="#6d6242" stroke-width="2.400"/></g>`);
    BK_LAND.relief = pic(`<style>.bk-mt{fill:none;stroke:#3a2f1a;stroke-width:1;opacity:.55;stroke-linejoin:round}.bk-mt-d{fill:#3a2f1a;opacity:.2}</style><defs><clipPath id="k">${all}</clipPath></defs><g clip-path="url(#k)">${bkPeaks(ATLAS_RELIEF.m, [...map.querySelectorAll("text")].map(t => [+t.getAttribute("x"), +t.getAttribute("y")]))}<path d="${ATLAS_RELIEF.r}" fill="none" stroke="#35647a" stroke-width="1.500" opacity=".75" stroke-linejoin="round"/><path d="${ATLAS_RELIEF.l}" fill="#c4d3c6" stroke="#35647a" stroke-width=".8"/></g>`);
  }
  const lay = k => ns(`<image href="${BK_LAND[k]}" x="-60" y="-60" width="1095" height="730"/>`), sea = lay("sea"); sea.setAttribute("class", "bk-sea"); land.before(sea);
  // the lie of the land under the colors (atlasrelief.js: real rivers, lakes and ranges)
  const relief = lay("relief"), names = map.querySelector(".atlas-states text"); if (names && names.parentNode === land) land.insertBefore(relief, names); else land.after(relief);
  const fold = ns(`<rect x="323" width="30" height="610" fill="url(#bkFold)"/><rect x="633" width="30" height="610" fill="url(#bkFold)"/><defs><linearGradient id="bkFold"><stop offset="0" stop-color="#3b2c12" stop-opacity="0"/><stop offset=".47" stop-color="#3b2c12" stop-opacity=".15"/><stop offset=".53" stop-color="#fffdf2" stop-opacity=".2"/><stop offset="1" stop-color="#fffdf2" stop-opacity="0"/></linearGradient></defs>`);
  map.append(fold);
  const rep = m.querySelector(".cp-nation"), pick = m.querySelector("#c103-state"), st = MAPD[pick && pick.value] ? pick.value : G.home; if (!rep || !MAPD[st]) return;
  const e = document.createElement("i"); e.className = "bk-state"; e.setAttribute("aria-hidden", "true"); e.innerHTML = `<svg><path d="${MAPD[st].d}"/></svg>`; rep.prepend(e); rep.classList.add("bk-report");
  const clip = document.createElement("i"); clip.className = "bk-clamp"; clip.setAttribute("aria-hidden", "true"); clip.innerHTML = `<svg viewBox="0 0 170 62"><path fill="#4b575c" d="M12 30h146q8 0 8 8v14q0 8-8 8H12q-8 0-8-8V38q0-8 8-8z"/><path fill="#c9d0d0" d="M12 28h146q8 0 8 8v12q0 8-8 8H12q-8 0-8-8V36q0-8 8-8z"/><path fill="#eef1ef" d="M12 28h146q8 0 8 8H4q0-8 8-8z"/><path fill="#8d999c" d="M52 30q4-26 33-26t33 26z"/><path fill="#b4bfc0" d="M60 30q3-20 25-20t25 20z"/><path fill="#5d6a6f" d="M74 20a11 9 0 0 1 22 0z"/><circle cx="26" cy="42" r="4.500" fill="#7b878b"/><circle cx="144" cy="42" r="4.500" fill="#7b878b"/><path stroke="#7b878b" stroke-width="2" d="M44 42h82"/></svg>`; rep.append(clip);
  const b = BK_LAND.box[st] = BK_LAND.box[st] || e.querySelector("path").getBBox(); e.firstChild.setAttribute("viewBox", `${b.x - 2} ${b.y - 2} ${b.width + 4} ${b.height + 4}`);
}
// Drafting: with nothing analyzed yet, the help lies on the desk as a slip, a legal pad and a route slip.
function bkDraft(m) {
  const cols = m.querySelectorAll(".draft-analysis .step").length === 4 && m.querySelector(".draft-columns"); /* the pen lies between the sheets; an analysis fills that place */ if (cols) { const e = document.createElement("i"); e.className = "bk-deskpen"; e.setAttribute("aria-hidden", "true"); e.innerHTML = `<svg viewBox="0 0 60 190"><path fill="#0006" d="M16 16l20-6 20 120-9 46-14-43z"/><path fill="#1c3a5c" d="M10 12q0-9 10-11t13 6l14 84-21 4z"/><path fill="#3a6490" d="M10 12q0-9 7-10l15 92-6 1z"/><path fill="#c99a47" d="M25 90l22-4 1 7-22 4z"/><path fill="#14202e" d="M26 97l22-4 3 28-15 3z"/><path fill="#c99a47" d="M36 124l15-3 0 20-7 30-8-28z"/><path fill="#8a6528" d="M44 123l7-2 0 20-7 30z"/><path fill="#c99a47" d="M30 6l5-1 9 48-4 1z"/></svg>`; cols.append(e); }
  bkPlace(m, "draft", m.querySelector("header.scene"), 24, 1);
  const a = m.querySelector(".draft-analysis"); if (a && a.children.length === 3 && a.querySelectorAll(".step").length === 4) a.classList.add("bk-desk-help");
}
// A law for veterans: the folded flag in its case, and a medal.
if (typeof PA_ART !== "undefined") PA_ART.veteran = () => { const st = (x, y, r) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .4 : r; return (x + Math.cos(a) * q).toFixed(1) + " " + (y + Math.sin(a) * q).toFixed(1); }).join("L")}z" fill="var(--t4)"/>`, P = (d, t) => `<path d="${d}" fill="var(--t${t})"/>`;
  return P("M0 0h240v150H0z", 3) + P("M150 0h50L90 150H20z", 4).replace("/>", ' opacity=".35"/>') + P("M0 122h240v28H0z", 1) + P("M0 122h240v5H0z", 2) + P("M120 22L196 122H44z", 0) + P("M120 38L180 116H60z", 2) + P("M120 38L180 116H120z", 1) + st(120, 62, 8) + st(104, 84, 8) + st(136, 84, 8) + st(88, 106, 8) + st(120, 106, 8) + st(152, 106, 8) + P("M44 122h152v7H44z", 0); };
// Safety: a patrol car under a street lamp.
if (typeof PA_ART !== "undefined") PA_ART.patrol = () => { const P = (d, t) => `<path d="${d}" fill="var(--t${t})"/>`, C = (x, y, r, t) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--t${t})"/>`; return P("M0 0h240v150H0z", 1) + P("M172 24L232 122H112z", 2) + P("M0 54h34V40h30v82H0zM196 62h44v60h-44z", 0) + P("M10 64h9v11h-9zM10 86h9v11h-9zM44 54h9v11h-9zM44 76h9v11h-9zM208 74h9v11h-9zM222 96h9v11h-9z", 4) + P("M0 122h240v28H0z", 0) + P("M0 122h240v4H0z", 2) + P("M170 18h5v104h-5z", 0) + P("M158 24q14-16 29 0z", 4) + P("M84 54h15v8H84z", 4) + P("M99 54h15v8H99z", 2) + P("M28 104q0-14 16-17l20-3 14-18q4-4 10-4h26q8 0 13 6l13 16 22 5q12 3 12 15v14H28z", 3) + P("M72 84l11-13q2-2 6-2h7v16zM102 69h11q5 0 8 4l10 12h-29z", 0) + P("M28 100h146v8H28z", 1) + P("M96 90l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z", 4) + C(56, 120, 14, 0) + C(56, 120, 6, 3) + C(146, 120, 14, 0) + C(146, 120, 6, 3) + P("M166 92h9v7h-9z", 4); };
// Lighter rules: scissors through the tape round a stack of forms.
if (typeof PA_ART !== "undefined") PA_ART.tape = () => { const P = (d, t) => `<path d="${d}" fill="var(--t${t})"/>`, L = (d, t, w) => `<path d="${d}" fill="none" stroke="var(--t${t})" stroke-width="${w}"/>`; return P("M0 0h240v150H0z", 4) + P("M0 124h240v26H0z", 1) + P("M0 124h240v4H0z", 2) + P("M62 30h108v98H62z", 0) + P("M56 22h108v98H56z", 3) + P("M68 34h48v7H68z", 0) + L("M68 52h84M68 62h84M68 72h60", 2, 3) + P("M56 82h46l5 7-5 7H56zM118 82h46v14h-46l-6-7z", 1) + P("M138 22h14v60h-14zM138 96h14v24h-14z", 1) + P("M107 88L64 110l-2-5 40-22zM107 90L66 66l-3 4 38 26z", 0) + `<g transform="translate(-6 0)">` + L("M52 118a13 13 0 1 0 14-14", 0, 7) + L("M52 60a13 13 0 1 1 14 14", 0, 7) + "</g>" + P("M180 98h34v26h-34z", 2) + P("M190 74h14v24h-14z", 0) + P("M186 66q11-10 22 0v10h-22z", 0); };
// Sales tax: a shop till with its drawer open.
if (typeof PA_ART !== "undefined") PA_ART.till = () => { const P = (d, t) => `<path d="${d}" fill="var(--t${t})"/>`, k = (x, y, t) => P(`M${x} ${y}h13v9h-13z`, t); return P("M0 0h240v150H0z", 3) + P("M0 118h240v32H0z", 1) + P("M0 118h240v4H0z", 2) + P("M70 20h66v22H70z", 0) + P("M75 25h56v12H75z", 4) + P("M98 42h10v8H98z", 0) + P("M62 50h92l12 50H50z", 2) + P("M108 50h46l12 50h-58z", 1) + [0, 1, 2].map(r => [0, 1, 2, 3].map(c => k(72 - r * 3 + c * (19 + r), 57 + r * 13, c === 3 ? 4 : 3)).join("")).join("") + P("M44 100h128v20H44z", 0) + P("M36 120h144v12H36z", 2) + P("M42 112h132l6 8H36z", 4) + P("M52 113h22l1 6H50zM82 113h22v6H81zM112 113h22l1 6h-23zM142 113h22l3 6h-24z", 3) + P("M160 44q14-6 12-26 12 4 24-4v48q-14 8-30 2z", 4) + P("M172 30h16M172 38h16M172 46h12", 0) + P("M176 27h14v2h-14zM176 35h14v2h-14zM176 43h10v2h-10z", 0); };
// Executive: a speech names one cause, so each answer is a page of the speech with the cause in one large word and its own drawing.
const BK_TALK = { education: "teacher", healthcare: "nurse", health: "nurse", welfare: "porch", taxes: "cpa", housing: "advocate", jobs: "factory", crime: "night", "public safety": "night", infrastructure: "bridge", energy: "levee", environment: "levee" };
function bkExec(m) {
  const talk = /address|speech/i.test((m.querySelector(".xg-t.on") || m.querySelector(".xg-now h2") || {}).textContent || "");
  bkPlace(m, talk ? "address" : "corridor", m.querySelector(".xg-tl") || m.querySelector(".xhero"), talk ? 215 : 380);
  const g = talk && m.querySelector(".xg-now .chx-g"); if (!g) return;
  const cards = [...g.querySelectorAll(":scope>.chx")], said = cards.map(c => /^Make (.+?) the priority/.exec((c.querySelector("button") || {}).textContent || "")); if (!said.some(Boolean)) return;
  g.classList.add("bk-talk"); m.querySelector(".xg-now").classList.add("bk-speech");
  cards.forEach((c, i) => { const w = said[i] ? said[i][1] : "No promise", h = document.createElement("i"), k = BK_TALK[w.toLowerCase()] || (said[i] ? (BK_CAUSE.find(x => x[0].test(w)) || [0, "podium"])[1] : "road");
    h.className = "bk-word"; h.setAttribute("aria-hidden", "true"); h.style.cssText = paVars(G.me && G.me.p); h.innerHTML = `${paArt(k)}<b>${esc(w[0].toUpperCase() + w.slice(1))}</b>`; const v = h.querySelector("svg"); if (v) v.setAttribute("preserveAspectRatio", "xMidYMid slice"); c.prepend(h);
    // the large word names the cause, so the ticket under it only says what choosing costs; read aloud, the button keeps its full sentence
    const b = c.querySelector("button"), t = b && /^Make .+ the priority of the year \((\d+ slots?)\)(.*)$/.exec(b.textContent.trim()); if (t) { b.dataset.short = `Choose · ${t[1]}${t[2]}`; b.classList.add("bk-short"); } });
}
// Press: the front page carries a picture of what its first story is about, printed in newspaper ink.
function bkPress(m) {
  bkPlace(m, "press", m.querySelector("header.scene"), 92, 1);
  { const hd = m.querySelector(".mp-A #mp-headline"); if (hd) for (const x of m.querySelectorAll(".mp-A .mp-index>button")) { const t = x.querySelector("strong"); if (t && t.textContent.trim() === hd.textContent.trim()) x.classList.add("bk-open"); } } // the story on the front page is one small line in the list beside it
  const c = m.querySelector(".mp-A .mp-lead .pd-body"), h = m.querySelector("#mp-headline"), t = m.querySelector(".mp-lead .mp-tag"); if (!c || !h || c.querySelector(".bk-cut")) return;
  const k = /econom/i.test(t ? t.textContent : "") ? "factory" : stgArtOf(h.textContent, t ? t.textContent : ""), f = document.createElement("i"); f.className = "bk-cut"; f.setAttribute("aria-hidden", "true"); f.innerHTML = paArt(k) + (k === "factory" ? `<svg class="bk-shift" viewBox="0 0 240 150">${[[40, 152, 1.5, 1], [99, 153, 1.72, 0], [166, 152, 1.56, 2]].map(([x, y, k, n]) => `<g transform="translate(${x} ${y}) scale(${k})"><path fill="#1b1814" d="M-19 0q0-22 11-27l6-2h7l6 2q10 5 10 27z"/><path fill="#5f5949" d="M-19 0q0-22 11-27l4-1 4 12-5 16z"/><path fill="#d8ceb3" d="M-6-29l6 9 6-9-2-5h-8z"/><path fill="#8d8470" d="M-3.500-38h8v6l-3.500 5-4.500-5z"/><path fill="#d9cfb5" d="M-7.500-52q0-5 7.500-5t8 5l-.5 8q-1 5-4.500 7.500H-2q-4-2.500-5-7.500z"/><path fill="#a0967f" d="M2-57q6 0 6 5l-.5 8q-1 5-4.500 7.500H1q3-4 2.500-9-2-5-1.500-11.500z"/><path fill="#a0967f" d="M0-49l-1.800 5 2.300.6z"/><path fill="#1b1814" d="M-6-50.600q2-1.300 4.200-.3l-.2 1q-2-.7-4 .2zM2.400-50.900q2-1 4.200.3v.9q-2-.9-4-.2z"/><path fill="#1b1814" d="M-5.200-48.300q1.600-1.200 3.200 0-1.600 1-3.200 0zM3-48.300q1.600-1.200 3.200 0-1.600 1-3.200 0z"/><path fill="none" stroke="#4a4436" stroke-width=".8" stroke-linecap="round" d="${n ? "M-2.600-40.300q2.800 1.600 5.600-.2" : "M-2.600-40.400h5.400"}"/>${n === 2 ? '<path fill="#1b1814" d="M-8.400-47q-2.600-13 8.400-13.500 11.500 0 9 13.500l-1.600-5q-4-.5-6.400-3-3 3-7.400 3z"/><path fill="#1b1814" d="M-8.400-50q-3 9 0 15l3.400 2q-3-8-2-16zM8.800-50q2.600 9-.6 15l-3 2q3-8 2-16z"/>' : '<path fill="#1b1814" d="M-8-53h1.300v6zM8.400-53H7v6z"/><path fill="#efe6cf" d="M-8.600-53q-.4-10 8.800-10.300Q9.400-63 9-53z"/><path fill="#a99f88" d="M2-63.200q7.400 1 7 10.200H3.500q1-5-1.500-10.200z"/><path fill="#efe6cf" d="M-11-53.600q11-2.600 22 0l.3 1.700q-11.300-2-22.600 0z"/><path fill="#1b1814" opacity=".5" d="M-8-51.900q8-1.200 16.400 0l-.3 1q-8-1.100-15.900 0z"/>'}</g>`).join("")}</svg>` : ""); c.prepend(f); c.classList.add("bk-news");
}
// Elections before and during a race: the home district when two names stand side by side, the campaign office when the next step is the whole story.
function bkElect(m) {
  if (m.querySelector(".pc-ev")) return bkRace(m);
  const vs = m.querySelector(".el-vs"), nx = m.querySelector(".rk-next");
  if (vs) { bkPlace(m, "district", vs, 0); m.querySelector(":scope>.bk").classList.add("bk-vs");
    // one plan leads: the one that adds most to the vote this quarter
    const L = [...m.querySelectorAll(".camp-plan")].map(c => [c, parseFloat(((c.querySelector(".cp-fig") || {}).textContent || "").replace("\u2212", "-").replace(/^[^+\-\d$]*/, "")), /^\D*\+[\d.]+\s*point/.test((c.querySelector(".cp-fig") || {}).textContent || "")]).filter(x => x[2] && x[1] > 0).sort((a, b) => b[1] - a[1]);
    if (L.length > 1 && L[0][1] > L[1][1]) { L[0][0].classList.add("bk-best"); L[0][0].parentElement.classList.add("bk-led"); } return; }
  if (!nx) return bkPet(m);
  bkPlace(m, "campaign", nx, 40);
  const figs = m.querySelector(".el-hero .elh-figs"), to = nx.querySelector(".rk-next-go");
  if (figs && figs.children.length && to) { const c = figs.cloneNode(true); c.classList.add("bk-figs"); to.after(c); m.querySelector(".el-hero").classList.add("bk-off"); }
}
// Before any office: the kitchen table at home, and the petition as the sheet that is carried from door to door, one line to a signature.
function bkHome(m) { bkPlace(m, "home", m.querySelector(".office-head"), 14, 1); m.classList.add("bk-homely"); }
function bkPet(m) {
  const hero = m.querySelector(".el-hero"); if (!hero) return;
  bkPlace(m, "district", hero, 30); m.querySelector(":scope>.bk").classList.add("bk-vs", "bk-pets");
  const pet = m.querySelector("#petition.fd"), bar = pet && pet.querySelector(".fd-track"); if (!bar) return;
  const have = +bar.getAttribute("aria-valuenow"), need = +bar.getAttribute("aria-valuemax"); if (!(need > 0 && need <= 100)) return;
  const per = 25, rows = Math.ceil(need / per), pen = i => `M${4 + i % 3} ${13 - i % 4}c${5 + i % 4}-${9 + i % 5} ${9 + i % 3}-${7 + i % 4} ${8 + i % 5} ${i % 3}s${6 + i % 6} ${3 + i % 3} ${11 + i % 4}-${4 + i % 5}q${4 + i % 5} ${7 + i % 3} ${14 + i % 7} ${1 + i % 3}t${8 + i % 9}-${i % 4}`;
  const e = document.createElement("i"); e.className = "bk-sigs"; e.setAttribute("aria-hidden", "true");
  e.innerHTML = `<svg viewBox="0 0 ${per * 68} ${rows * 32}">${Array.from({ length: need }, (_, i) => `<g transform="translate(${i % per * 68} ${Math.floor(i / per) * 32 + 8})"><path class="bk-rule" d="M0 20H60"/>${i < have ? `<path class="bk-ink" d="${pen(i * 7)}"/>` : ""}</g>`).join("")}</svg>`;
  bar.after(e);
}
// History: the record lies open on a table in the archive; a row of five zeros says nothing yet.
function bkPast(m) {
  bkPlace(m, "archive", m.querySelector(".economic-report .subnav"), 62, 1);
  const t = [...m.querySelectorAll(".vrtile-v")]; if (m.querySelector(".cp-first") && t.length && t.every(e => /^(0|None|No .*|—)$/.test(e.textContent.trim()))) m.querySelector(".vrtiles").closest(".c").classList.add("bk-off");
}
// The cabinet room: the department the headline names is the one marked on the table.
function bkCab(m) {
  bkPlace(m, "cabinet", m.querySelector(".xhero"), 12, 1);
  const L = [...m.querySelectorAll(".xm-card")].map(c => [c, parseFloat((c.querySelector(".xg-perf b") || {}).textContent)]).filter(x => Number.isFinite(x[1])); if (L.length < 2) return;
  for (const [c] of L) if (/^strong$/i.test(((c.querySelector(".xm-perf em") || {}).textContent || "").trim())) c.classList.add("bk-high");
  const lo = Math.min(...L.map(x => x[1])), low = L.filter(x => x[1] === lo); if (low.length === 1) { const c = low[0][0], u = c.parentElement; c.classList.add("bk-low"); if (u && u.firstElementChild !== c) u.prepend(c); /* first to the eye, so first for the keyboard too */ }
}
const bkRep = (k, pad) => m => bkPlace(m, k, m.querySelector(".economic-report .subnav"), pad);
// Pages mount their parts after the first drawing, so the place is put in when they stand, and again when the open story changes. What it needs is there before the window is painted.
const BK_AT = { Office: [".dk-triage,.office-front", m => m.querySelector(".dk-triage") ? bkOffice(m) : bkHome(m)], Stories: [".sty-pane [data-sk]", bkStory], Energy: [".economic-report", bkEnergy], Justice: [".economic-report", bkJustice], Economy: [".economic-report", bkRep("economy", 470)],
  Courts: [".court-report", m => bkPlace(m, "court", m.querySelector(".ct-lead") || m.querySelector(".court-nav"), 90)], Laws: [".ch67-la", m => bkPlace(m, "law", m.querySelector(".ch67-la>.bst") || m.querySelector(".ch67-bar"), 60)], Elections: [".pc-ev,.el-vs,.rk-next,.el-hero", bkElect],
  Legislature: [".cir-mast", m => bkPlace(m, "chamber", m.querySelector(".cir-mast"), 2, 1)],
  Executive: [".xg-wrap .xg-tl,.xg-wrap .xg-now,.xm-chief", m => m.querySelector(".xm-chief") && !m.querySelector(".xg-wrap .xg-tl,.xg-wrap .xg-now") ? bkCab(m) : bkExec(m)],
  People: ["html[data-ch80] .bst-people", m => bkPlace(m, "corridor", m.querySelector(".bst-people"), 6)],
  Draft: [".draft-workspace", bkDraft], History: [".history-report", bkPast], State: [".nation-map-caption", bkNation], News: [".mp-spread,.mp-A", bkPress] };
// back.css holds one block to a page; only the block of the page in view is on, so no draw tests the other pages' rules.
let bkBlocks = null, bkOn = null;
function bkSheet(k) {
  if (k === bkOn && bkBlocks) return;
  if (!bkBlocks) { const s = [...document.styleSheets].find(x => /\/back\.css/.test(x.href || "")); if (!s) return; let R = []; try { R = [...s.cssRules]; } catch (e) { /* opened as a loose file: every block stays on */ } bkBlocks = R.filter(r => r.media && r.cssRules.length).map(r => [(/data-screen="(\w+)"/.exec(r.cssRules[0].cssText) || [])[1], r]).filter(x => x[0]); }
  bkOn = k; for (const [n, r] of bkBlocks) { const v = n === k ? "all" : "not all"; if (r.media.mediaText !== v) r.media.mediaText = v; }
}
let bkFor = null;
function bkGo() {
  try {
    const m = document.getElementById("main-content"); if (m) bkSheet(m.dataset.screen); const a = m && BK_AT[m.dataset.screen]; if (!a || typeof G === "undefined" || !G || !G.me) return;
    const e = m.querySelector(a[0]); if (!e) return; const has = m.querySelector(":scope>.bk"); if (has && bkFor === e) return;
    // The page takes its place's colors before it is measured for the first time, so no button fades from its old color, and what a rule needs to know about the page
    // is written on the page itself (data-bk, data-bkx): a :has() on the whole page makes the browser check every element again at each small change.
    if (has) has.remove(); bkFor = e; BK_PUT.length = 0; m.classList.add("bk-on"); a[1](m);
    const b = m.querySelector(":scope>.bk"); if (!b) { m.classList.remove("bk-on"); return; } if (BK_EDGE[m.dataset.screen] != null) b.style.setProperty("--edge", BK_EDGE[m.dataset.screen] + "px"); m.dataset.bk = b.dataset.room || "";
    m.dataset.bkx = [[".pc-ev", "ev"], [".xm-chief", "chief"], [".bk-speech", "speech"], [".arrival", "arr"], [":scope>.c[role]", "note"], [".j109-pair", "pair"]].filter(x => m.querySelector(x[0])).map(x => x[1]).join(" ");
    for (const f of BK_PUT) f();
  } catch (e) { console.error("back", e); }
}
// The place goes in before the page is first measured (restore puts the scroll back right after each draw), so the browser works the page out once, not twice.
// What mounts later, or outside a full draw, is caught by the observer.
if (typeof restore === "function") { const was = restore; restore = s => { bkGo(); return was(s); }; }
{ const go = () => new MutationObserver(bkGo).observe(document.body, { childList: true, subtree: true }); if (document.body) go(); else document.addEventListener("DOMContentLoaded", go); }
