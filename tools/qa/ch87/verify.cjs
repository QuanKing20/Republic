"use strict";
// CH87 verification. Usage: NODE_PATH=<playwright> node tools/qa/ch87/verify.cjs <dist/CH87/Game> <outDir>
// Real seeded games (seed 5, Ohio, governor start) advanced only with tick(); no fixture state is written.
// Compares the unchanged page (index.html, no opt-in) with judicial.html?ch87=1 at four viewport sizes.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const root = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]);
fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(path.join(out, "shots"), { recursive: true });
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const SCEN = [["Q1", 0], ["Q7-vacancy", 6], ["Q13", 12], ["Q27-matured", 26]];
const NEWG = `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;PRO=null;`;
const URLS = { orig: pathToFileURL(path.join(root, "index.html")).href + "?look=dusk&theme=foundation", ch87: pathToFileURL(path.join(root, "judicial.html")).href + "?look=dusk&theme=foundation&ch87=1", off: pathToFileURL(path.join(root, "judicial.html")).href + "?look=dusk&theme=foundation" };
// Canonical meaningful blocks, found by the same heading titles in the original and the workspace.
const BLOCKS = {
  Courts: [["summary", /^$/, ".court-strip,[data-c87=strip]"], ["docket", /^docket/i, ""], ["bench", /^the (justices|judges)/i, ""], ["nominees", /nominee|vacancy and nom/i, ""], ["precedent", /^precedent/i, ""], ["decided", /recent decisions|decided cases/i, ""], ["decisions", /your decisions/i, ""]],
  Justice: [["measures", /^$/, ".justice-kpis,[data-c87=measures]"], ["brief", /^$/, ".just-brief,[data-c87=brief]"], ["chart", /crime, quarter|^measures/i, ""], ["comparison", /where .* stands|comparison with other/i, ""], ["who", /who runs it/i, ""], ["laws", /laws in force/i, ""], ["drafts", /draft a justice bill/i, ""]]
};
async function measure(p, tab) {
  return p.evaluate(({ tab, blocks }) => {
    const bar = document.getElementById("bar"), limit = bar ? bar.getBoundingClientRect().top : innerHeight, main = document.getElementById("main-content").getBoundingClientRect();
    const res = {}; const hs = [...document.querySelectorAll("#main-content h3")];
    for (const [k, re, sel] of blocks) {
      let el = null; const r = new RegExp(re.source, re.flags);
      if (sel) el = document.querySelector("#main-content " + sel.split(",").join(",#main-content "));
      if (!el) { const h = hs.find(h => h.textContent.trim() && r.test(h.textContent.trim().replace(/\s+/g, " "))); el = h && (h.closest(".c,section,div.judicial-bench") || h.parentElement); }
      if (!el) { res[k] = "absent"; continue; }
      const b = el.getBoundingClientRect(); res[k] = b.bottom <= limit + 0.5 && b.top >= main.top - 1 ? "full" : b.top < limit ? "partial" : "below";
    }
    const view = document.getElementById("main-content"), clipped = [...view.querySelectorAll("*")].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 1; }).length;
    return { blocks: res, full: Object.values(res).filter(v => v === "full").length, present: Object.values(res).filter(v => v !== "absent").length, hOverflow: document.documentElement.scrollWidth > innerWidth + 1, offRight: clipped, docH: document.documentElement.scrollHeight, h3: hs.length };
  }, { tab, blocks: BLOCKS[tab].map(b => [b[0], { source: b[1].source, flags: b[1].flags }, b[2]]).map(([k, re, sel]) => [k, re, sel]) }).catch(e => ({ error: String(e) }));
}
const hashState = p => p.evaluate(() => { let h = 0; const s = JSON.stringify(G); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h + ":" + s.length + ":" + R; });
(async () => {
  const browser = await chromium.launch(); const rows = [], parity = [], keyboard = [], errors = [];
  for (const variant of ["orig", "ch87"]) for (const [sname, ticks] of SCEN) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true }); const p = await ctx.newPage(); p.setDefaultTimeout(8000);
    p.on("pageerror", e => errors.push(variant + " " + sname + " " + e.message)); p.on("console", m => { if (m.type() === "error") errors.push(variant + " " + sname + " console " + m.text()); });
    await p.goto(URLS[variant]); await p.waitForTimeout(300);
    await p.evaluate(src => (0, eval)("(function(){" + src + "})")(), NEWG + `for(let i=0;i<${ticks};i++)tick(1);G.inbox=[];G.en=null;render();`);
    const info = await p.evaluate(() => ({ q: G.n.q, openF: G.ct.cs.filter(c => c.lv == "F" && c.st != "closed").length, openS: G.ct.cs.filter(c => c.lv == "S" && c.st != "closed").length, closed: G.ct.cs.filter(c => c.st == "closed").length, prec: G.ct.pr.length, vac: G.ct.vac.length, pick: G.ex.nom.filter(n => n.jud && n.st == "pick").length, jxStates: Object.keys(G.S).filter(i => G.S[i].jx).length, jxh: (G.S[G.home].jx.h || []).length }));
    for (const [w, h] of SIZES) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
      for (const tab of ["Courts", "Justice"]) {
        await p.evaluate(t => { tab = t; CTV = "F"; CTC = null; JSUB = "st"; render(); }, tab); await p.waitForTimeout(250); await p.mouse.move(w - 2, h - 2);
        const m = await measure(p, tab); rows.push({ variant, scenario: sname, size: w + "x" + h, tab, ...m, info });
        await p.screenshot({ path: path.join(out, "shots", `${variant}-${sname}-${tab}-${w}x${h}.jpg`), type: "jpeg", quality: 72 });
      }
    }
    if (variant === "ch87" && (sname === "Q27-matured" || sname === "Q7-vacancy")) { /* state level screenshot */ await p.setViewportSize({ width: 1440, height: 900 }); await p.evaluate(() => { tab = "Courts"; CTV = "S"; CTC = null; render(); }); await p.waitForTimeout(250); await p.screenshot({ path: path.join(out, "shots", `ch87-${sname}-Courts-state-1440x900.jpg`), type: "jpeg", quality: 72 }); }
    await ctx.close();
  }
  // Parity: opt-in off (judicial.html without the parameter) must equal the original page on every tab; the opt-in page must
  // equal the original on every tab except Courts and Justice; and rendering must not change G or the RNG state.
  for (const [sname, ticks] of SCEN.filter(s => s[0] === "Q1" || s[0] === "Q13")) {
    const html = {}, st = {};
    for (const variant of ["orig", "off", "ch87"]) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true }); const p = await ctx.newPage(); await p.goto(URLS[variant]); await p.waitForTimeout(300);
      await p.evaluate(src => (0, eval)("(function(){" + src + "})")(), NEWG + `for(let i=0;i<${ticks};i++)tick(1);G.inbox=[];G.en=null;`);
      const before = await hashState(p); html[variant] = {};
      for (const t of ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"]) { html[variant][t] = await p.evaluate(t => { tab = t; CTV = "F"; JSUB = "st"; CTC = null; PRO = null; render(); return document.getElementById("main-content").innerHTML; }, t); }
      const after = await hashState(p); st[variant] = { before, after, same: before === after }; await ctx.close();
    }
    for (const t of Object.keys(html.orig)) { const sameOff = html.orig[t] === html.off[t], sameOn = html.orig[t] === html.ch87[t]; parity.push({ scenario: sname, tab: t, offIdentical: sameOff, optInIdentical: sameOn, expectedOptInIdentical: !(t === "Courts" || t === "Justice") }); }
    parity.push({ scenario: sname, stateParity: st });
  }
  // Keyboard and real-click actions on the workspace (1440x900, Q7 vacancy / Q13 docket).
  for (const [sname, ticks] of [["Q7-vacancy", 6], ["Q13", 12]]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true }); const p = await ctx.newPage(); p.setDefaultTimeout(6000); await p.goto(URLS.ch87); await p.waitForTimeout(300);
    await p.evaluate(src => (0, eval)("(function(){" + src + "})")(), NEWG + `for(let i=0;i<${ticks};i++)tick(1);G.inbox=[];G.en=null;tab="Courts";{const pk=G.ex.nom.find(n=>n.jud&&n.st=="pick");CTV=pk?pk.l:"F"};CTC=null;render();`);
    const k = { scenario: sname, level: await p.evaluate(() => CTV) };
    const caseBtn = await p.$(".c87-case"); if (caseBtn) { await caseBtn.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(200); k.caseOpenByKeyboard = await p.evaluate(() => CTC != null && !!document.querySelector(".c87-detail")); k.focusKeptAfterRender = await p.evaluate(() => document.activeElement && document.activeElement.classList.contains("c87-case")); await p.keyboard.press("Space"); await p.waitForTimeout(200); k.caseCloseBySpace = await p.evaluate(() => CTC == null); } else k.caseButton = "none on docket";
    await p.evaluate(() => { CTV = "F"; render(); }); await p.click("#c87-lv-S"); await p.waitForTimeout(200); k.stateSwitchClick = await p.evaluate(() => CTV === "S" && !!document.querySelector("#c87-lv-S[aria-pressed=true]"));
    await p.focus("#c87-lv-F"); await p.keyboard.press("Enter"); await p.waitForTimeout(200); k.federalSwitchKeyboard = await p.evaluate(() => CTV === "F");
    const j = await p.$("[id^=c87-j-]"); if (j) { await j.click(); await p.waitForTimeout(200); k.profileOpensOnClick = await p.evaluate(() => PRO != null); await p.evaluate(() => { PRO = null; render(); }); }
    await p.evaluate(l => { CTV = l; render(); }, k.level); const nom = await p.$("[id^=c87-nom-]"); k.nominationButtons = await p.$$eval("[id^=c87-nom-]", e => e.length);
    if (nom) { const before = await p.evaluate(() => G.ex.nom.filter(n => n.jud && n.st == "pick").length); await nom.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(300); k.nominationByKeyboard = await p.evaluate(b => ({ pickBefore: b, pickAfter: G.ex.nom.filter(n => n.jud && n.st == "pick").length }), before); }
    // tab stops and unnamed controls on both screens
    for (const t of ["Courts", "Justice"]) { await p.evaluate(t => { tab = t; render(); }, t); await p.waitForTimeout(200); k[t + "Controls"] = await p.evaluate(() => { const c = [...document.querySelectorAll("#main-content button,#main-content a,#main-content summary,#main-content [tabindex]")]; return { total: c.length, unnamed: c.filter(e => !(e.getAttribute("aria-label") || e.textContent || "").trim()).length }; }); }
    await p.evaluate(() => { tab = "Justice"; JSUB = "st"; render(); }); await p.waitForTimeout(200);
    await p.focus("#c87-m-p"); await p.keyboard.press("Enter"); await p.waitForTimeout(200); k.justiceMeasureKeyboard = await p.evaluate(() => J87M === "p" && !!document.querySelector("#c87-m-p[aria-pressed=true]"));
    await p.click("#c87-jt-cmp"); await p.waitForTimeout(200); k.compareClick = await p.evaluate(() => JSUB === "cmp" && !!document.querySelector("[data-c87=compare] table")); await p.click("#c87-jt-st");
    await p.click("#c87-draft-0"); await p.waitForTimeout(250); k.draftOpensDrafting = await p.evaluate(() => ({ tab, t: String(TXT || "").slice(0, 40) }));
    keyboard.push(k); await ctx.close();
  }
  fs.writeFileSync(path.join(out, "verify.json"), JSON.stringify({ rows, parity, keyboard, errors }, null, 1));
  // Summary table.
  const sum = {}; for (const r of rows) { const key = `${r.tab} ${r.size} ${r.scenario}`; (sum[key] = sum[key] || {})[r.variant] = r.error ? "ERR" : `${r.full}/${r.present} full`; }
  console.log(JSON.stringify({ rows: rows.length, errors: errors.length, parityFail: parity.filter(x => x.tab && (x.offIdentical !== true || x.optInIdentical !== x.expectedOptInIdentical)).length, stateParity: parity.filter(x => x.stateParity).map(x => x.stateParity) }));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
