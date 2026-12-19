"use strict";
// CH59 shared harness (reuses CH58 fixtures). Dense = 13 quarters played as governor; sparse = fresh Q0 state representative.
const path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const SIZES = [[1280, 720, 1], [1440, 900, 1], [1920, 1080, 1], [2560, 1600, 1]];
const NEW = `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];`;
const DENSE = NEW + `for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;PRO=null;tab="Office";render();`;
const SPARSE = NEW + `MN.on=0;PRO=null;tab="Office";render();`;
const url = (root, q = "") => pathToFileURL(path.join(root, process.env.CH87_PAGE||"index.html")).href + q;
async function open(browser, root, w, h, dsf = 1, q = "") {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
  await p.goto(url(root, q)); await p.waitForTimeout(350);
  return p;
}
async function game(p, tabName, mode) {
  await p.evaluate(src => (0, eval)("(function(){" + src + "})")(), mode === "sparse" ? SPARSE : DENSE); await p.waitForTimeout(250);
  await p.evaluate(t => { tab = t; render(); }, tabName); await p.waitForTimeout(400);
}
module.exports = { SIZES, DENSE, SPARSE, url, open, game, chromium };
