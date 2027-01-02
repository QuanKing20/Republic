"use strict";
// CH66 real-click election lifecycle and campaign honesty QA.
// Uses the built offline package only; every gameplay action is a real Chromium click.
// Evidence: docs/ch66/receipts.json + docs/ch66/shots/*.jpg
// Usage: NODE_PATH=<node_modules with playwright> node tools/qa/ch66/audit.cjs [--only=negative,incumbent,withdraw,overlays,oldsave]
const fs = require("fs"), path = require("path"), os = require("os"), crypto = require("crypto");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..", "..", "..");
const GAME = path.join(ROOT, "dist", "ChamberV847", "Game");
const INDEX = path.join(GAME, "index.html");
const BASE = pathToFileURL(INDEX).href;
const OUT = path.join(ROOT, "docs", "ch68");
const SHOTS = path.join(OUT, "shots-ch66");
fs.mkdirSync(SHOTS, { recursive: true });
const EVIDENCE = path.join(OUT, "receipts-ch66.json");
const onlyArg = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
const ONLY = onlyArg ? new Set(onlyArg.split(",").map(s => s.trim()).filter(Boolean)) : null;
const want = name => !ONLY || ONLY.has(name);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clean = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const DEFAULT_QUERY = "?ch42=off";
const urlFor = mode => BASE + (mode ? "?" + mode + "&ch42=off" : DEFAULT_QUERY);

function fileSha(p) { return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex"); }
const round = x => (x == null || !Number.isFinite(+x)) ? x : Math.round(+x * 100) / 100;

async function snap(p) {
  return await p.evaluate(() => {
    const round = x => (x == null || !Number.isFinite(+x)) ? x : Math.round(+x * 100) / 100;
    const visText = sel => { const e = document.querySelector(sel); return e ? e.textContent.replace(/\s+/g, " ").trim().slice(0, 2400) : null; };
    const viewText = sel => { const e = document.querySelector(sel); return e ? e.innerText.replace(/\s+/g, " ").trim().slice(0, 5000) : null; };
    const cal = (() => { try { return calendar().map(x => ({ q: x.q, t: x.t, k: x.k, lab: x.lab })); } catch (e) { return { error: String(e) }; } })();
    const cs = G && G.camp && G.me ? (G.camp.cs && G.camp.cs[G.me.id]) : null;
    const opp = (() => { try { return G && G.camp ? (mainOpp(G.camp) || null) : null; } catch (e) { return null; } })();
    const oppCs = opp && G.camp && G.camp.cs ? G.camp.cs[opp.id] : null;
    let inRaceNow = null; try { inRaceNow = G && G.camp ? inRace(G.camp) : null; } catch (e) {}
    return {
      q: G ? G.n.q : null, date: typeof dt === "function" ? dt() : null,
      rngState: typeof R !== "undefined" ? R : null,
      name: G && G.me ? G.me.nm : null, party: G && G.me ? G.me.p : null, home: G && G.home, off: G ? G.off : null,
      cap: G ? G.cap : null, cash: round(G && G.cash), nid: round(G && G.me && G.me.nid), fav: round(G && G.me && G.me.fav),
      held: G && G.me ? G.me.held : null, run: G ? G.run : null, plat: G ? (G.plat || []).slice() : null, org: round(G && G.me && G.me.oo && G.me.oo.org),
      signatures: G && G.me && G.me.gr ? G.me.gr.sig : null,
      pet: G && G.me ? (G.me.pet || null) : null, fld: G && G.me ? (G.me.fld || null) : null, nr: G && G.me ? (G.me.nr || null) : null,
      camp: G && G.camp && !G.camp.dead ? {
        k: G.camp.k, yr: G.camp.yr, ph: G.camp.ph, fl: G.camp.fl, fee: G.camp.fee, out: G.camp.out || null,
        nom: G.camp.nom ? { D: (G.camp.nom.D || {}).nm || null, R: (G.camp.nom.R || {}).nm || null } : null,
        fav: cs ? round(cs.fav) : null, nid: cs ? round(cs.nid) : null, gnd: cs ? round(cs.gnd) : null,
        inRace: inRaceNow, oppId: opp ? opp.id : null, oppFav: oppCs ? round(oppCs.fav) : null
      } : null,
      en: G && G.en ? { k: G.en.k, yr: G.en.yr, mine: G.en.mine || null, seen: G.en.seen || 0, none: G.en.none || 0 } : null,
      platCountText: (() => { try { return String(officePlatformH()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300); } catch (e) { return null; } })(),
      calendar: cal,
      viewText: viewText("main.view"),
      electionsText: viewText("main.view"),
      phaseBar: !!document.querySelector("main.view .phase"),
      campaignBrief: !!document.querySelector("main.view .career-brief"),
      officePlatform: visText(".office-platform"),
      msg: String(document.getElementById("msg")?.textContent || document.querySelector(".toast")?.textContent || "").replace(/\s+/g, " ").trim()
    };
  });
}

async function shot(p, name) {
  const rel = "shots/" + name + ".jpg";
  await p.screenshot({ path: path.join(OUT, rel), type: "jpeg", quality: 84, animations: "disabled" });
  return rel;
}

async function nav(p, label) {
  const b = p.locator("nav button.nv").filter({ hasText: label }).first();
  if (await b.count()) { await b.click(); await p.waitForTimeout(220); return true; }
  return false;
}

async function handleOverlays(p, rec, tag) {
  for (let i = 0; i < 16; i++) {
    const mm = p.locator(".mm button.big");
    if (await mm.count()) {
      const txt = await p.locator(".mm").first().innerText().catch(() => "");
      rec.moments.push({ tag, q: (await snap(p)).q, text: clean(txt).slice(0, 600) });
      await mm.first().click(); await p.waitForTimeout(180); continue;
    }
    const skip = p.locator("#election-skip");
    if (await skip.count()) {
      const txt = await p.evaluate(() => { const e = document.querySelector(".night, .enight, .broadcast, .nva, .nvb, [class*=night]"); return e ? e.innerText : document.body.innerText; });
      rec.nights.push({ tag, q: (await snap(p)).q, stage: "reports", text: clean(txt).slice(0, 900) });
      await skip.first().click(); await p.waitForTimeout(300); continue;
    }
    const cont = p.locator(".broadcast-result button, .nva-result-foot button, .nv-primary, .nvb-final-controls button").filter({ hasText: /Continue/i });
    if (await cont.count()) {
      const txt = await p.evaluate(() => { const e = document.querySelector(".night, .nva, .nvb, .broadcast, [class*=night]"); return e ? e.innerText : document.body.innerText; });
      rec.nights.push({ tag, q: (await snap(p)).q, stage: "result", text: clean(txt).slice(0, 1400) });
      await cont.first().click(); await p.waitForTimeout(300); continue;
    }
    const step = p.locator("#election-step");
    if (await step.count()) { await step.first().click(); await p.waitForTimeout(350); continue; }
    break;
  }
}

async function newCareer(p, o) {
  await p.getByRole("button", { name: /New career/i }).first().click(); await p.waitForTimeout(300);
  if (await p.getByRole("button", { name: /Create a new character/i }).count()) {
    await p.getByRole("button", { name: /Create a new character/i }).click(); await p.waitForTimeout(300);
  }
  await p.locator("#pfg button.pfo").first().click(); await p.waitForTimeout(140);
  await p.locator("#wnext").click(); await p.waitForTimeout(220);
  await p.locator("#ng-nm").fill(o.name); await p.waitForTimeout(120);
  await p.locator("#wnext").click(); await p.waitForTimeout(220);
  const pb = p.locator(`[data-g="pa"][data-v="${o.party}"]`);
  if (await pb.count() && !(await pb.evaluate(e => e.classList.contains("on")))) await pb.click();
  await p.waitForTimeout(150);
  await p.locator("#wnext").click(); await p.waitForTimeout(220);
  const all = ["edu", "hlt", "inf", "wel", "hou"], wantP = new Set(o.platform);
  for (const k of all) {
    const b = p.locator(`[data-g="pri"][data-v="${k}"]`);
    if (!(await b.count())) continue;
    const on = await b.evaluate(e => e.classList.contains("on"));
    if (wantP.has(k) !== on) { await b.click(); await p.waitForTimeout(90); }
  }
  await p.locator("#wnext").click(); await p.waitForTimeout(220);
  await p.locator(`[data-g="start"][data-v="${o.start}"]`).click(); await p.waitForTimeout(170);
  await p.locator("#ng-st").selectOption(o.state); await p.waitForTimeout(190);
  await p.locator(`[data-g="se"][data-v="${o.seat}"]`).click(); await p.waitForTimeout(170);
  await p.locator("#wnext").click(); await p.waitForTimeout(260);
  await p.locator("#ng-sd").fill(String(o.seed)); await p.waitForTimeout(120);
  await p.locator("#wnext").click(); await p.waitForTimeout(850);
  for (const re of [/Continue to your desk/i, /Continue with \d/i, /Close briefing/i]) {
    const b = p.getByRole("button", { name: re }).first();
    if (await b.count()) { await b.click().catch(() => {}); await p.waitForTimeout(280); break; }
  }
}

async function answerInboxOnCurrent(p, rec, label, max) {
  let clicks = 0;
  const limit = max || 16;
  for (let i = 0; i < limit; i++) {
    const items = await p.evaluate(() => {
      const out = [];
      const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden"; };
      for (const b of document.querySelectorAll('main.view button[onclick^="inboxAct("]')) {
        if (!vis(b) || b.disabled) continue;
        const card = b.closest(".it, article, .xp-B, .xp-J, .c, .n") || b.parentElement;
        out.push({ label: b.textContent.replace(/\s+/g, " ").trim(), onclick: b.getAttribute("onclick"), card: (card ? card.textContent : "").replace(/\s+/g, " ").trim().slice(0, 700) });
      }
      return out;
    });
    if (!items.length) break;
    const groups = {};
    for (const it of items) { const m = it.onclick.match(/inboxAct\(([^,]+),'([^']+)'\)/); if (!m) continue; (groups[m[1]] = groups[m[1]] || []).push({ ...it, id: m[1], oid: m[2] }); }
    const ids = Object.keys(groups); if (!ids.length) break;
    const firstGroup = groups[ids[0]];
    const bad = /^(Decline|No\b|Not yet|Noted|Ignore|Stay out|Leave|Skip|Thank them)/i;
    const good = /(Promise|Agree|Yes|Support|Help|Cooperate|Disclose|Pursue|Choose|Sign|Whip|Go\b|Open|Review|Back|Fund|Pledge)/i;
    const pick = firstGroup.find(x => good.test(x.label) && !bad.test(x.label)) || firstGroup.find(x => !bad.test(x.label)) || firstGroup[0];
    const before = await snap(p);
    const why = await p.evaluate(({ id }) => { const it = (G.inbox || []).find(x => String(x.id) === String(id)); return it ? { k: it.k, t: it.t, body: it.body, why: it.why || "" } : null; }, { id: pick.id });
    const clicked = p.locator(`main.view button[onclick="${pick.onclick}"]`).first();
    if (!(await clicked.count())) { await p.getByRole("button", { name: pick.label, exact: false }).first().click().catch(() => {}); } else await clicked.click();
    await p.waitForTimeout(260);
    await handleOverlays(p, rec, label);
    const after = await snap(p);
    const toast = clean(await p.locator(".toast").first().textContent().catch(() => "")) || after.msg;
    const entry = { action: "inbox_decision", q: before.q, item: pick.card, why, options: firstGroup.map(x => x.label), chosen: pick.label, toast: toast.slice(0, 500), qAfter: after.q, cash: [before.cash, after.cash], plat: after.plat, platCountText: after.platCountText };
    rec.actions.push(entry);
    if (/Pledge to act/i.test(pick.label) || (pick.label.match(/adds .* to your platform/i))) rec.pledge = entry;
    clicks++;
    await nav(p, label);
  }
  return clicks;
}

async function advance(p, rec, tag) {
  const before = await snap(p);
  await handleOverlays(p, rec, tag);
  const btn = p.locator(".cmd button.big").filter({ hasText: /Advance a quarter/i }).first();
  await btn.click(); await p.waitForTimeout(800);
  await handleOverlays(p, rec, tag);
  const after = await snap(p);
  rec.actions.push({ action: "advance_quarter", tag, qBefore: before.q, qAfter: after.q, capBefore: before.cap, capAfter: after.cap, date: after.date });
  return after;
}

async function clickMeetVoters(p, rec) {
  // Find the campaign brief's Meet voters task, record its preview text, then click it.
  const task = await p.evaluate(() => {
    const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden"; };
    for (const b of document.querySelectorAll("main.view .career-task button, main.view button")) {
      if (!vis(b) || b.disabled) continue;
      const t = b.textContent.replace(/\s+/g, " ").trim();
      if (/^Meet voters$/i.test(t)) {
        const row = b.closest(".career-task");
        return { label: t, preview: row ? row.innerText.replace(/\s+/g, " ").trim() : "", onclick: b.getAttribute("onclick") };
      }
    }
    return null;
  });
  if (!task) return null;
  const before = await snap(p);
  const btn = p.locator("main.view .career-task button, main.view button").filter({ hasText: /^Meet voters$/ }).first();
  await btn.click(); await p.waitForTimeout(320);
  await handleOverlays(p, rec, "Elections");
  const after = await snap(p);
  const toast = clean(await p.locator(".toast").first().textContent().catch(() => "")) || after.msg;
  const entry = {
    action: "meet_voters", q: before.q, preview: task.preview, toast: toast.slice(0, 600),
    before: { cap: before.cap, fav: before.camp && before.camp.fav, oppFav: before.camp && before.camp.oppFav, nid: before.camp && before.camp.nid },
    after: { cap: after.cap, fav: after.camp && after.camp.fav, oppFav: after.camp && after.camp.oppFav, nid: after.camp && after.camp.nid }
  };
  if (before.camp && after.camp) {
    const baseF = after.camp.fav - before.camp.fav, baseO = after.camp.oppFav - before.camp.oppFav;
    if (baseF < 0 && /−2|−|\-2/.test(task.preview) && /opponent gains 1\.2/i.test(task.preview)) entry.matchesPreview = true;
    else if (baseF > 0 && /\+1|callback|listening|notes/i.test(task.preview)) entry.matchesPreview = true;
    entry.deltaFav = round(baseF); entry.deltaOpp = round(baseO);
  }
  rec.actions.push(entry);
  if (!rec.meetPreview && task.preview) rec.meetPreview = { q: before.q, preview: task.preview, toast: toast.slice(0, 400), entry };
  return entry;
}

async function buttonDump(p) {
  return await p.evaluate(() => {
    const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden"; };
    return [...document.querySelectorAll("main.view button")].filter(vis).map(b => ({ text: b.textContent.replace(/\s+/g, " ").trim().slice(0, 120), onclick: b.getAttribute("onclick"), disabled: b.disabled })).filter(x => /signature|declare|candidate|file|withdraw|ballot|state legislative|collect/i.test(x.text));
  });
}
async function storyActions(p, rec, max, prefs) {
  let done = 0;
  for (let i = 0; i < max; i++) {
    const before = await snap(p);
    if (before.cap != null && before.cap < 1) break;
    const list = await p.evaluate(() => {
      const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden"; };
      return [...document.querySelectorAll('main.view button[onclick^="sxDo("]')].filter(b => vis(b) && !b.disabled).map(b => ({ label: b.textContent.replace(/\s+/g, " ").trim().slice(0, 180), onclick: b.getAttribute("onclick") }));
    });
    if (!list.length) break;
    const bad = /(Take the quarter off|Stay out|Leave it|Skip|Ignore|Do nothing|Decline|Refuse)/i;
    const pick = list.find(x => /^Pledge to act on welfare/i.test(x.label)) || list.find(x => prefs.some(re => re.test(x.label)) && !bad.test(x.label)) || list.find(x => !bad.test(x.label));
    if (!pick) break;
    const btn = p.locator(`main.view button[onclick="${pick.onclick}"]`).first();
    await btn.click(); await p.waitForTimeout(330);
    await handleOverlays(p, rec, "Stories");
    const after = await snap(p);
    const toast = clean(await p.locator(".toast").first().textContent().catch(() => "")) || after.msg;
    const entry = { action: "story_action", q: before.q, label: pick.label, options: list.map(x => x.label), toast: toast.slice(0, 500), plat: [before.plat, after.plat], nid: [before.nid, after.nid], org: [before.org, after.org], cap: [before.cap, after.cap], platCountText: after.platCountText };
    rec.actions.push(entry);
    if (rec.pledgeRef && /platform|welfare|pledge/i.test(pick.label + " " + toast) && after.plat && after.plat.length > (before.plat || []).length) rec.pledgeRef.value = entry;
    done++;
    await nav(p, "Stories");
  }
  return done;
}

async function saveAutosave(p) {
  // The comparison package stores its slots under the compare12 namespace.
  return await p.evaluate(() => ({ raw: localStorage.getItem("federalis.compare12.rpsA"), meta: localStorage.getItem("federalis.compare12.rpmA") }));
}

async function loadSaveInPage(p, raw) {
  await p.evaluate(raw => { localStorage.setItem("federalis.compare12.rpsA", raw); localStorage.removeItem("federalis.compare12.rpmA"); }, raw);
  await p.reload(); await p.waitForTimeout(450);
  await p.getByRole("button", { name: /Load career/i }).first().click(); await p.waitForTimeout(300);
  const loadBtn = p.locator(".slotc").first().locator("button").filter({ hasText: /^Load$/ }).first();
  if (!(await loadBtn.count())) throw new Error("Autosave slot not present in Load career");
  await loadBtn.click({ force: true }); await p.waitForTimeout(700);
  // If a replacement prompt appears, take the load path.
  const ask = p.locator(".mn button").filter({ hasText: /Load without saving|Load this/i }).first();
  if (await ask.count()) { await ask.click(); await p.waitForTimeout(600); }
}

async function createOrganizer(p, cfg) {
  await p.goto(urlFor(""), { waitUntil: "load" }); await p.waitForTimeout(450);
  await newCareer(p, cfg);
}

async function runNegative(browser, rec) {
  const run = { name: "negative-organizer-loss-seed101", seed: 101, state: "OH", party: "D", start: "organizer", platform: ["edu", "hlt", "hou"], mode: "elections=original", actions: [], moments: [], nights: [], quarters: [], screenshots: [], errors: [] };
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  p.on("pageerror", e => { run.errors.push(e.message); rec.errors.push("negative: " + e.message); });
  p.on("dialog", d => d.accept());
  const pledgeRef = { value: null };
  const recFor = { actions: run.actions, moments: run.moments, nights: run.nights, pledgeRef };
  try {
    await p.goto(urlFor("elections=original"), { waitUntil: "load" }); await p.waitForTimeout(450);
    await newCareer(p, { name: "Maya Brooks", party: "D", platform: ["edu", "hlt", "hou"], start: "organizer", state: "OH", seat: "safe", seed: 101 });
    run.start = await snap(p);
    run.screenshots.push(await shot(p, "neg-01-organizer-start"));
    // Office: collect signatures with real clicks.
    await nav(p, "Office");
    for (let i = 0; i < 5; i++) {
      const b = p.getByRole("button", { name: /Collect ballot signatures/i }).first();
      if (!(await b.count()) || await b.isDisabled()) break;
      const before = await snap(p);
      await b.click(); await p.waitForTimeout(300);
      const after = await snap(p);
      const toast = clean(await p.locator(".toast").first().textContent().catch(() => ""));
      run.actions.push({ action: "petition_signatures", q: before.q, toast: toast.slice(0, 300), sigBefore: before.signatures, sigAfter: after.signatures, cap: [before.cap, after.cap] });
    }
    await answerInboxOnCurrent(p, recFor, "Office");
    await nav(p, "Elections"); await p.waitForTimeout(300);
    // Declare + file for 2028 with real clicks.
    const seatCard = p.locator("main.view button").filter({ hasText: /State legislative seat/i }).first();
    if (await seatCard.count()) { await seatCard.click(); await p.waitForTimeout(250); }
    const decl = p.locator("main.view button").filter({ hasText: /Declare candidacy/i }).first();
    if (await decl.count()) { await decl.click(); await p.waitForTimeout(300); }
    const file = p.locator("main.view button").filter({ hasText: /File as a candidate/i }).first();
    if (await file.count()) {
      await file.click(); await p.waitForTimeout(400);
      run.actions.push({ action: "file_candidacy", q: (await snap(p)).q, label: "File as a candidate", toast: (await snap(p)).msg, after: (await snap(p)).camp });
    }
    run.filed = await snap(p);
    run.screenshots.push(await shot(p, "neg-02-filed"));
    // Quarter loop q1..q8 (Q2 2027 .. Q1 2029).
    const storyPrefs = [/^Pledge to act/i, /Knock doors/i, /Start a petition/i, /Hold a house meeting/i, /Host a house meeting/i, /Work the county party/i, /Speak at the public meeting/i, /Ask .*run your neighborhood team/i, /Support|Agree|Promise|Help|Yes/i];
    for (let step = 1; step <= 8; step++) {
      console.log("negative step", step);
      await nav(p, "Office");
      const sAdv = await advance(p, recFor, "Office");
      await answerInboxOnCurrent(p, recFor, "Office");
      if (sAdv.q === 4) {
        run.primaryPhase = await snap(p);
        run.primaryPhase.autosave = await saveAutosave(p);
        await nav(p, "Elections"); await p.waitForTimeout(250);
        run.primaryPhaseElections = await snap(p);
        run.screenshots.push(await shot(p, "neg-04-primary-phase-elections"));
        // Spend remaining campaign slots on Meet voters before the primary; show the new preview.
        for (let k = 0; k < 4; k++) { const e = await clickMeetVoters(p, recFor); if (!e) break; }
      } else if (sAdv.q === 6) {
        run.generalPhase = await snap(p);
      }
      // Campaign actions in production Elections view (real clicks) while a live race exists.
      await nav(p, "Elections"); await p.waitForTimeout(200);
      let s0 = await snap(p);
      if (s0.camp && s0.camp.inRace) {
        for (let k = 0; k < 2; k++) {
          s0 = await snap(p);
          if (!s0.camp || s0.cap < 1) break;
          const e = await clickMeetVoters(p, recFor);
          if (!e) break;
        }
      }
      // Story choices: record organizer-stage alternatives and any public pledge that adds a platform issue.
      await nav(p, "Stories"); await p.waitForTimeout(180);
      await storyActions(p, recFor, 2, storyPrefs);
      if (sAdv.q === 5) {
        run.primaryLoss = await snap(p);
        run.primaryLoss.autosave = await saveAutosave(p);
        await nav(p, "Elections"); await p.waitForTimeout(300);
        run.primaryLossView = await snap(p);
        run.screenshots.push(await shot(p, "neg-05-primary-loss-elections"));
        await nav(p, "Office"); await p.waitForTimeout(250);
        run.primaryLossOffice = await snap(p);
        run.screenshots.push(await shot(p, "neg-05b-primary-loss-office"));
      }
      if (sAdv.q === 7) {
        run.generalResult = await snap(p);
        run.screenshots.push(await shot(p, "neg-07-general-result"));
      }
      run.quarters.push(await snap(p));
    }
    // New cycle: no campaign appears.
    run.newCycle = await snap(p);
    run.newCycle.autosave = await saveAutosave(p);
    await nav(p, "Elections"); await p.waitForTimeout(300);
    run.newCycleView = await snap(p);
    run.screenshots.push(await shot(p, "neg-08-new-cycle-no-campaign"));
    // Real-click refusal: declare + file with no fresh signatures must not create a campaign.
    const beforeRefuse = await snap(p);
    const buttonsBefore = await buttonDump(p);
    const card2 = p.locator("main.view button").filter({ hasText: /State legislative seat/i }).first();
    const card2Count = await card2.count();
    if (card2Count) { await card2.click(); await p.waitForTimeout(300); }
    const buttonsAfterCard = await buttonDump(p);
    const d2 = p.locator("main.view button").filter({ hasText: /Declare candidacy/i }).first();
    const d2Count = await d2.count(); const d2Disabled = d2Count ? await d2.isDisabled() : null;
    if (d2Count && !d2Disabled) { await d2.click(); await p.waitForTimeout(350); }
    const buttonsAfterDeclare = await buttonDump(p);
    const f2 = p.locator("main.view button").filter({ hasText: /File as a candidate/i }).first();
    const f2Count = await f2.count(); const f2Disabled = f2Count ? await f2.isDisabled() : null;
    if (f2Count && !f2Disabled) { await f2.click(); await p.waitForTimeout(500); }
    const afterRefuse = await snap(p);
    run.refusal = {
      before: { q: beforeRefuse.q, run: beforeRefuse.run, camp: beforeRefuse.camp, sig: beforeRefuse.signatures },
      after: { q: afterRefuse.q, run: afterRefuse.run, camp: afterRefuse.camp, sig: afterRefuse.signatures },
      card2Count, d2Count, d2Disabled, f2Count, f2Disabled,
      buttonsBefore, buttonsAfterCard, buttonsAfterDeclare, buttonsAfter: await buttonDump(p),
      message: afterRefuse.msg, viewText: afterRefuse.viewText.slice(0, 2600)
    };
    run.screenshots.push(await shot(p, "neg-09-free-ballot-refused"));
    // Collect fresh signatures with real clicks, then declare/file for 2030.
    await nav(p, "Office"); await p.waitForTimeout(200);
    for (let i = 0; i < 6; i++) {
      const b = p.getByRole("button", { name: /Collect ballot signatures/i }).first();
      if (!(await b.count()) || await b.isDisabled()) break;
      const before = await snap(p);
      await b.click(); await p.waitForTimeout(300);
      const after = await snap(p);
      const toast = clean(await p.locator(".toast").first().textContent().catch(() => ""));
      run.actions.push({ action: "petition_signatures_fresh_cycle", q: before.q, toast: toast.slice(0, 300), sigBefore: before.signatures, sigAfter: after.signatures, cap: [before.cap, after.cap] });
    }
    await nav(p, "Elections"); await p.waitForTimeout(300);
    const card3 = p.locator("main.view button").filter({ hasText: /State legislative seat/i }).first();
    if (await card3.count()) { await card3.click(); await p.waitForTimeout(250); }
    const d3 = p.locator("main.view button").filter({ hasText: /Declare candidacy/i }).first();
    const d3Count = await d3.count();
    if (d3Count) { await d3.click(); await p.waitForTimeout(300); }
    const f3 = p.locator("main.view button").filter({ hasText: /File as a candidate/i }).first();
    const f3Count = await f3.count();
    if (f3Count) { await f3.click(); await p.waitForTimeout(450); }
    run.reentry = await snap(p);
    run.reentry.clickedDeclare = d3Count > 0; run.reentry.clickedFile = f3Count > 0;
    run.screenshots.push(await shot(p, "neg-10-reentry-filed-2030"));
    run.final = await snap(p);
  } catch (e) {
    run.error = String(e && e.stack || e); rec.errors.push("negative error: " + String(e));
  } finally {
    await ctx.close();
  }
  rec.negative = run;
  run.meetPreview = recFor.meetPreview || null;
  if (pledgeRef.value) rec.pledge = pledgeRef.value;
  if (run.primaryLoss && run.primaryLoss.autosave) rec.savedPrimaryLoss = run.primaryLoss.autosave.raw;
  if (run.primaryPhase && run.primaryPhase.autosave) rec.savedPrimaryPhase = run.primaryPhase.autosave.raw;
  if (run.newCycle && run.newCycle.autosave) rec.savedNewCycle = run.newCycle.autosave.raw;
}

async function runIncumbent(browser, rec) {
  const run = { name: "positive-incumbent-seed202", seed: 202, state: "CA", party: "D", start: "office", platform: ["edu", "hlt", "inf"], actions: [], moments: [], nights: [], quarters: [], screenshots: [], errors: [] };
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  p.on("pageerror", e => { run.errors.push(e.message); rec.errors.push("incumbent: " + e.message); });
  p.on("dialog", d => d.accept());
  const recFor = { actions: run.actions, moments: run.moments, nights: run.nights };
  try {
    await p.goto(urlFor("elections=original"), { waitUntil: "load" }); await p.waitForTimeout(450);
    await newCareer(p, { name: "Daniel Reed", party: "D", platform: ["edu", "hlt", "inf"], start: "office", state: "CA", seat: "safe", seed: 202 });
    run.start = await snap(p);
    run.initialIncumbentCampaign = run.start.camp;
    run.screenshots.push(await shot(p, "pos-01-incumbent-start"));
    for (let step = 1; step <= 8; step++) {
      console.log("incumbent step", step);
      await nav(p, "Office"); console.log("incumbent nav office ok");
      const s = await advance(p, recFor, "Office"); console.log("incumbent advanced q", s.q);
      await answerInboxOnCurrent(p, recFor, "Office", 1); console.log("incumbent inbox ok");
      // Use remaining slots on positive campaign actions (raise funds, field organization).
      await nav(p, "Elections"); console.log("incumbent nav elections ok"); await p.waitForTimeout(200);
      for (let k = 0; k < 1; k++) {
        const s1 = await snap(p); if (!s1.camp || s1.cap < 1) break;
        const picked = await p.evaluate(() => {
          const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden"; };
          const names = [/^Raise campaign funds$/i, /^Strengthen field organization$/i, /^Buy record advertising$/i, /^Meet voters$/i];
          for (const re of names) {
            for (const b of document.querySelectorAll("main.view .career-task button, main.view button")) {
              if (!vis(b) || b.disabled) continue;
              const t = b.textContent.replace(/\s+/g, " ").trim();
              if (re.test(t)) return { t, onclick: b.getAttribute("onclick"), row: b.closest(".career-task")?.innerText.replace(/\s+/g, " ").trim() || "" };
            }
          }
          return null;
        });
        if (!picked) break;
        const before = await snap(p);
        await p.locator(`main.view .career-task button[onclick="${picked.onclick}"], main.view button[onclick="${picked.onclick}"]`).first().click({ timeout: 5000 }).catch(async () => { await p.getByRole("button", { name: picked.t, exact: true }).first().click({ timeout: 5000 }).catch(() => {}); });
        await p.waitForTimeout(320);
        await handleOverlays(p, recFor, "Elections");
        const after = await snap(p);
        run.actions.push({ action: "incumbent_campaign_action", q: before.q, label: picked.t, preview: picked.row, toast: (clean(await p.locator(".toast").first().textContent().catch(() => "")) || after.msg).slice(0, 300), cash: [before.cash, after.cash], cap: [before.cap, after.cap] });
      }
      if (s.q === 5) { run.primaryResult = await snap(p); run.screenshots.push(await shot(p, "pos-02-incumbent-primary-result")); }
      if (s.q === 7) { run.generalResult = await snap(p); run.screenshots.push(await shot(p, "pos-03-incumbent-general-result")); }
      run.quarters.push(await snap(p));
    }
    run.newCycle = await snap(p);
    await nav(p, "Elections"); await p.waitForTimeout(300);
    run.newCycleView = await snap(p);
    run.screenshots.push(await shot(p, "pos-04-incumbent-new-cycle"));
    run.screenshots.push(await shot(p, "pos-04b-incumbent-new-cycle-elections"));
  } catch (e) {
    run.error = String(e && e.stack || e); rec.errors.push("incumbent error: " + String(e));
  } finally { await ctx.close(); }
  rec.incumbent = run;
}

async function runWithdraw(browser, rec) {
  const run = { name: "positive-withdrawal-reentry-seed303", seed: 303, state: "OH", party: "D", start: "organizer", platform: ["edu", "hlt", "hou"], actions: [], moments: [], nights: [], screenshots: [], errors: [] };
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  p.on("pageerror", e => { run.errors.push(e.message); rec.errors.push("withdraw: " + e.message); });
  p.on("dialog", d => d.accept());
  const recFor = { actions: run.actions, moments: run.moments, nights: run.nights };
  try {
    await p.goto(urlFor("elections=original"), { waitUntil: "load" }); await p.waitForTimeout(450);
    await newCareer(p, { name: "Nora Ellis", party: "D", platform: ["edu", "hlt", "hou"], start: "organizer", state: "OH", seat: "safe", seed: 303 });
    run.start = await snap(p);
    await nav(p, "Office");
    for (let i = 0; i < 5; i++) {
      const b = p.getByRole("button", { name: /Collect ballot signatures/i }).first();
      if (!(await b.count()) || await b.isDisabled()) break;
      const before = await snap(p);
      await b.click(); await p.waitForTimeout(300);
      const after = await snap(p);
      run.actions.push({ action: "petition_signatures", q: before.q, toast: (clean(await p.locator(".toast").first().textContent().catch(() => ""))).slice(0, 260), sig: [before.signatures, after.signatures] });
    }
    await answerInboxOnCurrent(p, recFor, "Office");
    await nav(p, "Elections"); await p.waitForTimeout(250);
    const seatCard = p.locator("main.view button").filter({ hasText: /State legislative seat/i }).first();
    if (await seatCard.count()) { await seatCard.click(); await p.waitForTimeout(250); }
    const d = p.locator("main.view button").filter({ hasText: /Declare candidacy/i }).first();
    if (await d.count()) { await d.click(); await p.waitForTimeout(280); }
    const f = p.locator("main.view button").filter({ hasText: /File as a candidate/i }).first();
    if (await f.count()) { await f.click(); await p.waitForTimeout(400); }
    run.filed = await snap(p);
    run.screenshots.push(await shot(p, "withdraw-01-filed"));
    // Withdraw through cdView real buttons.
    const wd = p.locator("main.view button").filter({ hasText: /Withdraw from the race/i }).first();
    run.screenshots.push(await shot(p, "withdraw-01b-before-withdraw"));
    if (await wd.count()) {
      await wd.click(); await p.waitForTimeout(300);
      const confirm = p.locator("main.view button").filter({ hasText: /Withdraw and sit out/i }).first();
      if (await confirm.count()) { await confirm.click(); await p.waitForTimeout(400); }
    }
    run.withdrawn = await snap(p);
    run.screenshots.push(await shot(p, "withdraw-02-withdrawn"));
    await nav(p, "Office"); await p.waitForTimeout(200);
    run.withdrawnOffice = await snap(p);
    // Re-enter the same cycle with the signatures still on record.
    await nav(p, "Elections"); await p.waitForTimeout(250);
    const card2 = p.locator("main.view button").filter({ hasText: /State legislative seat/i }).first();
    if (await card2.count()) { await card2.click(); await p.waitForTimeout(250); }
    const d2 = p.locator("main.view button").filter({ hasText: /Declare candidacy/i }).first();
    if (await d2.count()) { await d2.click(); await p.waitForTimeout(300); }
    const f2 = p.locator("main.view button").filter({ hasText: /File as a candidate/i }).first();
    if (await f2.count()) { await f2.click(); await p.waitForTimeout(400); }
    run.reentered = await snap(p);
    run.screenshots.push(await shot(p, "withdraw-03-reentered"));
  } catch (e) {
    run.error = String(e && e.stack || e); rec.errors.push("withdraw error: " + String(e));
  } finally { await ctx.close(); }
  rec.withdraw = run;
}

const MODES = [
  ["elections-original", "elections=original"],
  ["look-original", "look=original"],
  ["ch19-C-default", "look=dusk"],
  ["ch19-A", "elections=A"],
  ["ch19-B", "elections=B"],
  ["ch56-A", "elx=1"],
  ["ch56-B", "elx=2"],
  ["ch56-C", "elx=3"]
];

async function loadMode(browser, mode, raw, shotName) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  const errors = []; p.on("pageerror", e => errors.push(e.message)); p.on("dialog", d => d.accept());
  const out = { mode: mode[0], query: mode[1], errors };
  try {
    await p.goto(urlFor(mode[1]), { waitUntil: "load" }); await p.waitForTimeout(350);
    await loadSaveInPage(p, raw);
    await nav(p, "Elections"); await p.waitForTimeout(350);
    const s = await snap(p);
    out.state = { q: s.q, date: s.date, rngState: s.rngState, off: s.off, run: s.run, sig: s.signatures, cash: s.cash, camp: s.camp, phaseBar: s.phaseBar, calendar: s.calendar, msg: s.msg };
    out.text = (s.electionsText || "").slice(0, 6000);
    out.checks = {
      onBallotClaim: /On the ballot:/i.test(out.text),
      notOnBallot: /Not on the November ballot/i.test(out.text),
      lostPrimary: /You lost the (Democratic|Republican) primary/i.test(out.text),
      nextElection2030: /next election you can enter[^.]*2030/i.test(out.text) || /next on the ballot in 2030/i.test(out.text),
      wrongNext2028: /next on the ballot in 2028/i.test(out.text),
      generalFooter2028: /General election[^\n]{0,40}2028/i.test(out.text),
      phaseTracker: s.phaseBar,
      headlineAheadBehind: /(Ahead|Behind)\b/.test(out.text),
      ifWinNomination: /If you win the nomination/i.test(out.text),
      pollingLabel: (out.text.match(/(?:Polling|POLLING)[^.]{0,90}/i) || [""])[0]
    };
    if (shotName) out.screenshot = await shot(p, shotName);
    out.excerpt = out.text.slice(0, 1400);
  } catch (e) { out.error = String(e && e.stack || e); }
  finally { await ctx.close(); }
  return out;
}

async function runOverlays(browser, rec) {
  const out = { modes: {}, errors: rec.errors };
  const phase = rec.savedPrimaryPhase || (rec.negative && rec.negative.primaryPhase && rec.negative.primaryPhase.autosave);
  const loss = rec.savedPrimaryLoss || (rec.negative && rec.negative.primaryLoss && rec.negative.primaryLoss.autosave);
  if (phase) out.primaryPhase = {};
  if (loss) out.primaryLoss = {};
  for (const m of MODES) {
    console.log("overlay mode", m[0]);
    if (phase) out.primaryPhase[m[0]] = await loadMode(browser, m, phase, null);
    if (loss) {
      const shotName = ["elections-original", "ch19-C-default", "ch56-A", "ch56-B", "ch56-C"].includes(m[0]) ? "mode-" + m[0] + "-primary-loss" : null;
      out.primaryLoss[m[0]] = await loadMode(browser, m, loss, shotName);
    }
  }
  rec.overlays = out;
}

async function runOldSave(browser, rec) {
  const run = { name: "old-save-import", screenshots: [], errors: [] };
  const fallback = rec.negative && rec.negative.newCycle && rec.negative.newCycle.autosave;
  const raw = rec.savedNewCycle || rec.savedPrimaryLoss || (fallback && (fallback.raw || fallback));
  if (typeof raw !== "string") { run.skipped = "no saved state"; rec.oldSave = run; return; }
  let text = raw;
  try {
    const obj = JSON.parse(raw);
    const G = obj.G || (obj.career && obj.career.G);
    const target = G || obj;
    target.me = target.me || (target.G && target.G.me);
    if (target.me) { delete target.me.gr; delete target.me.pet; delete target.me.fld; delete target.me.held; delete target.me.nr; }
    if (G) { G.camp = null; G.run = "none"; G.off = -1; } else { target.camp = null; target.run = "none"; target.off = -1; }
    text = JSON.stringify(obj);
  } catch (e) { run.mutateError = String(e); }
  const tmp = path.join(os.tmpdir(), "federalis-ch66-old-save-" + process.pid + ".json");
  fs.writeFileSync(tmp, String(text), "utf8");
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  p.on("pageerror", e => { run.errors.push(e.message); rec.errors.push("oldsave: " + e.message); });
  p.on("dialog", d => d.accept());
  try {
    await p.goto(urlFor("elections=original"), { waitUntil: "load" }); await p.waitForTimeout(450);
    await p.getByRole("button", { name: /Load career/i }).first().click(); await p.waitForTimeout(300);
    const chooserP = p.waitForEvent("filechooser", { timeout: 5000 }).catch(() => null);
    await p.getByRole("button", { name: /Import save file/i }).first().click();
    const chooser = await chooserP;
    if (chooser) await chooser.setFiles(tmp);
    await p.waitForTimeout(900);
    run.loaded = await snap(p);
    await nav(p, "Elections"); await p.waitForTimeout(300);
    run.elections = await snap(p);
    run.screenshots.push(await shot(p, "oldsave-01-loaded-elections"));
  } catch (e) { run.error = String(e && e.stack || e); rec.errors.push("oldsave error: " + String(e)); }
  finally { await ctx.close(); try { fs.unlinkSync(tmp); } catch (e) {} }
  rec.oldSave = run;
}

(async () => {
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
  } catch (e) {
    console.error("Could not launch Chromium:", e.message); process.exit(2);
  }
  const rec = {
    schema: "federalis-ch66-receipts/1",
    generatedAt: new Date().toISOString(),
    branch: "freebuff/ch68-combined-successor-1218",
    mission: "CH68 CH66 mechanics verification on the combined successor candidate",
    package: {
      entry: "dist/ChamberV847/Game/index.html",
      indexSha256: fs.existsSync(INDEX) ? fileSha(INDEX) : null,
      zip: "dist/Federalis-Chamber-Consolidated-Internal-1218.zip",
      zipSha256: fs.existsSync(path.join(ROOT, "dist/Federalis-Chamber-Consolidated-Internal-1218.zip")) ? fileSha(path.join(ROOT, "dist/Federalis-Chamber-Consolidated-Internal-1218.zip")) : null,
      browser: "Chromium (Playwright 1.65.2) headless, viewport 1440x900, offline"
    },
    errors: [], shots: []
  };
  if (want("negative")) await runNegative(browser, rec);
  if (want("incumbent")) await runIncumbent(browser, rec);
  if (want("withdraw")) await runWithdraw(browser, rec);
  if (want("overlays")) await runOverlays(browser, rec);
  if (want("oldsave")) await runOldSave(browser, rec);
  for (const k of ["negative", "incumbent", "withdraw", "overlays", "oldSave"]) if (rec[k] && rec[k].screenshots) rec.shots.push(...rec[k].screenshots);
  rec.shots = [...new Set(rec.shots)];
  const digest = s => ({ redacted: "raw save string omitted", bytes: Buffer.byteLength(s), sha256: crypto.createHash("sha256").update(s).digest("hex") });
  const compact = (v, key) => {
    if (typeof v === "string" && ((key && key.startsWith("saved")) || v.length > 200000)) return digest(v);
    if (Array.isArray(v)) return v.map(x => compact(x));
    if (v && typeof v === "object") {
      const o = {};
      for (const [k, val] of Object.entries(v)) o[k] = (k === "autosave" && val && typeof val === "object" && typeof val.raw === "string") ? { meta: val.meta || null, raw: digest(val.raw) } : compact(val, k);
      return o;
    }
    return v;
  };
  fs.writeFileSync(EVIDENCE, JSON.stringify(compact(rec), null, 2) + "\n", "utf8");
  console.log("Wrote", path.relative(ROOT, EVIDENCE), "errors:", rec.errors.length, rec.errors.slice(0, 5));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
