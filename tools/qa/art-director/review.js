"use strict";
// Republic Art Director: a personalized, evidence-backed artistic reviewer for the Design Intelligence system (#169).
//
// It is deliberately not a "big model that likes things". Design Crit (Contra Labs, 2026) measured nine
// off-the-shelf judges against a ten-designer panel: the best reached 54.3% agreement, Qwen3-VL at 4B, 8B and 32B
// all sat at 51-54%, and only a small pairwise-difference head trained on designer data moved (0.611). The same
// lesson applies here: Republic's taste is learned from the owner's own verdicts over frozen measurements, and
// nothing is certified while the evidence is thin.
//
// Rules this file enforces rather than documents:
//   * A preference label is only training data if its provenance says so. `source:"ai"` is recorded, reported and
//     excluded; no AI-generated label is ever counted as a human judgement.
//   * A score never overrides a functional, accessibility, simulation, save or security check: `--audit` reports
//     `advisory: true` and the review has no accept/reject power.
//   * No image is ever replaced, moved or rewritten. Approved assets are read only.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { features, criterionReport, VECTOR_KEYS, CRITERIA } = require("./features");
const P = require("./preference");

const ROOT = path.join(__dirname, "..", "..", "..");
const EVIDENCE = path.join(__dirname, "evidence.json");
const STORE = path.join(ROOT, "qa-report", "art-director");
const sha = buf => crypto.createHash("sha256").update(buf).digest("hex");
const readJson = (f, d) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : d);
const writeJson = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 1) + "\n"); };
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")), f = process.argv.find(x => x === "--" + n); if (a) return a.slice(n.length + 3); return f ? true : null; };
const flag = n => process.argv.includes("--" + n);
// deterministic PRNG so a blinded comparison is reproducible from its seed
function rng(seed) {
  // xorshift32 returns ~0 on its first draw for small seeds; warm it up before anyone calls it blind
  let s = seed >>> 0 || 1;
  const next = () => (s ^= s << 13, s >>>= 0, s ^= s >> 17, s ^= s << 5, s >>>= 0, s / 4294967296);
  for (let i = 0; i < 16; i++) next();
  return next;
}

const SOURCES = ["owner", "curated", "ai"];

/** Provenance rules, checked before anything is trained. An unverifiable label is an error, not a silent drop. */
function validateEvidence(ev) {
  const errors = [];
  if (!ev || ev.schema !== 1) errors.push("schema must be 1");
  const pairs = (ev && ev.pairs) || [];
  for (const [i, p] of pairs.entries()) {
    const at = "pair " + i;
    if (!/^[a-f0-9]{64}$/.test(p.a || "") || !/^[a-f0-9]{64}$/.test(p.b || "")) errors.push(at + ": a and b must be image sha256 digests");
    if (p.a && p.a === p.b) errors.push(at + ": compares an image with itself");
    if (p.winner !== "a" && p.winner !== "b") errors.push(at + ': winner must be "a" or "b"');
    if (!SOURCES.includes(p.source)) errors.push(at + ": source must be owner, curated or ai (got " + p.source + ")");
    if (p.source === "owner" && !p.at) errors.push(at + ": an owner verdict needs the date it was given");
    if (p.source === "ai" && !p.model) errors.push(at + ": an AI label must name the model that produced it");
    if (p.source !== "owner" && !p.why) errors.push(at + ": a non-owner label needs its provenance in why");
  }
  return { ok: !errors.length, errors, pairs: pairs.length, verified: pairs.filter(p => p.source !== "ai").length, excluded: pairs.filter(p => p.source === "ai").length };
}

/** Feature vector for one PNG, cached by digest so re-training is cheap and reproducible. */
function featureOf(file, cache = {}) {
  const buf = fs.readFileSync(file), digest = sha(buf);
  if (cache[digest]) return { digest, ...cache[digest] };
  const f = features(buf);
  cache[digest] = { file: path.relative(ROOT, file).split(path.sep).join("/"), width: f.width, height: f.height, vector: f.vector, measured: f.measured, detail: f.detail };
  return { digest, ...cache[digest] };
}

/**
 * Held-out split. Groups are the screens the images belong to, so a pair and every neighbour of the same screen
 * stay on one side; an image that appears on both sides would flatter the head with memorised pixels.
 */
function splitHoldout(pairs, every = 4) {
  if (!Number.isInteger(every) || every < 2) throw new Error("holdout interval must be an integer >= 2");
  // Hold out whole connected groups: a screen and any screens sharing an image
  // are inseparable. Unknown screen provenance is deliberately grouped together.
  const parent = pairs.map((_, i) => i);
  function root(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
  const seen = new Map();
  pairs.forEach((p, i) => {
    for (const key of ["screen:" + String(p.screen || "unknown").trim().toLowerCase(), "image:" + p.a, "image:" + p.b]) {
      if (seen.has(key)) parent[root(i)] = root(seen.get(key));
      else seen.set(key, i);
    }
  });
  const groups = new Map();
  pairs.forEach((p,i) => { const k = root(i); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); });
  const ordered = [...groups.values()].sort((a,b) => signature(a).localeCompare(signature(b)));
  function signature(g) { return g.map(p => [p.screen || "", p.a, p.b].join("|")).sort().join(";"); }
  const train = [], holdout = [];
  ordered.forEach((g,i) => (ordered.length > 1 && i % every === 0 && i < ordered.length - 1 ? holdout : train).push(...g));
  return { train, holdout, dropped: 0, groups: ordered.length };
}

function orderCheck(forward, reverse) {
  // Both predictions are in the displayed-first candidate's coordinate system.
  // Exact ties are not a preference, and reversal cannot manufacture certainty.
  const back = 1 - reverse;
  const sign = x => Math.abs(x - .5) <= 1e-12 ? 0 : x > .5 ? 1 : -1;
  return { agrees: sign(forward) === sign(back), probability: (forward + back) / 2 };
}

/** Train from the evidence store. Returns a model card that states exactly what it learned from. */
function trainFromEvidence(ev, opts = {}) {
  const check = validateEvidence(ev);
  if (!check.ok) { const e = new Error("evidence is not valid:\n  " + check.errors.join("\n  ")); e.validation = check; throw e; }
  const verified = ev.pairs.filter(p => p.source !== "ai");
  if (!verified.length) throw new Error("no verified comparisons: record owner or curated verdicts with --add before training");
  const cache = readJson(path.join(STORE, "cache.json"), {});
  const items = new Map();
  for (const p of verified) for (const side of ["a", "b"]) {
    const entry = p["path" + side] || p[side + "_path"];
    if (!entry) throw new Error("comparison " + p.a.slice(0, 8) + " has no path for side " + side + "; the feature cannot be recomputed");
    const feature = featureOf(path.resolve(ROOT, entry), cache);
    if (feature.digest !== p[side]) throw new Error("comparison image digest changed: " + p[side]);
    if (!items.has(p[side])) items.set(p[side], feature);
  }
  const withX = verified.map(p => ({ ...p, xa: items.get(p.a).vector, xb: items.get(p.b).vector }));
  const { train, holdout, dropped } = splitHoldout(withX, opts.every || 4);
  const comparisons = train.map(p => ({ d: P.diff(p.xa, p.xb), y: p.winner === "a" ? 1 : 0, w: 1 }));
  const model = P.train(comparisons, opts);
  // Reversed presentation is a diagnostic, not a second independent human label.
  // Count one judgment per unordered pair; conflicting repeated labels are not
  // independent certainty and must not produce a certified binary prediction.
  const unique = new Map(), conflicts = new Set();
  for (const p of holdout) {
    const key = [p.a, p.b].sort().join("|"), winner = p.winner === "a" ? p.a : p.b;
    if (unique.has(key) && unique.get(key).winner !== winner) conflicts.add(key);
    if (!unique.has(key)) unique.set(key, { pair: p, winner });
  }
  const rows = [...unique].filter(([key]) => !conflicts.has(key)).map(([, {pair: p}]) => {
    const order = orderCheck(P.prob(model, p.xa, p.xb), P.prob(model, p.xb, p.xa));
    return { p: order.agrees ? order.probability : .5, y: p.winner === "a" ? 1 : 0 };
  });
  const verdict = P.verdictOf(model, rows);
  writeJson(path.join(STORE, "cache.json"), cache);
  const card = {
    schema: "republic.art.model/1", trained_at: new Date().toISOString(), features: VECTOR_KEYS, model,
    evidence: { pairs: ev.pairs.length, verified: verified.length, excluded_ai: check.excluded, train: train.length, holdout: holdout.length, independent_holdout_pairs: rows.length, conflicting_holdout_pairs: conflicts.size, dropped_for_leakage: dropped },
    verdict,
  };
  writeJson(path.join(STORE, "model.json"), card);
  return card;
}

/** Descriptive review of one rendered image. Always advisory: it can never approve or reject on its own. */
function audit(file, opts = {}) {
  const refs = readJson(path.join(STORE, "references.json"), { images: [] });
  const model = readJson(path.join(STORE, "model.json"), null);
  const f = features(fs.readFileSync(file));
  // Channels pixels cannot carry are joined here rather than guessed: a DOM specimen for typography,
  // the screen's own text for relevance, the rendered screens for identity divergence.
  const { expandReport } = require("./criteria");
  const ownerFindings = (readJson(EVIDENCE, { pairs: [] }).feedback || []);
  const screen = opts.screen || null;
  const neighbours = refs.images
    .map(r => ({ id: r.id, kind: r.kind, label: r.label, distance: round(cosine(f.vector, r.vector)) }))
    .sort((a, b) => b.distance - a.distance).slice(0, opts.neighbours ?? 3);
  const sameKind = neighbours.filter(r => !opts.kind || r.kind === opts.kind);
  // the certification is the one recorded when the model was trained; an audit never re-certifies itself
  const verdict = model && model.verdict ? model.verdict : { verdict: "no-evidence", reasons: ["no model trained on verified comparisons"] };
  return {
    schema: "republic.art.review/1", file: path.relative(ROOT, file).split(path.sep).join("/"), digest: sha(fs.readFileSync(file)),
    advisory: true, note: "An advisory reading. Functional, accessibility, simulation, save and security checks are not overridable by taste.",
    size: [f.width, f.height],
    criteria: { ...criterionReport(f), ...expandReport(f, { typography: opts.typography || null, blocks: opts.blocks || null, screen, references: { vectors: refs.images.map(r => r.vector) } }) },
    materials: f.materials,
    // the owner's own open findings on this screen: constraints, not comparisons
    owner_findings: screen ? require("./owner-feedback").constraintsFor(ownerFindings, screen) : [],
    measured: f.measured, palette: f.palette,
    references: { nearest: neighbours, same_kind: sameKind, index_size: refs.images.length },
    preference: { verdict: verdict.verdict, reasons: verdict.reasons, certified: verdict.verdict === "certified" },
  };
}
const cosine = (a, b) => { let d = 0, na = 0, nb = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; } return d / (Math.sqrt(na * nb) || 1); };
const round = (v, d = 4) => Math.round(v * 10 ** d) / 10 ** d;

/**
 * Blinded comparative review. The images are labelled A and B from their digests, the order shown is drawn from the
 * seed, and the comparison is run in both orders: a head that agrees only with presentation order is reported as
 * indistinguishable, not as a preference.
 */
function pairDecision(model, fa, fb, seed = 7) {
  if (!model) return { schema: "republic.art.pair/1", blinded: true, verdict: "no-evidence", reason: "no model trained on verified comparisons", order: seed };
  const first = rng(seed)() < 0.5 ? fa : fb, second = first === fa ? fb : fa;
  const check = orderCheck(P.prob(model, first, second), P.prob(model, second, first));
  const forward = check.probability, agrees = check.agrees, conf = Math.max(forward, 1 - forward);
  return {
    schema: "republic.art.pair/1", blinded: true, order: seed,
    probability_first_wins: round(forward), probability_second_wins: round(1 - forward),
    both_orders_agree: agrees, confidence: round(conf),
    verdict: !agrees ? "indistinguishable (order-dependent)" : conf < 0.65 ? "indistinguishable (near a coin flip)" : conf < 0.8 ? "weak preference" : "clear preference",
    advisory: true,
  };
}
function pairReview(fileA, fileB, opts = {}) {
  const fa = features(fs.readFileSync(fileA)), fb = features(fs.readFileSync(fileB));
  const model = readJson(path.join(STORE, "model.json"), null);
  return pairDecision(model ? (model.model || model) : null, fa.vector, fb.vector, opts.seed ?? 7);
}

function main() {
  const say = o => console.log(JSON.stringify(o, null, 1));
  if (arg("audit")) return say(audit(path.resolve(arg("audit")), { kind: arg("kind") || null, screen: arg("screen") || null, typography: arg("typography") ? JSON.parse(fs.readFileSync(path.resolve(arg("typography")), "utf8")) : null, blocks: arg("blocks") ? JSON.parse(fs.readFileSync(path.resolve(arg("blocks")), "utf8")) : null }));
  if (arg("owner-feedback")) {
    // Import the owner's existing explicit observations as constraints. This deliberately creates no
    // pairs: a finding is not a comparison, and inventing one would fabricate owner approval.
    const { fromRubric, load } = require("./owner-feedback");
    const got = fromRubric(load(arg("owner-feedback") === true ? undefined : path.resolve(arg("owner-feedback"))));
    if (got.errors.length) { say({ errors: got.errors }); process.exitCode = 1; return; }
    const ev = readJson(EVIDENCE, { schema: 1, pairs: [] });
    ev.feedback = got.feedback;
    writeJson(EVIDENCE, ev);
    return say({ imported: got.feedback.length, screens: [...new Set(got.feedback.flatMap(f => f.screens))].sort(), pairs_created: 0, note: "owner findings are constraints; they are excluded from training by construction" });
  }
  if (arg("pair")) return say(pairReview(path.resolve(arg("a")), path.resolve(arg("b")), { seed: Number(arg("seed") || 7) }));
  if (flag("train")) {
    const ev = readJson(EVIDENCE, { schema: 1, pairs: [] });
    try { return say(trainFromEvidence(ev)); } catch (e) { say({ error: e.message, validation: e.validation || null }); process.exitCode = 1; return; }
  }
  if (flag("add")) {
    const ev = readJson(EVIDENCE, { schema: 1, pairs: [] });
    const a = path.resolve(arg("a")), b = path.resolve(arg("b")), ba = fs.readFileSync(a), bb = fs.readFileSync(b);
    ev.pairs.push({
      a: sha(ba), b: sha(bb), patha: path.relative(ROOT, a).split(path.sep).join("/"), pathb: path.relative(ROOT, b).split(path.sep).join("/"),
      winner: arg("winner"), source: arg("source") || "owner", at: new Date().toISOString().slice(0, 10),
      screen: arg("screen") || null, why: arg("why") || null, ...(arg("model") ? { model: arg("model") } : {}),
    });
    const check = validateEvidence(ev);
    if (!check.ok) { say(check); process.exitCode = 1; return; }
    writeJson(EVIDENCE, ev);
    return say({ recorded: check.pairs, verified: check.verified, excluded_ai: check.excluded, file: path.relative(ROOT, EVIDENCE) });
  }
  if (arg("import")) {
    // a whole session of owner verdicts from the comparison studio, in one file
    const { importVerdicts } = require("./studio");
    const doc = JSON.parse(fs.readFileSync(path.resolve(arg("import")), "utf8"));
    const got = importVerdicts(doc);
    if (got.errors.length) { say({ errors: got.errors, note: "nothing was recorded; fix the files and import again" }); process.exitCode = 1; return; }
    const ev = readJson(EVIDENCE, { schema: 1, pairs: [] });
    const known = new Set(ev.pairs.map(p => [p.a, p.b, p.winner].join("|")));
    let added = 0;
    for (const p of got.pairs) { const k = [p.a, p.b, p.winner].join("|"); if (known.has(k)) continue; known.add(k); ev.pairs.push(p); added++; }
    const check = validateEvidence(ev);
    if (!check.ok) { say(check); process.exitCode = 1; return; }
    writeJson(EVIDENCE, ev);
    return say({ imported: got.pairs.length, added, duplicates: got.pairs.length - added, voided: got.voided.length, pairs: check.pairs, verified: check.verified, excluded_ai: check.excluded, voided_detail: got.voided });
  }
  if (arg("index")) {
    const dir = path.resolve(arg("index")), kind = arg("kind") || "screen", label = arg("label") || path.basename(dir);
    const refs = readJson(path.join(STORE, "references.json"), { schema: 1, images: [] });
    const files = fs.statSync(dir).isDirectory() ? fs.readdirSync(dir).filter(f => /\.png$/i.test(f)).map(f => path.join(dir, f)) : [dir];
    let added = 0;
    for (const file of files) {
      const f = features(fs.readFileSync(file)), id = sha(fs.readFileSync(file));
      if (refs.images.some(r => r.id === id)) continue;
      refs.images.push({ id, kind, label, file: path.relative(ROOT, file).split(path.sep).join("/"), vector: f.vector, measured: f.measured });
      added++;
    }
    writeJson(path.join(STORE, "references.json"), refs);
    return say({ added, total: refs.images.length, store: path.relative(ROOT, path.join(STORE, "references.json")) });
  }
  if (arg("next")) {
    const refs = readJson(path.join(STORE, "references.json"), { images: [] }), model = readJson(path.join(STORE, "model.json"), null);
    const ev = readJson(EVIDENCE, { pairs: [] });
    const asked = new Set(ev.pairs.flatMap(p => [p.a + "|" + p.b, p.b + "|" + p.a]));
    const items = refs.images.map(r => ({ id: r.id, x: r.vector }));
    return say({ question: "The owner's comparisons carry the most information where the head is least sure.", proposed: P.nextQueries(model && (model.model || model), items, Number(arg("next")) || 3, asked) });
  }
  if (flag("selftest")) {
    // no browser and no files: can the head recover a known preference, and does it stay descriptive on noise?
    const truth = [1, 0.5, -0.25, 0, 0.75], vec = s => { const r = rng(s); return [0, 1, 2, 3, 4].map(() => r()); };
    const rows = Array.from({ length: 160 }, (_, i) => { const a = vec(i + 1), b = vec(i + 5001); return { a, b, y: truth.reduce((s, w, j) => s + w * (a[j] - b[j]), 0) > 0 ? 1 : 0 }; });
    const comps = rows.slice(0, 100).map(r => ({ d: r.a.map((v, i) => v - r.b[i]), y: r.y }));
    const model = P.train(comps, { epochs: 3000 }), held = rows.slice(100).map(r => ({ p: P.prob(model, r.a, r.b), y: r.y }));
    const acc = P.accuracy(held), chance = P.accuracy(held.map(r => ({ p: 0.5, y: r.y })));
    return say({ ok: acc.acc > 0.9 && acc.n === held.length, learned: acc, chance: chance.acc, verdict: P.verdictOf(model, held).verdict, note: "synthetic truth, no browser, no files" });
  }
  console.log("Republic Art Director\n  --audit=<png> [--kind=office]      descriptive review of one render\n  --pair --a=<png> --b=<png> [--seed=7] blinded comparison in both orders\n  --add --a --b --winner=a|b --source=owner|curated|ai [--why= --screen=]\n  --train                             learn from verified verdicts, report held-out accuracy and calibration\n  --index=<dir> [--kind=] [--label=]  add approved references for retrieval\n  --next=3                            the comparisons most worth asking the owner for\n  --import=<verdicts.json>            record a whole studio session at once\n\nStudio (no per-comparison commands):\n  node tools/qa/art-director/studio.js --from=<manifest|candidates report.json>\n  open qa-report/art-director/studio/index.html, answer with 1/2/3/0, Save, then --import the download\n");
}

module.exports = { validateEvidence, splitHoldout, trainFromEvidence, audit, pairReview, pairDecision, featureOf, cosine };
if (require.main === module) main();
