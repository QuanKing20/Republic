"use strict";
// The scripted-assistance reference: a deterministic player that does exactly what advise() recommends, through the game's own entry points (balDrive, fund, setRun,
// inboxAct, the story options). It exists to answer one question with a measurement: are the recommendations actionable? If a citizen who follows them reaches office
// (and one who only advances does not), a vision model that follows them has a real route. It changes nothing a player could not change: no state is edited.
const A = require("./advisor"), { BILLS } = require("../play/strategies");
const j = JSON.stringify;

/** a compact fingerprint of what an action can change (for the ineffective-repeat guard) */
const FP = `(()=>{const s=G.sx&&G.sx.st?G.sx.st.length:0;return [G.n.q,G.cap,Math.round(G.cash),G.me.nid||0,(G.me.gr&&G.me.gr.sig)||0,Object.keys(G.me.pet||{}).length,G.me.fav||0,G.inbox.length,G.bills.length,s,G.camp?1:0,G.off,(G.me.acc||[]).length].join("|")})()`;

/** choose a story option: the one that feeds the weakest requirement, else the first that is not "skip" */
function pickStory(a, opts) {
  const need = {}; for (const r of a.requirements) if (r.lever && r.source === "viability") need[r.lever] = Math.min(need[r.lever] == null ? 9 : need[r.lever], r.fr);
  const ok = opts.filter(o => o !== "ign"), ranked = ok.filter(o => A.leverOf(o) && need[A.leverOf(o)] != null).sort((x, y) => need[A.leverOf(x)] - need[A.leverOf(y)]);
  return ranked[0] || ok[0] || opts[0];
}

class AdvisorAgent {
  constructor(bot, opts = {}) { this.b = bot; this.h = new A.History(2); this.m = bot.m.advisor = { kinds: {}, decisions: 0, stories: 0, declaredQ: null, stale: 0, vetoes: 0 }; this.filed = 0; this.opts = opts; }
  advice() { return A.advise(this.b.g.run(A.ADVISOR_PAGE), { history: this.h }); }
  quarter(i) {
    const b = this.b; let a = this.advice();
    // 1. decisions: the recommended option of every open inbox item (binding promises avoided)
    for (const it of a.inbox) if (it.kind !== "sx" && it.recommend) { b.call("inboxAct " + it.kind, `inboxAct(${it.id},${j(it.recommend)})`); this.m.decisions++; }
    this.m.stories += b.answerStories(it => pickStory(a, it.opts));
    // 2. spend the quarter's slots on the first recommended action that is not stale; every action is vetted first
    for (let n = 0; n < 6; n++) { a = this.advice(); const act = a.actions.find(x => x.kind !== "advance" && !x.stale); if (!act) break;
      if (act.kind !== "declare" && (b.g.run("G.cap") || 0) < 1) break;
      const v = A.vet(a, act.kind === "declare" ? { kind: "declare", k: act.k } : { kind: act.kind }); if (!v.ok) { this.m.vetoes++; this.h.record(act.kind, "x", "x"); continue; }
      const before = b.g.run(FP), cap0 = b.g.run("G.cap");
      if (act.kind === "declare") { b.call("declare", `(()=>{if(legal(${j(act.k)}).ok&&avail(${j(act.k)},NEXTY()).ok&&filingOpen())setRun(${j(act.k)})})()`); if (this.m.declaredQ == null) this.m.declaredQ = b.g.run("G.n.q"); }
      else if (act.kind === "sign") b.call("balDrive", `balDrive(${j(act.k)})`);
      else if (act.kind === "fund") b.act("fund", "(()=>{try{fund()}catch(e){throw e}})()");
      else if (act.kind === "outreach") b.act("outreach", "outreach()");
      else if (act.kind === "debate") b.act("prepDebate", "prepDebate()");
      else if (act.kind === "file") { const [t, x] = BILLS[(this.filed++ + b.cfg.sd) % BILLS.length]; const fed = [4, 5].includes(b.g.run("G.off")); b.file(fed ? "Federal. " + x : x, fed ? "[Federal] " + t : t); }
      else break;
      const after = b.g.run(FP); this.h.record(act.kind, before, after); this.m.kinds[act.kind] = (this.m.kinds[act.kind] || 0) + 1; if (before === after) this.m.stale++;
      if (act.kind !== "declare" && b.g.run("G.cap") >= cap0 && before === after) break; }
  }
}
module.exports = { AdvisorAgent, pickStory };
