"use strict";
// Whole-game visual capture. Usage: node tools/graphics/capture.js <outdir> [--proto=<name>] [--vw=1440 --vh=900]
// Drives the real game through seeded careers and screenshots every tab, with layout metrics.
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), { pathToFileURL } = require("node:url");
const args = process.argv.slice(2), out = path.resolve(args.find(a => !a.startsWith("--")) || "shots");
const opt = k => (args.find(a => a.startsWith("--" + k + "=")) || "").split("=")[1];
const proto = opt("proto") || "", VW = +opt("vw") || 1440, VH = +opt("vh") || 900, DPR = +opt("dpr") || 1;
const only = opt("only"); fs.mkdirSync(out, { recursive: true });
const url = pathToFileURL(path.join(__dirname, "..", "..", "index.html")).href + (proto ? "?proto=" + proto : "");
const TABS = ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"];
const SC = {
  state: "newGame({st:'AL',pt:'R',sd:21,nm:'Dana Whitfield',ix:30,start:'office',pri:['edu','inf'],se:'comp'});G.intro=0;G.plat=['edu','inf'];render()",
  citizen: "newGame({st:'OH',pt:'D',sd:8,nm:'Dana Whitfield',ix:-40,start:'citizen',pri:['edu','hlt'],se:'comp'});G.intro=0;render()",
  governor: "newGame({st:'OH',pt:'D',sd:9,nm:'Dana Whitfield',ix:-40,start:'office',pri:['edu'],se:'comp'});G.intro=0;{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,'defeated');G.off=1;tick(1);if(G.en)G.en.seen=1;try{enClose()}catch(e){}tab='Executive';render()}",
  president: "newGame({st:'TX',pt:'R',sd:12,nm:'Dana Whitfield',ix:40,start:'office',pri:['edu'],se:'safe'});G.intro=0;{G.off=2;G.prs=G.me;G.me.P=1;frInit();G.cap=4;tick(1);if(G.en)G.en.seen=1;try{enClose()}catch(e){}tab='Executive';render()}"
};
(async () => {
  const b = await chromium.launch(), res = [];
  for (const sc of Object.keys(SC)) {
    if (only && only !== sc) continue;
    const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DPR }), p = await ctx.newPage(), errs = [];
    p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() == "error" && errs.push(m.text()));
    await p.goto(url); await p.waitForTimeout(500);
    if (sc === "state") { await p.screenshot({ path: path.join(out, "00-title.png") }); }
    await p.evaluate(SC[sc]); await p.waitForTimeout(400);
    if (sc !== "citizen") await p.evaluate(() => { try { tick(3) } catch (e) {} if (G.en) G.en.seen = 1; try { enClose() } catch (e) {} if (G.off == 0) tab = "Office"; render() });
    for (const t of TABS) {
      await p.evaluate(t => { tab = t; PRO = null; try { document.querySelectorAll(".modal,.overlay").forEach(x => x.remove()) } catch (e) {} render() }, t);
      await p.waitForTimeout(250);
      const m = await p.evaluate(() => {
        const de = document.documentElement, sc = document.querySelector(".scene"), main = document.querySelector("#main-content");
        const tx = {}, els = [...document.querySelectorAll("#main-content *")].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType == 3 && n.textContent.trim()));
        els.forEach(e => { const fs = Math.round(parseFloat(getComputedStyle(e).fontSize)); tx[fs] = (tx[fs] || 0) + 1 });
        const small = els.filter(e => parseFloat(getComputedStyle(e).fontSize) < 12).length;
        const bg = getComputedStyle(document.body).backgroundColor;
        return { scrollH: de.scrollHeight, scrollW: de.scrollWidth, innerW: innerWidth, innerH: innerHeight, scene: sc ? sc.dataset.k : null, sceneH: sc ? Math.round(sc.getBoundingClientRect().height) : 0, imgs: [...document.querySelectorAll("img")].filter(i => i.offsetParent).length, sizes: tx, under12: small, textNodes: els.length, nodes: document.querySelectorAll("*").length, bg, ribbonH: Math.round((document.querySelector("#bar")||{getBoundingClientRect(){return{height:0}}}).getBoundingClientRect().height) };
      });
      const f = `${sc}-${String(TABS.indexOf(t)).padStart(2, "0")}-${t}.png`;
      await p.screenshot({ path: path.join(out, f), fullPage: true });
      res.push({ sc, tab: t, file: f, ...m });
    }
    res.push({ sc, errors: errs });
    await ctx.close();
  }
  fs.writeFileSync(path.join(out, "metrics.json"), JSON.stringify(res, null, 1));
  console.log("done", res.length, "errors:", res.filter(r => r.errors).map(r => r.sc + ":" + r.errors.length).join(" "));
  await b.close();
})();
