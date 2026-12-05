"use strict";
// Deliberately injected defects (issue #53). Each mutant rewrites ONE source file as the page loads it (the checkout is never modified) and must turn at least one contract red.
// `from` is the correct code and must occur exactly once; if the source has drifted so that it does not, the mutant is BROKEN and the proof fails loudly instead of passing by accident.
// Mutants are applied to a game whose strict code is correct (PR #52's branch). On a branch that already has the defect, the contracts fail without any mutant.
const fs = require("fs"), path = require("path");
const MUTANTS = {
  "neutral-wildcard-compat": { file: "src/pface.js", why: "PR #52 defect: Neutral counts as 'any presentation' when choosing which faces are compatible",
    from: "return e.g===g&&Array.isArray(e.sk)", to: "return (g===1||e.g===g)&&Array.isArray(e.sk)" },
  "neutral-wildcard-cost": { file: "src/pface.js", why: "PR #52 defect, ranking half: the cost of a face ignores presentation when Neutral is chosen",
    from: "if(e.g!==g)c+=100;", to: "if(g!==1&&e.g!==g)c+=100;" },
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
