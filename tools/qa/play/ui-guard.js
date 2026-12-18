"use strict";
// UI action guard. Wraps the game's player-action functions inside the game context. While a strategy is taking its turn
// (and only then; the quarter advance and the game's own internal calls are never guarded) every call to a guarded
// function is compared with the controls the interface actually exposes (ui-surface.js):
//   shadow  - the call goes through unchanged and the mismatch is recorded, so the trajectory is identical to an
//             unguarded run and "would a player have had this button?" is answered for every action;
//   enforce - a call with no matching enabled control is refused (no effect), as it is for a player who has no button.
// Calls made by a pressed control (the guard's own `press`) and calls nested inside a permitted action pass through.
const { Surface, sig } = require("./ui-surface");

// function -> [control the interface must expose, whether that control only exists in a deeper screen state (candidacy)]
const GUARDED = {
  fund: ["fund", 0], adBuy: ["adBuy", 0], fieldBuy: ["fieldBuy", 0], outreach: ["outreach", 0], prepDebate: ["prepDebate", 0],
  appear: ["appear", 0], askEnd: ["askEnd", 0], hqHire: ["hqHire", 0], balDrive: ["balDrive", 1], sound: ["sound", 1],
  setRun: ["cdFile", 1], inboxAct: ["inboxAct", 0], sxDo: ["sxDo", 0],
};

class Guard {
  constructor(bot, mode = "shadow") {
    this.bot = bot; this.mode = mode; this.ui = new Surface(bot); this.on = false; this.depth = 0; this.events = [];
    bot.g.ctx.__guard = (name, args) => this.check(name, args);
    bot.g.ctx.__guardEnter = () => { this.depth++; }; bot.g.ctx.__guardLeave = () => { this.depth--; };
    const names = Object.keys(GUARDED);
    bot.g.run(`(()=>{${names.map(n => `{const o=${n};${n}=function(...a){if(!__guard("${n}",a))return;__guardEnter();try{return o.apply(this,a)}finally{__guardLeave()}}}`).join("")}})()`);
  }
  /** true = let the call run */
  check(name, args) {
    if (!this.on || this.depth > 0) return true;
    const [ctl, deep] = GUARDED[name], q = this.bot.q;
    const ok = !!this.ui.find(ctl, args.filter(a => a !== undefined), { deep: !!deep });
    const st = this.bot.call("g-state", "({off:G.off,run:G.run,ph:G.camp&&!G.camp.dead?G.camp.ph:null,out:G.camp&&G.camp.out||null,filing:filingOpen(),cap:G.cap})") || {};
    this.events.push({ q, call: sig(name, args), ok, ...st });
    return ok || this.mode === "shadow";
  }
  /** run one strategy turn under the guard */
  turn(fn) { this.on = true; try { fn(); } finally { this.on = false; } }
  summary() {
    const by = {};
    for (const e of this.events) { const k = e.call.replace(/\(.*/, ""), s = by[k] || (by[k] = { allowed: 0, unavailable: 0, first: null }); if (e.ok) s.allowed++; else { s.unavailable++; s.first = s.first || e; } }
    return by;
  }
}
module.exports = { Guard, GUARDED };
