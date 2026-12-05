"use strict";
// Deliberately injected defects (issue #53). Each mutant rewrites ONE source file as the page loads it (the checkout is never modified) and must turn at least one contract red.
// `from` is the correct code and must occur exactly once; if the source has drifted so that it does not, the mutant is BROKEN and the proof fails loudly instead of passing by accident.
// Mutants are applied to a game whose strict code is correct (PR #52's branch). On a branch that already has the defect, the contracts fail without any mutant.
const fs = require("fs"), path = require("path");
const MUTANTS = {
  "neutral-wildcard-compat": { file: "src/pface.js", why: "PR #52 defect: Neutral counts as 'any presentation' when choosing which faces are compatible",
    from: "return e.g===g&&Array.isArray(e.sk)", to: "return (g===1||e.g===g)&&Array.isArray(e.sk)" },
  "compat-ignores-skin": { file: "src/pface.js", why: "equivalent defect: the face list ignores the chosen skin tone",
    from: "&&Array.isArray(e.sk)&&e.sk.some(x=>Math.abs(x-sk)<=1)};", to: "};" },
  "ranking-ignores-glasses": { file: "src/pface.js", why: "equivalent defect: glasses filter no longer affects which faces come first",
    from: "c+=((a.glasses||0)>0)===!!e.gl?0:3;return c}", to: "return c}" },
  "band-wrong-oldest": { file: "src/pface.js", why: "equivalent defect: the oldest age stage starts too late (wrong face for ages 75-78)",
    from: "age<65?2:age<79?3:4", to: "age<65?2:age<75?3:4" },
  "filter-keeps-stale-pid": { file: "src/menu.js", why: "equivalent defect: changing presentation or a filter never releases the previously assigned face",
    from: "if(PFKEYS[k]&&pfOn()&&!NG.pl)delete NG.app.pid;", to: "" },
  "reset-keeps-pick-flag": { file: "src/menu.js", why: "equivalent defect: Reset forgets the face but keeps the 'explicitly picked' flag, so later filters are ignored",
    from: "function ngReset(){const g=NG.app.g;NG.app=lkRand(NG.seed0,g);NG.pl=0;", to: "function ngReset(){const g=NG.app.g;NG.app=lkRand(NG.seed0,g);" },
  "randomize-changes-presentation": { file: "src/menu.js", why: "equivalent defect: Randomize also re-rolls the presentation",
    from: "NG.app=lkRand(NG.seed0+NG.n*131,g);", to: "NG.app=lkRand(NG.seed0+NG.n*131,(g+1)%3);" },
  "grid-highlights-first-not-pick": { file: "src/menu.js", why: "equivalent defect: the grid highlights the first face instead of the chosen one",
    from: "cur=NG.app.pid||(L[0]&&L[0].i)", to: "cur=(L[0]&&L[0].i)" },
  "begin-drops-face": { file: "src/menu.js", why: "equivalent defect: Begin your career does not carry the chosen face into the new game",
    from: "app:{...NG.app,...(pfOn()?{pid:(ngMe(),NG.app.pid)}:{})}", to: "app:{...NG.app,pid:undefined}" },
  "save-drops-face": { file: "src/sim.js", why: "equivalent defect: the saved game forgets the player's painted face",
    from: "JSON.stringify({app:\"republic\",v:SAVE_VER,G,R})", to: "JSON.stringify({app:\"republic\",v:SAVE_VER,G,R},(k,v)=>k===\"pid\"?undefined:v)" },
  "fallback-removed": { file: "src/pface.js", why: "equivalent defect: a missing painted image is left as a broken picture instead of the drawn face",
    from: "return ' data-pf-fallback=\"'+esc(encodeURIComponent(JSON.stringify([a,o])))+'\" onerror=\"pfRecover(this)\"'}", to: "return ''}" },
};
/** the patched text of one file, or throws when the mutant does not apply exactly once */
function patch(id, file, text) {
  const m = MUTANTS[id]; if (!m) throw new Error("unknown mutant " + id); if (m.file !== file) return text;
  const n = text.split(m.from).length - 1; if (n !== 1) throw new Error(`mutant ${id} is BROKEN: expected the correct code to occur once in ${file}, found ${n} times (the source changed; update mutants.js)`);
  return text.replace(m.from, () => m.to);
}
/** does this mutant apply to the checkout at root? (used by the proof so a drifted mutant is reported as broken, not as 'survived') */
function applies(id, root) { const m = MUTANTS[id]; try { patch(id, m.file, fs.readFileSync(path.join(root, m.file), "utf8")); return { ok: true }; } catch (e) { return { ok: false, error: e.message }; } }
module.exports = { MUTANTS, patch, applies };
