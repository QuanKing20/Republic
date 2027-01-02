"use strict";
// The most-played pages open the way "Life before politics" does: one large subject, one line that says what is happening, and something to do,
// all inside the window without scrolling. Drawing a page never changes the career.
const nodeTest = require("node:test"), assert = require("node:assert/strict"), path = require("node:path");
let chromium; try { ({ chromium } = require("playwright")); } catch (e) { }
const test = (n, f) => nodeTest(n, { skip: chromium ? false : "playwright is not installed", timeout: 240000 }, f);
const { start } = require("../desktop-preview/tools/runtime-profile/launch.cjs");
async function open(b, game, start, q, w, h) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
  await p.goto(game.origin + "/"); await p.waitForFunction(() => typeof newGame === "function" && typeof MN !== "undefined"); await p.waitForTimeout(400);
  await p.evaluate(([start, q]) => { MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 44, bg: "teacher", pri: ["edu", "hlt"], start }); G.intro = 0; for (let i = 0; i < q; i++) { if (G.en) enClose(); tick(1); } G.mm = []; msg = ""; }, [start, q]);
  return p;
}
// The Chamber leads with a coming vote; whether one is due in a given quarter depends on the career, so play on until there is one.
const untilVote = p => p.evaluate(() => { for (let i = 0; i < 8 && !G.bills.some(b => b.ch === pch() && b.st === "calendar"); i++) { if (G.en) enClose(); tick(1); } G.mm = []; msg = ""; });
const go = async (p, t) => { await p.evaluate(t => { tab = t; render(); const m = document.querySelector("main.view"); if (m) m.scrollTop = 0; }, t); await p.waitForTimeout(700); };
module.exports={test,assert,path,chromium,start,open,untilVote,go};
