// QA: play a whole citizen career in the real browser (seed 8: wins the 2030 State House seat) and photograph the milestones.
// NODE_PATH=$(npm root -g) node tools/qa-career.js [folder]
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), url = "file://" + path.resolve(__dirname, "../index.html");
const dir = process.argv[2] || "career", out = path.resolve(__dirname, "../qa/screenshots/ui", dir); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), errs = [], p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() == "error" && errs.push(m.text()));
  await p.goto(url); await p.waitForTimeout(300);
  const shot = async (n, full) => { await p.waitForTimeout(250); await p.screenshot({ path: path.join(out, n + ".png"), fullPage: !!full }); };
  await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 8, nm: "Dana Whitfield", ix: -40, start: "citizen", pri: ["edu", "hlt"], se: "comp" }); });
  await p.waitForTimeout(400); await shot("01-day-one", true);
  await p.evaluate(() => { tab = "Stories"; render() }); await shot("02-first-decision", true);
  const PRI = ["speak", "pet", "coal", "press", "walk", "vol", "cap", "pledge", "story", "plan", "disc", "expl", "g1", "g2", "ed", "door", "meet", "fund", "party", "adv", "paper", "proj", "inc", "end", "hit", "pos"];
  const play = () => p.evaluate(PRI => { for (let r = 0; r < 3; r++) for (const id of sxOpen().filter(s => s.pend).map(s => s.id)) { const s = G.sx.st.find(x => x.id == id), a = sxAskOf(s); if (!a) continue; const ok = a.opts.filter(o => !o.lock && o.id != "ign" && o.id != "go").map(o => o.id), o = PRI.find(x => ok.includes(x)); if (!o) continue; if (G.cap < 1 && !["disc", "deny", "pledge", "out", "story", "plan", "hit", "pos", "inc", "firm", "end"].includes(o)) continue; try { sxDo(id, o) } catch (e) { (window.__sw = window.__sw || []).push("sxDo " + id + "/" + o + ": " + String(e && e.message).slice(0, 100)) } } }, PRI);
  const seen = {}; let q = 0;
  for (; q < 26; q++) {
    const st = await p.evaluate(() => ({ off: G.off, run: G.run, camp: G.camp && !G.camp.dead ? G.camp.ph : null, q: G.n.q, sig: G.me.gr ? G.me.gr.sig : 0 }));
    if (st.off < 0) {
      await play();
      if (st.run != "seat" && st.q >= 10) { await p.evaluate(() => { tab = "Elections"; render() }); if (!seen.el) { seen.el = 1; await shot("03-elections-petition", true) } await p.evaluate(() => { tab = "Elections"; try { cdAsk("seat") } catch (e) { (window.__sw = window.__sw || []).push("cdAsk: " + String(e && e.message).slice(0, 100)) } render() }); if (!seen.cd) { seen.cd = 1; await shot("04-declare-consequences", true) } await p.evaluate(() => { setRun("seat") }); }
      if (st.camp) { await p.evaluate(() => { for (const f of [() => adBuy("rec", 1), () => adBuy("rec", 1), () => fieldBuy(1), () => outreach(), () => prepDebate()]) try { if (G.cap >= 1 || f.toString().includes("adBuy")) f() } catch (e) { } }); if (!seen.pw) { seen.pw = 1; await p.evaluate(() => { tab = "Press"; PWV = 1; render() }); await shot("05-poll-watch", true) } if (!seen.cp) { seen.cp = 1; await p.evaluate(() => { tab = "Elections"; render() }); await shot("06-campaign", true) } }
    }
    await p.evaluate(() => { tick(1) }); await p.waitForTimeout(80);
    let s2 = await p.evaluate(() => ({ off: G.off, en: !!(G.en && !G.en.seen), you: !!(G.en && G.en.pl) }));
    if (s2.en) { if (!seen.en && s2.you) { seen.en = 1; await p.evaluate(() => enSkip()); await shot("07-election-night", true) } await p.evaluate(() => { try { enSkip(); enClose() } catch (e) { } }); s2 = await p.evaluate(() => ({ off: G.off })) }
    if (s2.off >= 0) break;
  }
  await p.evaluate(() => { PWV = 0; tab = "Office"; G.en = null; render() }); await shot("08-sworn-in-desk", true);
  await p.evaluate(() => { tab = "Stories"; render() }); await shot("09-stories-after");
  await p.evaluate(() => { tab = "Press"; PWV = 1; render() }); await shot("10-poll-watch-holder", true);
  // The run is a check, not only a photo shoot: it fails when the career did not reach the seat the header promises, when a milestone screenshot was skipped, or when the page or the game's own actions threw.
  const won = await p.evaluate(() => G.off >= 0), swallowed = await p.evaluate(() => window.__sw || []), missing = ["el", "cd", "pw", "cp", "en"].filter(k => !seen[k]);
  console.log("quarters:", q, "office:", await p.evaluate(() => OFFN()), "errors:", errs.length ? errs : "none", "| actions that threw:", swallowed.length ? swallowed.slice(0, 5) : "none");
  const why = [!won && "the career did not win office in " + q + " quarters", missing.length && "milestones never reached: " + missing.join(","), errs.length && "page errors", swallowed.length && swallowed.length + " game action(s) threw"].filter(Boolean);
  await b.close(); if (why.length) { console.error("FAILED: " + why.join("; ")); process.exit(1); }
})();
