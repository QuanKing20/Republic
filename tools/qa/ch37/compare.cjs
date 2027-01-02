"use strict";
// CH37 matched comparison: V8.1 baseline vs V8.2 (Office balance/text + optional national painted headers) at four
// desktop sizes. Captures matched screenshots, reports geometry facts, axe scans and default-national preservation.
// Usage: node tools/qa/ch37/compare.cjs [v81GameDir] [v82GameDir] [outputJson]
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const g81 = path.resolve(process.argv[2] || "../chamber-v8-playability/dist/ChamberV81/Game");
const g82 = path.resolve(process.argv[3] || "dist/ChamberV82/Game");
const outFile = process.env.LOG || process.argv[4] || "docs/chamber-v82/compare.json";
const outDir = path.join(path.dirname(outFile), "compare");
const sizes = [[1280, 720, 1], [1440, 900, 1], [1920, 1080, 1], [2560, 1600, 1.25]];
const gov = `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;`;
const leg = `newGame({st:"PA",pt:"D",sd:417,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,app:lkRand(417,2),bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.off=0;syncSeat();G.cap=4;G.inbox=[];MN.on=0;PRO=null;G.cash=120;G.bud=120;const ch=pch(),others=members(ch).filter(m=>!m.P),o1=others[0],o2=others[1];let b=mkB("Rural Broadband Act",[{t:"sp",k:"inf",d:60,o:1}],{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);b.st="committee";b=mkB("Clean Schools Bond Act",[{t:"sp",k:"edu",d:48,o:1}],{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);b.st="calendar";b=mkB("Water Systems Bond Act",[{t:"sp",k:"inf",d:70,o:1}],{id:o1.id,p:o1.p},h0(),G.bid++);fileBill(b,ch,false);b.st="calendar";chamberVote(b,ch,b.ver[ch]||b.p,"passage");b=mkB("Small Business Relief Act",[{t:"sp",k:"tax",d:55,o:0}],{id:o2.id,p:o2.p},h0(),G.bid++);fileBill(b,ch,false);b.st="committee";tab="Legislature";CHV=ch;HM="party";`;
const GUIDANCE = "Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.";
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const axePath = require.resolve("axe-core/axe.min.js"), axeSrc = fs.readFileSync(axePath, "utf8");
  const out = { schema: "federalis-ch37-compare/1", v81: g81, v82: g82, sizes, shots: [], rows: [], axeViolationsNew: 0, failures: 0, errors: [], limitations: ["Author-collected on one Windows machine with fixture state; default national means the original renderer (national screens off), which is unchanged in both builds.", "Inherited axe findings present identically in V8.1 and V8.2 at 2560x1600 are recorded separately and are not new CH37 faults."] };
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    for (const [w, h, dpr] of sizes) {
      const row = { size: [w, h, dpr], builds: {} };
      for (const [label, dir] of [["V81", g81], ["V82", g82]]) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, offline: true });
        const p = await ctx.newPage(); p.setDefaultTimeout(20000);
        const errs = []; p.on("pageerror", e => errs.push(e.message));
        await p.goto(pathToFileURL(path.join(dir, "index.html")).href + "?look=dusk");
        await p.evaluate(src => { const run = (0, eval)("(function(){" + src + "})"); run(); Preview.theme = "foundation"; Preview.national = "original"; tab = "Office"; render(); }, gov);
        await p.waitForTimeout(350);
        async function shot(name) {
          await p.mouse.move(w - 4, h - 4); await p.waitForTimeout(140);
          const file = path.join(outDir, `${w}-${label}-${name}.jpg`);
          await p.screenshot({ path: file, type: "jpeg", quality: 88, animations: "disabled" });
          out.shots.push(path.relative(process.cwd(), file).replace(/\\/g, "/"));
        }
        const facts = {};
        facts.defaultNational = await p.evaluate(() => ({ nat: ST.nat, head: !!document.querySelector(".nv-head"), sky: !!document.querySelector(".nv-skywrap") }));
        await shot("default-national-nation");
        facts.office = await p.evaluate(async () => {
          tab = "Office"; render();
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          const main = document.querySelector(".office-main"), rail = document.querySelector(".office-rail");
          const mainKids = main ? [...main.children].map(e => ({ cls: e.className, h: +e.getBoundingClientRect().height.toFixed(1), w: +e.getBoundingClientRect().width.toFixed(1), visible: e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== "none" })) : [];
          const railKids = rail ? [...rail.children].map(e => ({ cls: e.className, h: +e.getBoundingClientRect().height.toFixed(1), w: +e.getBoundingClientRect().width.toFixed(1), visible: e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== "none" })) : [];
          const press = [...document.querySelectorAll(".office-press article p")].map(p => { const cs = getComputedStyle(p), r = p.getBoundingClientRect(); return { text: p.textContent, chars: p.textContent.length, endsEllipsis: p.textContent.endsWith("…"), clamp: cs.webkitLineClamp || cs.lineClamp || "none", height: +r.height.toFixed(1), visible: r.height > 0 }; });
          return { mainH: main ? +main.getBoundingClientRect().height.toFixed(1) : -1, railH: rail ? +rail.getBoundingClientRect().height.toFixed(1) : -1,
            gapAbs: main && rail ? +Math.abs(main.getBoundingClientRect().height - rail.getBoundingClientRect().height).toFixed(1) : -1,
            moved: document.querySelectorAll(".office-main [data-balanced]").length, mainKids, railKids, press,
            allRailVisible: railKids.length === 0 || railKids.every(x => x.visible && x.h > 0),
            allMainVisible: mainKids.every(x => x.visible && x.h > 0) };
        });
        await shot("office");
        await p.evaluate(() => { const m = document.querySelector(".shell > .main") || document.querySelector(".main"); const el = document.querySelector(".office-press"); if (m && el) m.scrollTop += el.getBoundingClientRect().top - m.getBoundingClientRect().top - 170; });
        await p.waitForTimeout(220);
        await shot("office-lower");
        await p.evaluate(() => { window.scrollTo(0, 0); const m = document.querySelector(".shell > .main") || document.querySelector(".main"); if (m) m.scrollTop = 0; });
        facts.nationalA = {};
        for (const [tabName, key] of [["State", "nation"], ["Economy", "economy"], ["Energy", "energy"], ["Justice", "justice"], ["History", "history"]]) {
          facts.nationalA[key] = await p.evaluate(async t => {
            Preview.theme = "foundation"; Preview.national = "A"; tab = t; render();
            await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
            const head = document.querySelector(".nv-head"), sky = document.querySelector(".nv-skywrap");
            const before = head ? getComputedStyle(head, "::before") : null;
            const title = t === "Energy" ? document.querySelector(".nv-sky-ov h2") : (head ? head.querySelector("h2") : null);
            const r = head ? head.getBoundingClientRect() : null, tr = title ? title.getBoundingClientRect() : null;
            const skyRect = sky ? sky.getBoundingClientRect() : null, pic = sky ? sky.querySelector(".nv-sky") : null, picRect = pic ? pic.getBoundingClientRect() : null;
            return { nat: ST.nat, head: !!head, headH: r ? +r.height.toFixed(1) : -1, bg: before ? before.backgroundImage : "",
              titleVisible: !!title && tr.width > 0 && tr.height > 0 && (t === "Energy" ? tr.top >= skyRect.top - 1 && tr.bottom <= skyRect.bottom + 1 : tr.top >= r.top - 1 && tr.bottom <= r.bottom + 1),
              titleTop: tr ? +tr.top.toFixed(1) : -1, titleBottom: tr ? +tr.bottom.toFixed(1) : -1,
              skyBg: sky ? getComputedStyle(sky, "::before").backgroundImage : "", skyH: skyRect ? +skyRect.height.toFixed(1) : -1,
              picTop: picRect ? +picRect.top.toFixed(1) : -1,
              titleOverPictogram: t === "Energy" && tr && picRect ? tr.bottom > picRect.top + 1 : false,
              docOverflow: Math.max(0, document.documentElement.scrollWidth - innerWidth) };
          }, tabName);
          await shot("national-A-" + key);
        }
        await p.evaluate(() => { Preview.national = "B"; tab = "State"; render(); });
        await p.waitForTimeout(200); await shot("national-B-nation");
        facts.nationalB = await p.evaluate(() => ({ nat: ST.nat, tiles: document.querySelectorAll(".nv-tile").length, painted: (() => { const hd = document.querySelector(".nv-head"); return hd ? getComputedStyle(hd, "::before").backgroundImage.includes("national-atlas.webp") : false; })() }));
        // Legislature unique guidance visible under the original look where the career agenda renders (matches CH29 verify).
        await p.goto(pathToFileURL(path.join(dir, "index.html")).href + "?look=original");
        await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 42, ix: -40, se: "comp", nm: "CH29 Check", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.inbox = []; G.off = 0; syncSeat(); for (let i = 0; i < 5; i++) tick(1); G.en = null; G.off = 0; syncSeat(); G.cap = 4; MN.on = 0; tab = "Legislature"; render(); });
        await p.waitForTimeout(250);
        facts.legislature = await p.evaluate(async () => {
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          const g = document.querySelector(".view .career-brief-head p"), cs = g ? getComputedStyle(g) : null, r = g ? g.getBoundingClientRect() : null;
          return { display: cs ? cs.display : "", visibility: cs ? cs.visibility : "", w: r ? +r.width.toFixed(1) : 0, h: r ? +r.height.toFixed(1) : 0, text: g ? g.textContent.trim() : "" };
        });
        // Reopen the foundation look for the remaining axe/purity checks.
        await p.goto(pathToFileURL(path.join(dir, "index.html")).href + "?look=dusk");
        await p.evaluate(src => { const run = (0, eval)("(function(){" + src + "})();"); }, gov);
        // Accessibility scan for Office and national A nation at every size (axe on main.view).
        facts.axe = {};
        for (const t of ["Office", "State"]) {
          await p.evaluate(t => { Preview.theme = "foundation"; Preview.national = t === "State" ? "A" : "original"; tab = t; render(); }, t);
          await p.waitForTimeout(120);
          const issues = await p.evaluate(async ({ axeSrc }) => { if (!window.axe) { const s = document.createElement("script"); s.textContent = axeSrc; document.head.appendChild(s); } const r = await window.axe.run(document.querySelector("main.view"), { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }); return r.violations.map(v => ({ id: v.id, nodes: v.nodes.length, target: String(v.nodes[0].target), summary: v.nodes[0].failureSummary.slice(0, 180) })); }, { axeSrc });
          facts.axe[t] = issues;
        }
        facts.purity = await p.evaluate(() => { const g0 = JSON.stringify(G), r0 = R; Preview.theme = "foundation"; Preview.national = "A"; tab = "Office"; render(); tab = "State"; render(); return { stateSame: JSON.stringify(G) === g0, rndSame: R === r0 }; });
        row.builds[label] = facts;
        if (errs.length) out.errors.push(`${w} ${label}: ${errs.join(" | ")}`);
        await ctx.close();
      }
      const a = row.builds.V81, b = row.builds.V82;
      const fail = [];
      if (!a.office.press.every(p => p.endsEllipsis)) row.baselineOffice = "V8.1 baseline does not use the 150-char cut";
      if (b.office.press.some(p => p.chars > 150 && p.endsEllipsis)) fail.push("V8.2 still has mid-word 150-char cut");
      if (!b.office.press.every(p => p.visible)) fail.push("V8.2 paper excerpt hidden");
      if (!b.office.allRailVisible || !b.office.allMainVisible) fail.push("V8.2 Office section hidden");
      if (!(b.office.gapAbs <= a.office.gapAbs + 24 || b.office.gapAbs <= 420)) fail.push("V8.2 Office gap not improved: " + JSON.stringify([a.office.gapAbs, b.office.gapAbs]));
      if (b.defaultNational.nat !== 0 || b.defaultNational.head !== false || JSON.stringify(b.defaultNational) !== JSON.stringify(a.defaultNational)) fail.push("V8.2 default national changed: " + JSON.stringify([a.defaultNational, b.defaultNational]));
      for (const [key, plate] of [["nation", "national-atlas.webp"], ["economy", "economic-office.webp"], ["energy", "power-grid.webp"], ["history", "archives.webp"]]) {
        if (key === "energy") {
          if (!b.nationalA.energy.skyBg.includes(plate)) fail.push("V8.2 missing painted energy grid band");
          if (a.nationalA.energy.skyBg.includes(plate)) fail.push("V8.1 baseline already painted energy grid band");
          if (!b.nationalA.energy.titleVisible) fail.push("V8.2 energy title hidden");
          if (b.nationalA.energy.titleOverPictogram) fail.push("V8.2 energy title overlaps pictogram: " + JSON.stringify([b.nationalA.energy.titleBottom, b.nationalA.energy.picTop]));
        } else {
          if (!(b.nationalA[key].bg || "").includes(plate)) fail.push("V8.2 missing painted " + key);
          if (a.nationalA[key].bg.includes(plate)) fail.push("V8.1 baseline already painted " + key);
          if (!b.nationalA[key].titleVisible) fail.push("V8.2 title hidden " + key);
        }
        if (b.nationalA[key].docOverflow > 1) fail.push("V8.2 overflow " + key);
      }
      if (!(b.nationalA.justice.bg !== "none" && /radial-gradient|repeating-linear-gradient/.test(b.nationalA.justice.bg))) fail.push("V8.2 justice backdrop missing");
      if (!b.nationalB.painted || b.nationalB.tiles !== 50) fail.push("V8.2 national B painted/tiles " + JSON.stringify(b.nationalB));
      if (b.legislature.text !== GUIDANCE || b.legislature.display === "none" || b.legislature.visibility !== "visible" || b.legislature.w < 100) fail.push("V8.2 guidance hidden " + JSON.stringify(b.legislature));
      if (a.legislature.text !== GUIDANCE) fail.push("V8.1 baseline guidance mismatch " + JSON.stringify(a.legislature));
      // Axe: only NEW V8.2 issues fail; inherited issues present identically in V8.1 are recorded.
      row.inheritedAxe = [];
      for (const t of ["Office", "State"]) {
        const base = new Set(a.axe[t].map(v => v.id + "|" + v.target));
        for (const v of b.axe[t]) {
          const key = v.id + "|" + v.target;
          if (base.has(key)) row.inheritedAxe.push({ build: "both", screen: t, id: v.id, target: v.target });
          else { fail.push("V8.2 new axe " + t + " " + JSON.stringify(v).slice(0, 200)); out.axeViolationsNew++; }
        }
        for (const v of a.axe[t]) if (!b.axe[t].some(x => x.id + "|" + x.target === v.id + "|" + v.target)) row.inheritedAxe.push({ build: "V8.1 only", screen: t, id: v.id, target: v.target });
      }
      if (!b.purity.stateSame || !b.purity.rndSame) fail.push("V8.2 render impure");
      row.failures = fail;
      if (fail.length) out.failures++;
      out.rows.push(row);
      console.log(w + "x" + h, fail.length ? "FAIL " + fail.join("; ") : "ok",
        "office gap", a.office.gapAbs, "->", b.office.gapAbs, "moved", b.office.moved, "press chars", a.office.press.map(p => p.chars).join("/"), "->", b.office.press.map(p => p.chars).join("/"),
        "energy skyH", a.nationalA.energy.skyH, "->", b.nationalA.energy.skyH, "inheritedAxe", row.inheritedAxe.length);
    }
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
    console.log(JSON.stringify({ sizes: sizes.length, shots: out.shots.length, axeViolationsNew: out.axeViolationsNew, failures: out.failures, errors: out.errors.length }));
    if (out.failures || out.axeViolationsNew || out.errors.length) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
