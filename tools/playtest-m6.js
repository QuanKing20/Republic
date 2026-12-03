// Milestone 6 graphical playtest: a competitive primary and general election, losing office, recovering, and a presidential night.
// Usage: NODE_PATH=$(npm root -g) node tools/playtest-m6.js   (needs Playwright + Chromium; the game itself needs neither.)
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const out = path.join(__dirname, "..", "qa", "screenshots", "m6"); fs.mkdirSync(out, { recursive: true });
const url = "file://" + path.join(__dirname, "..", "index.html"), log = [], errs = [];
const EARN = (hi) => `(()=>{const me=G.me;me.acc=[["Schools Investment Act","edu"],["Rental Relief Act","hou"],["Road Repair Act","inf"],["Clinic Funding Act","hlt"],["Wage Floor Act","wel"]].map((x,i)=>({q:i,t:x[0],iss:[x[1]],ch:"SH"}));G.yrs=Math.max(G.yrs,10);me.hi=${hi};me.nid=Math.max(me.nid||0,55);CHALL.flatMap(members).filter(m=>!m.P&&m.p==me.p).slice(0,22).forEach(m=>remember(m,"help",90,"playtest setup",0));CHALL.forEach(c=>{const l=G.ld[c];[l.lead,l.min].forEach(id=>{const m=who(id);if(m&&!m.P)remember(m,"help",90,"playtest setup",0)})})})()`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() == "error") errs.push("console: " + m.text()); });
  let n = 0; const shot = async (name, full) => { n++; const f = String(n).padStart(2, "0") + "-" + name + ".png"; await p.screenshot({ path: path.join(out, f), fullPage: !!full }); log.push("screenshot " + f); };
  const say = t => log.push(t), tab = async t => { await p.click(`.nv[title="${t}"]`); await p.waitForTimeout(250); };
  const adv = async k => { for (let i = 0; i < k; i++) { await p.click("#bar button.big"); await p.waitForTimeout(150); } await skipNight(); };
  const skipNight = async () => { await p.waitForTimeout(250); if (await p.locator(".night").count()) { await p.waitForTimeout(1900); await shot("election-night-progress"); if (await p.locator("text=Skip to results").count()) await p.click("text=Skip to results"); await p.waitForTimeout(300); await shot("election-night-result"); await p.click("text=Continue"); await p.waitForTimeout(300); } };
  const ev = f => p.evaluate(f);
  const start = async (state, party, name, seed) => { await p.goto(url); await p.waitForTimeout(300); await p.click(`.usmap path[data-id="${state}"]`); await p.fill('input[maxlength="30"]', name); await p.click(`text=${party}`); await p.fill("#sd", String(seed)).catch(() => { }); await p.click("text=Begin your career"); await p.waitForTimeout(500); await p.click("text=Got it").catch(() => { }); };
  // ---------- Scenario A: competitive primary and general election for the U.S. House
  await start("OH", "Democrat", "Dana Whitfield", 41); say("A: new game, Ohio, Democrat");
  await ev(() => { lbills = function () { }; scandal = function () { }; });
  await adv(4); await tab("Elections"); await shot("A1-elections-before-earning-it", true);
  say("A: before earning anything, only your own seat is open; higher offices list exactly what is missing");
  await ev(`${EARN(1)}`); await tab("Office"); await tab("Elections");
  await p.selectOption("main select", "ush"); await p.waitForTimeout(300); await shot("A2-declared-us-house", true);
  const prim0 = await ev(() => { const C = G.camp; return { k: C.k, d: C.hop.D.map(c => c.nm), r: C.hop.R.map(c => c.nm), me: G.me.nm, seat: C.seat && C.seat.nm + " " + C.seat.p }; }); say("A: declared " + JSON.stringify(prim0));
  // make the party primary genuinely competitive: a well-funded, well-known rival
  await ev(() => { const C = G.camp, p0 = G.me.p, r = C.hop[p0].find(c => !c.P); if (!r) { const x = freshFor("USH", C.dl, p0); x.nm = "Marcus Hale"; regCand(C, x); C.hop[p0].push(x); } const rv = C.hop[p0].find(c => !c.P); const s = cs(C, rv); s.nid = 70; s.end = 1.2; s.gnd = 55; s.fav = 12; });
  await tab("Office"); await tab("Elections"); await shot("A3-rival-dossiers", true);
  for (let i = 0; i < 3; i++) { await ev(() => { G.cap = Math.max(G.cap, 3) }); await p.click("button[onclick='fund()']"); await p.waitForTimeout(150); }
  await ev(() => { G.cash = Math.max(G.cash, 120); }); await p.click("button[onclick=\"hqHire('mgr')\"]").catch(async () => { await ev(() => hqHire("mgr")); });
  await ev(() => { G.cash = Math.max(G.cash, 200); G.cap = 6; render(); });
  await p.click("button[onclick=\"adBuy('rec',1)\"]"); await p.waitForTimeout(150);
  await p.click("button[onclick=\"fieldBuy(1)\"]"); await p.waitForTimeout(150);
  await p.click("button[onclick=\"appear('s')\"]"); await p.waitForTimeout(150); await p.click("button[onclick=\"outreach()\"]"); await p.waitForTimeout(150);
  await p.locator("button[onclick^='askEnd(']").first().click().catch(() => { }); await p.waitForTimeout(200); await shot("A4-campaign-activities", true);
  say("A: raised money, hired a manager, bought record ads and field work, appeared in the suburbs, held town halls, asked for an endorsement");
  await adv(1); await tab("Elections"); await shot("A5-primary-result", true);
  const pr = await ev(() => ({ ph: G.camp.ph, out: G.camp.out, nom: G.camp.nom[G.me.p] && G.camp.nom[G.me.p].nm, rounds: G.camp.prim && G.camp.prim[G.me.p] && G.camp.prim[G.me.p].rounds.map(r => r.res.map(x => who(x.id).nm + " " + x.res).join ? r.res.map(x => who(x.id).nm + " " + x.sh.toFixed(1)) : []) })); say("A: primary => " + JSON.stringify(pr));
  await tab("Office"); await shot("A6-office-inbox-after-primary", true);
  await ev(() => { G.cash = Math.max(G.cash, 300); G.cap = 6; for (let i = 0; i < 2; i++) { try { prepDebate() } catch (e) { } } });
  await adv(1); await tab("Elections"); await shot("A7-after-debate", true);
  await ev(() => { G.cash = 260; G.cap = 5; }); await tab("Office"); await tab("Elections");
  await p.click("button[onclick=\"adBuy('att',0)\"]"); await p.waitForTimeout(150);
  await p.click("button[onclick=\"adBuy('rec',1)\"]"); await p.waitForTimeout(150); await shot("A8-final-weeks", true);
  const poll = await ev(() => { const x = pollOf(G.camp); return { sh: x.sh.toFixed(1), moe: x.moe }; }); say("A: final poll " + JSON.stringify(poll));
  await adv(1); await tab("Elections"); await shot("A9-after-election", true);
  say("A: result => " + await ev(() => (G.E || []).map(e => e[0]).join(" | ") + " ; off=" + G.off));
  await tab("People"); await p.locator("button:has-text('Former & candidates')").click(); await p.waitForTimeout(300); await shot("A10-former-and-candidates", true);
  // ---------- Scenario B: losing office, then recovering
  await start("OH", "Democrat", "Riley Brooks", 52); say("B: new game for the loss-and-recovery run");
  await ev(() => { lbills = function () { }; scandal = function () { }; });
  await ev(`${EARN(0)}`); await adv(4); await tab("Elections"); await shot("B1-defending-the-seat", true);
  await ev(() => { const C = G.camp; C.hid.nz = -9 * (G.me.p == "D" ? 1 : -1); G.cash = 0; });
  await adv(3); await skipNight(); await adv(1); await tab("Elections"); await shot("B2-lost-office", true);
  say("B: after the 2028 vote => " + await ev(() => "off=" + G.off + " lost=" + G.me.lost + " career=" + (G.me.car || []).map(c => c.t).join(" / ")));
  await tab("People"); await p.locator("button:has-text('Former & candidates')").click(); await p.waitForTimeout(300); await shot("B3-the-winner-and-rivals", true);
  await tab("Office"); await shot("B4-office-out-of-office", true);
  await ev(() => { G.camp = null; ensureCamp(); G.me.hid = 0; }); await adv(4); await tab("Elections"); await shot("B5-comeback-campaign-opens", true);
  await ev(() => { const C = G.camp; if (C) { C.hid.nz = 9 * (G.me.p == "D" ? 1 : -1); C.hop[G.me.p] = [G.me]; G.cash = 400; } });
  await adv(3); await skipNight(); await adv(0); await tab("Office"); await shot("B6-comeback-office", true);
  say("B: after the 2030 vote => " + await ev(() => "off=" + G.off + " lost=" + G.me.lost + " milestones=" + G.ms.map(m => m.t).join(" / ")));
  // ---------- Scenario C: presidential campaign, targeted spending, election night with the map
  await start("OH", "Democrat", "Alex Moreno", 63); say("C: new game for the presidential run");
  await ev(() => { lbills = function () { }; scandal = function () { }; });
  await ev(`${EARN(2)}`); await adv(1); await tab("Elections"); await p.selectOption("main select", "pres"); await p.waitForTimeout(300);
  await ev(() => { G.cash = 1200; G.cap = 8; render(); }); await shot("C1-presidential-hq", true);
  await p.locator("button[onclick^=\"adBuy('rec',1,'\"]").first().click(); await p.waitForTimeout(200); await p.locator("button[onclick^=\"adBuy('rec',1,'\"]").nth(1).click(); await p.waitForTimeout(200); await shot("C2-battleground-ads", true);
  say("C: battleground ads bought through the interface");
  await adv(4); await ev(() => { G.cash = 900; }); await tab("Elections"); await shot("C3-primary-season", true);
  await adv(1); await tab("Elections"); await shot("C4-general", true);
  await ev(() => { G.cash = 900; }); await adv(1);
  say("C: result => " + await ev(() => (G.E || []).map(e => e[0]).join(" | ")));
  await tab("People"); await p.locator("button:has-text('Former & candidates')").click(); await p.waitForTimeout(300); await shot("C5-executives-and-former", true);
  await tab("Press"); await shot("C6-press-after-election", true);
  fs.writeFileSync(path.join(out, "playtest-log.txt"), log.join("\n") + "\nPAGE ERRORS: " + (errs.length ? errs.join("; ") : "none") + "\n");
  console.log(log.join("\n")); console.log("page errors:", errs.length ? errs : "none"); await b.close();
})();
