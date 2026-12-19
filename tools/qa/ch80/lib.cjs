"use strict";
// CH80 shared helpers: open a package page, boot a deterministic career, settle images.
const path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require(process.env.PW || "playwright");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const pkgUrl = (dir) => pathToFileURL(path.join(ROOT, dir, "Game/index.html")).href;
const NEWG = (seed, start, st, se) => `newGame({st:"${st || "OH"}",pt:"D",sd:${seed},ix:-40,se:"${se || "comp"}",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"${start || "office"}"});G.intro=0;`;
async function open(b, url, q, boot, w = 1440, h = 900) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage(); p.errs = []; p.bad = [];
  p.on("pageerror", e => p.errs.push(String(e && e.message || e).split("\n")[0]));
  p.on("console", m => { if (m.type() === "error") p.errs.push("console: " + m.text().slice(0, 140)); });
  p.on("requestfailed", r => p.bad.push(r.url().slice(-80)));
  await p.goto(url + "?look=dusk" + (q ? "&" + q : ""), { waitUntil: "load" }); await p.waitForTimeout(200);
  if (boot) { await p.evaluate(s => (0, eval)("(function(){" + s + "})()"), boot); await p.waitForTimeout(300); }
  return p;
}
const settle = p => p.evaluate(async () => { await Promise.race([Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))), new Promise(r => setTimeout(r, 2500))]); });
const show = async (p, t, js) => { await p.evaluate(([t, js]) => { tab = t; render(); if (js) (0, eval)(js); }, [t, js || ""]); await p.waitForTimeout(300); await settle(p); };
module.exports = { chromium, ROOT, pkgUrl, NEWG, open, settle, show };
