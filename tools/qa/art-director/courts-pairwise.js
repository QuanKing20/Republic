"use strict";
// COURTS-VISUAL-GALLERY — the same two models, asked a question they can answer.
//
//   node tools/qa/art-director/courts-pairwise.js [--models=…] [--pairs=…]
//
// The absolute five-point read (`courts-critique.js`) came back flat: the small model scored every screen 2 or 3 and
// the large one answered 5-5-5-5-5 "no faults" for three different screens. Absolute judgement of a dense 1440 game
// screen is not something these models do well, and publishing those medians alone would say more about the
// instrument than about the screens.
//
// So the same instruments are asked the question a vision model is actually good at: which of these two is better,
// and why. Each pair is shown in both orders, because a model that always answers "A" is not judging. A pair counts
// only when the model picks the same direction in both orders; a reversal, a tie and an abstention are all recorded
// as such and none of them is counted as a win.
//
// Nothing leaves the machine.

const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

const PROMPT = `Two screenshots of the same screen of a political simulation game, A and B, showing the same career and the
same cases. Judge the visual design only, not the numbers.

Which one is better at these three things?
1. hierarchy — you can tell at a glance what to do first;
2. immersion — the painted artwork and the materials feel like one place, not a banner over a dashboard;
3. usability — the cases to act on, their stage, and the bench are visible without a long scroll.

Do not reward a screen for showing more data. If they are equally good, answer tie.
Reply with JSON only: {"winner":"A"|"B"|"tie","confidence":0.0,"why":["short reason","short reason"]}`;

const b64 = p => fs.readFileSync(p).toString("base64");

async function ask(model, a, b, timeoutMs) {
  const t = Date.now();
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch("http://127.0.0.1:11434/api/generate", {
      method: "POST", headers: { "content-type": "application/json" }, signal: ctl.signal,
      body: JSON.stringify({ model, prompt: PROMPT, images: [b64(a), b64(b)], stream: false, format: "json",
        options: { temperature: 0, num_predict: 220, num_ctx: 8192 } }),
    });
    const j = await res.json();
    return { ms: Date.now() - t, text: j.response || "", error: j.error || null };
  } catch (e) {
    return { ms: Date.now() - t, text: "", error: ctl.signal.aborted ? "timeout " + timeoutMs + "ms" : (e.message || String(e)) };
  } finally { clearTimeout(timer); }
}

function parse(text) {
  let o;
  try { o = JSON.parse(text); } catch (e) { return { ok: false, error: "not json" }; }
  if (!["A", "B", "tie"].includes(o.winner)) return { ok: false, error: "bad winner" };
  if (typeof o.confidence !== "number" || o.confidence < 0 || o.confidence > 1) return { ok: false, error: "bad confidence" };
  if (!Array.isArray(o.why) || !o.why.length || o.why.some(w => typeof w !== "string")) return { ok: false, error: "bad why" };
  return { ok: true, winner: o.winner, confidence: o.confidence, why: o.why.map(w => w.trim()) };
}

(async () => {
  const record = JSON.parse(fs.readFileSync(path.join(ROOT, "QA/screenshots/courts-visual/courts-visual.json"), "utf8"));
  const models = (arg("models") || "qwen3-vl:4b-instruct,qwen3-vl:8b-instruct").split(",").filter(Boolean);
  const timeoutMs = Number(arg("timeout") || 420000);
  const base = v => record.runs.find(r => r.variant === v && r.screen === "courts-federal" && r.width === 1440 && r.scenario === "standard");
  // With `--crops=1` both images are the first screen at 1440 × 900 rather than a whole tall page, for the reason
  // given in courts-crops.js: the model cannot read a page that has been resized to a strip.
  let crops = null;
  if (arg("crops")) {
    const file = path.join(ROOT, "QA/screenshots/courts-visual/crops/crops.json");
    if (!fs.existsSync(file)) throw new Error("no crops: run courts-crops.js first");
    const c = JSON.parse(fs.readFileSync(file, "utf8"));
    if (c.record.sha256 !== sha(fs.readFileSync(path.join(ROOT, "QA/screenshots/courts-visual/courts-visual.json"))))
      throw new Error("the crops were made from another record");
    crops = new Map(c.crops.map(x => [x.variant + "@" + x.screen, x]));
  }
  const imageOf = v => { const r = base(v); const crop = crops ? crops.get(v + "@" + r.screen) : null; return path.join(ROOT, crop ? crop.file : r.file); };
  // The three questions this pass is about: does the hybrid beat the marble, the console, and the shipped screen?
  const pairs = [
    ["chamber-console", "chamber-marble", "does the hybrid keep the chamber without losing the docket?"],
    ["chamber-console", "docket-console", "does the hybrid keep the console's order without losing the chamber?"],
    ["chamber-console", "shipped", "is the hybrid better than the screen it replaces?"],
  ];
  const calls = [];
  for (const model of models) {
    for (const [x, y, note] of pairs) {
      for (const order of [[x, y], [y, x]]) {
        const [first, second] = order;
        const r = await ask(model, imageOf(first), imageOf(second), timeoutMs);
        const a = r.error ? { ok: false, error: r.error } : parse(r.text);
        calls.push({ model, pair: x + "|" + y, note, order, first, second, ms: r.ms, answer: a, raw: a.ok ? undefined : r.text.slice(0, 300) });
        process.stderr.write("[" + model + " · " + x + " vs " + y + " · " + first + " first] " + (a.ok ? a.winner + " @" + a.confidence : "abstained: " + a.error) + "\n");
      }
    }
  }

  // A verdict for a pair: both orders must point at the same screen. "A" in the first order means `first` won, so the
  // winner is mapped back to a variant name before the two orders are compared.
  const results = [];
  for (const model of models) for (const [x, y, note] of pairs) {
    const both = calls.filter(c => c.model === model && c.pair === x + "|" + y);
    const votes = both.map(c => c.answer.ok && c.answer.winner !== "tie" ? c.answer.winner : null);
    const winners = both.map((c, i) => c.answer.ok && c.answer.winner !== "tie" ? (c.answer.winner === "A" ? c.first : c.second) : null);
    const consistent = winners[0] && winners[1] && winners[0] === winners[1] ? winners[0] : null;
    results.push({ model, pair: x + "|" + y, note, votes, winners, verdict: consistent ? consistent : "no verdict",
      reason: consistent ? null : (votes.every(v => v === null) ? "abstained or tied" : "the two orders disagree"),
      why: both.flatMap(c => (c.answer.ok ? c.answer.why : [])) });
  }

  const wins = {};
  for (const r of results) if (r.verdict !== "no verdict") wins[r.verdict] = (wins[r.verdict] || 0) + 1;

  const report = {
    schema: "republic.courts.pairwise/1", at: new Date().toISOString(),
    record: { file: "QA/screenshots/courts-visual/courts-visual.json", revision: record.target.revision, label: record.label,
      sha256: sha(fs.readFileSync(path.join(ROOT, "QA/screenshots/courts-visual/courts-visual.json"))) },
    models, prompt: PROMPT, images: crops ? "first screen at 1440 × 900, JPEG" : "the whole capture",
    note: "Each pair is shown in both orders. A pair has a verdict only when the same screen wins both times; a reversal or a tie is recorded as no verdict. No preference claim.",
    results, wins, calls,
  };
  fs.writeFileSync(path.join(ROOT, "QA/screenshots/courts-visual/pairwise.json"), JSON.stringify(report, null, 1) + "\n");
  console.log(JSON.stringify({ calls: calls.length, answered: calls.filter(c => c.answer.ok).length, wins,
    results: results.map(r => ({ model: r.model, pair: r.pair, verdict: r.verdict, winners: r.winners })) }, null, 1));
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
