"use strict";
// Importing the owner's existing, explicit feedback — without inventing a single comparison.
//
// `tools/qa/visual/design-rubric.json` already holds fifteen direct owner observations (PT-001 … PT-015)
// encoded from real playtest feedback. They are the only owner-authored design evidence in the
// repository, and they are *findings*: "the meeting scene looks synthetic", "recognition arrived with no
// electorate". A finding is not a pairwise judgement. Turning "PT-001 dislikes this scene" into
// "image A beats image B" would be fabrication, and it would poison the preference head with a label no
// person ever gave.
//
// So they are imported as what they are — constraints on screens, carrying the rubric's own provenance
// text — and kept apart from `pairs` so training cannot see them. They are still useful: an audit can say
// "the owner has an open finding on this screen", and a candidate that regresses one is a known failure
// before anyone spends attention comparing it.
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..", "..");
const RUBRIC = path.join(ROOT, "tools", "qa", "visual", "design-rubric.json");

/** Rubric rules -> constraint records. Read-only on the rubric; this lane does not own that file. */
function fromRubric(rubric) {
  const errors = [], feedback = [];
  if (!rubric || !Array.isArray(rubric.rules)) return { feedback, errors: ["the rubric has no rules array"] };
  for (const r of rubric.rules) {
    if (!r.id || !r.criterion) { errors.push("a rule without an id or a criterion: " + JSON.stringify(r).slice(0, 80)); continue; }
    // only an owner-labelled rule is owner evidence; an inferred one would be misattributed otherwise
    if (r.label !== "owner-observed") { errors.push(r.id + ": label is '" + r.label + "', not an owner observation"); continue; }
    feedback.push({
      id: r.id, kind: "finding", source: "owner",
      provenance: "tools/qa/visual/design-rubric.json — " + (r.confidence || "owner observation, provenance not stated"),
      screens: Array.isArray(r.screens) ? r.screens.slice() : [],
      category: r.category || null,
      criterion: r.criterion,
      observation: r.observation || null,
      exception: r.exception || null,
      // recorded, never counted as a comparison
      trains: false,
    });
  }
  return { feedback, errors };
}

// The rubric was written in the owner's words ("News", "setup"); the game names those workspaces
// differently. Without the alias, PT-015 would never reach an audit of the Press tab, which is exactly
// the screen the complaint is about.
const SCREEN_ALIAS = { news: ["press"], press: ["news"], setup: ["menu", "start"] };

/** Every owner finding that names this screen, so an audit can report the open complaint. */
function constraintsFor(feedback, screen) {
  const want = String(screen || "").toLowerCase();
  const also = SCREEN_ALIAS[want] || [];
  return (feedback || []).filter(f => (f.screens || []).some(s => {
    const got = String(s).toLowerCase();
    return got === want || also.includes(got);
  }));
}

function load(file = RUBRIC) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

module.exports = { fromRubric, constraintsFor, load, RUBRIC, SCREEN_ALIAS };
