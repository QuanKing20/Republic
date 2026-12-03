// Milestone 10 NATURAL (careers + stories + moments) career playtest. A bot plays through the real on-screen buttons only: it never edits game state,
// never injects relationships, money, experience, accomplishments or election results. It reads state only to LOG what happened.
// Usage: NODE_PATH=$(npm root -g) node tools/playtest-m7.js [seed] [state] [party] [years]
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const out = path.join(__dirname, "..", "qa", "screenshots", "m11-" + (process.argv[7]||"run")); fs.mkdirSync(out, { recursive: true });
const url = "file://" + path.join(__dirname, "..", "index.html"), log = [], errs = [];
const SEED = process.argv[2] || "7", ST = process.argv[3] || "PA", PARTY = process.argv[4] || "Democrat", YEARS = +(process.argv[5] || 24), SEAT = process.argv[6] || "Competitive", MODE = process.argv[8] || "climb";
const firstShots = {};
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() == "error") errs.push("console: " + m.text()); });
  let n = 0; const shot = async (name, full) => { n++; const f = String(n).padStart(2, "0") + "-" + name + ".png"; await p.screenshot({ path: path.join(out, f), fullPage: !!full }); log.push("  screenshot " + f); };
  const say = t => { log.push(t); },
    tab = async t => { await moments(); await p.click(`.nv[title="${t}"]`); await p.waitForTimeout(150); },
    ev = f => p.evaluate(f),
    moments = async () => { let g = 0; while (g++ < 6 && await p.locator(".mm button").count()) { if (!firstShots.mm || firstShots.mm < 3) { firstShots.mm = (firstShots.mm || 0) + 1; await shot("moment-" + firstShots.mm, false); } const t = await ev(() => document.querySelector(".mm h2")?.textContent); log.push("   MOMENT: " + t); await p.click(".mm button"); await p.waitForTimeout(120); } },
    stories = async () => { await tab("Stories"); let acted = 0; for (let k = 0; k < 5; k++) { const opts = await ev(() => [...document.querySelectorAll("main button[onclick^='sxDo(']:not([disabled])")].map(b => [b.getAttribute("onclick"), b.textContent.trim().slice(0, 70)])); if (!opts.length) break; const pref = opts.find(o => /'(meet|hear|visit|work|term|open|fund|neg|union|case|ins|call|staff|order)'/.test(o[0])) || opts.find(o => !/'(ign|off|let)'/.test(o[0])); if (!pref) break; if (!firstShots.st || firstShots.st < 4) { firstShots.st = (firstShots.st || 0) + 1; await shot("story-decision-" + firstShots.st, false); } await ev(pref[0]); acted++; log.push("   story: " + pref[1]); await p.waitForTimeout(100); if (await ev(() => tab == "Draft")) { await p.click("text=Analyze bill").catch(() => { }); await p.waitForTimeout(200); if (await p.locator("button:has-text('Introduce bill')").isEnabled().catch(() => false)) await p.click("text=Introduce bill"); await tab("Stories"); } } await tab("Office"); return acted; };
  let firstShots0 = 0;
  await p.goto(url); await p.waitForTimeout(300);
  await p.click(`.usmap path[data-id="${ST}"]`); await p.fill('input[maxlength="30"]', "Dana Whitfield"); await p.click(`text=${PARTY}`); await p.click(`.seg label:has-text("${SEAT}")`); await p.fill("#sd", SEED).catch(() => { });
  await p.click("text=Begin your career"); await p.waitForTimeout(500);
  await p.click("button:has-text('Education')"); await p.click("button:has-text('Healthcare')"); await p.click("button:has-text('Infrastructure')"); await shot("first-day", true); await p.click("text=Got it");
  const hdr = () => ev(() => document.querySelector(".nm,.persona,header")?.innerText?.replace(/\n+/g, " ").slice(0, 90));
  const stat = () => ev(() => ({ q: G.n.q, y: G.yrs, off: G.off, ch: G.me.ch, ap: Math.round(G.ap), cash: G.cash, cap: G.cap }));
  // ---- "bot" behaviours, all through clickable controls
  const nap = (ms = 90) => p.waitForTimeout(ms);
  const clickFirst = async (sel, pref) => { // click the first visible/enabled matching button
    const L = p.locator(sel); const c = await L.count();
    for (let i = 0; i < c; i++) { const e = L.nth(i); if (await e.isVisible().catch(() => false) && await e.isEnabled().catch(() => false)) { await e.click({ timeout: 800 }).catch(() => { }); return true; } }
    return false;
  };
  const inbox = async () => { // answer pending items: prefer constructive replies, skip 'ignore/decline' unless nothing else
    const pref = ["party", "chair", "camp", "proj", "adv", "brd", "paper", "run", "back", "help", "hear", "go", "yes", "pledge", "ok"]; let guard = 0;
    while (guard++ < 14) {
      const ids = await ev(() => [...document.querySelectorAll("main button[onclick^='inboxAct(']")].map(b => b.getAttribute("onclick")));
      if (!ids.length) break;
      let pick = null; for (const pf of pref) { pick = ids.find(s => s.includes(`'${pf}'`)); if (pick) break; }
      if (!pick) pick = ids.find(s => !/'(ign|no)'/.test(s)) || ids[0];
      await ev(pick); await nap(60); // inboxAct(n,'x') exactly as the button would call it
      if (/'go'/.test(pick)) { await tab("Office"); }
    }
  };
  let drafted = 0, lastDraft = -9;
  const draft = async () => { // write a bill from the platform issue, like a player would on the desk
    const t = await ev(() => G.me.plat && G.me.plat[0]); const T = { edu: "Spend $200 million on education.", hlt: "Spend $150 million on healthcare.", inf: "Spend $250 million on roads and infrastructure.", wel: "Spend $120 million on welfare.", hou: "Spend $100 million on housing." }[t] || "Spend $200 million on education.";
    const pay = "Raise sales tax by 0.2 points.";
    await tab("Drafting"); await p.fill("#tx", `Title: ${["Schools", "Clinics", "Roads"][drafted % 3]} Investment Act ${drafted+1}\n${T}\n${pay}`); await p.click("text=Analyze bill"); await nap(200);
    if (await p.locator("button:has-text('Introduce bill')").isEnabled().catch(() => false)) { await p.click("text=Introduce bill"); drafted++; await nap(150); }
    await tab("Office");
  };
  const converse = async () => { // one conversation: ask for a commitment if offered, take any concession option once, then leave
    for (let k = 0; k < 4; k++) {
      const ops = await ev(() => [...document.querySelectorAll("button[onclick^='cvAct(']")].map(b => b.getAttribute("onclick")));
      if (!ops.length) return;
      const pick = ops.find(o => /ask|yes|give|accept/.test(o)) || ops.find(o => !/leave|thanks/.test(o));
      if (!pick) break; await ev(pick); await nap(60);
    }
    await ev(() => { if (document.querySelector("button[onclick=\"cvAct('leave')\"]")) cvAct("leave") }); await nap(60);
  };
  const workBills = async () => { // Office "Your bills" → Open each bill, talk to the committee chair / floor leader then swing votes
    await tab("Office");
    const opens = await ev(() => [...document.querySelectorAll("main button[onclick^=\"tab='Legislature';CHV=\"]")].map(b => b.getAttribute("onclick")));
    for (const o of opens.slice(0, 3)) {
      await ev(o); await nap(120);
      const ts = await ev(() => [...document.querySelectorAll("main button[onclick^='talk(']")].map(b => b.getAttribute("onclick")));
      for (const t of ts.slice(0, 3)) { await ev(t); await nap(100); await converse(); await ev(o); await nap(80); }
    }
    await tab("Office");
  };
  const campaign = async () => { // spend time and money on the campaign through its own buttons
    const sels = ["button[onclick='fund()']", "button[onclick^=\"adBuy('rec'\"]", "button[onclick=\"fieldBuy(1)\"]", "button[onclick=\"appear('s')\"]", "button[onclick=\"outreach()\"]", "button[onclick^='askEnd(']"];
    for (const s of sels) await clickFirst(s);
  };
  const night = async () => {
    await nap(250); if (await p.locator(".night").count()) { await nap(1900); if (await p.locator("text=Skip to results").count()) await p.click("text=Skip to results"); await nap(300); await shot("election-night-" + (await ev(() => G.n.q && G.yrs)), false); if (await p.locator(".night button:has-text(\"Continue\")").count()) await p.click(".night button:has-text(\"Continue\")"); await nap(200); }
  };
  const climb = async () => { // ambitious: file for the highest office the screen says is open to you
    await tab("Elections");
    const o = await ev(() => [...document.querySelectorAll("main select option")].filter(x => !x.disabled).map(x => x.value + "|" + x.textContent));
    return o;
  };
  const OFF = ["State Representative", "State Senator", "Governor", "President"]; let lastNews = '', lastOff = null, lastCamp = null;
  const total = YEARS * 4;
  for (let i = 0; i < total; i++) {
    const s = await stat();
    if (i % 4 == 0 || s.off != lastOff) { await inbox(); }
    const hold = await ev(() => G.me && G.me.nm && ({ ch: G.me.ch, title: (typeof titleOf == "function" ? titleOf(G.me) : "") }));
    if (s.off != lastOff) { say(`== Q${s.q} ${s.y}: ${await hdr()}`); say("   district: " + JSON.stringify(await ev(() => G.me.dst)) + " dl=" + (await ev(() => Math.round(G.me.dl)))); lastOff = s.off; await tab("Office"); await shot(`office-${s.y}`, true); }
    if (i - lastDraft >= 3 && i > 1) { await draft(); lastDraft = i; }
    if (i % 4 == 1 && i > 3) await ev(() => { const c = (G.cau || []).find(c => !c.mem.includes(0) && G.off >= 0); if (c) cauJoin(c.id); });
    if (i > 1) await workBills();
    // keep campaign going when a race is on
    await tab("Elections");
    const opts = await ev(() => [...document.querySelectorAll("main select option")].filter(x => !x.disabled).map(x => x.value));
    const want = await ev(() => G.run); // what the game says we're running for
    if (MODE == "climb" && opts.length && (want == "seat" || want == "none" || !want) && opts.length > 1) {
      // choose the highest open office (list is ordered low→high)
      const RANK = { ss: 1, ush: 2, uss: 3, gov: 3.5, pres: 4 }, cur = await ev(() => ({ SH: 0, SS: 1, USH: 2, USS: 3 }[G.me.ch] || 0)); const top = opts.filter(v => RANK[v] > cur).sort((a, b) => RANK[b] - RANK[a])[0]; if (top) { await p.selectOption("main select", top).catch(() => { }); await nap(150); say(`   Q${s.q} ${s.y}: declared for ${top}`); await shot("declared-" + top + "-" + s.y, true); }
    }
    await stories(); await campaign(); await inbox();
    await nap(60); await moments(); await p.click("#bar button.big"); await nap(140); await night(); await moments();
    const ph = await ev(() => G.camp && G.camp.ph);
    if (ph != lastCamp && ph) { lastCamp = ph; say(`   campaign phase: ${ph} (Q${s.q} ${s.y})`); if (/prim|gen/i.test(ph) && !firstShots[ph + s.y]) { firstShots[ph + s.y] = 1; await tab("Elections"); await shot("campaign-" + ph + "-" + s.y, true); } }
    const e = await ev(() => (G.E || []).map(x => x[0]).slice(0, 3)).then(a => a.join(" | "));
    if (e && e != lastNews) { say(`   Q${s.q} ${s.y}: ${e}`); lastNews = e; }
    if (i % 4 == 3) { const r = await ev(() => { const o = {}; Object.keys(NEED).forEach(k => { try { const x = ready(k); o[k] = x.ok ? "READY" : x.items.filter(t => !t.ok).map(t => t.t + " " + (+t.have).toFixed?.(0) + "/" + t.need).join(", ") } catch (e) { } }); const al = CHALL.flatMap(c => members(c)).filter(m => !m.P && m.p == G.me.p), rl = al.map(m => m.rel || 0).sort((a, b) => b - a); o.rel = { n: al.length, ge15: rl.filter(x => x >= 15).length, ge8: rl.filter(x => x >= 8).length, ge3: rl.filter(x => x >= 3).length, top: rl.slice(0, 5) }; delete o.uss; delete o.gov; delete o.pres; return { o, done: (G.done || []).length, laws: (G.me.acc || []).length }; }); say(`   year ${s.y} readiness: ${JSON.stringify(r)}`); }
    // once the player holds an executive office, look around the new screens (only observing)
    const eo = await ev(() => G.off);
    if (eo >= 1 && !firstShots["x" + eo]) { firstShots["x" + eo] = 1; await tab("Executive"); await nap(200); await shot("executive-" + eo, true); await tab("Courts"); await nap(200); await shot("courts-" + eo, true); }
  }
  if (await p.locator(`.nv[title="Legislature"]`).count()) { await tab("Legislature"); await shot("final-legislature", true); }
  await tab("Office"); await shot("final-office", true);
  say("OUT-OF-OFFICE " + JSON.stringify(await ev(() => ({ oo: G.me.oo, out: G.sx.hist.filter(h => h.k == "out" || h.k == "spe").map(h => h.k + ":" + h.out) })))); say("CAUCUSES " + JSON.stringify(await ev(() => (G.cau || []).map(c => c.nm + " " + c.mem.length + (c.mem.includes(0) ? " (you)" : "")))));
  const fin = await ev(() => ({ off: G.off, nm: G.me.nm, ch: G.me.ch, yrs: G.yrs, ms: G.ms.map(m => m.t), car: (G.me.car || []).map(c => c.t), lost: G.me.lost, apr: Math.round(G.ap), law: (G.me.acc || []).length }));
  say("MY BILLS " + JSON.stringify(await ev(() => [...(G.done || []), ...(G.arch || [])].concat(G.bills || []).filter(b => b.sp && b.sp.id == G.me.id).map(b => ({ t: b.t, st: b.st, stage: b.stage, ch: b.ch, why: b.why || b.res || b.out })))));
  say("FINAL " + JSON.stringify(fin));
  fs.writeFileSync(path.join(out, "playtest-log.txt"), log.join("\n") + "\nPAGE ERRORS: " + (errs.length ? errs.join("; ") : "none") + "\n");
  console.log(log.join("\n")); console.log("page errors:", errs.length ? errs : "none"); await b.close();
})();
