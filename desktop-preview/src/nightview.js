"use strict";
// GRAPHICS RECOVERY 07 — isolated election-night presentation layer.
// Wraps the shipped nightH() without changing the simulation, the save format or the default view.
//   ?night=A  premium election-night broadcast (live count graphics, comparisons, map for called states)
//   ?night=B  political results dossier (verdict, performance, consequences, career record)
// With no night parameter every call delegates to the original nightH() unchanged.
(function(root){
  const BASE = (root && typeof root.nightH === "function") ? root.nightH : (typeof nightH === "function" ? nightH : null);
  if (!BASE) return;

  const PARTY = { D: "Democratic", R: "Republican", I: "Independent" };
  const KN_FALLBACK = { seat: "State legislative seat", ss: "State Senate", ush: "U.S. House", uss: "U.S. Senate", gov: "Governor", pres: "President" };
  const BL_FALLBACK = { r: "Rural areas", s: "Suburban areas", u: "City precincts" };

  function escH(v) {
    if (typeof esc === "function") return esc(String(v == null ? "" : v));
    return String(v == null ? "" : v).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function f1H(v) {
    if (typeof f1 === "function") return f1(v);
    const n = Number(v);
    return Number.isFinite(n) ? n.toFixed(1) : "—";
  }
  function pnH(p) {
    if (typeof PN === "function") return PN(p);
    return PARTY[p] || String(p || "");
  }
  function knH(k) {
    try { if (typeof KN !== "undefined" && KN && KN[k]) return KN[k]; } catch (e) {}
    return KN_FALLBACK[k] || k || "Election";
  }
  function snH(id) {
    try { if (typeof sn === "function") return sn(id) || id; } catch (e) {}
    return String(id == null ? "" : id);
  }
  function num(v) {
    if (v == null || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  function clampPct(v) {
    const n = num(v);
    return n == null ? 0 : Math.max(0, Math.min(100, n));
  }
  function activeVariant() {
    let v = "";
    try {
      if (root && root.__NIGHT_VARIANT__ != null) v = String(root.__NIGHT_VARIANT__);
      else if (typeof location !== "undefined" && location && location.search) {
        const q = new URLSearchParams(location.search).get("night");
        if (q) v = q;
      }
    } catch (e) {}
    v = v.trim().toUpperCase();
    return v === "A" || v === "B" ? v : "";
  }
  function callTimer() {
    try { if (typeof enTimer === "function") enTimer(); } catch (e) {}
  }

  function normalize(en) {
    const fr = Array.isArray(en.fr) ? en.fr : [];
    const rawT = Math.floor(Number(typeof electionReportCursor==="function"?electionReportCursor(en):en.t));
    const t = Number.isFinite(rawT) && rawT > 0 ? rawT : 0;
    const T = Math.min(t, fr.length);
    const fin = T >= fr.length;
    const cur = (T > 0 && fr[T - 1] && typeof fr[T - 1] === "object") ? fr[T - 1] : {};
    const hasFrames = fr.length > 0;
    const pct = hasFrames ? (fin ? 100 : clampPct(cur.pct)) : null;
    return { en, fr, T, fin, cur, hasFrames, pct, pres: en.k === "pres" };
  }
  function titleOf(en) {
    const y = en.yr != null ? String(en.yr) : "";
    if (en.k && y && typeof kr === "function") return y + " " + kr(en.k) + " election"; // nights saved with the older "2028 President election" read correctly too
    if (en.title != null && String(en.title).trim()) return String(en.title);
    return (y + " " + knH(en.k) + " election").trim();
  }
  function resultWins(en) {
    const w = en.w != null && String(en.w).trim() ? String(en.w) : "";
    return w ? w + " wins" + (en.ro ? (en.ro.k === "run" ? " the runoff" : " the count") : "") : "Result recorded";
  }
  function statusText(env) {
    const note = env.T > 0 && env.cur.note ? String(env.cur.note).replace(/^([A-Z]{2}) reports\.$/, function(m, c){ return snH(c) + " reports."; }) : "";
    if (env.fin) return note || (env.hasFrames ? (env.pres ? "All states have reported." : "All precincts have reported.") : "Final result recorded.");
    if (env.T > 0) return note || "Results are updating.";
    return env.hasFrames ? "Waiting for the first results." : "Reporting data unavailable.";
  }
  // A second count (a runoff or a ranked-choice count) is one more step of the night, not another reporting batch.
  function batches(env) { return env.fr.filter(function(f){ return !(f && f.ro); }).length; }
  function dayH(d) { return escH(typeof roDay === "function" ? roDay(d) : String(d || "")); }
  function byP(list, p) { return list.filter(function(c){ return c.p === p; })[0] || { p: p, n: pnH(p) }; }
  function batchText(env) {
    if (!env.hasFrames) return "no reporting batches recorded";
    const n = batches(env);
    if (env.T <= 0) return n + " reporting batch" + (n === 1 ? "" : "es") + " ahead";
    return "Reporting batch " + Math.min(env.T, n) + " of " + n;
  }
  function reportingLabel(env) {
    return env.pres ? "States reporting" : "Precincts reporting";
  }
  function playerName() {
    try { return (typeof G !== "undefined" && G && G.me && G.me.nm) ? String(G.me.nm) : ""; } catch (e) { return ""; }
  }
  function onBallot(en) { return !!en.mine && num(en.myShare) != null; }
  function personalKind(en) {
    const cons = String(en.cons || "");
    if (onBallot(en)) {
      const pn = playerName();
      if (pn && en.w === pn) return "win";
      if (pn) return "loss";
      return "result";
    }
    if (en.mine) return /eliminated before November/i.test(cons) ? "primary" : "not-ballot";
    return "other";
  }
  function isPlayerCand(en, name) {
    return onBallot(en) && !!playerName() && String(name) === playerName();
  }
  function candName(en, p) {
    const named = en[p] || (en.names && en.names[p]);
    if (named != null && String(named).trim()) return String(named);
    return pnH(p);
  }
  // A candidate's face: the player's own, or the person the race names (found by full name only, never guessed).
  function faceFor(en, name, sz, p) {
    if (typeof portrait !== "function" || typeof G === "undefined" || !G) return "";
    let m = isPlayerCand(en, name) ? G.me : (typeof cpNamed === "function" ? cpNamed(String(name)) : null);
    if (!m || (m.nm && m.nm !== String(name) && m !== G.me)) return "";
    return '<span class="nva-face nva-face-' + pClass(p) + '" style="width:' + sz + 'px;height:' + sz + 'px">' + portrait(m, sz) + '</span>';
  }
  // The final shares as one bar split by party, so the margin is seen at a glance.
  function shareSplit(list, en, env) {
    let sh = finalSharePct(en, env.fr); if (!sh) return "";
    if (en.ro) { sh = {}; sh[en.ro.w] = en.ro.ws; sh[en.ro.l] = en.ro.ls; }
    const parts = list.map(function(c){ return [c, num(sh[c.p])]; }).filter(function(x){ return x[1] != null && x[1] > 0; });
    if (parts.length < 2) return "";
    const track = '<div class="nva-tally" aria-hidden="true">' + parts.map(function(x){
      return '<span class="tally-' + pClass(x[0].p) + '" style="flex:' + x[1] + '"></span>';
    }).join("") + '</div>';
    return track + '<div class="nva-split" role="img" aria-label="' + escH(parts.map(function(x){ return x[0].n + " " + f1H(x[1]) + "%"; }).join(", ")) + '">' +
      parts.map(function(x){ return '<i class="nva-split-' + pClass(x[0].p) + '" style="flex:' + x[1] + '"><b>' + f1H(x[1]) + '%</b><span class="nva-split-who">' + faceFor(en, x[0].n, 30, x[0].p) + '<em>' + escH(x[0].n) + ' · ' + escH(pnH(x[0].p)) + '</em></span></i>'; }).join("") + '</div>';
  }
  function candidateList(en, fr) {
    const namedI = en.I || (en.names && en.names.I);
    const shares = en.shares && typeof en.shares === "object" ? en.shares : null;
    const shareAny = !!shares || (Array.isArray(fr) && fr.some(function(f){ return f && (num(f.D) != null || num(f.R) != null || num(f.I) != null); }));
    const has = !!(en.D || en.R || en.I || (en.names && (en.names.D || en.names.R || en.names.I)) || shareAny);
    if (!has) return [];
    const list = [{ p: "D", n: candName(en, "D") }, { p: "R", n: candName(en, "R") }];
    if (namedI || (shares && num(shares.I) > 0)) list.push({ p: "I", n: namedI ? String(namedI) : "Independent" });
    return list;
  }
  function finalSharePct(en, fr) {
    const s = en.shares && typeof en.shares === "object" ? en.shares : null;
    if (s && [s.D, s.R, s.I].some(function(v){ return num(v) != null; })) {
      const out = {};
      ["D", "R", "I"].forEach(function(p){ const v = num(s[p]); if (v != null) out[p] = v * 100; });
      return out;
    }
    const last = fr.length ? fr[fr.length - 1] : null;
    if (last && typeof last === "object") {
      const out = {};
      ["D", "R", "I"].forEach(function(p){ const v = num(last[p]); if (v != null) out[p] = v; });
      if (Object.keys(out).length) return out;
    }
    return null;
  }
  function sharesFor(env, final) {
    if (final) return finalSharePct(env.en, env.fr);
    if (env.T <= 0) return null;
    const out = {};
    ["D", "R", "I"].forEach(function(p){ const v = num(env.cur[p]); if (v != null) out[p] = v; });
    return Object.keys(out).length ? out : null;
  }
  function leaderOf(list, shares) {
    if (!shares) return null;
    const rows = list.map(function(c){ return { c: c, v: num(shares[c.p]) }; }).filter(function(x){ return x.v != null; }).sort(function(a, b){ return b.v - a.v; });
    if (!rows.length) return null;
    const top = rows[0], second = rows[1];
    const r1 = function(x){ return Math.round(x * 10) / 10; };
    return { c: top.c, v: top.v, margin: second ? Math.round((r1(top.v) - r1(second.v)) * 10) / 10 : null };
  }
  function evData(env) {
    const en = env.en;
    if (env.fin) {
      if (!en.ev || typeof en.ev !== "object") return null;
      const D = num(en.ev.D), R = num(en.ev.R), I = num(en.ev.I);
      if (D == null || R == null) return null;
      return { D: D, R: R, I: I == null ? 0 : I };
    }
    const raw = env.cur && env.cur.ev ? env.cur.ev : {};
    return { D: num(raw.D) || 0, R: num(raw.R) || 0, I: num(raw.I) || 0 };
  }
  function presStateData(env) {
    const en = env.en;
    const res = (en.res && typeof en.res === "object") ? en.res : null;
    const ids = env.fin ? (res ? Object.keys(res) : []) : (Array.isArray(env.cur.ids) ? env.cur.ids : []);
    const seen = ids.filter(function(id){ return !!(res && res[id]); });
    const prevIds = (env.T > 1 && env.fr[env.T - 2] && Array.isArray(env.fr[env.T - 2].ids)) ? env.fr[env.T - 2].ids : [];
    const prevSet = new Set(prevIds);
    const fresh = seen.filter(function(id){ return !prevSet.has(id); });
    return { res: res, seen: seen, fresh: fresh, total: res ? Object.keys(res).length : 0 };
  }
  function stateEV(id) {
    try {
      if (id === "DC") return 3;
      if (typeof ev_ === "function" && typeof G !== "undefined" && G && G.S && G.S[id]) return ev_(G.S[id]);
    } catch (e) {}
    return null;
  }
  function pClass(p) { return p === "D" ? "d" : p === "R" ? "r" : "i"; }
  function winnerPartyLabel(en) {
    if (en.wp && PARTY[en.wp]) return PARTY[en.wp];
    return en.wp ? String(en.wp) : "";
  }
  function consText(en) { return en.cons ? String(en.cons).trim() : ""; }
  function sumItems(en) {
    if (!Array.isArray(en.sum)) return [];
    return en.sum.filter(function(x){ return Array.isArray(x) && x[0] != null; }).slice(0, 6).map(function(x){ return [String(x[0]), x[1] == null ? "" : String(x[1])]; });
  }
  function pollNote(en) {
    const share = num(en.myShare), poll = num(en.myPoll);
    if (share == null || poll == null) return "";
    const gap = typeof pollGap === "function" ? pollGap(en) : share - poll, abs = Math.abs(gap);
    const rest = Array.isArray(en.mv) ? gap - en.mv.reduce(function(a, x){ return a + Math.round((num(x[1]) || 0) * 10) / 10; }, 0) : 0;
    return "Last published poll: " + f1H(poll) + "%. " + (en.ro ? roDay(en.ro.el) + ": " : "Final share: ") + f1H(share) + "%, " +
      (abs < 1 ? "within a point of the polling" : f1H(abs) + " points " + (gap > 0 ? "ahead of" : "behind") + " the poll") + "." + (typeof pollMoved === "function" && pollMoved(en) ? " " + pollMoved(en) + (Math.abs(rest) >= .5 && !pollLuck(en) ? " The rest, " + (rest > 0 ? "+" : "−") + f1H(Math.abs(rest)) + ", is the poll’s own error." : "") : "") + (typeof lastWorkSay === "function" && lastWorkSay(en) ? " " + lastWorkSay(en) : "") + (en.map ? " " + en.map : "");
  }
  function blocs(en) {
    if (!Array.isArray(en.bl)) return [];
    const tot = en.bl.reduce(function(a, b){ const w = b && num(b.w); return a + (w == null ? 0 : w); }, 0);
    return en.bl.filter(function(b){ return b && num(b.D) != null; }).map(function(b){
      const w = num(b.w);
      return { name: BL_FALLBACK[b.k] || String(b.k == null ? "" : b.k), D: num(b.D), share: (tot > 0 && w != null) ? (w / tot * 100) : null };
    });
  }
  function careerData() {
    let g = null;
    try { if (typeof G !== "undefined" && G) g = G; } catch (e) {}
    if (!g) return null;
    const me = g.me || null;
    let office = "";
    try { if (typeof OFFN === "function") office = String(OFFN() || ""); } catch (e) {}
    const car = me && Array.isArray(me.car) ? me.car.slice(-6).reverse() : [];
    const acc = me && Array.isArray(me.acc) ? me.acc.length : null;
    const lost = me && num(me.lost) != null ? num(me.lost) : null;
    return { office: office, car: car, acc: acc, lost: lost };
  }
  function carWhen(q) {
    const n = num(q);
    if (n == null) return "";
    return (2027 + Math.floor(n / 4)) + " · Q" + ((Math.floor(n) % 4) + 1);
  }

  // ---------- shared pieces ----------
  function meterH(env, extraClass) {
    const pctVal = env.pct == null ? 0 : Math.round(env.pct);
    const pctText = env.pct == null ? "—" : Math.round(env.pct) + "%";
    return '<div class="meter ' + (extraClass || "") + '" role="progressbar" aria-label="Election reporting" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pctVal +
      '" aria-valuetext="' + escH(pctText + " reporting, " + batchText(env)) + '"><i style="width:' + (env.pct == null ? 0 : clampPct(env.pct)) + '%"></i></div>';
  }
  function reportingA(env) {
    const pctText = env.pct == null ? "—" : Math.round(env.pct) + "%";
    return '<div class="nva-report"><div class="nva-report-head"><div><span class="nva-kicker">' + escH(reportingLabel(env)) + '</span><strong>' + pctText +
      '</strong></div><div class="nva-report-status"><span class="nva-flag">' +
      (env.fin ? "Final count" : "Latest report") + '</span><p>' + escH(statusText(env)) + '</p></div></div>' + meterH(env, "nva-meter") + '</div>';
  }
  function trendChart(env, list, wide) {
    if (env.T <= 0) return '<div class="nva-chart-empty"><span>Trend</span><p>The line starts with the first report.</p></div>';
    const frames = env.fr.slice(0, env.T);
    const W = wide ? 640 : 340, H = wide ? 130 : 156, L = 34, R = 12, TOP = 10, BOT = 24;
    const px = function(p){ return L + (clampPct(p) / 100) * (W - L - R); };

    const colors = { D: "#82b5ee", R: "#e9968f", I: "#dcc38d" };
    const parties = list.map(function(c){ return c.p; }).filter(function(p){ return frames.some(function(f){ return f && num(f[p]) != null; }); });
    if (!parties.length) return '<div class="nva-chart-empty"><span>Trend</span><p>The line starts with the first report.</p></div>';
    // Keep 50% centered. Only reported frames may affect the axis.
    let radius = 10;
    for (const f of frames) for (const p of parties) {
      if (f && num(f[p]) != null) radius = Math.max(radius, Math.ceil(Math.abs(clampPct(f[p]) - 50) / 10) * 10);
    }
    const py = v => TOP + (50 + radius - clampPct(v)) / (2 * radius) * (H - TOP - BOT);
    const series = parties.map(function(p){
      const pts = frames.map(function(f){
        if (!f || num(f[p]) == null) return null;
        return [px(f.pct), py(f[p]), num(f[p])];
      }).filter(Boolean);
      return { p: p, pts: pts, d: pts.map(function(pt, i){ return (i ? "L" : "M") + pt[0].toFixed(1) + " " + pt[1].toFixed(1); }).join(" ") };
    }).filter(function(s){ return s.pts.length; });
    if (!series.length) return '<div class="nva-chart-empty"><span>Trend</span><p>The line starts with the first report.</p></div>';
    const ariaPts = series.map(function(s){ return (PARTY[s.p] || s.p) + " from " + f1H(s.pts[0][2]) + "% to " + f1H(s.pts[s.pts.length - 1][2]) + "%"; }).join(", ");
    const svg = '<svg class="nva-chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Vote-share trend by reporting progress: ' + escH(ariaPts) + '">' +
      '<line x1="' + L + '" y1="' + py(50) + '" x2="' + (W - R) + '" y2="' + py(50) + '" class="nva-chart-mid"/>' +
      [50 + radius, 50, 50 - radius].map(v => '<text x="' + (L - 4) + '" y="' + (py(v) + 3) + '" text-anchor="end" class="nva-axis">' + v + '%</text>').join("") +
      '<line x1="' + L + '" y1="' + TOP + '" x2="' + L + '" y2="' + (H - BOT) + '" class="nva-axis-line"/>' +
      '<line x1="' + L + '" y1="' + (H - BOT) + '" x2="' + (W - R) + '" y2="' + (H - BOT) + '" class="nva-axis-line"/>' +
      '<text x="' + L + '" y="' + (H - 7) + '" class="nva-axis">0%</text><text x="' + (W - R) + '" y="' + (H - 7) + '" text-anchor="end" class="nva-axis">100% reported</text>' +
      series.map(function(s){ return '<path d="' + s.d + '" fill="none" stroke="' + colors[s.p] + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>'; }).join("") +
      series.map(function(s){ const pt = s.pts[s.pts.length - 1]; return '<circle cx="' + pt[0].toFixed(1) + '" cy="' + pt[1].toFixed(1) + '" r="3.4" fill="' + colors[s.p] + '" stroke="#0c1722" stroke-width="1.5"/>'; }).join("") +
      '</svg>';
    const legend = '<div class="nva-chart-key">' + list.filter(function(c){ return parties.includes(c.p); }).map(function(c){
      return '<span><i style="background:' + colors[c.p] + '"></i>' + escH(c.n) + ' (' + c.p + ')</span>';
    }).join("") + '</div>';
    return svg + legend;
  }
  function rowsA(en, list, shares, final, leadP) {
    return '<div class="nva-rows">' + list.map(function(c){
      const v = shares ? num(shares[c.p]) : null;
      const win = final && (en.wp ? c.p === en.wp : c.n === en.w);
      const you = isPlayerCand(en, c.n);
      const leads = !final && leadP === c.p;
      return '<div class="nva-row nva-p-' + pClass(c.p) + (win ? " is-winner" : "") + '">' +
        '<div class="nva-row-id">' + (faceFor(en, c.n, 46, c.p) || '<span class="nva-party" aria-hidden="true">' + c.p + '</span>') + '<div><b>' + escH(c.n) + '</b><small>' + escH(pnH(c.p)) +
        (you ? " · Your campaign" : "") + (win ? " · Winner" : "") + (leads ? " · Leads count" : "") + '</small></div></div>' +
        '<div class="nva-row-bar" aria-hidden="true"><i style="width:' + (v == null ? 0 : clampPct(v)) + '%"></i></div>' +
        '<strong class="nva-row-share">' + (v == null ? "—" : f1H(v) + "%") + '</strong></div>';
    }).join("") + '</div>';
  }
  function marginLineA(en, list, shares, final) {
    const lead = leaderOf(list, shares);
    if (!lead) return '<p class="nva-margin nva-muted">' + (final ? "No vote-share data was recorded for this result." : "No votes have been reported yet.") + '</p>';
    const tied = lead.margin != null && Math.abs(lead.margin) < 0.05;
    if (tied) return '<p class="nva-margin">Level at <b>' + f1H(lead.v) + '%</b>' + (final ? " in the final result." : " at this reporting stage.") + '</p>';
    if (lead.margin == null) return '<p class="nva-margin"><b>' + escH(lead.c.n) + '</b> is the only share recorded.</p>';
    const isWinner = en.wp ? lead.c.p === en.wp : lead.c.n === en.w;
    if (final) return '<p class="nva-margin"><span>' + (isWinner ? "Final margin" : "Top-two margin") + '</span> <b>' + escH(lead.c.n) + '</b> ' + (isWinner ? "wins" : "leads") + ' by <b>' + f1H(lead.margin) + '</b> points.</p>';
    return '<p class="nva-margin"><span>At this reporting stage</span> <b>' + escH(lead.c.n) + '</b> leads by <b>' + f1H(lead.margin) + '</b> points.</p>';
  }
  function evBoardA(env, ev, final) {
    const en = env.en;
    const left = candName(en, "D"), right = candName(en, "R"), third = candName(en, "I");
    const total = 538, remaining = Math.max(0, total - ev.D - ev.R - ev.I);
    const sub = final ? "final electoral votes" : "electoral votes called";
    const leftLabel = left === "Democratic" ? "Democratic" : left + " · Democratic";
    const rightLabel = right === "Republican" ? "Republican" : right + " · Republican";
    const evFace = function(p){ const c = candidateList(en, env.fr).filter(function(x){ return x.p === p; })[0]; return c ? faceFor(en, c.n, 96, p) : ""; };
    const top = Math.max(ev.D, ev.R), who = ev.D === ev.R ? "" : ev.D > ev.R ? left : right;
    return '<div class="nva-ev" role="group" aria-label="Electoral vote count: ' + ev.D + ' Democratic, ' + ev.R + ' Republican' + (ev.I ? ', ' + ev.I + ' independent' : '') + '">' +
      '<div class="nva-ev-side nva-ev-d">' + evFace("D") + '<small>' + escH(leftLabel) + '</small><strong>' + ev.D + '</strong><span>' + sub + '</span></div>' +
      '<div class="nva-ev-mid"><small>' + (final ? "Electoral College" : top >= 270 ? "The race is decided" : "The race to 270") + '</small><b>' + (final ? "270 to win" : who ? escH(String(who).split(" ").pop()) + (top >= 270 ? " wins" : " needs " + (270 - top) + " more") : "270 to win") + '</b><small>' + (remaining ? remaining + " votes still to be decided" : who ? top + " votes, " + (top - 270) + " more than needed" : "") + '</small>' +
      (ev.I ? '<small>' + escH(third) + ': ' + ev.I + ' EV</small>' : '') + '</div>' +
      '<div class="nva-ev-side nva-ev-r">' + evFace("R") + '<small>' + escH(rightLabel) + '</small><strong>' + ev.R + '</strong><span>' + sub + '</span></div></div>' +
      '<div class="nva-evbar" role="img" aria-label="Electoral vote bar: ' + ev.D + ' Democratic, ' + ev.R + ' Republican' + (ev.I ? ', ' + ev.I + ' independent' : '') + ', 270 needed to win">' +
      '<span class="nva-evbar-d" style="width:' + (ev.D / total * 100) + '%"></span><span class="nva-evbar-i" style="width:' + (ev.I / total * 100) + '%"></span><span class="nva-evbar-gap"></span>' +
      '<span class="nva-evbar-r" style="width:' + (ev.R / total * 100) + '%"></span><i style="left:' + (270 / total * 100) + '%"></i></div>';
  }
  function presMapA(env, sd) {
    if (typeof usMap !== "function" || !sd.res) return '<p class="nva-muted">The state map is unavailable for this result.</p>';
    const seenSet = new Set(sd.seen);
    let home;
    try { if (typeof G !== "undefined" && G) home = G.home; } catch (e) {}
    let svg = "";
    try {
      svg = usMap({
        fill: function(id){
          const r = seenSet.has(id) ? sd.res[id] : null;
          if (!r) return "#4a5d70";
          return r.w === "D" ? "#3f6ea8" : r.w === "R" ? "#9e4b47" : "#8b7a50";
        },
        home: home,
        labels: false,
        tip: function(id){
          const r = sd.res[id];
          if (seenSet.has(id) && r) {
            const sh = num(r.sh);
            return snH(id) + ": " + r.w + " called" + (sh != null ? " (" + f1H(sh) + "% Democratic share)" : "");
          }
          return snH(id) + ": not yet called";
        }
      });
    } catch (e) { return '<p class="nva-muted">The state map is unavailable for this result.</p>'; }
    return svg;
  }

  // Maine and Nebraska give one vote per House district, so a call there can be split between the parties; the list says how, or its votes would not add up to the totals.
  function splitEV(r, e) {
    const v = r.ev, k = v ? ["D", "R", "I"].filter(function(p){ return v[p] > 0; }) : [];
    if (k.length > 1) return k.sort(function(a, b){ return v[b] - v[a]; }).map(function(p){ return p + " " + v[p]; }).join(" · ") + " EV";
    return String(r.w) + (e != null ? " · " + e + " EV" : "");
  }

  // ---------- A: premium election-night broadcast ----------
  function bodyA(env, list) {
    if (env.pres) {
      if (!list.length && !evData(env)) return '<p class="nva-muted">State results are unavailable for this race.</p>';
      const ev = evData(env) || { D: 0, R: 0, I: 0 };
      const sd = presStateData(env);
      const fresh = sd.fresh.filter(function(id){ return sd.res && sd.res[id]; });
      const freshHtml = fresh.map(function(id){
        const r = sd.res[id], e = stateEV(id);
        return '<li class="nva-call nva-p-' + pClass(r.w) + '"><span>' + escH(snH(id)) + '</span><b>' + escH(splitEV(r, e)) + '</b></li>';
      }).join("");
      const closest = sd.seen.filter(function(id){ return sd.res && sd.res[id]; }).slice().sort(function(a, b){
        return Math.abs((num(sd.res[a].sh) == null ? 50 : num(sd.res[a].sh)) - 50) - Math.abs((num(sd.res[b].sh) == null ? 50 : num(sd.res[b].sh)) - 50);
      }).slice(0, 6);
      const closestHtml = closest.map(function(id){
        const r = sd.res[id];
        return '<li><span>' + escH(snH(id)) + '</span><b data-w="' + escH(String(r.w)) + '">' + escH(String(r.w)) + '</b><small>' + (num(r.sh) != null ? byPts(2 * num(r.sh) - 100) + " points" : '—') + '</small></li>';
      }).join("");
      return '<div class="nva-ev-wrap">' + evBoardA(env, ev, false) + '</div>' +
        '<div class="nva-pres-grid"><section class="nva-map-card"><header><h3>State of the race</h3><span>' + sd.seen.length + ' of ' + sd.total + ' called</span></header>' +
        '<div class="nva-map-frame">' + presMapA(env, sd) + '</div><p class="nva-map-note">Only states that have been called are colored. ' + (typeof G !== "undefined" && G && G.home ? escH(snH(G.home)) + ' has the gold outline: it is your home state.' : '') + '</p></section>' +
        '<aside class="nva-side"><section class="nva-calls"><h3>Latest state calls</h3>' +
        (freshHtml ? '<ul class="nva-call-list">' + freshHtml + '</ul>' : '<p class="nva-muted">Awaiting state calls.</p>') + '</section>' +
        '<section class="nva-closest"><h3>Closest states so far</h3>' +
        (closestHtml ? '<ul class="nva-state-list">' + closestHtml + '</ul>' : '<p class="nva-muted">No states have been called yet.</p>') + '</section></aside></div>';
    }
    const shares = sharesFor(env, false);
    const lead = leaderOf(list, shares);
    const leadP = (lead && (lead.margin == null || lead.margin >= 0.05)) ? lead.c.p : null;
    const rows = list.length ? rowsA(env, list, shares, false, leadP) : '<p class="nva-muted">Candidate returns are unavailable for this race.</p>';
    const stage = stageA(env, list, shares, lead);
    if (stage && env.cur.hold && env.en.ro) return stage + secondA(env, list);
    if (stage) return stage + '<div class="nva-grid nva-grid-solo"><section class="nva-chart-card"><header><h3>How the count is going</h3><span>' + (env.T > 0 ? 'Through batch ' + env.T + ' of ' + batches(env) : 'Awaiting returns') + '</span></header>' +
      trendChart(env, list, true) + '</section></div>';
    return '<div class="nva-grid"><section class="nva-board"><header><h3>Vote comparison</h3><span>Reported share</span></header>' + rows + marginLineA(env, list, shares, false) + '</section>' +
      '<section class="nva-chart-card"><header><h3>How the count is going</h3><span>' + (env.T > 0 ? 'Through batch ' + env.T + ' of ' + batches(env) : 'Awaiting returns') + '</span></header>' +
      trendChart(env, list) + '<div class="nva-note"><span>Latest report</span><p>' + escH(statusText(env)) + '</p></div></section></div>';
  }
  // The live stage: the candidates facing each other, their running shares in large type, one wide bar that moves with each report.
  function stageA(env, list, shares, lead) {
    const c = list.slice(0, 3); if (c.length < 2) return "";
    const vals = c.map(function(x){ return shares ? num(shares[x.p]) : null; });
    const tot = vals.reduce(function(a, v){ return a + (v == null ? 0 : v); }, 0);
    const cols = c.map(function(x, i){
      const v = vals[i], leads = !!lead && lead.c.p === x.p && (lead.margin == null || lead.margin >= 0.05), you = isPlayerCand(env.en, x.n);
      const face = faceFor(env.en, x.n, 176, x.p) || '<span class="nva-face nva-face-' + pClass(x.p) + '" style="width:176px;height:176px"><span class="nva-party" aria-hidden="true">' + escH(x.p) + '</span></span>';
      return '<div class="nva-st nva-p-' + pClass(x.p) + (leads ? " is-leading" : "") + '">' + face + '<div class="nva-st-txt"><b class="nva-st-name">' + escH(x.n) + '</b><small>' + escH(pnH(x.p)) + (you ? " · You" : "") + (leads ? " · Leads the count" : "") + '</small>' +
        '<strong class="nva-st-pct">' + (v == null ? "—" : f1H(v) + "<em>%</em>") + '</strong></div></div>';
    });
    const segs = c.map(function(x, i){ return '<i class="nva-p-' + pClass(x.p) + '" style="width:' + (tot > 0 && vals[i] != null ? (vals[i] / tot * 100).toFixed(2) : (100 / c.length).toFixed(2)) + '%"></i>'; }).join("");
    const stat = lead && lead.margin != null && lead.margin >= 0.05 ? '<b>' + escH(lead.c.n) + '</b> leads by <b>' + f1H(lead.margin) + '</b> points' + (env.cur.hold ? ', short of half' : '') : (lead ? 'Level so far' : 'No votes have been reported yet');
    return '<section class="nva-stage" aria-label="Candidates and running vote shares"><div class="nva-st-row">' + cols.join('<span class="nva-vs" aria-hidden="true">vs</span>') + '</div>' +
      '<div class="nva-wide' + (tot > 0 ? "" : " is-empty") + '" role="img" aria-label="Share of the vote reported so far">' + segs + '</div><p class="nva-st-lead">' + stat + '</p></section>';
  }
  // Nobody passed half: the result of the first count, who goes on, who is out, and what happens next.
  function secondA(env, list) {
    const ro = env.en.ro, run = ro.k === "run", a = byP(list, ro.f), b = byP(list, ro.f === ro.w ? ro.l : ro.w), out = byP(list, ro.o);
    const you = isPlayerCand(env.en, out.n), st = placeSt(env.en), who = function(c){ return isPlayerCand(env.en, c.n) ? "You" : escH(c.n); };
    return '<section class="nva-second" aria-label="' + (run ? "Runoff" : "Ranked-choice count") + '"><span class="nva-kicker">' + (run ? "Runoff · " + escH(ro.day) : "Ranked-choice count") + '</span><h3>Nobody reached half</h3>' +
      '<p>' + (run ? (st ? escH(st) + ' requires a majority, so the top two meet again on <b>' + dayH(ro.day) + '</b>.' : 'The top two meet again on <b>' + dayH(ro.day) + '</b>.') : 'The last-place ballots now move to each voter’s next choice.') + '</p>' +
      '<div class="nva-second-row">' + [a, b].map(function(c){ return '<div class="nva-p-' + pClass(c.p) + '">' + faceFor(env.en, c.n, 64, c.p) + '<span><b>' + who(c) + '</b><small>' + escH(pnH(c.p)) + ' · goes on</small></span></div>'; }).join('<span class="nva-vs" aria-hidden="true">vs</span>') + '</div>' +
      '<p class="nva-second-out">' + (you ? 'You finished third and are out.' : escH(out.n) + ' finished third and is out.') + '</p></section>';
  }
  function placeSt(en) {
    try { return sn((G.camp && G.camp.st) || G.home) || ""; } catch (e) { return ""; }
  }
  // Where the race is: the state, and for a seat the player's own district, from stored data only.
  function placeA(en) {
    try {
      if (!en || en.k === "pres" || typeof sn !== "function") return "";
      const st = (G.camp && G.camp.st) || G.home; if (!st) return "";
      const d = en.mine && G.me && G.me.dst && G.me.dst.name && (en.k === "seat" || en.k === "ush") ? " · " + G.me.dst.name : "";
      return '<p class="nva-place">' + escH(sn(st) + d) + '</p>';
    } catch (e) { return ""; }
  }
  function byPts(v) { return Math.abs(v) < .05 ? "by under 0.1" : "by " + f1H(Math.abs(v)); }
  // The winner comes from the count itself: the saved note is rounded, and at 50.0 it no longer says who won.
  function closeCallA(m, r) {
    const sh = r ? num(r.sh) : null, v = 2 * (sh == null ? +m[2] : sh) - 100;
    if (r && r.w && r.w !== "D" && r.w !== "R") return escH(String(r.w));
    return (r && r.w ? r.w : v >= 0 ? "D" : "R") + " " + byPts(v);
  }
  function finalGraphicA(env, list) {
    const en = env.en;
    if (env.pres) {
      let out = "";
      const ev = evData(env);
      if (ev) out += '<div class="nva-final-ev">' + evBoardA(env, ev, true) + '</div>';
      const shares = finalSharePct(en, env.fr);
      if (shares && list.length) out += '<div class="nva-final-shares"><h4>National popular vote' + (function(){ const l = leaderOf(list, shares); return l && l.margin != null ? ' · ' + escH(l.c.n) + ' by ' + f1H(l.margin) + ' points' : ''; })() + '</h4>' + rowsA(en, list, shares, true, null) + '</div>';
      if (Array.isArray(en.close) && en.close.length) {
        out += '<p class="nva-close"><span>Closest states</span> ' + en.close.slice(0, 6).map(function(x){ const m = /^([A-Z]{2}) ([\d.]+)$/.exec(String(x)); return '<b>' + (m ? escH(snH(m[1])) + " (" + closeCallA(m, en.res && en.res[m[1]]) + ")" : escH(x)) + '</b>'; }).join(" · ") + '</p>';
      }
      return out;
    }
    const shares = finalSharePct(en, env.fr);
    if (!shares || !list.length) return "";
    if (en.ro) return '<p class="nva-margin nva-first"><span>' + (en.ro.k === "run" ? "First vote, " + dayH(en.ro.el) : "First choices") + '</span> ' + list.slice().sort(function(a, b){ return (num(shares[b.p]) || 0) - (num(shares[a.p]) || 0); }).map(function(c){ return escH(c.n) + ' <b>' + f1H(shares[c.p]) + '%</b>'; }).join(", ") + '. Nobody reached half.</p>';
    return '<div class="nva-final-shares">' + rowsA(en, list, shares, true, null) + marginLineA(en, list, shares, true) + '</div>';
  }
  // The whole map, once every state is in: the picture of how the race was won.
  function finalMapA(env) {
    if (!env.pres) return "";
    const sd = presStateData(env);
    return sd.res ? '<div class="nva-final-map">' + presMapA(env, { res: sd.res, seen: Object.keys(sd.res) }) + '</div>' : "";
  }
  function finalA(env, list) {
    const en = env.en;
    const cons = consText(en);
    const items = sumItems(en);
    const kind = personalKind(en);
    const party = winnerPartyLabel(en);
    let personal = "";
    const ro = en.ro, run = ro && ro.k === "run", inRo = ro && !isPlayerCand(en, byP(list, ro.o).n);
    if (kind === "win") personal = ro ? (run ? "You won the runoff." : "You won the ranked-choice count.") : "You won this race.";
    else if (kind === "loss") personal = !ro ? "You lost this race." : !inRo ? "You finished third in November and were not in the final two." : run ? "You lost the runoff." : "You lost the ranked-choice count.";
    else if (kind === "primary") personal = "You were eliminated in the primary and were not on the November ballot.";
    else if (kind === "not-ballot") personal = "You were not on the November ballot.";
    else if (kind === "other") personal = "Result of this race.";
    const shareLine = onBallot(en) && ro ? '<span class="nva-your-share">' + (inRo ? 'Your share: <b>' + f1H(kind === "win" ? ro.ws : ro.ls) + '%</b>, after ' : 'You had ') + f1H(en.myShare) + '% on ' + dayH(ro.el) + '</span>' : onBallot(en) ? '<span class="nva-your-share">Your final share: <b>' + f1H(en.myShare) + '%</b></span>' : "";
    const poll = pollNote(en);
    const wl = list.filter(function(c){ return en.wp ? c.p === en.wp : c.n === en.w; })[0];
    const hero = wl ? faceFor(en, wl.n, 112, wl.p) : "";
    const fs = list.length ? shareSplit(list, en, env) : "";
    return '<div class="res broadcast-result nva-result nva-k-' + escH(kind) + (ro ? ' nva-ro' : '') + ' nva-w-' + (party ? escH(party.charAt(0).toLowerCase()) : "x") + '"><div class="nva-result-head"><div><div class="broadcast-result-kicker">' + (ro ? (run ? "Runoff result · " + escH(ro.day) : "Ranked-choice result") : "Official result") +
      (party ? ' · ' + escH(party) : '') + '</div><h3 id="broadcast-winner">' + escH(resultWins(en)) + '</h3>' +
      ((personal || shareLine) ? '<p class="nva-personal">' + escH(personal) + (personal && shareLine ? ' ' : '') + shareLine + '</p>' : '') +
      '</div>' + hero + finalMapA(env) + '<div class="nva-final-stamp">FINAL' + (env.hasFrames ? ' · 100% REPORTING' : '') + '</div></div>' +
      (ro && fs ? '<h4 class="nva-second-h">' + (run ? "The runoff, " + dayH(ro.day) : "The last count") + ' · ' + escH(en.w) + ' wins by ' + (f1H(ro.ws) === f1H(ro.ls) ? 'less than a tenth of a point' : f1H(Math.round(ro.ws * 10) / 10 - Math.round(ro.ls * 10) / 10) + ' points') + '</h4>' : '') + fs + finalGraphicA(env, list) + (poll ? '<p class="nva-poll">' + escH(poll) + '</p>' : '') +
      (cons ? '<div class="nva-outcome"><h4>Political outcome</h4><p>' + escH(cons) + '</p></div>' : '') +
      (en.chs && en.chs.t ? '<div class="nva-outcome nva-chambers"><h4>' + escH(en.chs.h) + '</h4><p>' + escH(en.chs.t) + '</p></div>' : '') +
      (items.length ? '<details class="nva-also nva-also-wrap"><summary>National and other results <b>' + items.length + '</b></summary>' + items.map(function(x){
        return '<details class="nva-detail"><summary>' + escH(x[0]) + '</summary><p>' + escH(x[1]) + '</p></details>';
      }).join("") + '</details>' : '') +
      '</div>';
  }
  // The night whose report history is open, so the fold survives a redraw.
  let stripNight=null;

  // Only read frames already displayed. The final result and the rest of the
  // frame array must never influence the soundtrack or the live margins.
  function countStrip(env) {
    const unit=env.pres?" EV":" pts";
    const rows=env.fr.slice(0,env.T).map((f,i)=>{
      const data=env.pres?f?.ev:f;
      const order=["D","R","I"].filter(p=>Number.isFinite(data?.[p])).sort((a,b)=>data[b]-data[a]);
      const gap=order.length<2?null:(Math.round(data[order[0]]*10)-Math.round(data[order[1]]*10))/10;
      const label=gap==null?"No split":gap===0?"Tied":order[0]+" +"+gap+unit;
      return {gap,leader:gap?order[0]:null,label,i};
    });
    const now=rows.at(-1),last=rows.at(-2);
    const change=now?.leader && last?.leader && last.leader!==now.leader;
    const close=now?.gap!=null && now.gap<=(env.pres?12:3);
    const phase=env.fin?"final":!env.T?"opening":change?"turn":close?"close":env.pct>=65?"late":"count";
    const heading=env.fin?"Count complete":!env.T?"Awaiting returns":change?"Lead changed":close?"Close count":"Returns so far";
    const shown=root.document?.querySelector?.(".rd-count[open]") && stripNight===env.en;
    const extent=Math.max(1,...rows.map(r=>r.gap||0));
    const history=rows.map(r=>'<div style="--desk-tone:'+({D:"#7abaff",R:"#f29577"}[r.leader]||"#f4c673")+'"><small>Report '+(r.i+1)+'</small><b>'+r.label+'</b><i aria-hidden="true" style="width:'+(100*r.gap/extent)+'%"></i></div>').join("");
    return '<details class="rd-count" data-mix="'+phase+'" '+(shown?"open":"")+'><summary>'+
      '<span><small>Election wire</small><b>'+heading+'</b></span><span class="rd-value">'+
      (now?now.label+" · ":"")+'Report history</span></summary><div class="rd-tape">'+history+
      '<p>'+(now?(env.pres?"Electoral votes":"Percentage points")+" separating the two leading parties at each report.":"Margins appear here as reports arrive.")+'</p></div></details>';
  }

  function nightA(en) {
    callTimer();
    const env = normalize(en);
    const list = candidateList(en, env.fr);
    const pres = env.pres;
    const ev = pres && !env.fin ? evData(env) : null, called = !!ev && Math.max(ev.D, ev.R, ev.I || 0) >= 270;
    const live = env.fin ? "final" : called ? "called" : "live";
    const offBallot = en.mine && !onBallot(en) ? (personalKind(en) === "primary" ? "Not on the November ballot · eliminated in the primary" : "Not on the November ballot") : "";
    const raceKicker = (pres ? "Presidential race" : "Race for office") + (en.pl ? " · " + (offBallot || "Your campaign") : "");
    const body = env.fin ? finalA(env, list) : bodyA(env, list);
    // The buttons stand in the page's head, beside the count: at the foot they fell off the screen in a low window.
    const acts = '<div class="nva-actions">' + (env.fin ? '<button type="button" class="nv-btn nv-primary" aria-describedby="broadcast-winner" onclick="enClose()">Continue</button>' :
      '<button type="button" id="election-step" class="nv-btn nv-primary" onclick="electionReportStep()">' + (env.cur.hold && en.ro ? (en.ro.k === "run" ? "Go to the runoff, " + dayH(en.ro.day) : "Count the next choices") : "Next report") + '</button>' +
      '<button type="button" id="election-skip" class="nv-btn nv-ghost" onclick="enSkip()">Skip to results</button>') + '</div>';
    return '<div class="night nv-a" data-night-variant="A" role="dialog" aria-modal="true" aria-label="Election night" aria-describedby="broadcast-race">' +
      '<div class="nbox nva-desk' + (pres ? ' nva-pres' : '') + '">' +
      '<header class="nva-mast"><div class="nva-brand"><span class="nva-live ' + live + '"><i aria-hidden="true"></i>' + (env.fin ? "FINAL" : called ? "DECIDED" : "LIVE") + '</span>' +
      '<span class="nva-brandname">' + (typeof fedWord==='function' ? fedWord() : 'Federalis') + ' <small>Election Desk</small></span></div><span class="nva-edition">' + escH(String(en.yr == null ? "" : en.yr)) + (en.yr != null ? " · " : "") + 'Election night</span></header>' +
      '<div class="nva-race"><div><span class="nva-kicker">' + escH(raceKicker) + '</span>' +
      '<h2 id="broadcast-race">' + escH(titleOf(en)) + '</h2>' + placeA(en) + '</div><div class="nva-batch"><span>' + (env.fin ? "Count complete" : "Counting in progress") + '</span><b>' + escH(batchText(env)) + '</b></div>' + acts + '</div>' +
      reportingA(env) + body + countStrip(env) + '<div class="nv-sr" role="status" aria-live="polite">' + escH(statusText(env)) + '</div></div></div>';
  }

  // ---------- B: political results dossier ----------
  function leaderLineB(lead) {
    if (!lead) return "Awaiting first returns";
    const tied = lead.margin != null && Math.abs(lead.margin) < 0.05;
    if (tied) return "Level at " + f1H(lead.v) + "%";
    if (lead.margin == null) return lead.c.n + " is the only share recorded";
    return lead.c.n + " leads by " + f1H(lead.margin) + " points";
  }
  function bCount(en, env, list) {
    const pctText = env.pct == null ? "—" : Math.round(env.pct) + "%";
    let main = "";
    if (env.pres) {
      const ev = evData(env) || { D: 0, R: 0, I: 0 };
      const sd = presStateData(env);
      const calledAll = sd.seen.filter(function(id){ return sd.res && sd.res[id]; });
      const called = calledAll.slice(-6).reverse();
      const rows = called.map(function(id){
        const r = sd.res[id], e = stateEV(id);
        return '<tr><td>' + escH(snH(id)) + '</td><td><span class="nvb-party nvb-p-' + pClass(r.w) + '">' + escH(String(r.w)) + '</span></td><td class="num">' +
          (e != null ? e : "—") + '</td><td class="num">' + (num(r.sh) != null ? f1H(r.sh) + "%" : "—") + '</td></tr>';
      }).join("");
      main = '<div class="nvb-lead"><span>Electoral votes called</span><b>' + ev.D + ' D · ' + ev.R + ' R' + (ev.I ? ' · ' + ev.I + ' I' : '') + '</b><small>' +
        Math.max(0, 538 - ev.D - ev.R - ev.I) + ' uncalled of 538</small></div>' +
        '<div class="nvb-table-wrap"><table class="nvb-table" aria-label="Latest state calls reported so far"><thead><tr><th scope="col">State</th><th scope="col">Called for</th><th scope="col" class="num">EV</th><th scope="col" class="num">D share</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="4">No states have been called yet.</td></tr>') + '</tbody></table></div>' +
        (calledAll.length > 6 ? '<p class="nvb-muted">Showing the latest 6 of ' + calledAll.length + ' state calls reported so far.</p>' : '');
    } else {
      const shares = sharesFor(env, false), lead = leaderOf(list, shares);
      const rows = list.length ? list.map(function(c){
        const v = shares ? num(shares[c.p]) : null;
        return '<tr><td>' + escH(c.n) + '</td><td>' + escH(pnH(c.p)) + '</td><td class="num">' + (v == null ? "—" : f1H(v) + "%") + '</td></tr>';
      }).join("") : '<tr><td colspan="3">Candidate returns are unavailable for this race.</td></tr>';
      main = '<div class="nvb-lead"><span>Count at this stage</span><b>' + escH(leaderLineB(lead)) + '</b></div>' +
        '<table class="nvb-table" aria-label="Vote share at the current reporting stage"><thead><tr><th scope="col">Candidate</th><th scope="col">Party</th><th scope="col" class="num">Reported share</th></tr></thead><tbody>' + rows + '</tbody></table>';
    }
    const ledger = env.fr.slice(0, env.T).map(function(f, i){
      const p = f && num(f.pct) != null ? Math.round(num(f.pct)) + "%" : "—";
      const note = f && f.note ? String(f.note) : "Reporting batch received.";
      return '<li><span class="nvb-ledger-n">' + String(i + 1).padStart(2, "0") + '</span><span class="nvb-ledger-p">' + p + '</span><span class="nvb-ledger-t">' + escH(note) + '</span></li>';
    }).join("");
    return '<div class="nvb-count"><div class="nvb-statusline"><div><span>' + escH(reportingLabel(env)) + '</span><b>' + pctText + '</b></div>' +
      '<div><span>Reporting</span><b>' + escH(batchText(env)) + '</b></div><div><span>Status</span><b>' + (env.T > 0 ? "Count in progress" : "Awaiting first return") + '</b></div></div>' +
      meterH(env, "nvb-meter") + '<div class="nvb-two"><section><h3>Count at this stage</h3>' + main + '</section>' +
      '<section><h3>Reporting ledger</h3>' + (ledger ? '<ol class="nvb-ledger">' + ledger + '</ol>' : '<p class="nvb-muted">The first reporting batch has not arrived.</p>') + '</section></div>' +
      '<div class="nvb-controls"><button type="button" id="election-step" class="nv-btn" onclick="electionReportStep()">' + (env.cur.hold && en.ro ? (en.ro.k === "run" ? "Go to the runoff, " + dayH(en.ro.day) : "Count the next choices") : "Next report") + '</button>' +
      '<button type="button" id="election-skip" class="nv-btn nv-ghost" onclick="enSkip()">Skip to results</button></div></div>';
  }
  function bFinal(en, env, list) {
    const kind = personalKind(en);
    const party = winnerPartyLabel(en);
    const cons = consText(en);
    const kicker = kind === "win" ? "Victory" : kind === "loss" ? "Defeat" : kind === "primary" ? "Primary defeat" : kind === "not-ballot" ? "Not on the November ballot" : kind === "other" ? "Race result" : "Result";
    const personal = kind === "win" ? "You won this race." : kind === "loss" ? "You lost this race." : kind === "primary" ? "You were eliminated in the primary and were not on the November ballot." : kind === "not-ballot" ? "You were not on the November ballot." : kind === "other" ? "This was not your race on the ballot." : "Result recorded.";
    const finalShares = finalSharePct(en, env.fr);
    let perf = "";
    if (onBallot(en)) {
      perf += '<div class="nvb-performance"><div><span>Your final share</span><b>' + f1H(en.myShare) + '%</b></div>' +
        (num(en.myPoll) != null ? '<div><span>Last published poll</span><b>' + f1H(en.myPoll) + '%</b></div>' : '') +
        '<div><span>Result</span><b>' + (kind === "win" ? "Won" : kind === "loss" ? "Lost" : "Recorded") + '</b></div></div>';
    } else if (en.mine) {
      perf += '<div class="nvb-performance"><div><span>Your status</span><b>' + (kind === "primary" ? "Eliminated in the primary" : "Not on the November ballot") + '</b></div></div>';
    }
    if (env.pres) {
      const ev = evData(env);
      const sd = presStateData(env);
      const rows = list.length ? list.map(function(c){
        const evc = ev ? num(ev[c.p]) : null;
        const share = finalShares ? num(finalShares[c.p]) : null;
        const win = en.wp ? c.p === en.wp : c.n === en.w;
        return '<tr><td>' + escH(c.n) + '</td><td>' + escH(pnH(c.p)) + '</td><td class="num">' + (evc != null ? evc : "—") + '</td><td class="num">' +
          (share != null ? f1H(share) + "%" : "—") + '</td><td>' + (win ? "Winner" : "") + '</td></tr>';
      }).join("") : '<tr><td colspan="5">Candidate returns are unavailable for this race.</td></tr>';
      perf += '<table class="nvb-table" aria-label="Final electoral and popular vote"><thead><tr><th scope="col">Candidate</th><th scope="col">Party</th><th scope="col" class="num">Electoral votes</th><th scope="col" class="num">Popular share</th><th scope="col">Result</th></tr></thead><tbody>' + rows + '</tbody></table>';
      if (ev) perf += '<p class="nvb-close"><span>Electoral College</span> ' + ev.D + ' Democratic · ' + ev.R + ' Republican' + (ev.I ? ' · ' + ev.I + ' independent' : '') + ' · 538 total, 270 to win.</p>';
      if (Array.isArray(en.close) && en.close.length) perf += '<p class="nvb-close"><span>Closest states</span> ' + en.close.slice(0, 6).map(function(x){ return '<b>' + escH(x) + '</b>'; }).join(" · ") + '</p>';
      if (sd.total && sd.total !== sd.seen.length) perf += '<p class="nvb-muted">' + sd.seen.length + ' of ' + sd.total + ' state returns were recorded in the final batch.</p>';
    } else if (finalShares && list.length) {
      const rows = list.map(function(c){
        const share = num(finalShares[c.p]);
        const win = en.wp ? c.p === en.wp : c.n === en.w;
        const you = isPlayerCand(en, c.n);
        return '<tr><td>' + escH(c.n) + (you ? ' <small>(You)</small>' : '') + '</td><td>' + escH(pnH(c.p)) + '</td><td class="num">' + (share != null ? f1H(share) + "%" : "—") + '</td><td>' + (win ? "Winner" : "") + '</td></tr>';
      }).join("");
      perf += '<table class="nvb-table" aria-label="Final vote share"><thead><tr><th scope="col">Candidate</th><th scope="col">Party</th><th scope="col" class="num">Final share</th><th scope="col">Result</th></tr></thead><tbody>' + rows + '</tbody></table>';
      const lead = leaderOf(list, finalShares);
      if (lead && lead.margin != null) perf += '<p class="nvb-close"><span>Final margin</span> ' + escH(lead.c.n) + ' by ' + f1H(lead.margin) + ' points.</p>';
    }
    const bl = blocs(en);
    if (bl.length) {
      perf += '<h5 class="nvb-subhead">Vote by community</h5><table class="nvb-table" aria-label="Democratic share by community"><thead><tr><th scope="col">Areas</th><th scope="col" class="num">Democratic share</th><th scope="col" class="num">Share of vote</th></tr></thead><tbody>' +
        bl.map(function(b){ return '<tr><td>' + escH(b.name) + '</td><td class="num">' + (b.D != null ? f1H(b.D) + "%" : "—") + '</td><td class="num">' + (b.share != null ? Math.round(b.share) + "%" : "—") + '</td></tr>'; }).join("") + '</tbody></table>';
    }
    const poll = pollNote(en);
    if (poll) perf += '<p class="nvb-poll">' + escH(poll) + '</p>';

    const career = careerData();
    let context = "";
    if (career) {
      const facts = [];
      if (career.office) facts.push('<div><span>Office held after this election</span><b>' + escH(career.office) + '</b></div>');
      if (career.acc != null) facts.push('<div><span>Enacted laws on record</span><b>' + career.acc + '</b></div>');
      if (career.lost != null && career.lost > 0) facts.push('<div><span>Election defeats on record</span><b>' + career.lost + '</b></div>');
      const hist = career.car.map(function(x){
        return '<li><span>' + escH(x && x.q != null ? carWhen(x.q) : "") + '</span><p>' + escH(String(x && x.t != null ? x.t : "")) + '</p></li>';
      }).join("");
      context = (facts.length ? '<div class="nvb-context-grid">' + facts.join("") + '</div>' : "") +
        (hist ? '<ol class="nvb-history" aria-label="Career election record">' + hist + '</ol>' : '<p class="nvb-muted">No earlier election entries are on record.</p>');
    }
    const items = sumItems(en);
    const other = items.length ? '<section class="nvb-section"><h4>National and other results</h4><div class="nvb-items">' + items.map(function(x){
      return '<article class="nvb-item"><h5>' + escH(x[0]) + '</h5><p>' + escH(x[1]) + '</p></article>';
    }).join("") + '</div></section>' : '';

    return '<div class="res broadcast-result nvb-result">' +
      '<div class="nvb-verdict"><div class="nvb-verdict-head"><div><span class="nvb-kicker">Official result' + (party ? ' · ' + escH(party) : '') + '</span>' +
      '<h3 id="broadcast-winner">' + escH(resultWins(en)) + '</h3></div><span class="nvb-verdict-tag nvb-k-' + kind + '">' + escH(kicker) + '</span></div>' +
      '<p class="nvb-personal nvb-k-' + kind + '"><b>' + escH(kicker) + '.</b> ' + escH(personal) + (onBallot(en) ? ' Your final share was <b>' + f1H(en.myShare) + '%</b>.' : '') + '</p>' +
      (cons ? '<p class="nvb-cons">' + escH(cons) + '</p>' : '') + (en.chs && en.chs.t ? '<p class="nvb-cons"><b>' + escH(en.chs.h) + '.</b> ' + escH(en.chs.t) + '</p>' : '') + '</div>' +
      '<section class="nvb-section"><h4>Electoral performance</h4>' + perf + '</section>' +
      '<section class="nvb-section"><h4>Political consequences and record</h4>' + (context || '<p class="nvb-muted">No career archive data is available for this result.</p>') + '</section>' +
      other +
      '<div class="nvb-controls nvb-final-controls"><button type="button" class="nv-btn nv-primary" aria-describedby="broadcast-winner" onclick="enClose()">Continue</button></div></div>';
  }
  function nightB(en) {
    callTimer();
    const env = normalize(en);
    const list = candidateList(en, env.fr);
    const pctText = env.pct == null ? "—" : Math.round(env.pct) + "%";
    return '<div class="night nv-b" data-night-variant="B" role="dialog" aria-modal="true" aria-label="Election night" aria-describedby="nv-b-title">' +
      '<div class="nbox nvb-sheet">' +
      '<header class="nvb-mast"><div class="nvb-brand"><span class="nvb-org">' + '<b>' + (typeof fedWord==='function' ? fedWord() : 'Federalis') + '</b> · Political Results Dossier</span><span class="nvb-sub">' + (env.fin ? "Final return" : "Count in progress") + (en.yr != null ? ' · ' + escH(String(en.yr)) : '') + '</span></div>' +
      '<div class="nvb-filestrip"><div><span>Race</span><b>' + escH(knH(en.k)) + '</b></div><div><span>Reporting</span><b>' + pctText + '</b></div><div><span>Status</span><b>' + (env.fin ? "Called" : "Live count") + '</b></div></div></header>' +
      '<div class="nvb-titleblock"><span class="nvb-kicker">' + (env.fin ? "Official result" : "Live count") + '</span><h2 id="nv-b-title">' + escH(titleOf(en)) + '</h2>' +
      '<p class="nvb-deck">' + (env.fin ? 'The count is final' + (env.hasFrames ? ' after ' + batches(env) + ' reporting batches' : '') + '.' : 'Actual returns are added batch by batch; no projection is shown.') + (en.mine && !onBallot(en) ? (personalKind(en) === "primary" ? ' You were eliminated in the primary and are not on the November ballot.' : ' You were not on the November ballot.') : '') + '</p></div>' +
      (env.fin ? bFinal(en, env, list) : bCount(en, env, list)) +
      '<div class="nv-sr" role="status" aria-live="polite">' + escH(statusText(env)) + '</div></div></div>';
  }

  root.nightH = function nightViewH(){
    let en = null;
    try { en = (typeof G !== "undefined" && G) ? G.en : null; } catch (e) {}
    const v = activeVariant();
    const current = v === "A" && en && !en.seen && !en.none ? en : null;
    if (stripNight !== current) {
      stripNight = current;
    }
    const html = !v || !en || en.seen || en.none ? BASE() : v === "A" ? nightA(en) : nightB(en);
    // Each batch redraws the page. A night already on screen must not play its opening fade again, nor a result that is already up its entrance (night.css).
    const up = typeof document !== "undefined" && document.querySelector ? document.querySelector(".night") : null;
    return html && up ? html.replace('class="night', 'class="night nv-up' + (up.querySelector && up.querySelector(".nva-result") ? " nv-told" : "")) : html;
  };
})(typeof window !== "undefined" ? window : globalThis);
