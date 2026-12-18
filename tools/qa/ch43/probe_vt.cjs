"use strict";
const path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const p = await browser.newPage({ viewport: { width: 640, height: 360 } });
  await p.goto(pathToFileURL(path.resolve("dist/ChamberV83/Game/index.html")).href + "?look=original");
  await p.evaluate(() => {
    newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Zoom Check", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
    G.intro = 0; G.inbox = []; for (let i = 0; i < 13; i++) tick(1); G.en = null; G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 4; MN.on = 0;
    Preview.theme = "foundation"; Preview.national = "A"; tab = "History"; HSUB = "me"; render();
  });
  await p.waitForTimeout(200);
  const out = await p.evaluate(() => {
    const sel = document.querySelector("#vt"), row = sel?.closest(".row"), c = sel?.closest(".c"), cols = sel?.closest(".cols"), main = document.querySelector("main.view");
    const info = el => { if (!el) return null; const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return { cls: el.className, left: +r.left.toFixed(1), right: +r.right.toFixed(1), width: +r.width.toFixed(1), scrollW: el.scrollWidth, clientW: el.clientWidth, overflowX: cs.overflowX, display: cs.display, flexWrap: cs.flexWrap, maxW: cs.maxWidth, minW: cs.minWidth, gridCols: cs.gridTemplateColumns }; };
    const rules = []; for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) { if (r.cssText && r.cssText.includes("select#vt")) rules.push(r.cssText); } } catch (e) {} }
    return { vw: innerWidth, sel: info(sel), row: info(row), c: info(c), cols: info(cols), main: info(main), rowChildren: row ? [...row.children].map(info) : [], rules, selOverride: sel ? getComputedStyle(sel).maxWidth : null };
  });
  console.log(JSON.stringify(out, null, 2));
  await p.screenshot({ path: "C:/Users/x/AppData/Local/Temp/x.jpg" }).catch(() => {});
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
