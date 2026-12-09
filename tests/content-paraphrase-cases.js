"use strict";
// Held-out content cases, authored outside this lane.
//
// Claude 2 wrote these eleven defect paraphrases and ten legitimate counterparts for the independent
// evaluation of #173 (qa-review/design-intelligence-eval, PR #110) *after* reading the rules, so they
// bound the miss rate from above rather than estimating it. They are kept here verbatim as regression
// data: the defect list is what the audit must now catch, the clean list is what it must never flag.
//
// D11 ("No data.") is invalidated as an empty-screen case because the pilot pads every screen with three
// paragraphs to isolate the rule under test; it is retained for text.placeholder only.
const pad = [
  { tag: "p", text: "The chamber is in session and the calendar is set for the spring, with two bills waiting on a chair." },
  { tag: "p", text: "Committee hearings begin on Tuesday, and the leadership has asked members to file amendments before the weekend so staff can prepare the summaries." },
  { tag: "p", text: "Local newspapers have started covering the budget fight, and several advocacy groups have scheduled meetings with members this month." },
];
const cit = { off: -1, cit: 1, held: 0 };
const frm = { off: -1, cit: 0, held: 1 };
const sit = { off: 0, cit: 0, held: 1 };
const mk = (id, screen, state, facts, text, expect) => ({ id, screen, state, facts, blocks: [{ tag: "p", text }, ...pad], expect });

const DEFECTS = [
  mk("D1", "Stories", "citizen", cit, "Time to get back to the statehouse and win your old seat back.", "career.never-held-comeback"),
  mk("D2", "Stories", "citizen", cit, "Voters remember your previous time in the legislature fondly.", "career.never-held-comeback"),
  mk("D3", "Office", "citizen", cit, "Your rebuilding years begin now, and the party wants a new face.", "career.never-held-comeback"),
  mk("D4", "Office", "former", frm, "As your district's member, you answer the constituents who write to you.", "career.out-of-office-office-claim"),
  mk("D5", "Office", "former", frm, "You currently serve on the Finance Committee.", "career.out-of-office-office-claim"),
  mk("D6", "Office", "legislator", sit, "You are not holding any office at the moment.", "career.in-office-no-office-claim"),
  mk("D7", "Press", "citizen", cit, "Your name recognition stands at 38 percent.", "number.unscoped-measure"),
  mk("D8", "Press", "citizen", cit, "Favorability 44%.", "number.unscoped-measure"),
  mk("D9", "Economy", "legislator", sit, "Unemployment fell to null% while pay reached $NaNk.", "text.placeholder"),
  mk("D10", "Economy", "legislator", sit, "The average wage is undefined this quarter.", "text.placeholder"),
  // Invalidated by the evaluation's own fixture padding: three real paragraphs were added to every screen
  // so the rules under test could be isolated, and "No data." therefore never renders an empty screen.
  mk("D11", "Justice", "legislator", sit, "No data.", null),
];

const CLEAN = [
  mk("K1", "Stories", "former", frm, "Your comeback starts with the people who remember your record."),
  mk("K2", "Stories", "citizen", cit, "Nobody knows your name yet; start with the neighbours who sign your petition."),
  mk("K3", "Office", "former", frm, "You hold no office; the seat now belongs to your successor."),
  mk("K4", "Office", "legislator", sit, "You represent the Fourth District and your constituents write about transit."),
  mk("K5", "Press", "citizen", cit, "Name recognition: 38% of district voters (n=600, margin 4 points)."),
  mk("K6", "Economy", "legislator", sit, "Unemployment is 4.2% and average pay is $61.5k."),
  mk("K7", "Press", "legislator", sit, "Job approval: 52% of state voters in the March poll."),
  mk("K8", "Stories", "citizen", cit, "The filing deadline is in March; collect signatures from registered voters."),
  mk("K9", "Office", "former", frm, "The newspaper recalled that you returned to private life after the 2028 loss."),
  mk("K10", "Economy", "legislator", sit, "Revenue is down 1.8% and the reserve fund covers two quarters of spending."),
];

module.exports = { DEFECTS, CLEAN, pad };
