"use strict";
// Local Qwen3-VL institutional comparison. Each pair is shown in both orders and the identity must survive the
// reversal. The model is advisory: it never sets a family decision, and low confidence or "abstain" is preserved.
//   NODE_PATH=<playwright> node tools/qa/art-critic/qwen_institutional.js [--out=qwen-institutional-8b.json]
const fs = require("node:fs"), path = require("node:path");
const { parseFamilyAnswer, summarizeFamily } = require("./institutional-compare");
const { FAMILIES } = require("./institutional-rubric");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "qa-report", "art-critic", "institutional");
const QDIR = path.join(OUT, "qwen");
// Keep each model's evidence separate; never overwrite a saved baseline with a stronger model's run.
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const OUTNAME = arg("out") || "qwen-institutional.json";
const capture = JSON.parse(fs.readFileSync(path.join(OUT, "institutional-capture.json"), "utf8"));
const byId = new Map(capture.cases.map(c => [c.id, c]));
const b64 = p => fs.readFileSync(p).toString("base64");

function pairs() {
  const out = [];
  for (const tab of ["Executive", "Legislature", "Courts", "News"]) {
    const actual = capture.cases.find(c => c.tab === tab && c.variant === "actual" && c.width === 1440);
    const generic = capture.cases.find(c => c.tab === tab && c.variant === "generic");
    if (actual && generic) out.push({ pair: tab + "|actual|generic", family: tab, expected: actual.id, a: actual.id, b: generic.id, note: "actual vs generic dashboard" });
    const look = capture.cases.find(c => c.tab === tab && c.variant === "l-lookalike");
    if (actual && look) out.push({ pair: tab + "|actual|l-lookalike", family: tab, expected: actual.id, a: actual.id, b: look.id, note: "actual vs L-shaped layout in the wrong institution" });
  }
  const control = capture.cases.find(c => c.tab === "Courts" && c.variant === "actual" && c.width === 1440);
  if (control) out.push({ pair: "identical-control", family: "Courts", expected: "tie", a: control.id, b: control.id, note: "identical image control" });
  return out;
}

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
  const model = process.env.ART_CRITIC_QWEN || "qwen3-vl:4b-instruct";
  const calls = [];
  for (const p of pairs()) {
    for (const [first, second] of [[p.a, p.b], [p.b, p.a]]) {
      const r = await ask(model, first, second, p.family);
      let answer = r.error ? { ok: false, error: r.error } : parseFamilyAnswer(r.text);
      if (answer.ok && answer.winner !== "tie" && answer.winner !== "abstain" && answer.confidence < 0.55) answer = { ok: false, error: "low confidence " + answer.confidence };
      calls.push({ pair: p.pair, family: p.family, expected: p.expected, note: p.note, order: [first, second], model, ms: r.ms,
        answer, raw: answer.ok ? null : r.text.slice(0, 400) });
      console.log(JSON.stringify({ pair: p.pair, order: [first, second], ms: r.ms, ok: answer.ok,
        winner: answer.ok ? answer.winner : null, error: answer.error || null }));
    }
  }
  const summary = summarizeFamily(calls);
  const report = { schema: "republic.art.critic.institutional-qwen/1", at: new Date().toISOString(), model,
    prompt: promptFor("Courts"), summary, calls };
  fs.writeFileSync(path.join(OUT, OUTNAME), JSON.stringify(report, null, 1) + "\n");
  const byFamily = Object.fromEntries(["Executive", "Legislature", "Courts", "News"].map(tab => {
    const rows = summary.pairs.filter(p => p.family === tab);
    return [tab, { pairs: rows.length, consistent: rows.filter(p => p.consistent === true).length,
      actualCorrect: rows.filter(p => p.consistent === true && p.identity === p.expected).length,
      abstained: rows.reduce((a, p) => a + p.abstained, 0) }];
  }));
  console.log(JSON.stringify({ runs: summary.runs, answered: summary.answered, abstained: summary.abstained,
    consistentPairs: summary.consistentPairs, inconsistentPairs: summary.inconsistentPairs,
    actualCorrectPairs: summary.actualCorrectPairs, badWinnerPairs: summary.badWinnerPairs,
    positionBias: summary.positionBias, byFamily }, null, 1));
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
