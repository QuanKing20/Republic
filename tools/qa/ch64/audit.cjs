"use strict";
// CH64 independent gameplay and political outcome audit.
// Builds nothing; drives the CH61 offline desktop package with real Chromium clicks.
// Evidence: docs/ch64/journey-evidence.json + docs/ch64/shots/*.jpg
// Usage: NODE_PATH=<node_modules with playwright> node tools/qa/ch64/audit.cjs
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..", "..", "..");
const GAME = path.join(ROOT, "dist", "ChamberV84Consolidated", "Game");
const URL = pathToFileURL(path.join(GAME, "index.html")).href + "?ch42=off";
const OUT = path.join(ROOT, "docs", "ch64");
const OUTNAME = ((process.argv.find(a => a.startsWith("--out=")) || "").slice(6)) || "journey-evidence.json";
const EVIDENCE = path.join(OUT, OUTNAME);
const SHOTS = path.join(OUT, "shots");
fs.mkdirSync(SHOTS, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clean = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();

async function snapState(p) {
  return await p.evaluate(() => {
    const round = x => (x == null || !Number.isFinite(+x)) ? x : Math.round(+x * 100) / 100;
    const visText = sel => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\s+/g, " ").trim().slice(0, 900) : null; };
    const s = G && G.S && G.S[G.home] ? G.S[G.home] : null;
    const out = {
      q: G ? G.n.q : null, date: typeof dt === "function" ? dt() : null, rngState: typeof R !== "undefined" ? R : null,
      name: G && G.me ? G.me.nm : null, party: G && G.me ? G.me.p : null, home: G && G.home, off: G ? G.off : null,
      cap: G ? G.cap : null, cash: round(G && G.cash), nid: round(G && G.me && G.me.nid), fav: round(G && G.me && G.me.fav),
      approval: (() => { try { return round(appr()) } catch (e) { return null } })(),
      plat: G ? (G.plat || []).slice() : null, signatures: G && G.me && G.me.gr ? G.me.gr.sig : null,
      camp: G && G.camp && !G.camp.dead ? {
        k: G.camp.k, yr: G.camp.yr, ph: G.camp.ph, cash: round(G.cash), fl: G.camp.fl, fee: G.camp.fee,
        cs: G.camp.cs && G.me ? G.camp.cs[G.me.id] : null,
        primary: (() => { try { const C = G.camp, p = G.me.p; const x = typeof pst === "function" ? pst(C) : null; return x ? Object.entries(x).map(([id, v]) => ({ id: +id, nm: (typeof who === "function" && (who(+id) || {}).nm) || (id == G.me.id ? G.me.nm : id), v: round(v) })).sort((a, b) => b.v - a.v).slice(0, 6) : null } catch (e) { return null } })(),
        nom: G.camp.nom ? { D: (G.camp.nom.D || {}).nm || null, R: (G.camp.nom.R || {}).nm || null } : null,
        out: G.camp.out || null
      } : null,
      en: G && G.en ? { k: G.en.k, yr: G.en.yr, mine: G.en.mine || null, w: G.en.w, wp: G.en.wp, none: G.en.none || 0, out: G.en.out || null, shares: G.en.shares || null, myPoll: G.en.myPoll, seen: G.en.seen, cons: G.en.cons || null } : null,
      billsMine: G ? [...(G.bills || []), ...(G.done || [])].filter(b => b.sp && b.sp.id == 0 && !b.req).map(b => ({ id: b.id, t: b.t, st: b.st, ch: b.ch, cm: b.cm, why: b.why || null, hn: b.hn || 0, hd: b.hd, fv: b.fv || null, age: b.age || 0, att: round(b.att), prov: (b.p || []).map(x => x.t), hist: (b.hist || []).slice(-4).map(e => e.t), log: ((b.log || []).slice(-4)).map(e => e.t || e) })) : [],
      laws: s ? (s.laws || []).map(l => ({ id: l.id, q: l.q, title: l.title, items: (l.items || []).map(i => ({ p: i.p, st: i.st, out: i.out })) })).slice(-8) : [],
      state: s ? { u: round(s.u), w: round(s.w), pov: round(s.pov), res: round(s.res), rv: round(s.rv), tot: round(s.tot), pop: round(s.pop), lean: round(s.lean), cutT: round(s.cutT), lawCount: (s.laws || []).length, b: s.b ? { edu: round(s.b.edu), hlt: round(s.b.hlt), inf: round(s.b.inf), wel: round(s.b.wel), hou: round(s.b.hou) } : null } : null,
      agenda: visText(".office-agenda"), platformBox: visText(".office-platform, .office-agenda"),
      constituency: visText(".constituency-record"),
      dl: G ? { open: (G.dl || []).filter(d => d.st === "open").length, total: (G.dl || []).length, openList: (G.dl || []).filter(d => d.st === "open").slice(0, 5).map(d => ({ k: d.k, t: d.t, due: d.due, by: d.by, bill: d.bill || null })), statuses: (() => { const c = {}; for (const d of (G.dl || [])) c[d.st] = (c[d.st] || 0) + 1; return c })() } : null,
      word: (() => { try { return round(word()) } catch (e) { return null } })(),
      ex: G && G.ex ? (() => {
        const l = G.off === 1 ? "S" : G.off === 2 ? "F" : null;
        const out = { orders: (G.ex.ord || []).map(o => ({ id: o.id, nm: o.nm, l: o.l, q: o.q, st: o.st, au: round(o.au), bs: o.bs, by: o.by, proc: o.proc || 0 })).slice(-12),
          activeOrders: (G.ex.ord || []).filter(o => o.st === "active").length,
          nom: (G.ex.nom || []).filter(n => n.st === "pick").map(n => ({ id: n.id, l: n.l, ag: n.ag, cands: (n.cands || []).map((m, i) => ({ nm: m.nm, p: m.p, proj: n.proj && n.proj[i] })) })),
          bud: G.ex.bud ? { l: G.ex.bud.l, st: G.ex.bud.st, fy: G.ex.bud.fy, req: G.ex.bud.req, dem: (G.ex.bud.dem || []).map(d => d.t) } : null,
          probes: (G.ex.pr || []).filter(p => p.st !== "done").map(p => ({ ag: p.ag, q: p.q, resp: p.resp || null })) };
        try { out.cabinet = ags(l || "S").map(a => { const h = headOf(a); return { id: a.id, head: h ? h.nm : null, p: h ? h.p : null, perf: round(a.perf), acting: !h }; }); } catch (e) { out.cabinetErr = String(e); }
        return out;
      })() : null,
      ct: G && G.ct ? { open: (G.ct.cs || []).filter(c => c.st !== "closed").length, total: (G.ct.cs || []).length, cases: (G.ct.cs || []).map(c => ({ id: c.id, nm: c.nm, lv: c.lv, st: c.st, res: c.res || null, src: c.src || null, ord: c.ord || null, q: c.q, due: c.due, sub: c.sub, hist: (c.hist || []).slice(-2).map(h => ({ k: h.k, tier: h.tier, vt: h.vt && h.vt[0] ? { y: h.vt[0].y, n: h.vt[0].n } : null })) })).slice(-10), vac: (G.ct.vac || []).length } : null,
      digest: G ? (G.dig || []).slice(0, 4).map(x => x.t) : [],
      inboxOpen: (() => { try { return openI().length } catch (e) { return null } })()
    };
    return out;
  });
}
async function openDetailsForLabel(p, match) {
  for (let i = 0; i < 8; i++) {
    const idx = await p.evaluate(m => {
      const btns = [...document.querySelectorAll("main.view button")].filter(b => { const t = b.textContent.replace(/\s+/g, " ").trim(); return typeof m === "string" ? t === m : new RegExp(m, "i").test(t); });
      for (const b of btns) { let a = b.parentElement; while (a) { if (a.tagName === "DETAILS" && !a.open) { const all = [...document.querySelectorAll("main.view details:not([open])")]; const j = all.indexOf(a); if (j >= 0) return j; } a = a.parentElement; } }
      return null;
    }, match);
    if (idx == null) break;
    const sum = p.locator("main.view details:not([open]) > summary").nth(idx);
    if (!(await sum.count())) break;
    await sum.click(); await p.waitForTimeout(260);
  }
}
async function shot(p, name) {
  const rel = "shots/" + name + ".jpg";
  await p.screenshot({ path: path.join(OUT, rel), type: "jpeg", quality: 84, animations: "disabled" });
  return rel;
}
async function nav(p, label) {
  const b = p.locator("nav button.nv").filter({ hasText: label }).first();
  if (await b.count()) {   await b.click(); await p.waitForTimeout(200); }
}
async function handleOverlays(p, rec, tag) {
  for (let i = 0; i < 12; i++) {
    const mm = p.locator(".mm button.big");
    if (await mm.count()) {
      const txt = await p.locator(".mm").first().innerText().catch(() => "");
      rec.moments.push({ q: (await snapState(p)).q, text: clean(txt).slice(0, 500) });
      await mm.first().click(); await p.waitForTimeout(150); continue;
    }
    const skip = p.locator("#election-skip");
    if (await skip.count()) {
      const txt = await p.evaluate(() => { const e = document.querySelector(".night, .enight, .broadcast, .nva, .nvb, [class*=night]"); return e ? e.innerText : document.body.innerText; });
      rec.nights.push({ q: (await snapState(p)).q, stage: "reports", text: clean(txt).slice(0, 800) });
      await skip.first().click(); await p.waitForTimeout(300); continue;
    }
    const cont = p.locator(".broadcast-result button, .nva-result-foot button, .nv-primary, .nvb-final-controls button").filter({ hasText: /Continue/i });
    if (await cont.count()) {
      const txt = await p.evaluate(() => { const e = document.querySelector(".night, .nva, .nvb, .broadcast, [class*=night]"); return e ? e.innerText : document.body.innerText; });
      rec.nights.push({ q: (await snapState(p)).q, stage: "result", text: clean(txt).slice(0, 1200) });
      await cont.first().click(); await p.waitForTimeout(260); continue;
    }
    const step = p.locator("#election-step");
    if (await step.count()) { await step.first().click(); await p.waitForTimeout(350); continue; }
    break;
  }
}
async function advance(p, rec, tag) {
  const before = await snapState(p);
  await handleOverlays(p, rec, tag);
  const btn = p.locator(".cmd button.big").filter({ hasText: /Advance a quarter/i }).first();
  await btn.click(); await p.waitForTimeout(700);
  await handleOverlays(p, rec, tag);
  const after = await snapState(p);
  const entry = { action: "advance_quarter", qBefore: before.q, qAfter: after.q, capBefore: before.cap, capAfter: after.cap, date: after.date, digest: after.digest };
  rec.actions.push(entry);
  return after;
}
async function newCareer(p, o) {
  await p.getByRole("button", { name: /New career/i }).first().click(); await p.waitForTimeout(260);
  await p.locator("#pfg button.pfo").first().click(); await p.waitForTimeout(140);
  await p.locator("#wnext").click(); await p.waitForTimeout(200);
  await p.locator("#ng-nm").fill(o.name); await p.waitForTimeout(100);
  await p.locator("#wnext").click(); await p.waitForTimeout(200);
  const pb = p.locator(`[data-g="pa"][data-v="${o.party}"]`);
  if (await pb.count()) { if (!(await pb.evaluate(e => e.classList.contains("on")))) await pb.click(); }
  await p.waitForTimeout(150);
  await p.locator("#wnext").click(); await p.waitForTimeout(200);
  const all = ["edu", "hlt", "inf", "wel", "hou"], want = new Set(o.platform);
  for (const k of all) {
    const b = p.locator(`[data-g="pri"][data-v="${k}"]`);
    if (!(await b.count())) continue;
    const on = await b.evaluate(e => e.classList.contains("on"));
    if (want.has(k) !== on) { await b.click(); await p.waitForTimeout(90); }
  }
  await p.locator("#wnext").click(); await p.waitForTimeout(200);
  await p.locator(`[data-g="start"][data-v="${o.start}"]`).click(); await p.waitForTimeout(160);
  await p.locator("#ng-st").selectOption(o.state); await p.waitForTimeout(180);
  await p.locator(`[data-g="se"][data-v="${o.seat}"]`).click(); await p.waitForTimeout(160);
  await p.locator("#wnext").click(); await p.waitForTimeout(220);
  await p.locator("#ng-sd").fill(String(o.seed)); await p.waitForTimeout(100);
  await p.locator("#wnext").click(); await p.waitForTimeout(800);
  for (const re of [/Continue to your desk/i, /Continue with \d/i, /Close briefing/i]) {
    const b = p.getByRole("button", { name: re }).first();
    if (await b.count()) { await b.click().catch(() => {}); await p.waitForTimeout(280); break; }
  }
}
async function answerInboxOnCurrent(p, rec, label) {
  let clicks = 0;
  for (let i = 0; i < 14; i++) {
    const items = await p.evaluate(() => {
      const out = [];
      const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden"; };
      for (const b of document.querySelectorAll('main.view button[onclick^="inboxAct("]')) {
        if (!vis(b) || b.disabled) continue;
        const card = b.closest(".it, article, .xp-B, .xp-J, .c, .n") || b.parentElement;
        out.push({ label: b.textContent.replace(/\s+/g, " ").trim(), onclick: b.getAttribute("onclick"), card: (card ? card.textContent : "").replace(/\s+/g, " ").trim().slice(0, 260) });
      }
      return out;
    });
    if (!items.length) break;
    // Group by item id from onclick inboxAct(id,'opt').
    const groups = {};
    for (const it of items) { const m = it.onclick.match(/inboxAct\(([^,]+),'([^']+)'\)/); if (!m) continue; (groups[m[1]] = groups[m[1]] || []).push({ ...it, id: m[1], oid: m[2] }); }
    const ids = Object.keys(groups); if (!ids.length) break;
    const firstGroup = groups[ids[0]];
    const bad = /^(Decline|No\b|Not yet|Noted|Ignore|Stay out|Leave|Skip|Thank them)/i;
    const good = /(Promise|Agree|Yes|Support|Help|Cooperate|Disclose|Pursue|Choose|Sign|Whip|Go\b|Open|Review|Back|Fund)/i;
    let pick = firstGroup.find(x => good.test(x.label) && !bad.test(x.label)) || firstGroup.find(x => !bad.test(x.label)) || firstGroup[0];
    const before = await snapState(p);
    await p.locator(`main.view button[onclick="${pick.onclick}"]`).first().click().catch(async () => { await p.getByRole("button", { name: pick.label, exact: false }).first().click(); });
    await p.waitForTimeout(230);
    await handleOverlays(p, rec, label);
    const after = await snapState(p);
    const toast = clean(await p.locator(".toast").first().textContent().catch(() => ""));
    rec.actions.push({ action: "inbox_decision", q: before.q, item: pick.card, options: firstGroup.map(x => x.label), chosen: pick.label, toast: toast.slice(0, 300), qAfter: after.q, cap: { before: before.cap, after: after.cap }, cash: { before: before.cash, after: after.cash }, stateChange: { approval: [before.approval, after.approval], word: [before.word, after.word], dlOpen: [before.dl && before.dl.open, after.dl && after.dl.open] } });
    clicks++;
    await nav(p, label); // return to the originating tab if decision navigated away
  }
  return clicks;
}
async function storyActions(p, rec, maxActions, prefs) {
  let done = 0;
  for (let i = 0; i < maxActions; i++) {
    const before = await snapState(p);
    if (before.cap != null && before.cap < 1) break;
    const list = await p.evaluate(() => {
      const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden"; };
      return [...document.querySelectorAll('main.view button[onclick^="sxDo("]')].filter(b => vis(b) && !b.disabled).map(b => ({ label: b.textContent.replace(/\s+/g, " ").trim().slice(0, 140), onclick: b.getAttribute("onclick") }));
    });
    if (!list.length) break;
    const banned = /(Take the quarter off|Stay out|Leave it|Skip|Ignored|Do nothing)/i;
    let pick = null;
    for (const re of prefs) { pick = list.find(x => re.test(x.label) && !banned.test(x.label)); if (pick) break; }
    if (!pick) pick = list.find(x => !banned.test(x.label));
    if (!pick) break;
    await p.locator(`main.view button[onclick="${pick.onclick}"]`).first().click();
    await p.waitForTimeout(260);
    await handleOverlays(p, rec, "Stories");
    const after = await snapState(p);
    const toast = clean(await p.locator(".toast").first().textContent().catch(() => ""));
    rec.actions.push({ action: "story_action", q: before.q, label: pick.label, onclick: pick.onclick, toast: toast.slice(0, 300), cap: { before: before.cap, after: after.cap }, cash: { before: before.cash, after: after.cash }, nid: [before.nid, after.nid], approval: [before.approval, after.approval] });
    done++;
    await nav(p, "Stories");
  }
  return done;
}

async function runJ1(browser, rec) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(12000);
  p.on("pageerror", e => rec.errors.push("J1: " + e.message));
  p.on("dialog", d => d.accept());
  await p.goto(URL); await p.waitForTimeout(350);
  await newCareer(p, { name: "Maya Brooks", party: "D", platform: ["edu", "hlt", "hou"], start: "organizer", state: "OH", seat: "safe", seed: 101 });
  rec.start = await snapState(p);
  rec.screenshots.push(await shot(p, "j1-01-organizer-start"));
  const prefs = [/Knock doors/i, /Ask .*run your neighborhood team/i, /Host a house meeting/i, /Hold a kitchen-table fundraiser/i, /Speak at the public meeting/i, /Start a petition/i, /Take the story to the local paper/i, /Bring in the/i, /Work the county party/i, /Take a precinct/i, /Write for the local paper/i, /Start a /i, /Tell the story/i, /Present a detailed plan/i, /Press .* on the record/i, /Stay positive/i, /Pledge to back/i, /Disclose it yourself/i, /Give the reporter a full statement/i, /Seek the .* endorsement/i, /Interview with the newspaper/i];
  // q0 setup: signatures + file by real clicks, then remaining slots on real grassroots actions.
  await nav(p, "Office");
  for (let i = 0; i < 3; i++) {
    const b = p.getByRole("button", { name: /Collect ballot signatures/i }).first();
    if (!(await b.count()) || await b.isDisabled()) break;
    const before = await snapState(p);
    await b.click(); await p.waitForTimeout(260);
    const after = await snapState(p);
    const toast = clean(await p.locator(".toast").first().textContent().catch(() => ""));
    rec.actions.push({ action: "petition_signatures", q: before.q, label: "Collect ballot signatures", toast: toast.slice(0, 250), before: { sig: before.signatures, cap: before.cap }, after: { sig: after.signatures, cap: after.cap } });
  }
  await answerInboxOnCurrent(p, rec, "Office");
  await nav(p, "Elections"); await p.waitForTimeout(250);
  // Select the State legislative seat card and declare/fill.
  const seatCard = p.locator("main.view button.cdc").filter({ hasText: /State legislative seat/i }).first();
  if (await seatCard.count()) { await seatCard.click(); await p.waitForTimeout(250); }
  const decl = p.locator("main.view button").filter({ hasText: /Declare candidacy/i }).first();
  if (await decl.count()) {
    await decl.click(); await p.waitForTimeout(250);
    const file = p.locator("main.view button").filter({ hasText: /File as a candidate/i }).first();
    if (await file.count()) {
      const before = await snapState(p);
      await file.click(); await p.waitForTimeout(350);
      const after = await snapState(p);
      const toast = clean(await p.locator(".toast").first().textContent().catch(() => ""));
      rec.actions.push({ action: "file_candidacy", q: before.q, toast, before: { camp: before.camp, sig: before.signatures }, after: { camp: after.camp, sig: after.signatures } });
      rec.screenshots.push(await shot(p, "j1-02-filed-ballot"));
    }
  }
  await nav(p, "Stories"); await storyActions(p, rec, 4, prefs);
  // 8 more quarter advances -> through Q1 2029 (9 quarters q0..q8).
  for (let step = 1; step <= 8; step++) {
    console.log("J1 step", step);
    await nav(p, "Office");
    const st = await advance(p, rec, "Office");
    if (step === 1) rec.screenshots.push(await shot(p, "j1-03-office-q2-2027"));
    await answerInboxOnCurrent(p, rec, "Office");
    // campaign actions via real Elections buttons
    await nav(p, "Elections"); await p.waitForTimeout(200);
    let s0 = await snapState(p);
    await openDetailsForLabel(p, "Raise campaign funds");
    if (step === 2) rec.screenshots.push(await shot(p, "j1-04-elections-campaign"));
    if (step === 5) rec.screenshots.push(await shot(p, "j1-05-elections-q3-2028"));
    // If not filed yet and signatures are enough, use the real candidacy flow.
    if (!s0.camp && (s0.signatures || 0) >= 100) {
      const sc = p.locator("main.view button.cdc").filter({ hasText: /State legislative seat/i }).first();
      if (await sc.count()) { await sc.click(); await p.waitForTimeout(200); }
      const d = p.locator("main.view button").filter({ hasText: /Declare candidacy/i }).first();
      if (await d.count()) { await d.click(); await p.waitForTimeout(200); const f = p.locator("main.view button").filter({ hasText: /File as a candidate/i }).first(); if (await f.count()) { await f.click(); await p.waitForTimeout(300); } }
    }
    // Campaign actions from the brief: real clicks on commit buttons.
    for (let k = 0; k < 4; k++) {
      const s1 = await snapState(p); if (!s1.camp || s1.cap < 1) break;
      const btns = await p.evaluate(() => { const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden"; }; return [...document.querySelectorAll("main.view .career-task button, main.view button")].filter(b => vis(b) && !b.disabled && /^(Raise campaign funds|Strengthen field organization|Meet voters|Prepare for the debate|Buy record advertising)$/i.test(b.textContent.replace(/\s+/g, " ").trim())).map(b => ({ label: b.textContent.replace(/\s+/g, " ").trim(), onclick: b.getAttribute("onclick") })); });
      const order = [/^Raise campaign funds$/i, /^Prepare for the debate$/i, /^Buy record advertising$/i, /^Meet voters$/i, /^Strengthen field organization$/i];
      let pick = null; for (const re of order) { pick = btns.find(x => re.test(x.label)); if (pick) break; }
      if (!pick) break;
      await openDetailsForLabel(p, pick.label);
      const before = await snapState(p);
      const tgt = p.locator("main.view .career-task button").filter({ hasText: pick.label }).first();
      if (await tgt.count()) await tgt.click(); else await p.locator("main.view button").filter({ hasText: pick.label }).first().click();
      await p.waitForTimeout(320);
      await handleOverlays(p, rec, "Elections");
      const after = await snapState(p);
      const toast = clean(await p.locator(".toast").first().textContent().catch(() => ""));
      rec.actions.push({ action: "campaign_action", q: before.q, label: pick.label, toast: toast.slice(0, 260), before: { cap: before.cap, cash: before.cash, camp: before.camp }, after: { cap: after.cap, cash: after.cash, camp: after.camp } });
    }
    // More story choices with any remaining schedule slots.
    await nav(p, "Stories"); await storyActions(p, rec, 5, prefs);
    rec.quarters.push(await snapState(p));
    if (global.EVWRITE) global.EVWRITE();
    if (step === 7) {
      await nav(p, "Elections"); await p.waitForTimeout(200);
      rec.screenshots.push(await shot(p, "j1-06-election-quarter-elections"));
    }
    // If an election result was recorded, keep the result screenshot and note it.
    const sEnd = await snapState(p);
    if (sEnd.en && !rec.electionSeen) {
      rec.electionSeen = true;
      await nav(p, "Elections"); await p.waitForTimeout(250);
      rec.screenshots.push(await shot(p, "j1-07-official-result"));
    }
  }
  rec.end = await snapState(p);
  await nav(p, "Elections"); await p.waitForTimeout(250);
  rec.screenshots.push(await shot(p, "j1-08-final-elections"));
  await nav(p, "Office"); await p.waitForTimeout(200);
  rec.screenshots.push(await shot(p, "j1-09-final-office"));
  rec.finalText = clean(await p.locator("main.view").innerText().catch(() => "")).slice(0, 1200);
  await ctx.close();
}

async function runJ2(browser, rec) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(12000);
  p.on("pageerror", e => rec.errors.push("J2: " + e.message));
  p.on("dialog", d => d.accept());
  await p.goto(URL); await p.waitForTimeout(350);
  await newCareer(p, { name: "Daniel Reed", party: "D", platform: ["edu", "hlt", "inf"], start: "office", state: "CA", seat: "safe", seed: 202 });
  rec.start = await snapState(p);
  rec.screenshots.push(await shot(p, "j2-01-legislator-start"));
  await nav(p, "Office");
  rec.startConstituency = (await snapState(p)).constituency;
  rec.startAgenda = (await snapState(p)).agenda;
  // Draft a bill through the real drafting desk.
  await nav(p, "Drafting"); await p.waitForTimeout(250);
  await p.locator("#ttl").fill("Classroom Investment Act");
  await p.locator("#tx").fill("Spend $300 million on education. Raise the corporate tax by 0.5 points.");
  await p.getByRole("button", { name: /Analyze bill/i }).click(); await p.waitForTimeout(450);
  const analysisText = clean(await p.locator("main.view").innerText());
  rec.actions.push({ action: "analyze_bill", q: (await snapState(p)).q, title: "Classroom Investment Act", text: "Spend $300 million on education. Raise the corporate tax by 0.5 points.", excerpt: analysisText.slice(0, 1500), rejected: /Rejected:/i.test(analysisText), voteLine: (analysisText.match(/[^.]*would vote Yea[^.]*/) || [""])[0] });
  rec.screenshots.push(await shot(p, "j2-02-draft-analysis"));
  const review = p.getByRole("button", { name: /Review for introduction/i }).first();
  if (await review.count() && !(await review.isDisabled())) {
    await review.click(); await p.waitForTimeout(300);
    const fileBtn = p.getByRole("button", { name: /File this bill/i }).first();
    if (await fileBtn.count()) {
      const before = await snapState(p);
      await fileBtn.click(); await p.waitForTimeout(450);
      const after = await snapState(p);
      rec.actions.push({ action: "file_bill", q: before.q, before: { bills: before.billsMine }, after: { bills: after.billsMine }, toast: clean(await p.locator(".toast").first().textContent().catch(() => "")) });
      rec.screenshots.push(await shot(p, "j2-03-bill-filed-chamber"));
    }
  }
  // Campaign the bill across 11 quarter advances (q0 -> q11, Q4 2029).
  for (let step = 1; step <= 11; step++) {
    console.log("J2 step", step);
    await nav(p, "Office");
    await advance(p, rec, "Office");
    await answerInboxOnCurrent(p, rec, "Office");
    // capture agenda/promise status before and after the quarter's work
    const oSnap = await snapState(p);
    if (step === 1) { rec.agendaAfterIntro = oSnap.agenda; rec.screenshots.push(await shot(p, "j2-04-office-agenda-in-progress")); }
    // Work the bill on the Chamber tab with real clicks: witnesses, meetings, whipping, amendments, floor actions.
    await nav(p, "Chamber"); await p.waitForTimeout(250);
    for (let round = 0; round < 3; round++) {
      const mineCards = p.locator("main.view .bc").filter({ hasText: /Classroom Investment Act/i });
      if (!(await mineCards.count())) break;
      const card = mineCards.first();
      const openBtn = card.getByRole("button", { name: /Run the campaign|Open bill|Close campaign/i }).first();
      if (await openBtn.count() && /Run the campaign|Open bill/i.test(await openBtn.textContent())) { await openBtn.click(); await p.waitForTimeout(280); }
      // witnesses: pick up to three "for" checkboxes by real clicks
      const wits = p.locator("main.view label.wt");
      if (await wits.count()) {
        let tried = 0;
        for (let wi = 0; wi < await wits.count() && tried < 3; wi++) {
          const lab = wits.nth(wi);
          const txt = clean(await lab.innerText());
          if (!/▲ for/.test(txt)) continue;
          const cb = lab.locator("input[type=checkbox]").first();
          if (await cb.count() && !(await cb.isChecked())) {
            const before = await snapState(p);
            await lab.click(); await p.waitForTimeout(240);
            rec.actions.push({ action: "select_witness", q: before.q, witness: txt.slice(0, 180), bill: (await snapState(p)).billsMine[0] || null });
            tried++;
          }
        }
      }
      // talk to chair / swing members (real meeting flow)
      const talks = p.locator('main.view button[onclick^="talk("]');
      const tcount = await talks.count();
      for (let ti = 0; ti < Math.min(tcount, 1); ti++) {
        const sNow = await snapState(p);
        if (sNow.cap < 1) break;
        const tbtn = p.locator('main.view button[onclick^="talk("]').nth(ti);
        if (!(await tbtn.count())) break;
        const before = await snapState(p);
        await tbtn.click(); await p.waitForTimeout(350);
        const meetText = clean(await p.locator("section.cvx").innerText().catch(() => ""));
        let responses = [];
        for (let mi = 0; mi < 3; mi++) {
          const opts = await p.evaluate(() => [...document.querySelectorAll("section.cvx .cho button")].filter(b => !b.disabled).map(b => ({ label: b.textContent.replace(/\s+/g, " ").trim(), onclick: b.getAttribute("onclick") })));
          const pick = opts.find(o => !/End meeting|Leave|Back|Not now|Decline/i.test(o.label)) || opts[0];
          if (!pick) break;
          responses.push(pick.label);
          await p.locator(`section.cvx .cho button[onclick="${pick.onclick}"]`).first().click(); await p.waitForTimeout(300);
        }
        const end = p.locator("section.cvx button").filter({ hasText: /End meeting/i }).first();
        const afterMeetText = clean(await p.locator("section.cvx").innerText().catch(() => ""));
        if (await end.count()) { await end.click(); await p.waitForTimeout(300); }
        const after = await snapState(p);
        rec.actions.push({ action: "meeting", q: before.q, excerpt: meetText.slice(0, 500), responses, meetingEnd: afterMeetText.slice(0, 700), cap: [before.cap, after.cap], bills: after.billsMine });
        if (!(await p.locator("main.view").filter({ hasText: /Classroom Investment Act/i }).count())) break;
        // reopen card if meeting returned to chamber root
        const oc = p.locator("main.view .bc").filter({ hasText: /Classroom Investment Act/i }).first().getByRole("button", { name: /Run the campaign|Open bill/i }).first();
        if (await oc.count()) { await oc.click(); await p.waitForTimeout(220); }
      }
      // If a floor vote or simple step button is offered in our card, click it (e.g. Whip/Let it ride handled in inbox; here floor actions).
      const cardButtons = await card.locator("button").evaluateAll(bs => bs.filter(b => !b.disabled).map(b => ({ label: b.textContent.replace(/\s+/g, " ").trim(), onclick: b.getAttribute("onclick") })).filter(b => /^(Whip the vote|Let it ride|Press|Schedule|Talk|Offer|Rally|Withdraw|Close campaign)$/i.test(b.label)).slice(0, 2));
      for (const cb of cardButtons) {
        if (/Withdraw/i.test(cb.label)) continue;
        if (/^Talk$/i.test(cb.label)) continue;
        const before = await snapState(p);
        await card.locator(`button[onclick="${cb.onclick}"]`).first().click().catch(() => {});
        await p.waitForTimeout(320);
        await handleOverlays(p, rec, "Chamber");
        const after = await snapState(p);
        rec.actions.push({ action: "bill_button", q: before.q, label: cb.label, onclick: cb.onclick, billBefore: before.billsMine[0] || null, billAfter: after.billsMine[0] || null });
      }
      break;
    }
    // Check state and promise/agenda panels (read only); take key screenshots.
    const sNow = await snapState(p);
    if (step === 3) { rec.screenshots.push(await shot(p, "j2-05-chamber-after-hearing")); }
    const bill = sNow.billsMine[0];
    if (bill && /law|dead|exec/.test(bill.st) && !rec.outcomeShot) {
      rec.outcomeShot = true;
      await nav(p, "Chamber"); await p.waitForTimeout(250);
      rec.screenshots.push(await shot(p, "j2-06-bill-outcome"));
    }
    await nav(p, "Laws"); await p.waitForTimeout(200);
    const lawText = clean(await p.locator("main.view").innerText().catch(() => ""));
    if (/Classroom Investment Act/i.test(lawText) && !rec.lawShot) {
      rec.lawShot = true;
      rec.screenshots.push(await shot(p, "j2-07-law-enacted"));
    }
    await nav(p, "Office"); await p.waitForTimeout(200);
    rec.quarters.push(await snapState(p));
    if (global.EVWRITE) global.EVWRITE();
    const sCheck = await snapState(p);
    if (step === 11) rec.screenshots.push(await shot(p, "j2-08-office-final-agenda"));
  }
  rec.end = await snapState(p);
  rec.endConstituency = (await snapState(p)).constituency;
  rec.endAgenda = (await snapState(p)).agenda;
  await nav(p, "Office"); await p.waitForTimeout(200);
  rec.screenshots.push(await shot(p, "j2-09-office-final"));
  await nav(p, "Laws"); await p.waitForTimeout(200);
  rec.screenshots.push(await shot(p, "j2-10-laws-final"));
  rec.lawsText = clean(await p.locator("main.view").innerText().catch(() => "")).slice(0, 1400);
  await ctx.close();
}

async function runJ3(browser, rec) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(12000);
  p.on("pageerror", e => rec.errors.push("J3: " + e.message));
  p.on("dialog", d => d.accept());
  await p.goto(URL); await p.waitForTimeout(350);
  await newCareer(p, { name: "Elena Vasquez", party: "R", platform: ["edu", "inf", "wel"], start: "office", state: "WI", seat: "safe", seed: 303 });
  // Controlled synthetic governor profile: same documented QA fixture used elsewhere, clearly labeled.
  await p.evaluate(() => { G.intro = 0; G.inbox = G.inbox || []; G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 4; MN.on = 0; tab = "Office"; render(); });
  await p.waitForTimeout(350);
  rec.fixture = "Synthetic designed starting role, not a natural election result: newGame(WI, R, seed 303, sitting legislator) then the documented QA fixture G.off=1; syncSeat(); setExec('gov', G.me); G.cap=4. Every action after this setup is a real Chromium click.";
  rec.start = await snapState(p);
  await nav(p, "Executive"); await p.waitForTimeout(300);
  rec.screenshots.push(await shot(p, "j3-01-governor-executive-start"));
  // Helper to nominate a likely-confirmed candidate by real click.
  async function nominate() {
    const before = await snapState(p);
    const cands = p.locator("main.view .cand").filter({ hasText: /likely confirmed/i });
    if (await cands.count()) {
      const c = cands.first(); const txt = clean(await c.innerText());
      await c.getByRole("button", { name: /Nominate/i }).click(); await p.waitForTimeout(360);
      const after = await snapState(p);
      const toast = clean(await p.locator(".toast").first().textContent().catch(() => ""));
      rec.actions.push({ action: "nominate", q: before.q, candidate: txt.slice(0, 280), toast: toast.slice(0, 300), nomBefore: before.ex && before.ex.nom, nomAfter: after.ex && after.ex.nom, cabinetBefore: before.ex && before.ex.cabinet, cabinetAfter: after.ex && after.ex.cabinet });
      return true;
    }
    return false;
  }
  async function signOrder(preferTitle) {
    const before = await snapState(p);
    if (before.cap < 1) return null;
    const cards = p.locator("main.view .ordc").filter({ has: p.locator("button", { hasText: /Sign \(1 slot\)/i }) });
    const n = await cards.count(); if (!n) return null;
    let pick = null;
    for (let i = 0; i < n; i++) { const txt = clean(await cards.nth(i).innerText()); if (preferTitle && preferTitle.test(txt)) { pick = { i, txt }; break; } }
    if (!pick) pick = { i: 0, txt: clean(await cards.nth(0).innerText()) };
    const btn = cards.nth(pick.i).getByRole("button", { name: /Sign \(1 slot\)/i }).first();
    const label = pick.txt.split("\n")[0].slice(0, 120);
    await btn.click(); await p.waitForTimeout(420);
    await handleOverlays(p, rec, "Executive");
    const after = await snapState(p);
    const toast = clean(await p.locator(".toast").first().textContent().catch(() => ""));
    rec.actions.push({ action: "sign_order", q: before.q, order: label, cardText: pick.txt.slice(0, 400), toast: toast.slice(0, 300), cap: [before.cap, after.cap], ordersBefore: before.ex && before.ex.orders, ordersAfter: after.ex && after.ex.orders });
    return toast;
  }
  async function budgetStep() {
    const before = await snapState(p);
    const card = p.locator("main.view .c").filter({ hasText: /budget desk|FY\d+ budget/i }).first();
    if (!(await card.count())) return false;
    const sub = card.locator("button").filter({ hasText: /Send to the legislature|Submit and negotiate|Send revised offer/i }).first();
    if (!(await sub.count())) return false;
    await sub.click(); await p.waitForTimeout(420);
    await handleOverlays(p, rec, "Executive");
    let accepted = [];
    for (let i = 0; i < 3; i++) {
      const acc = p.locator("main.view button").filter({ hasText: /^Accept$/ }).first();
      if (!(await acc.count())) break;
      const dem = clean(await p.locator("main.view .why").first().locator("..").innerText().catch(() => ""));
      await acc.click(); await p.waitForTimeout(340);
      accepted.push(dem.slice(0, 300));
      await handleOverlays(p, rec, "Executive");
      const sub2 = p.locator("main.view .c").filter({ hasText: /budget desk|FY\d+ budget/i }).first().locator("button").filter({ hasText: /Send the legislature|Send revised offer|Submit and negotiate|Send to the legislature/i }).first();
      if (await sub2.count()) { await sub2.click(); await p.waitForTimeout(420); await handleOverlays(p, rec, "Executive"); }
    }
    const after = await snapState(p);
    rec.actions.push({ action: "budget_submit", q: before.q, accepted, toast: clean(await p.locator(".toast").first().textContent().catch(() => "")).slice(0, 300), budBefore: before.ex && before.ex.bud, budAfter: after.ex && after.ex.bud, state: after.state });
    return true;
  }
  async function signOrVetoBill() {
    const before = await snapState(p);
    // Bills awaiting signature appear in Office/Executive/Chamber with Sign/Veto buttons calling setAct('xID',1/0)
    const signBtn = p.locator('main.view button[onclick^="setAct(\'x"]').filter({ hasText: /^Sign$/i }).first();
    if (await signBtn.count()) {
      const billCard = signBtn.locator("xpath=ancestor::*[contains(@class,'bc') or contains(@class,'sig-row') or contains(@class,'n')][1]");
      const txt = clean(await billCard.innerText().catch(() => ""));
      await signBtn.click(); await p.waitForTimeout(420);
      await handleOverlays(p, rec, "Executive");
      const after = await snapState(p);
      rec.actions.push({ action: "sign_bill", q: before.q, billText: txt.slice(0, 500), toast: clean(await p.locator(".toast").first().textContent().catch(() => "")).slice(0, 300), billsBefore: before.billsMine, billsAfter: after.billsMine, lawsBefore: before.laws.length, lawsAfter: after.laws.length });
      return true;
    }
    return false;
  }
  // Play 10 quarters (q0..q9) with real clicks.
  for (let step = 0; step <= 9; step++) {
    console.log("J3 step", step);
    await nav(p, "Executive"); await p.waitForTimeout(250);
    // 1) nominations
    let noms = 0;
    while (noms < 2 && await nominate()) noms++;
    // 2) answer executive decisions on current tab
    await answerInboxOnCurrent(p, rec, "Executive");
    // 3) budget desk if open
    await budgetStep();
    // 4) legislative bills waiting for signature
    await signOrVetoBill();
    // 5) sign a real executive order (one per quarter while schedule slot available)
    let pref = step === 0 ? /Surge funding/i : step === 1 ? /permit|review/i : step === 2 ? /stand|standard/i : step === 3 ? /wage|minimum/i : null;
    await signOrder(pref);
    if (step === 0) rec.screenshots.push(await shot(p, "j3-02-first-order"));
    // 6) Office inbox: answer any executive decisions there
    await nav(p, "Office"); await p.waitForTimeout(220);
    await answerInboxOnCurrent(p, rec, "Office");
    // 7) advance a quarter
    const pre = await snapState(p);
    await advance(p, rec, "Office");
    // 8) review Courts and Executive after the tick
    await nav(p, "Courts"); await p.waitForTimeout(300);
    const courtSnap = await snapState(p);
    if (step === 1) rec.screenshots.push(await shot(p, "j3-03-courts-docket"));
    const closed = (courtSnap.ct && courtSnap.ct.cases || []).filter(c => c.st === "closed");
    if (closed.length && !rec.courtShot) { rec.courtShot = true; rec.screenshots.push(await shot(p, "j3-04-court-ruling")); }
    // answer any court/executive decisions
    await answerInboxOnCurrent(p, rec, "Courts");
    await nav(p, "Executive"); await p.waitForTimeout(280);
    if (step === 3) rec.screenshots.push(await shot(p, "j3-05-executive-midterm"));
    if (step === 6) rec.screenshots.push(await shot(p, "j3-06-executive-late"));
    const endSnap = await snapState(p);
    // record newly closed cases and changes
    rec.quarters.push({ step, before: { q: pre.q, state: pre.state, orders: pre.ex && pre.ex.orders.length, active: pre.ex && pre.ex.activeOrders, cabinetActing: pre.ex && (pre.ex.cabinet || []).filter(c => c.acting).length, nom: pre.ex && pre.ex.nom.length, ctClosed: pre.ct && (pre.ct.cases || []).filter(c => c.st === "closed").length, approval: pre.approval }, after: { q: endSnap.q, state: endSnap.state, orders: endSnap.ex && endSnap.ex.orders.length, active: endSnap.ex && endSnap.ex.activeOrders, ordersList: endSnap.ex && endSnap.ex.orders, cabinetActing: endSnap.ex && (endSnap.ex.cabinet || []).filter(c => c.acting).length, cabinet: endSnap.ex && endSnap.ex.cabinet, nom: endSnap.ex && endSnap.ex.nom, bud: endSnap.ex && endSnap.ex.bud, ct: endSnap.ct, approval: endSnap.approval, laws: endSnap.laws.slice(-3), digest: endSnap.digest, billsMine: endSnap.billsMine } });
    if (global.EVWRITE) global.EVWRITE();
  }
  rec.end = await snapState(p);
  await nav(p, "Executive"); await p.waitForTimeout(250);
  rec.screenshots.push(await shot(p, "j3-07-executive-final"));
  rec.executiveFinalText = clean(await p.locator("main.view").innerText().catch(() => "")).slice(0, 1500);
  await nav(p, "Courts"); await p.waitForTimeout(250);
  rec.screenshots.push(await shot(p, "j3-08-courts-final"));
  rec.courtsFinalText = clean(await p.locator("main.view").innerText().catch(() => "")).slice(0, 1500);
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const only = ((process.argv.find(a => a.startsWith("--only=")) || "").slice(7)).split(",").filter(Boolean);
  const defaultEv = async () => ({ schema: "republic-ch64-player-audit/1", startedAt: new Date().toISOString(), environment: { node: process.version, browser: await browser.version(), platform: process.platform, package: "dist/ChamberV84Consolidated (CH61 offline package; default-off layers)", viewport: "1440x900", author: "Freebuff 2 / CH64", method: "Real Chromium clicks and keyboard input from the offline package. page.evaluate is used only to read state, capture text and (for the labelled J3 governor start) set the documented synthetic role fixture. No in-journey state edits or test-only action shortcuts.", authorNote: "Author-collected, one Windows machine. Elected outcomes are genuine and not forced. Screenshots are 1440x900 JPEG." }, journeys: { J1: { role: "citizen/organizer to election", config: { state: "OH", party: "D", start: "organizer", seat: "safe", seed: 101, platform: ["edu", "hlt", "hou"] }, errors: [], actions: [], quarters: [], moments: [], nights: [], screenshots: [] }, J2: { role: "state legislator: draft, campaign, outcome and promises", config: { state: "CA", party: "D", start: "office", seat: "safe", seed: 202, platform: ["edu", "hlt", "inf"] }, errors: [], actions: [], quarters: [], moments: [], nights: [], screenshots: [] }, J3: { role: "governor: appointments, orders, budget and courts", config: { state: "WI", party: "R", start: "governor-fixture", seat: "safe", seed: 303, platform: ["edu", "inf", "wel"] }, errors: [], actions: [], quarters: [], moments: [], nights: [], screenshots: [] } } });
  const ev = only.length && fs.existsSync(EVIDENCE) ? JSON.parse(fs.readFileSync(EVIDENCE, "utf8")) : await defaultEv();
  ev.description = "Three real-click political journeys in the built offline desktop package. J1/J2 are genuine wizard starts; J3 uses a labelled synthetic governor start fixture.";
  if (!ev.journeys) ev.journeys = (await defaultEv()).journeys;
  ev.environment = (await (async () => ({ node: process.version, browser: await browser.version(), platform: process.platform, package: "dist/ChamberV84Consolidated (CH61 offline package; default-off layers)", viewport: "1440x900", author: "Freebuff 2 / CH64", method: "Real Chromium clicks and keyboard input from the offline package. page.evaluate is used only to read state, capture text and (for the labelled J3 governor start) set the documented synthetic role fixture. No in-journey state edits or test-only action shortcuts.", authorNote: "Author-collected, one Windows machine. Elected outcomes are genuine and not forced. Screenshots are 1440x900 JPEG." })))();
  const write = () => { ev.updatedAt = new Date().toISOString(); fs.writeFileSync(EVIDENCE, JSON.stringify(ev, null, 2) + "\n"); };
  global.EVWRITE = write;
  try {
    const jobs = [["J1", runJ1], ["J2", runJ2], ["J3", runJ3]].filter(([k]) => !only.length || only.includes(k));
    for (const [k, fn] of jobs) {
      if (only.length) ev.journeys[k] = JSON.parse(JSON.stringify((await defaultEv()).journeys[k]));
      console.log(k, "start"); await fn(browser, ev.journeys[k]); write(); console.log(k, "done", ev.journeys[k].errors.length, "errors");
    }
    ev.endedAt = new Date().toISOString(); write();
    console.log(JSON.stringify({ J1: { start: ev.journeys.J1.start && { q: ev.journeys.J1.start.q, off: ev.journeys.J1.start.off }, end: ev.journeys.J1.end && { q: ev.journeys.J1.end.q, off: ev.journeys.J1.end.off, camp: ev.journeys.J1.end.camp, en: ev.journeys.J1.end.en }, errors: ev.journeys.J1.errors, actions: ev.journeys.J1.actions.length }, J2: { bills: ev.journeys.J2.end && ev.journeys.J2.end.billsMine, laws: ev.journeys.J2.end && ev.journeys.J2.end.laws, agenda: ev.journeys.J2.end && ev.journeys.J2.end.agenda, errors: ev.journeys.J2.errors, actions: ev.journeys.J2.actions.length }, J3: { orders: ev.journeys.J3.end && ev.journeys.J3.end.ex && ev.journeys.J3.end.ex.orders, active: ev.journeys.J3.end && ev.journeys.J3.end.ex && ev.journeys.J3.end.ex.activeOrders, cabinet: ev.journeys.J3.end && ev.journeys.J3.end.ex && ev.journeys.J3.end.ex.cabinet, nom: ev.journeys.J3.end && ev.journeys.J3.end.ex && ev.journeys.J3.end.ex.nom, ct: ev.journeys.J3.end && ev.journeys.J3.end.ct, bud: ev.journeys.J3.end && ev.journeys.J3.end.ex && ev.journeys.J3.end.ex.bud, errors: ev.journeys.J3.errors, actions: ev.journeys.J3.actions.length } }, null, 2));
  } finally { write(); await browser.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
