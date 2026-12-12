"use strict";
// Local Qwen3-VL comparison benchmark. The model sees two 640px JPEGs and answers A/B/tie; the same pair is then
// shown in reversed order. No image or prompt leaves the machine. A malformed or low-confidence answer is recorded
// as an abstention, never repaired into a label.
const fs = require("node:fs"), path = require("node:path");
const ROOT = path.join(__dirname, "..", "..", ".."), OUT = path.join(ROOT, "qa-report", "art-critic");
const { parseAnswer, summarize } = require("./compare");

const PAIRS = [
  ["justice-clean", "justice-generic", "clean vs generic-dashboard"],
  ["courts-clean", "courts-clip", "clean vs clipped-content"],
  ["justice-clean", "justice-focal", "clean vs competing-focal-blocks"],
  ["courts-clean", "courts-repeat", "clean vs repeated-blocks"],
  ["justice-clean", "justice-clean", "identical-control"],
  ["courts-clean", "courts-clean", "identical-control"],
];
const PROMPT = `You are reviewing two screenshots of a government-simulation interface. Judge visual design only:
hierarchy (what reads first), focal clarity (one subject or competing blocks), repetition of blocks, generic-dashboard
feel, and visible clipping. Ignore the simulated numbers and the game state; do not reward a screen because it shows
more data. If the two images are identical, answer tie. Do not assume any owner preference.
Reply with JSON only: {"winner":"A"|"B"|"tie","confidence":0.0,"reasons":["short reason","short reason"]}`;

const b64 = p => fs.readFileSync(p).toString("base64");

async function ask(model, a, b) {
  const t = Date.now();
  const res = await fetch("http://127.0.0.1:11434/api/generate", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ model, prompt: PROMPT, images: [b64(a), b64(b)], stream: false, format: "json",
      options: { temperature: 0, num_predict: 220, num_ctx: 8192 } })
  });
  const j = await res.json();
  return { ms: Date.now() - t, text: j.response || "", error: j.error || null };
}

(async () => {
  const model = process.env.ART_CRITIC_QWEN || "qwen3-vl:4b-instruct";
  const qdir = path.join(OUT, "qwen");
  const calls = [];
  for (const [a, b, note] of PAIRS) {
    for (const [first, second] of [[a, b], [b, a]]) {
      const r = await ask(model, path.join(qdir, first + ".jpg"), path.join(qdir, second + ".jpg"));
      let answer = r.error ? { ok: false, error: r.error } : parseAnswer(r.text);
      if (answer.ok && answer.winner !== "tie" && answer.confidence < 0.55) answer = { ok: false, error: "low confidence " + answer.confidence };
      calls.push({ pair: a + "|" + b, note, order: [first, second], model, ms: r.ms, answer, raw: answer.ok ? null : r.text.slice(0, 400) });
      console.log(JSON.stringify({ pair: a + "|" + b, order: [first, second], ms: r.ms, ok: answer.ok, winner: answer.ok ? answer.winner : null, error: answer.error || null }));
    }
  }
  const summary = summarize(calls);
  const report = { schema: "republic.art.critic.qwen/1", at: new Date().toISOString(), model, prompt: PROMPT, calls, summary };
  fs.writeFileSync(path.join(OUT, "qwen.json"), JSON.stringify(report, null, 1) + "\n");
  console.log(JSON.stringify({ runs: summary.runs, answered: summary.answered, abstained: summary.abstained, consistent: summary.consistentPairs, inconsistent: summary.inconsistentPairs, positionBias: summary.positionBias }));
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
