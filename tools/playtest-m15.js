// M15 acceptance playtest: one natural four-year (16 quarter) state-legislature career played through the real UI.
// The driver answers mail, drafts bills from the desk templates, advances time and handles elections like a player would.
// It never edits game state. It scans every screen for text defects and records what happened.
// Run: NODE_PATH=$(npm root -g) node tools/playtest-m15.js [seed]
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const out = path.join(__dirname, "..", "qa", "screenshots", "m15", "career"); fs.mkdirSync(out, { recursive: true });
const url = "file://" + path.join(__dirname, "..", "index.html"), log = [], errs = [], defects = new Set();
// Editorial lint on every rendered line: the style guide's mechanical rules (docs/STYLE.md)
const LINT = [[/\b(\w{3,}) \1\b/i, "repeated word"], [/\s[,.;:!?](\s|$)/, "space before punctuation"], [/[a-z][.,;:][A-Z][a-z]/, "missing space after punctuation"], [/\$-\d|\+-\d|\+\+/, "malformed sign"],
  [/\b1 (quarters|years|bills|laws|members|promises|votes)\b/, "plural after 1"], [/\b[02-9]\d* (quarter|year|bill|law|member)\b(?!s)/, "singular after a count"], [/\ba [aeiou]\w+/i, "a before a vowel (check)"], [/\ban [^aeiou\s\d'"“(][a-z]+/i, "an before a consonant (check)"],
  [/\b(Yes|No) votes?\b|\bvoted (yes|no)\b|\b\d+ yes\b|\b\d+ no\b/, "yes/no in an official count"], [/\b(colour|favour|neighbour|labour|organis\w+|defence|offence|programme|licence|analyse)\b/i, "British spelling"], [/ {2,}/, "double space"], [/\.\.(?!\.)/, "double period"]];
const BAD = /undefined|NaN|\[object|Infinity|\{\{|\bnull\b|  +[a-z]|\byes\/no\b|\bcolour|\bYes\b vote|vote yes\b|vote no\b/;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(2500); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() == "error") errs.push("console: " + m.text()); });
  let n = 0; const shot = async (name, full) => { n++; await p.screenshot({ path: path.join(out, String(n).padStart(2, "0") + "-" + name + ".png"), fullPage: !!full }); };
  const scan = async where => { const t = await p.evaluate(() => document.getElementById("app") ? document.getElementById("app").innerText : document.body.innerText); for (const line of t.split("\n")) { if (BAD.test(line)) defects.add(where + ": " + line.trim().slice(0, 160)); for (const [re, why] of LINT) { const m = line.match(re); if (m) defects.add("[" + why + "] " + where + ": " + line.trim().slice(Math.max(0, (m.index || 0) - 40), (m.index || 0) + 70)); } } };
  const night = async nm => { for (let g = 0; g < 3; g++) { if (!(await p.locator(".night").count())) return; await p.waitForTimeout(900); await shot("election-night-" + nm); await p.click("button[onclick='enSkip()']").catch(() => { }); await p.waitForTimeout(300); await p.click("button[onclick='enClose()']").catch(() => { }); await p.waitForTimeout(300); } };
  const tab = async t => { await night("pre"); await tab0(t); };
  const tab0 = async t => { await p.click(`.nv[title="${t}"]`); await p.waitForTimeout(200); await scan(t); };
  await p.goto(url); await p.waitForTimeout(400);
  await p.click("text=New career"); await p.fill("#ng-nm", "Marisol Quinn"); await p.click("#wnext"); await p.click("#wnext");
  await p.click('[data-g="pa"][data-v="D"]'); await p.click("#wnext"); await p.click('[data-g="bg"][data-v="teacher"]').catch(() => p.click('[data-g="bg"]').catch(() => { })); await p.click("#wnext");
  if (process.argv[2] == "safe") await p.click('[data-g="se"][data-v="safe"]').catch(() => { });
  await p.waitForTimeout(200); await p.click("#wnext"); await p.click("#wnext"); await p.waitForTimeout(500);
  await p.click("text=Got it").catch(() => { }); await shot("office-first-day", true);
  const state = () => p.evaluate(() => ({ q: G.n.q, yr: Math.floor(G.n.q / 4), off: G.off, ap: Math.round(G.me.ap || G.ap || 0), inbox: G.inbox.filter(i => i.st == "open").length, bills: G.bills.filter(b => b.sp.id == 0).length, laws: G.laws.length, night: !!G.en }));
  let cyc = 0;
  for (let qn = 0; qn < 16; qn++) {
    await tab("Office");
    // answer open mail: a mix of the first and second choices, never the last ("ignore") unless it is the only one
    for (let k = 0; k < 6; k++) {
      const btns = p.locator("button[onclick^='inboxAct(']"); if (!(await btns.count())) break;
      const ib = await p.evaluate(() => { const i = G.inbox.find(x => x.st == "open"); return i ? { id: i.id, n: i.opts.length, k: i.k } : null; }); if (!ib) break;
      const pick = (cyc++ % 3 == 2 && ib.n > 1) ? 1 : 0;
      await p.locator(`button[onclick^="inboxAct(${ib.id},"]`).nth(pick).click().catch(() => { }); await p.waitForTimeout(120);
      await scan("inbox " + ib.k);
    }
    // an election is coming: campaign like a candidate (fundraise, canvass, appear, talk to voters, buy a little advertising)
    const camp = await p.evaluate(() => !!G.camp && G.camp.st != "done");
    if (camp) { await tab("Elections"); for (const f of ["fund", "fieldBuy", "appear", "outreach", "adBuy"]) { await p.locator(`button[onclick^="${f}("]:not([disabled])`).first().click().catch(() => { }); await p.waitForTimeout(120); } await scan("campaign"); if (qn % 4 == 2) await shot("campaign-q" + qn, true); }
    // legislate: draft a bill from the desk when none of mine is moving
    const mine = await p.evaluate(() => G.bills.filter(b => b.sp.id == 0 && !b.req).length);
    if (mine < 2 && qn % 2 == 0) {
      await tab("Drafting"); const i = qn / 2 % 6; await p.locator("#tx").fill("");
      await p.locator(`button[onclick="addTpl(${i})"]`).click().catch(() => { }); await p.click("text=Analyze bill").catch(() => { }); await p.waitForTimeout(200); await scan("draft");
      if (qn == 0) await shot("drafting-desk", true);
      await p.click("text=Introduce bill").catch(() => { }); await p.waitForTimeout(200);
    }
    if (qn % 4 == 1) { await tab("Chamber"); await scan("chamber"); if (qn == 1) await shot("chamber", true); }
    if (qn == 5) { await tab("People"); await shot("people", true); await tab("History"); await shot("history", true); }
    if (qn == 3 || qn == 11) await shot("office-q" + qn, true);
    // advance
    await p.click("#bar button.big").catch(() => { }); await p.waitForTimeout(250);
    await night("q" + qn); if (await p.locator("text=Got it").count()) await p.click("text=Got it").catch(() => { });
    if (qn == 7) { await p.evaluate(() => sv(1, 1)); const s1 = await state(); await p.evaluate(() => ld(1)); const s2 = await state(); log.push("save/load q" + qn + ": " + JSON.stringify(s1) + " -> " + JSON.stringify(s2)); await p.waitForTimeout(300); }
    log.push(JSON.stringify(await state())); console.log(log[log.length-1]);
  }
  await tab("Laws"); await shot("laws", true); await tab("Elections"); await shot("elections", true); await tab("Office"); await shot("office-final", true);
  fs.writeFileSync(path.join(out, "playtest-log.txt"), log.join("\n") + "\nDEFECTS:\n" + [...defects].join("\n") + "\nPAGE ERRORS: " + (errs.length ? errs.join("; ") : "none") + "\n");
  console.log(log.join("\n")); console.log("DEFECTS:\n" + [...defects].slice(0, 40).join("\n")); console.log("page errors:", errs.length ? errs.slice(0, 5) : "none"); await b.close();
})();
