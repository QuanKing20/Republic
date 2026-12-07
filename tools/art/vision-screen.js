// Structured visual defect screening with a local vision model (Qwen3-VL via
// Ollama), calibrated against independently labelled images.
//
//   node tools/art/vision-screen.js --manifest=qa-report/vision/manifest.json
//        [--model=qwen3-vl:8b-instruct] [--out=qa-report/vision/report.json]
//
// Every image gets the same fixed question and a JSON answer. The calibration
// rows have a known label; agreement is reported there and only there. A model
// score is screening evidence, never artistic approval.
"use strict";
const fs = require("fs"), path = require("path");
const arg = (k, d) => { const hit = process.argv.find(a => a.startsWith("--" + k + "=")); return hit ? hit.slice(k.length + 3) : d; };
const MANIFEST = path.resolve(arg("manifest", "qa-report/vision/manifest.json"));
const OUT = path.resolve(arg("out", path.join(path.dirname(MANIFEST), "report.json")));
const MODEL = arg("model", "qwen3-vl:8b-instruct");
const OLLAMA = arg("ollama", "http://127.0.0.1:11434");

// The schema-style prompt is the default: a stricter free-text wording made the
// model answer outside the schema and truncate (see report-strict.json).
const MODE = arg("prompt", "blur");
const BLUR_RULE = `\nBlurred, smeared, low-resolution or pixelated framing is defective even when the\nsubject is recognisable. Answer only with the JSON object, no prose.`;
const PROMPT = (MODE === "strict" ? `You are screening a game's visual assets, not judging art direction.
Treat blurred, low-detail, stretched or pixelated images as defective even when the
subject is recognisable. A flat single-colour image is blank and therefore unusable.` : `You are screening a game's visual assets, not judging art direction.
Look at the image and answer with JSON only:
{"blank":true|false,"text_artifacts":true|false,"anatomy_defects":true|false,"architecture_defects":true|false,"usable_as_scene":true|false,"score":1-5,"notes":"max 20 words"}
"blank" means mostly one colour / no content. "usable_as_scene" means an editorial illustration a player could see behind an interface without obvious mistakes. Score 1 = unusable, 5 = clean.` + (MODE === "blur" ? BLUR_RULE : ""));

async function screen(file) {
  const b64 = fs.readFileSync(file).toString("base64");
  const t0 = Date.now();
  const res = await fetch(OLLAMA + "/api/generate", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, prompt: PROMPT, images: [b64], stream: false, format: "json", options: { temperature: 0, seed: 7, num_predict: 120 } }),
  });
  if (!res.ok) throw new Error("ollama " + res.status + " " + (await res.text()).slice(0, 200));
  const body = await res.json();
  let answer = null;
  try { answer = JSON.parse(body.response); } catch (e) { answer = { parse_error: String(e).slice(0, 80), raw: String(body.response).slice(0, 200) }; }
  return { ms: Date.now() - t0, answer };
}

(async () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  const rows = [];
  for (const item of manifest.items) {
    const file = path.resolve(item.file);
    if (!fs.existsSync(file)) { rows.push({ ...item, error: "missing file" }); continue; }
    try { rows.push({ ...item, ...(await screen(file)) }); }
    catch (e) { rows.push({ ...item, error: String(e).slice(0, 160) }); }
    const last = rows[rows.length - 1];
    console.log((item.expected || "screen").padEnd(9), path.basename(item.file).padEnd(34), last.error || JSON.stringify(last.answer));
  }
  const cal = rows.filter(r => r.expected === "good" || r.expected === "defective");
  const predicted = r => r.answer && (r.answer.usable_as_scene && !r.answer.blank && (r.answer.score || 0) >= 2 ? "good" : "defective");
  const matrix = { tp: 0, tn: 0, fp: 0, fn: 0 };
  for (const r of cal) {
    if (!r.answer) continue;
    const want = r.expected, got = predicted(r);
    if (want === "good" && got === "good") matrix.tp++;
    else if (want === "defective" && got === "defective") matrix.tn++;
    else if (want === "defective" && got === "good") matrix.fp++;
    else matrix.fn++;
  }
  const n = matrix.tp + matrix.tn + matrix.fp + matrix.fn;
  const report = {
    when: new Date().toISOString(), model: MODEL, prompt: PROMPT, manifest: path.relative(process.cwd(), MANIFEST),
    calibration: { n, ...matrix, accuracy: n ? +((matrix.tp + matrix.tn) / n).toFixed(3) : null },
    screening: rows.filter(r => !r.expected), rows,
    note: "Screening evidence only. A model score is not artistic approval; every accepted asset still needs human review.",
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(report, null, 1));
  console.log("calibration", JSON.stringify(report.calibration), "->", path.relative(process.cwd(), OUT));
})().catch(e => { console.error(e); process.exit(1); });
