"use strict";
// A scripted player may only do what a button lets a real player do (tools/qa/play/ui-surface.js, ui-guard.js).
// Evidence and procedure: docs/career-action-parity-1215/README.md.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const { Bot } = require("../tools/qa/play/bot"), { STRATEGIES } = require("../tools/qa/play/strategies");
const { Surface, parse, norm } = require("../tools/qa/play/ui-surface"), { Guard } = require("../tools/qa/play/ui-guard");

test("the control parser reads handlers, disabled state and escaped quotes", () => {
  const c = parse(`<button class="s" onclick="adBuy('rec',1)">Ads</button><button onclick="fund()" disabled>Raise</button><a onclick="cdSel(&#39;gov&#39;)">x</a><button>none</button>`, { tab: "T" });
  assert.deepEqual(c.map(x => [x.key, x.disabled]), [["adBuy(rec,1)", false], ["fund()", true], ["cdSel(gov)", false]]);
  assert.equal(norm("adBuy( 'rec', 1 );"), "adBuy(rec,1)");
});

test("an open carrier decision for the other chamber is on the Office desk (it was filtered out before)", () => {
  const g = newGame("OH", "D", 41); g.run("render=function(){}");
  g.run(`G.off=0;post("carry",{key:"cyT",bill:0,ch:"SS",t:"Your Test Act needs a carrier in the State Senate",body:"x",opts:[{id:"staff",l:"Keep the carrier"}],dl:3,pri:3});
         post("hear",{key:"hT",bill:0,ch:"SS",t:"Hearing in the other chamber",body:"x",opts:[{id:"ok",l:"Noted"}]})`);
  assert.equal(g.run("pch()"), "SH");
  const kinds = g.run("officeWork().inbox.map(i=>i.k)");
  assert.ok(kinds.includes("carry"), `the carrier decision is offered (${kinds})`);
  assert.ok(!kinds.includes("hear"), "items about a chamber the player does not sit in are still hidden");
});

test("rendering every screen leaves the game and the random stream untouched", () => {
  const bot = new Bot({ st: "TX", pt: "R", sd: 302, start: "office", se: "comp" }, { label: "pure" });
  for (let i = 0; i < 6; i++) { STRATEGIES.chaos.quarter(bot, i); bot.tick(); }
  assert.equal(new Surface(bot).assertPure(), true);
});

test("after a lost primary no screen offers Raise money, so a guarded fund() is refused and an unguarded one is not", () => {
  const play = mode => {
    const bot = new Bot({ st: "TX", pt: "R", sd: 302, start: "office", se: "comp" }, { label: "tx302" }), guard = new Guard(bot, mode);
    let seen = null;
    for (let i = 0; i < 15; i++) {
      if (i === 14) {
        seen = bot.call("s", "({q:G.n.q,run:G.run,inRace:!!inRace(G.camp),out:G.camp&&G.camp.out,cash:G.cash,cap:G.cap})");
        assert.equal(seen.q, 14); assert.equal(seen.out, "primary"); assert.equal(seen.inRace, false);
        assert.equal(new Surface(bot).any("fund", { deep: true }).length, 0, "no reachable screen state shows a fund() button");
        guard.turn(() => bot.call("fund", "fund()"));
        seen.after = bot.call("s2", "({cash:G.cash,cap:G.cap})");
        break;
      }
      guard.turn(() => STRATEGIES.chaos.quarter(bot, i)); bot.tick();
    }
    return { seen, ev: guard.events.filter(e => e.call === "fund()" && e.q === 14) };
  };
  const shadow = play("shadow"), enforce = play("enforce");
  assert.equal(shadow.ev.length, 1); assert.equal(shadow.ev[0].ok, false);
  assert.ok(shadow.seen.after.cap < shadow.seen.cap, "shadow mode lets the call through (the control experiment) and spends the slot");
  assert.equal(enforce.seen.after.cap, enforce.seen.cap, "enforce mode refuses it: no slot spent");
  assert.equal(enforce.seen.after.cash, enforce.seen.cash, "enforce mode refuses it: no money raised");
});
