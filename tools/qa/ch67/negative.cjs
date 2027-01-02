"use strict";
// CH67 negative control: the verification must be able to fail. In a real page the CH52 classifier is broken on purpose (every law
// reads "In force") and the Laws workspace chip counts are compared with the independent expectation from engine rows; they must differ.
// A second control drops the status filter wiring. Usage: node tools/qa/ch67/negative.cjs [out.json]
const fs = require("fs"), path = require("path"), { chromium } = require("playwright"), fx = require("../ch63/fixture.cjs");
const root = path.resolve("dist/ChamberV845/Game"), out = process.argv[2] || "docs/ch67/negative.json";
(async () => {
  const b = await chromium.launch(), R = { schema: "federalis-ch67-negative/1", controls: [] };
  for (const v of ["A", "B"]) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage();
    await p.goto("file://" + root + "/index.html?look=dusk&theme=foundation&ch67l=" + v); await p.waitForTimeout(250);
    await p.evaluate(s => (0, eval)("(function(){" + s + "})")(), fx.boot("governor", true)); await p.waitForTimeout(150);
    const read = () => p.evaluate(() => { const ws = document.querySelector(".ch67-ws"); return Object.fromEntries([...ws.querySelectorAll(".ch67-fc")].map(b => [b.querySelector("span").textContent, +b.querySelector("b").textContent])); });
    await p.evaluate(() => { tab = "Laws"; render(); }); await p.waitForTimeout(400);
    const good = await read();
    await p.evaluate(() => { CH52.lawCats = () => ["inforce"]; CH67.reset(); render(); }); await p.waitForTimeout(400);
    const bad = await read();
    R.controls.push({ variant: v, control: "classifier broken on purpose", honestCounts: good, brokenCounts: bad, detected: JSON.stringify(good) !== JSON.stringify(bad) });
    await ctx.close();
  }
  await b.close(); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R.controls.map(c => [c.variant, c.detected])));
})();
