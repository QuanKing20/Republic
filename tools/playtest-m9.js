// Milestone 9 NATURAL playtest: a bot plays several years with the real on-screen controls only (clicks, typed bill text, "Advance").
// It never edits game state; it reads state only to LOG what the player would see. Usage: NODE_PATH=$(npm root -g) node tools/playtest-m9.js [seed] [state] [party] [quarters]
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const out = path.join(__dirname, "..", "qa", "screenshots", "m9"); fs.mkdirSync(out, { recursive: true });
const url = "file://" + path.join(__dirname, "..", "index.html"), log = [], errs = [];
const SEED = process.argv[2] || "7", ST = process.argv[3] || "OH", PARTY = process.argv[4] || "Democrat", Q = +(process.argv[5] || 16);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() == "error") errs.push("console: " + m.text()); });
  let n = 0; const shot = async (name, full) => { n++; const f = String(n).padStart(2, "0") + "-" + name + ".png"; await p.screenshot({ path: path.join(out, f), fullPage: !!full }); log.push("  screenshot " + f); };
  const say = t => log.push(t), nap = (ms = 90) => p.waitForTimeout(ms), ev = f => p.evaluate(f);
  const tab = async t => { await p.click(`.nv[title="${t}"]`); await nap(150); };
  await p.goto(url); await nap(300);
  await p.click(`.usmap path[data-id="${ST}"]`); await p.fill('input[maxlength="30"]', "Dana Whitfield"); await p.click(`text=${PARTY}`); await p.fill("#sd", SEED).catch(() => { });
  await p.click("text=Begin your career"); await nap(500);
  await p.click("button:has-text('Education')"); await p.click("button:has-text('Healthcare')"); await p.click("button:has-text('Infrastructure')"); await p.click("text=Got it");
  const seen = {}, decided = [], counts = { decisions: 0, intr: 0, urgent: 0, idle: 0 };
  const draft = async (i) => {
    await tab("Drafting"); const txt = await ev(() => document.querySelector("#tx").value);
    if (!(await ev(() => TXT)).includes("\n") && i % 3 == 0) await p.fill("#tx", "Title: Schools Investment Act\nSpend $150 million on education.\nRaise sales tax by 0.2 points.");
    await p.click("text=Analyze bill"); await nap(200);
    if (await p.locator("button:has-text('Introduce bill')").isEnabled().catch(() => false)) { await p.click("text=Introduce bill"); await nap(150); say("  drafted and introduced a bill"); }
    await tab("Office");
  };
  const stories = async (qn) => { // read the Stories tab and make decisions like a player: prefer substantive options, skip the "do nothing" ones
    await tab("Stories"); let acted = 0;
    for (let k = 0; k < 4; k++) {
      const opts = await ev(() => [...document.querySelectorAll("main button[onclick^='sxDo(']:not([disabled])")].map(b => [b.getAttribute("onclick"), b.textContent.trim().slice(0, 60)]));
      if (!opts.length) break;
      const pref = opts.find(o => /'(meet|hear|visit|work|term|open|fund|neg|union|case|ins)'/.test(o[0])) || opts.find(o => !/'(ign|off|let)'/.test(o[0]));
      if (!pref) break; const kind = await ev(() => (document.querySelector(".case .tab")||{}).textContent);
      if (!seen[kind]) { seen[kind] = 1; await shot("story-" + String(kind).trim().toLowerCase().replace(/[^a-z]+/g, "-"), false); }
      await ev(pref[0]); counts.decisions++; acted++; say(`  Q${qn}: ${kind && kind.trim()}: ${pref[1]}`); await nap(120);
      if (await ev(() => tab == "Draft")) { await p.click("text=Analyze bill"); await nap(200); if (await p.locator("button:has-text('Introduce bill')").isEnabled().catch(() => false)) { await p.click("text=Introduce bill"); say("  Q" + qn + ": introduced the drafted relief bill"); await nap(120) } await tab("Stories"); }
    }
    await tab("Office"); return acted;
  };
  const inbox = async () => {
    let guard = 0; while (guard++ < 8) {
      const ids = await ev(() => [...document.querySelectorAll("main button[onclick^='inboxAct(']")].map(b => b.getAttribute("onclick")).filter(s => !/'go'/.test(s)));
      if (!ids.length) break; const pick = ids.find(s => /'(help|yes|pledge|hear|staff)'/.test(s)) || ids.find(s => !/'(ign|no)'/.test(s)) || ids[0]; await ev(pick); await nap(60);
    }
  };
  await tab("Office"); await shot("office-day1", true);
  for (let q = 1; q <= Q; q++) {
    const before = await ev(() => G.n.q);
    // advance with the real button (a year at a time sometimes, to test interruptions)
    const useYear = q % 5 == 4; await p.click(useYear ? "button:has-text('Advance a year')" : "button:has-text('Advance a quarter')"); await nap(400);
    if (await p.locator(".night").count()) { await nap(1900); if (await p.locator("text=Skip to results").count()) await p.click("text=Skip to results"); await nap(300); if (await p.locator("text=Continue").count()) await p.click("text=Continue"); await nap(200); }
    await ev(() => { if (typeof enSkip == "function" && G.en) { enSkip(); enClose(); } });
    const after = await ev(() => G.n.q); if (useYear && after - before < 4) { counts.intr++; say(`Q${after}: the year advance was INTERRUPTED after ${after - before} quarter(s): ${await ev(() => msg || document.querySelector('.toast')?.textContent || '')}`); }
    const brk = await p.locator(".brk").count(); if (brk) { counts.urgent++; if (counts.urgent <= 2) await shot("breaking-banner", false); }
    const st = await ev(() => ({ q: G.n.q, ap: appr(), open: G.sx.st.filter(s => s.open).length, mine: G.sx.st.filter(s => s.open && s.sc == G.home).length, pend: G.sx.st.filter(s => s.pend).length, inbox: G.inbox.filter(i => i.st == "open").length, u: G.S[G.home].u }));
    say(`Q${st.q}: approval ${st.ap}%, open stories ${st.open} (yours ${st.mine}), decisions waiting ${st.pend}, inbox ${st.inbox}, unemployment ${st.u.toFixed(1)}%`);
    if (st.pend + st.inbox == 0) counts.idle++;
    const a = await stories(st.q); await inbox(); if (q % 2 == 0 && !a) await draft(q);
    if (q == 3 || q == 9) { await tab("Office"); await shot("office-q" + q, true); await tab("Stories"); await shot("stories-q" + q, true); await tab("Office"); }
  }
  await tab("Stories"); await shot("stories-final", true); await tab("Press"); await shot("press", false);
  const sum = await ev(() => ({ yrs: G.yrs, ap: appr(), hist: G.sx.hist.map(h => h.k + ":" + (h.sc == G.home ? "home" : h.sc)), kinds: G.sx.st.map(s => s.k).join(","), pr: G.sx.pr.length, mem: [...G.sx.biz, ...G.sx.jr].filter(x => (x.mem || []).length).map(x => x.nm + " " + relOf(x)).slice(0, 8), pub: G.pub.slice(0, 8).map(e => e.t) }));
  say("SUMMARY " + JSON.stringify(sum)); say("COUNTS " + JSON.stringify(counts)); say("page errors: " + (errs.length ? errs.slice(0, 6).join(" | ") : "none"));
  fs.writeFileSync(path.join(out, "playtest-log.txt"), log.join("\n")); console.log(log.join("\n")); await b.close();
})();
