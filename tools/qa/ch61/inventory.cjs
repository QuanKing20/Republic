"use strict";
// CH61 inventory of every tab and existing controls at 1440x900 for dense/sparse/citizen default-off states
// plus People/Elections/Office variant states. Independent of screenshot capture so it is quick to re-run.
// Usage: NODE_PATH=<node_modules with playwright> node tools/qa/ch61/inventory.cjs
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..", "..", "..");
const GAME = path.join(ROOT, "dist", "ChamberV84Consolidated", "Game");
const OUT = path.join(ROOT, "docs", "ch61", "inventory.json");
const TABS = [["Office", "office", "Office"], ["Stories", "book", "Stories"], ["People", "people", "People"], ["Elections", "ballot", "Elections"], ["Legislature", "chamber", "Chamber"], ["Draft", "draft", "Drafting"], ["Laws", "laws", "Laws"], ["Executive", "flag", "Executive"], ["Courts", "gavel", "Courts"], ["Justice", "shield", "Justice"], ["State", "map", "Nation"], ["Economy", "coin", "Economy"], ["Energy", "bolt", "Energy"], ["News", "news", "Press"], ["History", "history", "History"]];
const FIX = {
  dense: `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;PRO=null;tab="Office";render();`,
  sparse: `newGame({st:"OH",pt:"D",sd:42,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];G.en=null;G.cap=3;MN.on=0;PRO=null;tab="Office";render();`,
  citizen: `newGame({st:"OH",pt:"D",sd:42,ix:0,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"citizen"});G.intro=0;G.inbox=[];G.en=null;G.off=-1;G.me.held=0;G.me.cit=1;G.run="none";G.cap=0;G.camp=null;MN.on=0;PRO=null;tab="Office";render();`
};
async function open(b, q = "") {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(12000); await p.goto(pathToFileURL(path.join(GAME, "index.html")).href + q); await p.waitForTimeout(280); return p;
}
async function fix(p, s) { await p.evaluate(src => (0, eval)("(function(){" + src + "})")(), FIX[s]); await p.waitForTimeout(150); }
async function inv(p, state, variant, tabName) {
  return await p.evaluate(({ state, variant }) => {
    const m = document.querySelector("main.view"); if (!m) return null;
    const vis = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden" && !(el.closest("details") && !el.closest("details").open); };
    const ctrls = [...m.querySelectorAll("button,a[href],input,select,textarea,summary,[role=button]")].filter(vis).map(el => ({
      tag: el.tagName.toLowerCase(), label: (el.getAttribute("aria-label") || el.getAttribute("title") || el.textContent || el.getAttribute("placeholder") || "").trim().replace(/\s+/g, " ").slice(0, 90),
      id: el.id || null, onclick: (el.getAttribute("onclick") || "").slice(0, 80) || null
    }));
    const heads = [...m.querySelectorAll("h1,h2,h3")].filter(vis).map(h => ({ level: h.tagName.toLowerCase(), text: h.textContent.trim().replace(/\s+/g, " ").slice(0, 100) }));
    const topKids = [...m.children].filter(vis).map(c => c.tagName.toLowerCase() + (c.className && typeof c.className === "string" ? "." + c.className.trim().split(/\s+/).slice(0, 2).join(".") : ""));
    const cls = [...m.querySelectorAll("section")].filter(vis).map(s => (s.className && typeof s.className === "string" ? s.className.split(/\s+/)[0] : "")).filter(Boolean);
    const classes = {}; for (const c of cls) classes[c] = (classes[c] || 0) + 1;
    return {
      state, variant, screen: m.dataset.screen, tab, label: (document.querySelector("nav button.nv.on")?.textContent || "").trim(), textLength: m.textContent.length, scrollHeight: m.scrollHeight,
      headings: heads, topChildren: topKids, sectionClasses: classes,
      counts: { buttons: ctrls.filter(c => c.tag === "button").length, links: ctrls.filter(c => c.tag === "a").length, inputs: ctrls.filter(c => c.tag === "input").length, selects: ctrls.filter(c => c.tag === "select").length, textareas: ctrls.filter(c => c.tag === "textarea").length, summaries: ctrls.filter(c => c.tag === "summary").length, sections: m.querySelectorAll("section").length, tables: m.querySelectorAll("table").length, cards: m.querySelectorAll(".c,.card,.panel,.people-directory,.rkv,.dkv").length },
      controlLabels: ctrls.map(c => c.label).filter(Boolean).slice(0, 160),
      handlers: [...new Set(ctrls.map(c => c.onclick && (c.onclick.match(/^([A-Za-z_$][\w$]*)\s*\(/) || [])[1]).filter(Boolean))].sort()
    };
  }, { state, variant });
}
(async () => {
  const b = await chromium.launch({ headless: true });
  const out = { schema: "federalis-ch61-inventory/1", generated: new Date().toISOString(), method: "Playwright DOM inventory at 1440x900; visible controls only; labels from aria-label/title/text/placeholder.", tabs: TABS.map(([tab, id, label]) => ({ tab, id, label })), states: {} };
  try {
    for (const state of ["dense", "sparse", "citizen"]) {
      const p = await open(b); await fix(p, state); out.states[state] = {};
      for (const [tabName, id, label] of TABS) {
        await p.evaluate(t => { tab = t; PRO = null; render(); }, tabName); await p.waitForTimeout(320);
        const row = await inv(p, state, "off", tabName); row.tabName = tabName; out.states[state][id] = row;
      }
      await p.context().close();
    }
    for (const [variant, q, tabName, prefix] of [["ch57=A", "?ch57=A", "People", "var_people_A"], ["ch57=B", "?ch57=B", "People", "var_people_B"], ["ch57=C", "?ch57=C", "People", "var_people_C"], ["elx=1", "?elx=1", "Elections", "var_elections_1"], ["elx=2", "?elx=2", "Elections", "var_elections_2"], ["elx=3", "?elx=3", "Elections", "var_elections_3"], ["ofx=1", "?ofx=1", "Office", "var_office_1"], ["ofx=2", "?ofx=2", "Office", "var_office_2"], ["ofx=3", "?ofx=3", "Office", "var_office_3"], ["ch57cat=1&ch57=A", "?ch57cat=1&ch57=A", "People", "var_people_cat2_A"]]) {
      const p = await open(b, q); await fix(p, "dense");
      await p.evaluate(t => { tab = t; PRO = null; render(); }, tabName); await p.waitForTimeout(380);
      const row = await inv(p, "dense", variant, tabName); row.tabName = tabName; out.states.dense[prefix] = row;
      await p.context().close();
    }
    fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
    const count = Object.keys(out.states.dense).filter(k => !k.startsWith("var_")).length;
    console.log(JSON.stringify({ denseTabs: count, sparseTabs: Object.keys(out.states.sparse).length, citizenTabs: Object.keys(out.states.citizen).length, variants: Object.keys(out.states.dense).filter(k => k.startsWith("var_")).length }));
  } finally { await b.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
