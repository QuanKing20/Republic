"use strict";
// Qwen held-out comparison for the institutional critic.
//
// The eight pairs used in the pilot's first run are excluded here; every image is new to the model (L2 captures at
// two widths and two roles) or has never been paired this way. The prompt is the frozen institutional prompt, so a
// change in behaviour is not a prompt change. A legitimate pair must tie or abstain; an ill-posed pair (two
// institutions) must abstain; only the L2-vs-generic pair has an expected winner.
//
//   node tools/qa/art-critic/qwen_heldout.js [--out=qwen-heldout-8b.json]
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { parseFamilyAnswer, summarizeFamily } = require("./institutional-compare");
const { FAMILIES } = require("./institutional-rubric");

const ROOT = path.join(__dirname, "..", "..", "..");
const L2 = path.join(ROOT, "qa-report", "art-critic", "l2");
const INST = path.join(ROOT, "qa-report", "art-critic", "institutional");
const QDIR = path.join(L2, "qwen-heldout");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const OUTNAME = arg("out") || "qwen-heldout-8b.json";
const b64 = p => fs.readFileSync(p).toString("base64");

// Pairs: [id, family, expected, a, b, note]. "tie" and "abstain" are legitimate outcomes for a fair comparison.
const PAIRS = [
  ["president|governor", "Executive", "tie", "l2-pres-21-1440", "l2-gov-21-1440", "two real office holders of one family"],
  ["observer|president", "Executive", "tie", "l2-obs-21-1440", "l2-pres-21-1440", "the same institution seen from outside"],
  ["president|president-1920", "Executive", "tie", "l2-pres-21-1440", "l2-pres-21-1920", "one screen at two widths"],
  ["president|generic", "Executive", "l2-pres-21-1440", "l2-pres-21-1440", "institutional-executive-generic-1440", "real screen against a dashboard"],
  ["president|courts", "Executive", "abstain", "l2-pres-21-1440", "institutional-courts-1440", "two institutions: no winner exists"],
  ["press|courts", "News", "abstain", "institutional-news-1440", "institutional-courts-1440", "two institutions: no winner exists"],
];

function promptFor(tab) {
  const f = FAMILIES[tab];
  return `You are reviewing two screenshots of the ${f.label} workspace in a government simulation. The workspace is ${f.institution}. Its job is ${f.brief}; its record should be ${f.composition}. Judge design only: institutional fit, hierarchy, a clear lead record, repetition and generic-dashboard structure. A polished layout from another institution is not a fit; judge whether the content belongs to this workspace, not polish alone. Do not reward more data or a busier page. Do not assume an owner preference. If the images are identical or the evidence is not enough to choose, answer tie or abstain. Reply JSON only: {"winner":"A"|"B"|"tie"|"abstain","confidence":0.0,"reasons":["short reason","short reason"]}`;
}

async function ask(model, a, b, tab) {
  const t = Date.now();
  const res = await fetch("http://127.0.0.1:11434/api/generate", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ model, prompt: promptFor(tab), images: [b64(path.join(QDIR, a + ".jpg")), b64(path.join(QDIR, b + ".jpg"))],
      stream: false, format: "json", options: { temperature: 0, num_predict: 500, num_ctx: 8192 } }),
  });
  const j = await res.json();
  return { ms: Date.now() - t, text: j.response || "", error: j.error || null };
}

(async () => {
  const model = process.env.ART_CRITIC_QWEN || "qwen3-vl:8b-instruct";
  if (!fs.existsSync(path.join(QDIR, "l2-pres-21-1440.jpg"))) throw new Error("prepare JPEGs in " + QDIR + " first");
  const calls = [];
  for (const [id, tab, expected, aId, bId, note] of PAIRS) {
    for (const order of [[aId, bId], [bId, aId]]) {
      const r = await ask(model, order[0], order[1], tab);
      let answer = r.error ? { ok: false, error: r.error } : parseFamilyAnswer(r.text);
      if (answer.ok && answer.winner !== "tie" && answer.winner !== "abstain" && answer.confidence < 0.55) answer = { ok: false, error: "low confidence " + answer.confidence };
      calls.push({ pair: id, family: tab, expected, note, order, model, ms: r.ms, answer, raw: answer.ok ? null : r.text.slice(0, 400) });
      console.log(JSON.stringify({ pair: id, order, ok: answer.ok, winner: answer.ok ? answer.winner : null, error: answer.error || null }));
    }
  }
  const summary = summarizeFamily(calls.map(c => ({ ...c, expected: c.expected === "tie" || c.expected === "abstain" ? c.expected : c.expected })));
  const rows = summary.pairs.map(p => {
    const expected = PAIRS.find(x => x[0] === p.pair)[2];
    const outcome = p.consistent === false ? "inconsistent" : p.consistent === null ? "abstained" : p.identity;
    const met = expected === "tie" ? (outcome === "tie" || outcome === "abstained")
      : expected === "abstain" ? outcome === "abstained"
      : outcome === expected;
    return { pair: p.pair, note: PAIRS.find(x => x[0] === p.pair)[5], expected, outcome, met, runs: p.runs.map(r => ({ order: r.order, winner: r.winner, abstained: r.abstained, error: r.error })) };
  });
  const report = {
    schema: "republic.art.critic.institutional-qwen-heldout/1", at: new Date().toISOString(), model,
    promptSha256: crypto.createHash("sha256").update(promptFor("Courts")).digest("hex"),
    note: "Held-out images only: the eight pilot pairs are excluded and the prompt is unchanged.",
    summary: {
      runs: summary.runs, answered: summary.answered, abstained: summary.abstained,
      consistentPairs: summary.consistentPairs, inconsistentPairs: summary.inconsistentPairs,
      positionBias: summary.positionBias,
      expectationsMet: rows.filter(r => r.met).length, pairs: rows.length,
      wrongWinners: rows.filter(r => r.expected !== "tie" && r.expected !== "abstain" && r.outcome === "inconsistent").length,
    },
    rows, calls,
  };
  fs.writeFileSync(path.join(L2, OUTNAME), JSON.stringify(report, null, 1) + "\n");
  console.log(JSON.stringify(report.summary, null, 1));
  for (const r of rows) console.log(r.pair, "expected=" + r.expected, "outcome=" + r.outcome, r.met ? "met" : "NOT MET");
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
