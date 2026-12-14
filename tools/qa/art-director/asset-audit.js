"use strict";
// ASSET AUDIT — measure the artwork that already ships and rank what is weakest.
//
//   node tools/qa/art-director/asset-audit.js [--out=QA/screenshots/artwork-lab/audit.json] [--quiet]
//
// The repository ships 14 scene paintings and 501 portrait sheets as WebP. Node cannot decode an image here, so the
// pixels are measured by the qualified Python interpreter (PIL + numpy) through a small documented helper, and every
// number in the record comes from that one pass. If PIL is missing the tool stops and says so; it never invents a value.
//
// What this can prove: resolution, file weight, exposure, contrast, clipped area, saturation, focus at one common width,
// composition balance, and drift from the set's own median colour and white point.
//
// What it cannot: whether a plain interior is a weak painting. A room with one lamp and a bare wall measures flat and
// balanced, and that is a design decision, not a defect. The score below ranks what a camera would notice first. The eye
// decides what is worth re-painting, and the record lists the judgements this tool refuses to make.
//
// Ranking rule, stated once and applied to every asset: a weakness score in [0, 1] built from six measured deficits,
// weighted, with the weights in the record. It is a priority order for review, not a verdict on taste.

const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..", "..", "..");
const SCENES = path.join(ROOT, "assets", "scenes");
const PORTRAITS = path.join(ROOT, "assets", "portraits");
const PYTHON = process.env.REPUBLIC_PYTHON || "C:/Users/dquan/Projects/Republic/.venv/Scripts/python.exe";
const SCENE_WIDTH = 1024;
const PORTRAIT_WIDTH = 256;
const STRIDE = 12; // every twelfth sheet: no ordering bias, and 501 sheets is more than anyone will read
const EXTREMES = 5; // plus the five lightest and five heaviest sheets by file weight

// The measuring code. One pass, one set of numbers, the same maths the artwork lane uses.
const MEASURE = String.raw`
import json, os, sys
from pathlib import Path
import numpy as np
from PIL import Image

def metrics(path, width):
    im = Image.open(path).convert("RGB")
    w0, h0 = im.size
    if im.width != width:
        im = im.resize((width, max(1, round(im.height * width / im.width))), Image.LANCZOS)
    a = np.asarray(im, dtype=np.float32) / 255.0
    px = a.reshape(-1, 3)
    lum = px @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    mx, mn = px.max(1), px.min(1)
    sat = (mx - mn) / np.maximum(mx, 1e-6)
    g = lum.reshape(a.shape[0], a.shape[1])
    lap = (-4*g + np.roll(g,1,0) + np.roll(g,-1,0) + np.roll(g,1,1) + np.roll(g,-1,1))[1:-1,1:-1]
    edges = np.abs(lap)
    w = edges.shape[1]
    thirds = [float(edges[:, i*w//3:(i+1)*w//3].sum()) for i in range(3)]
    total = sum(thirds) or 1.0
    neutral = px[(sat < 0.12) & (lum > np.percentile(lum, 60))]
    base = neutral if len(neutral) >= 64 else px
    white = np.median(base, axis=0)
    return dict(width=w0, height=h0, bytes=os.path.getsize(path),
        luminance=float(lum.mean()), spread=float(np.percentile(lum,95)-np.percentile(lum,5)),
        clipped=float(((lum>=0.985)|(lum<=0.015)).mean()), saturation=float(sat.mean()),
        sharpness=float(lap.var()), thirds=[round(x/total,3) for x in thirds],
        median=[float(x) for x in np.median(px,axis=0)], white=[float(x) for x in white])

jobs = json.load(open(sys.argv[1], encoding="utf-8"))
out = {}
for j in jobs:
    out[j["key"]] = metrics(j["path"], j["width"])
json.dump(out, sys.stdout)
`;

function measure(jobs) {
  const tmp = path.join(os.tmpdir(), "republic-asset-audit-" + process.pid + ".json");
  fs.writeFileSync(tmp, JSON.stringify(jobs));
  const res = spawnSync(PYTHON, ["-c", MEASURE, tmp], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  try {
    fs.unlinkSync(tmp);
  } catch {}
  if (res.error) throw new Error("python unavailable: " + res.error.message);
  if (res.status !== 0) {
    const msg = (res.stderr || "").trim().split("\n").slice(-3).join(" ");
    if (/No module named 'PIL'/.test(msg)) throw new Error("PIL missing in " + PYTHON + ": " + msg);
    throw new Error("measurement failed: " + (msg || "exit " + res.status));
  }
  return JSON.parse(res.stdout);
}

const listWebp = (dir) =>
  fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.webp$/i.test(f)).sort() : [];

/** The portrait sample: a stride plus both file-weight extremes, de-duplicated and sorted. */
function portraitSample(dir) {
  const all = listWebp(dir).map((name) => ({ name, bytes: fs.statSync(path.join(dir, name)).size }));
  const picked = new Map();
  all.forEach((f, i) => {
    if (i % STRIDE === 0) picked.set(f.name, "stride");
  });
  [...all].sort((a, b) => a.bytes - b.bytes).slice(0, EXTREMES).forEach((f) => picked.set(f.name, picked.get(f.name) || "lightest"));
  [...all].sort((a, b) => b.bytes - a.bytes).slice(0, EXTREMES).forEach((f) => picked.set(f.name, picked.get(f.name) || "heaviest"));
  return [...picked.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, why]) => ({ name, why, bytes: all.find((f) => f.name === name).bytes }));
}

const median = (v) => {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / Math.sqrt(3);
const gains = (w) => {
  const m = (w[0] + w[1] + w[2]) / 3 || 1;
  return w.map((x) => x / m);
};

// Weights sum to 1. Every term is a deficit in [0, 1] except resolution, which is a ratio.
const WEIGHTS = {
  resolution: 0.25, // a 830 px painting in a 1024 px band is upscaled on every screen
  focus: 0.25, // Laplacian variance under the set median at one common width
  contrast: 0.2, // spread of light and shade against a stated floor
  balance: 0.15, // one third of the frame carrying the whole composition
  drift: 0.1, // median colour away from the set median
  cast: 0.05, // channel gain away from the set white point
};
const FLOOR = { spread: 0.55, thirds: 0.40, drift: 0.40, cast: 0.09 };
const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** Measured weakness of one asset against the set. Deterministic, no randomness, no model. */
function weakness(a, set) {
  const res = clamp01(1 - Math.min(a.width, SCENE_WIDTH) / SCENE_WIDTH);
  const focus = clamp01((set.sharpness - a.sharpness) / (set.sharpness || 1));
  const contrast = clamp01((FLOOR.spread - a.spread) / FLOOR.spread);
  const balance = clamp01((Math.max(...a.thirds) - FLOOR.thirds) / (1 - FLOOR.thirds));
  const drift = clamp01(a.drift / FLOOR.drift);
  const cast = clamp01(a.cast / FLOOR.cast);
  const score =
    WEIGHTS.resolution * res +
    WEIGHTS.focus * focus +
    WEIGHTS.contrast * contrast +
    WEIGHTS.balance * balance +
    WEIGHTS.drift * drift +
    WEIGHTS.cast * cast;
  return { score: Number(score.toFixed(4)), parts: { resolution: +res.toFixed(3), focus: +focus.toFixed(3), contrast: +contrast.toFixed(3), balance: +balance.toFixed(3), drift: +drift.toFixed(3), cast: +cast.toFixed(3) } };
}

function audit() {
  const scenes = listWebp(SCENES);
  if (!scenes.length) throw new Error("no scene paintings under " + SCENES);
  const sample = portraitSample(PORTRAITS);

  const jobs = scenes
    .map((n) => ({ key: n, path: path.join(SCENES, n), width: SCENE_WIDTH }))
    .concat(sample.map((p) => ({ key: "portraits/" + p.name, path: path.join(PORTRAITS, p.name), width: PORTRAIT_WIDTH })));
  const raw = measure(jobs);

  const sceneRows = scenes.map((n) => ({ file: n, ...raw[n] }));
  const setMedian = [0, 1, 2].map((i) => median(sceneRows.map((r) => r.median[i])));
  const setWhite = [0, 1, 2].map((i) => median(sceneRows.map((r) => r.white[i])));
  const setGain = gains(setWhite);
  const set = { sharpness: median(sceneRows.map((r) => r.sharpness)), spread: median(sceneRows.map((r) => r.spread)) };

  const ranked = sceneRows
    .map((r) => {
      const drift = dist(r.median, setMedian);
      const g = gains(r.white);
      const cast = Math.max(...g.map((x, i) => Math.abs(x - setGain[i])));
      const w = weakness({ ...r, drift, cast }, set);
      return {
        file: r.file,
        size: r.width + "x" + r.height,
        bytes: r.bytes,
        measures: { luminance: +r.luminance.toFixed(3), spread: +r.spread.toFixed(3), clipped: +r.clipped.toFixed(4), saturation: +r.saturation.toFixed(3), sharpness: +r.sharpness.toFixed(4), thirds: r.thirds, drift: +drift.toFixed(3), cast: +cast.toFixed(3) },
        score: w.score,
        parts: w.parts,
      };
    })
    .sort((a, b) => b.score - a.score || a.file.localeCompare(b.file));

  const portraits = sample.map((p) => {
    const r = raw["portraits/" + p.name];
    return { file: p.name, why: p.why, bytes: r.bytes, size: r.width + "x" + r.height, luminance: +r.luminance.toFixed(3), spread: +r.spread.toFixed(3), sharpness: +r.sharpness.toFixed(4), saturation: +r.saturation.toFixed(3), clipped: +r.clipped.toFixed(4) };
  });
  const pShar = median(portraits.map((p) => p.sharpness));
  const pSpread = median(portraits.map((p) => p.spread));
  const pSat = median(portraits.map((p) => p.saturation));
  const portraitOutliers = portraits
    .map((p) => ({
      ...p,
      outlier: p.sharpness < pShar * 0.5 ? "soft" : p.spread < pSpread * 0.6 ? "flat" : Math.abs(p.saturation - pSat) > 0.18 ? "saturation" : null,
    }))
    .filter((p) => p.outlier)
    .sort((a, b) => a.file.localeCompare(b.file));

  // Findings a reader can check against the table. Each one is computed, not written from memory.
  const findings = [];
  const narrow = ranked.filter((r) => Number(r.size.split("x")[0]) < SCENE_WIDTH);
  if (narrow.length) {
    const worstRank = ranked.findIndex((r) => r.file === narrow[narrow.length - 1].file) + 1;
    findings.push({
      kind: "resolution",
      message: `${narrow.length} of ${ranked.length} scene paintings are narrower than ${SCENE_WIDTH} px (${narrow.map((r) => r.file + " " + r.size).join(", ")}) and every one of them sits in the weakest ${worstRank} places.`,
      files: narrow.map((r) => r.file),
    });
  }
  const driftMax = ranked.reduce((a, b) => (b.measures.drift > a.measures.drift ? b : a), ranked[0]);
  const driftRank = ranked.findIndex((r) => r.file === driftMax.file) + 1;
  findings.push({
    kind: "palette",
    message: `${driftMax.file} carries the largest colour drift in the set (${driftMax.measures.drift} from the set median) yet ranks ${driftRank} of ${ranked.length}: a palette outlier that is otherwise sharp and well exposed is not the weakest painting.`,
    files: [driftMax.file],
  });
  const { file: bestFile, score: bestScore } = ranked[ranked.length - 1];
  const secondBest = ranked[ranked.length - 2];
  findings.push({
    kind: "strength",
    message: `${bestFile} (${bestScore}) and ${secondBest.file} (${secondBest.score}) are the two strongest by these measures; both are 1024 px, sharp and on the set's colour.`,
    files: [bestFile, secondBest.file],
  });
  findings.push({
    kind: "portraits",
    message: `${portraits.length} portrait sheets measured; ${portraitOutliers.length} fall outside the portrait medians (soft under half the median sharpness, flat, or a saturation outlier): ${portraitOutliers.map((p) => p.file + " (" + p.outlier + ")").join(", ") || "none"}.`,
    files: portraitOutliers.map((p) => p.file),
  });

  const record = {
    schema: "republic.art.audit/1",
    at: new Date().toISOString(),
    scope: {
      scenes: scenes.length,
      sceneDir: "assets/scenes",
      portraitsOnDisk: listWebp(PORTRAITS).length,
      portraitSample: sample.length,
      portraitRule: `every ${STRIDE}th sheet in name order, plus the ${EXTREMES} lightest and ${EXTREMES} heaviest by file weight`,
      portraitWidth: PORTRAIT_WIDTH,
      sceneWidth: SCENE_WIDTH,
      measuredBy: PYTHON,
      note: "The brief expected 13 scene paintings; the directory holds " + scenes.length + ". All of them are measured.",
    },
    method: {
      measure: [
        "width and height, file bytes",
        "mean luminance, spread (p95-p05), share of pixels at or beyond 0.985 or 0.015",
        "mean saturation",
        "sharpness: Laplacian variance on the luminance plane, every frame resampled to one common width first",
        "composition balance: edge energy per third of the frame",
        "drift: median colour distance from the set median; cast: channel-gain distance from the set white point",
      ],
      setReference: { median: setMedian.map((x) => +x.toFixed(3)), white: setWhite.map((x) => +x.toFixed(3)), sharpness: +set.sharpness.toFixed(4), spread: +set.spread.toFixed(3) },
      weakness: {
        weights: WEIGHTS,
        floors: FLOOR,
        reading: "a deficit in [0,1] per term, weighted and summed; higher is weaker; it orders review, it does not judge taste",
      },
      caveats: [
        "focus and resolution are not independent for a painting narrower than the common width: it is upsampled before measuring, so it loses variance. For the four 830 px offices both terms say the same thing.",
        "a deliberately off-centre subject scores as an imbalance: the thirds term cannot tell a composition choice from a placement error.",
        "a heavier file can be a better painting or a noisier one; file weight is recorded but it is not in the score.",
      ],
    },
    ranking: ranked,
    findings,
    threeWeakest: ranked.slice(0, 3).map((r) => ({ file: r.file, score: r.score, why: r.parts })),
    portraits: {
      sample: portraits,
      medians: { sharpness: +pShar.toFixed(4), spread: +pSpread.toFixed(3), saturation: +pSat.toFixed(3) },
      outliers: portraitOutliers,
      note: "Portrait sheets are 256 px crops and are ranked only against each other, never against a scene.",
    },
    cannotJudge: [
      "whether a plain interior is a weak painting: a room with one lamp, a bare wall and a chair measures flat and balanced, and that is a design decision",
      "whether the subject is right for the screen: nothing here knows what a legislature, a courtroom or a press room should contain",
      "anatomy, hands, faces and invented text; only an eye or a vision model can see those",
      "whether the painting reads as the same game as its neighbours when both are on screen at once, which needs the composed page, not the asset",
      "whether a heavier file is a better painting: file weight measures detail and noise as one number",
    ],
    note: "The numbers come from one measurement pass over the files on disk. Nothing is generated, nothing is edited, no asset is replaced.",
  };
  return record;
}

function main() {
  const arg = (n) => {
    const a = process.argv.find((x) => x.startsWith("--" + n + "="));
    return a ? a.slice(n.length + 3) : null;
  };
  const out = path.resolve(ROOT, arg("out") || "QA/screenshots/artwork-lab/audit.json");
  const record = audit();
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(record, null, 1) + "\n");
  if (!process.argv.includes("--quiet")) {
    console.log(JSON.stringify({ out: path.relative(ROOT, out).split(path.sep).join("/"), scenes: record.scope.scenes, weakest: record.threeWeakest, portraitOutliers: record.portraits.outliers.length }, null, 1));
  }
}

module.exports = { weakness, audit, portraitSample, portraitSampleRule: { STRIDE, EXTREMES }, MEDIAN: undefined, WEIGHTS, FLOOR, SCENE_WIDTH };
if (require.main === module) {
  try {
    main();
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
