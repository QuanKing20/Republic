"use strict";
// COURTS-VISUAL-GALLERY — an independent read of the directions by the local vision models.
//
//   node tools/qa/art-director/courts-critique.js [--models=qwen3-vl:4b-instruct,qwen3-vl:8b-instruct]
//                                               [--screens=courts-federal,justice-state] [--scenarios=standard]
//
// The models run on this machine through Ollama. No image and no prompt leaves it. Each model sees one capture at a
// time and answers the same rubric the repository scores deterministically (identity, hierarchy, immersion, artwork,
// usability), as five numbers and two named faults. Nothing is averaged into a verdict: every answer is kept, the
// medians are reported, and the two models are compared so that a disagreement is visible rather than smoothed away.
//
// The point is not to pick a direction. A general vision model has no taste for this game, and a single score is a
// weak instrument. The point is to catch what the numbers cannot: a screen that measures clean and still reads like a
// dashboard, or a face that sits in the wrong place on the page.

const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

const CRITERIA = ["identity", "hierarchy", "immersion", "artwork", "usability"];

const PROMPT = `You are looking at one screenshot of a political simulation game, on its Courts or Justice screen. Judge the
visual design only. Do not judge the simulated numbers, and do not reward a screen for showing more data.

Score five things from 1 to 5 (1 = poor, 5 = excellent):
- identity: does this read as a court of law, in one look, or as a generic software dashboard?
- hierarchy: can you tell what the screen most wants you to do first, without hunting?
- immersion: does the painted artwork and the material feel like the same place, or is the picture a banner stuck on top?
- artwork: is the artwork placed and sized so it looks right, rather than stretched, cropped or decorative?
- usability: can you see the cases you must act on, their stadium of process, and the bench, without scrolling far?

Then name the two worst visible faults, in six words or fewer each, and say in one sentence what would most improve the
screen without changing the game.

Reply with JSON only:
{"identity":0,"hierarchy":0,"immersion":0,"artwork":0,"usability":0,"faults":["short","short"],"improve":"one sentence"}`;

const b64 = p => fs.readFileSync(p).toString("base64");

async function ask(model, file, timeoutMs) {
  const t = Date.now();
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch("http://127.0.0.1:11434/api/generate", {
      method: "POST", headers: { "content-type": "application/json" }, signal: ctl.signal,
      body: JSON.stringify({ model, prompt: PROMPT, images: [b64(file)], stream: false, format: "json",
        options: { temperature: 0, num_predict: 300, num_ctx: 8192 } }),
    });
    const j = await res.json();
    return { ms: Date.now() - t, text: j.response || "", error: j.error || null };
  } catch (e) {
    return { ms: Date.now() - t, text: "", error: ctl.signal.aborted ? "timeout " + timeoutMs + "ms" : (e.message || String(e)) };
  } finally { clearTimeout(timer); }
}

// An answer is accepted only when every criterion is an integer 1–5 and both faults are non-empty. Anything else is
// recorded as an abstention with the raw text; a malformed answer is never repaired into a score.
function parse(text) {
  let o;
  try { o = JSON.parse(text); } catch (e) { return { ok: false, error: "not json" }; }
  for (const k of CRITERIA) if (!Number.isInteger(o[k]) || o[k] < 1 || o[k] > 5) return { ok: false, error: "bad " + k };
  if (!Array.isArray(o.faults) || o.faults.length < 2 || o.faults.some(f => typeof f !== "string" || !f.trim())) return { ok: false, error: "bad faults" };
  if (typeof o.improve !== "string" || !o.improve.trim()) return { ok: false, error: "bad improve" };
  return { ok: true, scores: Object.fromEntries(CRITERIA.map(k => [k, o[k]])), faults: o.faults.map(f => f.trim()), improve: o.improve.trim() };
}

const median = xs => { const s = xs.slice().sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : +((s[m - 1] + s[m]) / 2).toFixed(2); };

(async () => {
  const record = JSON.parse(fs.readFileSync(path.join(ROOT, "QA/screenshots/courts-visual/courts-visual.json"), "utf8"));
  const models = (arg("models") || "qwen3-vl:4b-instruct,qwen3-vl:8b-instruct").split(",").filter(Boolean);
  const screens = (arg("screens") || "courts-federal,justice-state").split(",").filter(Boolean);
  const scenarios = (arg("scenarios") || "standard").split(",").filter(Boolean);
  const timeoutMs = Number(arg("timeout") || 300000);
  const out = path.join(ROOT, "QA/screenshots/courts-visual/critique.json");

  const picked = record.runs.filter(r => r.width === 1440 && screens.includes(r.screen) && scenarios.includes(r.scenario));
  if (!picked.length) throw new Error("no captures for those screens and scenarios");
  // With `--crops=1` the models see the first screen at 1440 × 900 instead of a 2,500–4,200 px page. A whole page is
  // resized to a strip by the model, which is why the first run answered the same thing about every screen.
  let crops = null;
  if (arg("crops")) {
    const file = path.join(ROOT, "QA/screenshots/courts-visual/crops/crops.json");
    if (!fs.existsSync(file)) throw new Error("no crops: run courts-crops.js first");
    const c = JSON.parse(fs.readFileSync(file, "utf8"));
    if (c.record.sha256 !== sha(fs.readFileSync(path.join(ROOT, "QA/screenshots/courts-visual/courts-visual.json"))))
      throw new Error("the crops were made from another record");
    crops = new Map(c.crops.map(x => [x.variant + "@" + x.screen, x]));
  }
  const calls = [];
  for (const model of models) {
    for (const r of picked) {
      const crop = crops ? crops.get(r.variant + "@" + r.screen) : null;
      const file = crop ? path.join(ROOT, crop.file) : path.join(ROOT, r.file);
      const got = await ask(model, file, timeoutMs);
      const a = got.error ? { ok: false, error: got.error } : parse(got.text);
      calls.push({ model, screen: r.screen, variant: r.variant, scenario: r.scenario, file: r.file, imageSha: r.sha256,
        crop: crop ? crop.file : null, cropSha: crop ? crop.sha256 : null,
        ms: got.ms, answer: a, raw: a.ok ? undefined : got.text.slice(0, 400) });
      process.stderr.write("[" + model + " · " + r.variant + " · " + r.screen + "] " + (a.ok
        ? CRITERIA.map(k => k[0] + a.scores[k]).join(" ") + " · " + a.faults[0] : "abstained: " + a.error) + "\n");
    }
  }

  // Per direction: the median of each criterion over every answered call, and how far the two models sit apart.
  const byVariant = {};
  for (const c of calls) {
    const v = byVariant[c.variant] = byVariant[c.variant] || { variant: c.variant, calls: 0, answered: 0, abstained: 0, byModel: {}, faults: [] };
    v.calls++;
    if (!c.answer.ok) { v.abstained++; continue; }
    v.answered++;
    v.faults.push(...c.answer.faults.map(f => ({ fault: f, screen: c.screen, model: c.model })));
    const m = v.byModel[c.model] = v.byModel[c.model] || {};
    for (const k of CRITERIA) (m[k] = m[k] || []).push(c.answer.scores[k]);
  }
  const summary = Object.values(byVariant).map(v => {
    const medians = {}, spread = {};
    for (const k of CRITERIA) {
      const all = Object.values(v.byModel).flatMap(m => m[k] || []);
      medians[k] = all.length ? median(all) : null;
      const per = Object.values(v.byModel).map(m => (m[k] && m[k].length ? median(m[k]) : null)).filter(x => x != null);
      spread[k] = per.length > 1 ? +(Math.max(...per) - Math.min(...per)).toFixed(2) : null;
    }
    const tally = {};
    for (const f of v.faults) tally[f.fault] = (tally[f.fault] || 0) + 1;
    return {
      variant: v.variant, calls: v.calls, answered: v.answered, abstained: v.abstained,
      medians, modelSpread: spread,
      mean: medians.identity == null ? null : +(CRITERIA.reduce((a, k) => a + medians[k], 0) / CRITERIA.length).toFixed(2),
      topFaults: Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([f, n]) => ({ fault: f, n })),
    };
  }).sort((a, b) => (b.mean || 0) - (a.mean || 0));

  const report = {
    schema: "republic.courts.critique/1", at: new Date().toISOString(),
    // The record this critique is about: a critique of a different revision would be a different document.
    record: { file: "QA/screenshots/courts-visual/courts-visual.json", revision: record.target.revision, label: record.label, sha256: sha(fs.readFileSync(path.join(ROOT, "QA/screenshots/courts-visual/courts-visual.json"))) },
    models, screens, scenarios, prompt: PROMPT, images: crops ? "first screen at 1440 × 900, JPEG" : "the whole capture",
    note: "Local vision models, one capture at a time, no preference claim. Scores are descriptive: a general model has no stake in this game, so the medians order the directions for a reader, they do not settle the choice.",
    summary, calls,
  };
  fs.writeFileSync(out, JSON.stringify(report, null, 1) + "\n");
  console.log(JSON.stringify({ file: path.relative(ROOT, out).split(path.sep).join("/"), models, calls: calls.length,
    answered: calls.filter(c => c.answer.ok).length, summary: summary.map(s => ({ variant: s.variant, mean: s.mean, medians: s.medians, topFaults: s.topFaults })) }, null, 1));
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
