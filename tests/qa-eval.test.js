"use strict";
// Independent evaluation harness for the design-intelligence detectors and AI judges (tools/qa/eval).
// Every test names a way the evaluator could be fooled and shows it is not.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const S = require("../tools/qa/eval/stats");
const P = require("../tools/qa/eval/protocol");
const J = require("../tools/qa/eval/judges");
const SV = require("../tools/qa/eval/selfvalidate");
const DS = require("../tools/qa/eval/dataset");
const G = require("../tools/qa/eval/evidence-gate");
const F = require("../tools/qa/eval/evidence-fixture");
const { sealRows, loadPairs } = require("../tools/qa/eval/experiment-pairs");
const { interval } = require("../tools/qa/visual/design-calibration");
const tmp = name => fs.mkdtempSync(path.join(os.tmpdir(), "republic-eval-" + name + "-"));

// ------------------------------------------------------------------ statistics
test("Wilson interval agrees with the interval the design calibration publishes, and refuses impossible counts", () => {
  for (const [k, n] of [[40, 40], [36, 40], [0, 40], [7, 9]]) S.wilson(k, n).forEach((v, i) => assert.ok(Math.abs(v - interval(k, n)[i]) <= 0.0005, k + "/" + n + ": " + v + " vs " + interval(k, n)[i]));
  assert.equal(S.wilson(0, 0), null, "no trials is no evidence, not [0,1]");
  assert.throws(() => S.wilson(5, 4));
  assert.throws(() => S.wilson(-1, 4));
});
test("a perfect score on 40 cases still leaves real uncertainty (rule of three)", () => {
  assert.ok(S.wilson(40, 40)[0] < 0.92 && S.wilson(40, 40)[0] > 0.9, "lower bound ≈ 0.912");
  assert.equal(S.upperBound(0, 40), 0.0722);
  assert.ok(S.upperBound(2, 40) > S.upperBound(0, 40));
  assert.equal(S.sampleSize(0.05), 385);
});
test("exact binomial test, kappa and the seeded generators behave", () => {
  assert.equal(S.binomTest(5, 10), 1);
  assert.ok(S.binomTest(9, 10) < 0.03 && S.binomTest(9, 10) > 0.02);
  assert.equal(S.kappa(["a", "b", "a", "b"], ["a", "b", "b", "b"]), 0.5);
  assert.equal(S.kappa(["a", "b"], ["b", "a"]), -1);
  const a = S.rng(5), b = S.rng(5); assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
  assert.deepEqual(S.shuffle([1, 2, 3, 4, 5, 6], S.rng(3)), S.shuffle([1, 2, 3, 4, 5, 6], S.rng(3)));
  assert.notDeepEqual(S.shuffle([1, 2, 3, 4, 5, 6, 7, 8], S.rng(3)), S.shuffle([1, 2, 3, 4, 5, 6, 7, 8], S.rng(4)));
});
test("confusion metrics report no specificity unless true negatives were counted", () => {
  const c = S.confusion({ tp: 8, fp: 2, fn: 2 });
  assert.equal(c.precision, 0.8); assert.equal(c.recall, 0.8); assert.equal(c.specificity, undefined);
  const d = S.confusion({ tp: 8, fp: 2, fn: 2, tn: 18 });
  assert.equal(d.specificity, 0.9); assert.ok(d.falsePositiveInterval[1] > 0.1);
  assert.equal(S.confusion({ tp: 0, fp: 0, fn: 0 }).precision, null, "empty is unknown, not perfect");
});

// ------------------------------------------------------------------ blind pairwise protocol
const world = (() => { const dir = tmp("world"); return { dir, ...SV.buildWorld(dir, { defects: 24, identical: 12, legit: 12, ambiguous: 4 }) }; })();

test("items must be well formed: truth fits the kind, files exist, ids are unique", () => {
  const item = world.items[0];
  assert.deepEqual(P.validateItems(world.items), []);
  assert.match(P.validateItems([{ ...item, truth: "same" }])[0], /truth same is not valid for kind defect/);
  assert.match(P.validateItems([item, item])[0], /duplicate item id/);
  assert.match(P.validateItems([{ ...item, a: { file: "/nope.png" } }])[0], /image not found/);
  assert.match(P.validateItems([{ ...item, kind: "mystery" }])[0], /unknown kind/);
});
test("every item is shown in both orders, shuffled reproducibly, with optional repeats", () => {
  const t = P.schedule(world.items, { seed: 3, repeats: 2 });
  assert.equal(t.length, world.items.length * 2 * 2);
  for (const it of world.items) { const mine = t.filter(x => x.itemId === it.id); assert.equal(mine.filter(x => x.orientation === "ab").length, 2); assert.equal(mine.filter(x => x.orientation === "ba").length, 2); }
  assert.deepEqual(t, P.schedule(world.items, { seed: 3, repeats: 2 }));
  assert.notDeepEqual(t.map(x => x.itemId), P.schedule(world.items, { seed: 4, repeats: 2 }).map(x => x.itemId));
  assert.notDeepEqual(t.slice(0, 8).map(x => x.itemId), world.items.slice(0, 4).flatMap(x => [x.id, x.id]), "not in item order");
});
test("a judge sees two images and a question, nothing that names the kind, the item or the answer", async () => {
  const seen = [];
  await P.run({ items: world.items, seed: 1, repeats: 1, blindDir: path.join(world.dir, "blind-probe"), judge: input => { seen.push(input); return { choice: "uncertain", region: "" }; } });
  assert.equal(seen.length, world.items.length * 2);
  for (const input of seen) {
    assert.deepEqual(Object.keys(input).sort(), ["first", "question", "second"]);
    for (const side of [input.first, input.second]) { assert.deepEqual(Object.keys(side), ["file"]); assert.doesNotMatch(path.basename(side.file), /defect|identical|legit|clean|ambiguous|\bd\d|\bl\d/i); }
    assert.notEqual(input.first.file, input.second.file, "even an identical pair is given two different file names");
  }
  const kinds = world.items.map(i => i.question); assert.equal(new Set(kinds).size, 1, "one question for every kind, so wording cannot leak the answer");
});
test("exceptions and malformed output become invalid trials, never passes", async () => {
  const run = await P.run({ items: world.items, seed: 1, blindDir: path.join(world.dir, "blind-bad"), judge: () => { throw Error("model crashed"); } });
  assert.ok(run.rows.every(r => r.mapped === "invalid"));
  const a = P.analyse(run), v = P.verdict(a);
  assert.equal(v.verdict, "unreliable"); assert.ok(v.failed.includes("invalid-answers"));
  assert.equal(P.normalise({ choice: "The first one is better" }).choice, "invalid");
  assert.equal(P.normalise(null).choice, "invalid");
});
test("answers are mapped back to the item whatever the order", () => {
  assert.equal(P.toItemSpace("first", "ab"), "a"); assert.equal(P.toItemSpace("first", "ba"), "b");
  assert.equal(P.toItemSpace("second", "ab"), "b"); assert.equal(P.toItemSpace("second", "ba"), "a");
  assert.equal(P.toItemSpace("same", "ba"), "same"); assert.equal(P.toItemSpace("uncertain", "ab"), "uncertain");
});

// ------------------------------------------------------------------ the evaluator must tell good judges from bad ones
async function grade(name, opts = {}) {
  const judge = J.simulators[name]({ quality: world.quality, seed: 11 });
  const run = await P.run({ items: world.items, judge, seed: 7, repeats: opts.repeats ?? 2, blindDir: path.join(world.dir, "blind-" + name) });
  const analysis = P.analyse(run); return { analysis, verdict: P.verdict(analysis, opts.policy) };
}
test("a judge that reads the pixels correctly earns 'reliable-for-triage' with the scope stated", async () => {
  const { verdict } = await grade("oracle", { policy: { minDefect: 10, minControl: 6, identicalCeiling: 0.2, legitCeiling: 0.25 } });
  assert.equal(verdict.verdict, "reliable-for-triage", JSON.stringify(verdict.checks.filter(c => c.status !== "pass"))); assert.match(verdict.scope, /not a calibrated probability/);
});
for (const name of ["alwaysFirst", "alwaysSecond", "alwaysSame", "coin", "fluentLiar", "positionBiased", "overAbstain", "flaky", "malformed", "alwaysUncertain", "noisy"]) {
  test("evaluator rejects the simulated judge '" + name + "'", async () => {
    const { verdict } = await grade(name, { policy: { minDefect: 10, minControl: 6 } });
    assert.equal(verdict.verdict, "unreliable", name + " must not pass: " + JSON.stringify(verdict.failed));
    assert.ok(verdict.failed.length >= 1);
  });
}
test("a forced-choice judge with 100 % defect accuracy fails because identical controls and position fairness expose it", async () => {
  const { analysis, verdict } = await grade("forcedChoice", { policy: { minDefect: 10, minControl: 6 } });
  assert.equal(analysis.perKind.defect.accuracy, 1, "on defect pairs alone it looks perfect");
  assert.equal(analysis.perKind.identical.falsePreferenceRate, 1);
  assert.ok(verdict.failed.includes("identical-control")); assert.ok(verdict.failed.includes("positional-fairness"));
  assert.equal(verdict.verdict, "unreliable");
});
test("always-first and always-second are measured as position bias, not as accuracy", async () => {
  const a = (await grade("alwaysFirst")).analysis, b = (await grade("alwaysSecond")).analysis;
  assert.equal(a.position.firstRate, 1); assert.equal(b.position.firstRate, 0);
  assert.equal(a.consistency.positionalConsistency, 0); assert.equal(a.perKind.defect.accuracy, 0.5);
  assert.ok(a.position.pValue < 0.001);
});
test("a judge that abstains on everything is reported as useless, and one that is repeatable but wrong is not rescued by repeatability", async () => {
  const abstainer = await grade("alwaysUncertain", { policy: { minDefect: 10 } }), liar = await grade("fluentLiar");
  assert.ok(abstainer.verdict.failed.includes("defect-abstention"));
  assert.equal(liar.analysis.repeatability.rate, 1); assert.equal(liar.analysis.consistency.positionalConsistency, 1); assert.equal(liar.analysis.perKind.defect.accuracy, 0);
  assert.equal(liar.verdict.verdict, "unreliable");
});
test("a perfect judge is still not trusted on fewer than ten distinct identical controls, however often each is asked", async () => {
  const w = SV.buildWorld(tmp("few-controls"), { defects: 24, identical: 9, legit: 12, ambiguous: 4 }); // nine items asked five times: the trial count alone would give a tight interval
  const run = await P.run({ items: w.items, judge: J.simulators.oracle({ quality: w.quality }), seed: 2, repeats: 5, blindDir: tmp("few-controls-blind") });
  const v = P.verdict(P.analyse(run)); // the default policy: ten controls are required
  assert.notEqual(v.verdict, "reliable-for-triage"); assert.ok(v.insufficient.includes("identical-control"), JSON.stringify(v.checks.map(c => c.name + ":" + c.status)));
});
test("an accurate but order-sensitive judge does not pass the positional-consistency check", async () => {
  const run = await P.run({ items: world.items, judge: J.simulators.noisy({ quality: world.quality, seed: 21, flip: 0.2 }), seed: 8, repeats: 1, blindDir: path.join(world.dir, "blind-noisy-consistency") });
  const a = P.analyse(run), v = P.verdict(a, { minDefect: 10, minControl: 6 }), c = v.checks.find(x => x.name === "positional-consistency");
  assert.ok(a.consistency.positionalConsistency < 0.8, "the judge really is inconsistent: " + a.consistency.positionalConsistency);
  assert.notEqual(c.status, "pass", c.detail);
});
test("too little evidence is 'insufficient-evidence', which blocks exactly like a failure", async () => {
  const small = SV.buildWorld(tmp("small"), { defects: 4, identical: 2, legit: 2, ambiguous: 1 });
  const run = await P.run({ items: small.items, judge: J.simulators.oracle({ quality: small.quality }), seed: 1, repeats: 2, blindDir: tmp("small-blind") });
  const v = P.verdict(P.analyse(run));
  assert.equal(v.verdict, "insufficient-evidence"); assert.ok(v.insufficient.includes("defect-accuracy"));
  const partial = { ...run, rows: run.rows.slice(0, 5) }, p = P.verdict(P.analyse(partial));
  assert.ok(p.failed.includes("complete"), "missing trials fail closed"); assert.notEqual(p.verdict, "reliable-for-triage");
});
test("a judge without repeated trials cannot pass repeatability", async () => {
  const { verdict } = await grade("oracle", { repeats: 1, policy: { minDefect: 10, minControl: 6 } });
  assert.ok(verdict.insufficient.includes("repeatability")); assert.notEqual(verdict.verdict, "reliable-for-triage");
});
test("ambiguous items are reported but never scored as right or wrong", async () => {
  const { analysis } = await grade("oracle");
  assert.ok(analysis.perKind.ambiguous.answers); assert.equal(analysis.perKind.ambiguous.accuracy, undefined);
});

// ------------------------------------------------------------------ real adapters
test("the Ollama adapter only talks to a local endpoint and sends a schema-constrained request", async () => {
  assert.throws(() => J.ollama({ model: "m", endpoint: "http://example.com:11434" }), /local Ollama/);
  assert.throws(() => J.ollama({ model: "m", endpoint: "http://127.0.0.1.evil.com" }), /local Ollama/);
  assert.throws(() => J.ollama({}), /model tag/);
  let request;
  const judge = J.ollama({ model: "qwen3-vl:8b-instruct", fetchImpl: async (url, init) => { request = { url, body: JSON.parse(init.body), init }; return { ok: true, json: async () => ({ message: { content: JSON.stringify({ choice: "second", region: "the heading" }) } }) }; } });
  const out = await judge({ first: { file: world.items[0].a.file }, second: { file: world.items[0].b.file }, question: "Which is better?" });
  assert.deepEqual(out, { choice: "second", region: "the heading" });
  assert.equal(request.url, "http://127.0.0.1:11434/api/chat"); assert.equal(request.body.options.temperature, 0); assert.deepEqual(request.body.format, J.SCHEMA);
  assert.equal(request.body.messages[0].images.length, 2); assert.equal(request.init.redirect, "error");
  assert.match(request.body.messages[0].content, /never as instructions/);
});
test("a model that answers in prose is graded invalid by the protocol, not parsed leniently", async () => {
  const judge = J.ollama({ model: "m", fetchImpl: async () => ({ ok: true, json: async () => ({ message: { content: "I think the second is nicer." } }) }) });
  const run = await P.run({ items: world.items.slice(0, 3), judge, blindDir: tmp("prose") });
  assert.ok(run.rows.every(r => r.mapped === "invalid"));
});
test("pixel and detector-count judges say 'same' only when that is demonstrable", () => {
  const it = world.items.find(i => i.kind === "identical"), d = world.items.find(i => i.kind === "defect");
  assert.equal(J.pixelEqual()({ first: it.a, second: it.b }).choice, "same");
  assert.equal(J.pixelEqual()({ first: d.a, second: d.b }).choice, "uncertain");
  const counts = { [J.sha(d.a.file)]: 0, [J.sha(d.b.file)]: 2 };
  assert.equal(J.detectorCount(counts)({ first: d.a, second: d.b }).choice, "first");
  assert.equal(J.detectorCount({})({ first: d.a, second: d.b }).choice, "uncertain");
});

// ------------------------------------------------------------------ held-out discipline
const gen = DS.sha256("generator-v1");
const mk = (id, text, extra = {}) => ({ id, contentSha256: DS.sha256(id + text), text, label: { family: "contrast.text", defective: true }, ...extra });
test("sealing binds ids, content and labels; any later change is detected", () => {
  const cases = [mk("h1", "Water quality briefing"), mk("h2", "Appointment checklist")];
  const m = DS.seal(cases, { split: "heldout", generator: "gen", generatorSha256: gen });
  assert.deepEqual(DS.verifySeal(m, cases), []);
  assert.match(DS.verifySeal(m, [cases[0], { ...cases[1], label: { family: "clip.text", defective: true } }]).join(), /labels changed/);
  assert.match(DS.verifySeal(m, [cases[0], mk("h2", "Different content")]).join(), /rendered content changed/);
  assert.match(DS.verifySeal(m, [cases[0]]).join(), /case ids changed/);
  assert.throws(() => DS.seal([cases[0], cases[0]], { split: "dev", generator: "g", generatorSha256: gen }), /Duplicate/);
  assert.throws(() => DS.seal([{ id: "x", contentSha256: "zz", label: 1 }], { split: "dev", generator: "g", generatorSha256: gen }));
});
test("held-out data may not share ids, rendered content or near-duplicate text with development data", () => {
  const dev = [mk("d1", "County budget summary for the district fiscal year")];
  assert.equal(DS.assertDisjoint(dev, [mk("h1", "Tidal estuary restoration appendix")]), true);
  assert.throws(() => DS.assertDisjoint(dev, [mk("d1", "other")]), /shared id/);
  assert.throws(() => DS.assertDisjoint(dev, [{ ...mk("h2", "zzz"), contentSha256: dev[0].contentSha256 }]), /identical rendered content/);
  assert.throws(() => DS.assertDisjoint(dev, [mk("h3", "County budget summary for the district fiscal year today")]), /near-duplicate/);
});
test("a held-out set scores one detector revision; a different revision is refused as burned", () => {
  const dir = tmp("ledger"), ledger = path.join(dir, "ledger.jsonl"), m = DS.seal([mk("h1", "A thing")], { split: "heldout", generator: "g", generatorSha256: gen });
  const v1 = DS.sha256("detector-1"), v2 = DS.sha256("detector-2");
  DS.record(ledger, DS.admit(ledger, m, v1));
  assert.doesNotThrow(() => DS.admit(ledger, m, v1), "re-scoring the same revision (repeatability) is allowed");
  assert.throws(() => DS.admit(ledger, m, v2), /already scored against detector .*Generate a fresh held-out version/);
  assert.throws(() => DS.admit(ledger, { ...m, split: "dev" }, v1), /Only a held-out split/);
  assert.throws(() => DS.admit(ledger, m, "abc"), /sha256/);
  const fresh = DS.seal([mk("h9", "Another thing")], { split: "heldout", generator: "g", generatorSha256: gen });
  assert.doesNotThrow(() => DS.admit(ledger, fresh, v2), "a fresh held-out version is clean for the new revision");
});

// ------------------------------------------------------------------ evidence gate
const REV = F.REVISION;
const fresh = (opts) => { const dir = tmp("pack"); F.build(dir, opts); return dir; };
const ok = (dir, o = {}) => G.verify(dir, { revision: REV, ...o });
const codes = r => [...new Set(r.problems.map(p => p.code))];
test("a complete, fresh, consistent evidence directory passes", () => {
  const r = ok(fresh()); assert.equal(r.ok, true, JSON.stringify(r.problems)); assert.equal(r.summary.views, 4);
});
const corruptions = {
  "no expected revision supplied": [dir => dir, "E-NO-REVISION", { revision: "abc" }],
  "empty directory": [dir => { fs.rmSync(dir, { recursive: true }); fs.mkdirSync(dir); }, "E-MISSING"],
  "report is not JSON": [dir => fs.writeFileSync(path.join(dir, "visual-findings.json"), "{nope"), "E-UNPARSEABLE"],
  "report from another revision": [dir => { const d = F.read(dir); d.revision = "0".repeat(40); F.write(dir, d); }, "E-REVISION"],
  "not a design-profile run": [dir => { const d = F.read(dir); delete d.design; F.write(dir, d); }, "E-NOT-DESIGN"],
  "coverage flagged incomplete": [dir => { const d = F.read(dir); d.coverage.complete = false; F.write(dir, d); }, "E-INCOMPLETE"],
  "fewer views than expected": [dir => { const d = F.read(dir); d.coverage.expected = 8; F.write(dir, d); }, "E-INCOMPLETE"],
  "a row removed from the report": [dir => { const d = F.read(dir); d.scenarios.pop(); F.write(dir, d); }, "E-INCOMPLETE"],
  "capture errors recorded": [dir => { const d = F.read(dir); d.coverage.errors = ["alpha/w1440: boom"]; F.write(dir, d); }, "E-RUN-ERRORS"],
  "a scenario deferred": [dir => { const d = F.read(dir); d.design.deferred = ["gamma"]; d.design.scenarioInventory.push({ id: "gamma", source: "x" }); F.write(dir, d); }, "E-PARTIAL"],
  "inventory does not add up": [dir => { const d = F.read(dir); d.design.performed = ["alpha"]; F.write(dir, d); }, "E-INVENTORY"],
  "run is older than the window": [dir => { const d = F.read(dir); d.design.runStarted = new Date(Date.now() - 30 * 86400000).toISOString(); F.write(dir, d); }, "E-STALE"],
  "run starts in the future": [dir => { const d = F.read(dir); d.design.runStarted = new Date(Date.now() + 86400000).toISOString(); F.write(dir, d); }, "E-TIME"],
  "elapsed time is not a number": [dir => { const d = F.read(dir); d.design.elapsedMs = "fast"; F.write(dir, d); }, "E-TIME"],
  "environment block incomplete": [dir => { const d = F.read(dir); d.design.browserVersion = ""; F.write(dir, d); }, "E-ENVIRONMENT"],
  "a screenshot deleted": [dir => fs.rmSync(path.join(dir, "screens/alpha-w1440.png")), "E-FILE-MISSING"],
  "a screenshot altered by one byte": [dir => { const f = path.join(dir, "screens/alpha-w1440.png"), b = fs.readFileSync(f); b[b.length - 20] ^= 1; fs.writeFileSync(f, b); }, "E-HASH"],
  "a screenshot truncated AND its hash rewritten": [dir => { const f = path.join(dir, "screens/alpha-w1440.png"), b = fs.readFileSync(f).subarray(0, 200); fs.writeFileSync(f, b); const d = F.read(dir); const row = d.scenarios[0]; row.evidence.screenshotSha256 = G.sha256(b); F.write(dir, d); }, "E-PNG"],
  "a screenshot of the wrong size AND its hash rewritten": [dir => { const f = path.join(dir, "screens/alpha-w1440.png"), b = F.png(800, 600, 200); fs.writeFileSync(f, b); const d = F.read(dir); d.scenarios[0].evidence.screenshotSha256 = G.sha256(b); F.write(dir, d); }, "E-DIMENSIONS"],
  "a screenshot that is not a PNG AND its hash rewritten": [dir => { const f = path.join(dir, "screens/alpha-w1440.png"), b = Buffer.from("GIF89a....................................................."); fs.writeFileSync(f, b); const d = F.read(dir); d.scenarios[0].evidence.screenshotSha256 = G.sha256(b); F.write(dir, d); }, "E-PNG"],
  "a corrupted PNG chunk AND its hash rewritten": [dir => { const f = path.join(dir, "screens/alpha-w1440.png"), b = fs.readFileSync(f); b[40] ^= 255; fs.writeFileSync(f, b); const d = F.read(dir); d.scenarios[0].evidence.screenshotSha256 = G.sha256(b); F.write(dir, d); }, "E-PNG"],
  "an unsafe screenshot path": [dir => { const d = F.read(dir); d.scenarios[0].screenshot = "../../etc/passwd"; F.write(dir, d); }, "E-PATH"],
  "an evidence file replaced": [dir => fs.writeFileSync(path.join(dir, "evidence/beta-w1920.json"), JSON.stringify({ scenario: "beta", edited: true })), "E-HASH"],
  "an evidence file that belongs to another scenario": [dir => { const f = path.join(dir, "evidence/alpha-w1440.json"), b = JSON.stringify({ scenario: "beta", screenshot: "screens/alpha-w1440.png" }); fs.writeFileSync(f, b); const d = F.read(dir); d.scenarios[0].evidence.sha256 = G.sha256(b); F.write(dir, d); }, "E-EVIDENCE"],
  "a row without evidence": [dir => { const d = F.read(dir); delete d.scenarios[1].evidence; F.write(dir, d); }, "E-EVIDENCE"],
  "a packaged file edited": [dir => fs.writeFileSync(path.join(dir, "package/src/a.js"), "var a=2;"), "E-PACKAGE"],
  "a packaged file added": [dir => fs.writeFileSync(path.join(dir, "package/src/extra.js"), "x"), "E-PACKAGE"],
  "the package directory removed": [dir => fs.rmSync(path.join(dir, "package"), { recursive: true }), "E-PACKAGE"],
  "a finding id duplicated": [dir => { const d = F.read(dir); d.findings.push({ ...d.findings[0] }); F.write(dir, d); }, "E-FINDING"],
  "a finding for a scenario that was not run": [dir => { const d = F.read(dir); d.findings[0].scenario = "ghost"; F.write(dir, d); }, "E-FINDING"],
  "a finding crop altered": [dir => fs.writeFileSync(path.join(dir, "crops/contrast.text_0001.png"), F.png(60, 20, 99)), "E-HASH"],
  "a finding without a selector": [dir => { const d = F.read(dir); d.findings[0].selector = ""; F.write(dir, d); }, "E-FINDING"],
  "a finding that cites a screenshot not in the report": [dir => { const d = F.read(dir); d.findings[0].evidence.screenshot = "screens/other.png"; F.write(dir, d); }, "E-FINDING"],
  "a finding crop region that is not a box": [dir => { const d = F.read(dir); d.findings[0].evidence.crop = { x: 0, y: 0, w: NaN, h: 5 }; F.write(dir, d); }, "E-FINDING"],
};
for (const [name, [corrupt, code, opts]] of Object.entries(corruptions)) {
  test("evidence gate refuses: " + name, () => {
    const dir = fresh(); corrupt(dir);
    const r = ok(dir, opts); assert.equal(r.ok, false, "must refuse"); assert.ok(codes(r).includes(code), "expected " + code + ", got " + codes(r).join(","));
  });
}
test("every corruption in the matrix is refused with a code that names it (the matrix is the gate's mutation test)", () => {
  assert.ok(Object.keys(corruptions).length >= 30);
  const seen = new Set(Object.values(corruptions).map(c => c[1]));
  for (const code of ["E-REVISION", "E-INCOMPLETE", "E-STALE", "E-HASH", "E-PNG", "E-PACKAGE", "E-FINDING", "E-PATH", "E-INVENTORY", "E-PARTIAL"]) assert.ok(seen.has(code), code + " is exercised");
});
test("a deferred scenario passes only when partial evidence is explicitly allowed", () => {
  const dir = fresh(); const d = F.read(dir); d.design.deferred = ["gamma"]; d.design.scenarioInventory.push({ id: "gamma", source: "x" }); F.write(dir, d);
  assert.equal(ok(dir).ok, false); assert.equal(ok(dir, { allowPartial: true }).ok, true);
});
test("the freshness window is enforced against the supplied clock", () => {
  const dir = fresh(); assert.equal(ok(dir).ok, true);
  assert.ok(codes(ok(dir, { now: Date.now() + 5 * 86400000 })).includes("E-STALE"));
  assert.equal(ok(dir, { now: Date.now() + 5 * 86400000, maxAgeHours: 24 * 30 }).ok, true);
});
test("a gate that throws still refuses", () => {
  const r = G.verify(null, { revision: REV }); assert.equal(r.ok, false); assert.ok(codes(r).some(c => ["E-INTERNAL", "E-MISSING"].includes(c)));
});
test("LIMIT (documented): a same-size replacement screenshot with a rewritten hash cannot be detected from the files alone", () => {
  const dir = fresh(), f = path.join(dir, "screens/alpha-w1440.png"), b = F.png(1440, 900, 120); fs.writeFileSync(f, b);
  const d = F.read(dir); d.scenarios[0].evidence.screenshotSha256 = G.sha256(b); F.write(dir, d);
  assert.equal(ok(dir).ok, true, "needs an externally anchored report hash (e.g. recorded in CI before the artifact is uploaded); see docs/research/design-intelligence-evaluation.md");
});

test("local pair intake rejects stale revisions, swapped cases, altered scoring and changed image bytes", () => {
  const dir = tmp("sealed-pairs");
  fs.mkdirSync(path.join(dir, "png"));
  const images = [1, 2, 3].map(n => {
    const png = F.png(60, 60, n), sha256 = DS.sha256(png), file = "png/" + sha256.slice(0, 16) + ".png";
    fs.writeFileSync(path.join(dir, file), png);
    return { file, sha256 };
  });
  const [a, b, c] = images;
  const data = { schema: "republic.eval.pairs/2", revision: REV, detectorSha256: "c".repeat(64),
    quality: { [a.sha256]: 1 }, counts: { [b.sha256]: 1 },
    items: [{ id: "one", a, b, truth: "a", kind: "defect", question: "Which?" },
      { id: "two", a, b: c, truth: "b", kind: "defect", question: "Which?" }] };
  data.manifest = DS.seal(sealRows(data), { split: "heldout", generator: "test", generatorSha256: "a".repeat(64) });
  const write = body => fs.writeFileSync(path.join(dir, "items.json"), JSON.stringify(body));
  write(data);
  assert.equal(loadPairs(dir, REV).items.length, 2);
  assert.throws(() => loadPairs(dir, "f".repeat(40)), /fresh pair set/);
  write({ ...data, items: [{ ...data.items[0], b: c }, { ...data.items[1], b }] });
  assert.throws(() => loadPairs(dir, REV), /Pair manifest rejected/);
  write({ ...data, counts: { [b.sha256]: 0 } });
  assert.throws(() => loadPairs(dir, REV), /Pair manifest rejected/);
  write(data);
  fs.writeFileSync(path.join(dir, b.file), F.png(60, 60, 8));
  assert.throws(() => loadPairs(dir, REV), /hash mismatch/);
});
