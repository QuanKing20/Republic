"use strict";
// REPRODUCTION EVIDENCE ONLY: these contracts describe the filter-based creator that PR #52 replaced with the portrait-first gallery. They run with QA_REPRO=1 against the pre-redesign branch (chatgpt/portrait-catalog-integration) to show that the QA system detects the original Neutral-wildcard defect. The current creator is covered by creator-portrait.spec.js.
// Model-based creator sequences (issue #53). fast-check generates random but reproducible sequences of REAL clicks on the character creator; after every command the page is
// checked against invariants stated from the requirement, not copied from the game. A failing sequence is shrunk to the shortest one that still fails and printed with the seed
// and path, so it can be replayed exactly (QA_SEED=<seed> QA_PATH=<path>) and added to corpus/creator-sequences.json.
//   QA_SEED   fixed seed (default 20260101: a pull request runs the same exploration every time; a scheduled run passes a new seed)
//   QA_RUNS   number of generated sequences (default 25), QA_LEN maximum commands per sequence (default 14)
const fc = require("fast-check"), fs = require("fs"), path = require("path");
const { test, expect, wire } = require("../lib/app"), { Creator } = require("../lib/creator-filter");
const NAME = { 0: "Feminine", 1: "Neutral", 2: "Masculine" }, CORPUS = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "corpus", "creator-filter-sequences.json"), "utf8")).sequences;

/** the invariants. `m` is the model (what the sequence has asked for so far); everything else is read from the page the player sees */
async function invariants(c, m, after) {
  const s = await c.state(), bad = [];
  if (s.a.g !== m.g) bad.push(`presentation is ${NAME[s.a.g]}, the sequence chose ${NAME[m.g]}`);
  if (s.previewFace && s.previewFace.g !== m.g) bad.push(`the preview shows a ${NAME[s.previewFace.g]} face (${s.previewFace.id}) under ${NAME[m.g]}`);
  if (s.step === 1) {
    for (const f of s.grid) if (f.g !== m.g) bad.push(`the grid offers ${f.id}, a ${NAME[f.g]} face, under ${NAME[m.g]}`);
    if (!s.grid.length && !/No painted face matches/.test(s.message)) bad.push("an empty grid with no explanation");
    const on = s.grid.filter(f => f.on); if (s.grid.length && on.length !== 1) bad.push(`${on.length} faces are highlighted`);
    if (s.previewFace && s.grid.length && on.length === 1 && on[0].id !== s.previewFace.id) bad.push(`the highlighted face ${on[0].id} is not the preview ${s.previewFace.id}`);
    if (!s.grid.length && s.previewFace) bad.push(`the grid is empty but a painted face ${s.previewFace.id} is previewed`);
  }
  if (m.picked && m.pickId && s.step >= 1 && s.previewFace && s.previewFace.g === m.g && s.previewFace.id !== m.pickId && !m.releasePick) bad.push(`the explicitly picked face ${m.pickId} was replaced by ${s.previewFace.id} without a change that releases it`);
  if (s.years.length && s.previewFace) for (const y of s.years.slice(-4)) if (y && y.id !== s.previewFace.id) bad.push(`'through the years' shows ${y.id}, the preview is ${s.previewFace.id}`);
  if (bad.length) throw new Error(`after "${after}": ` + bad.join("; "));
  return s;
}
/** one command of a sequence, applied to the model and to the real page */
async function apply(c, m, [op, a]) {
  const page = c.page;
  switch (op) {
    case "presentation": if (m.step !== 0) return false; await c.presentation(NAME[a]); m.g = a; m.picked = false; return true;
    case "next": if (m.step > 1) return false; await c.next(); m.step++; return true;
    case "back": if (m.step < 1) return false; await c.back(); m.step--; return true;
    case "skin": if (m.step !== 1) return false; await c.skin(a); m.releasePick = false; return true;
    case "hair": if (m.step !== 1) return false; await c.hair(a); return true;
    case "facial": if (m.step !== 1) return false; await c.chip("facial", a); return true;
    case "glasses": if (m.step !== 1) return false; await c.chip("glasses", a); return true;
    case "pick": { if (m.step !== 1) return false; const s = await c.state(); if (!s.grid.length) return false; const f = s.grid[a % s.grid.length]; await c.pick(f.id); m.picked = true; m.pickId = f.id; return true; }
    case "randomize": if (m.step !== 1) return false; await c.randomize(); m.picked = false; return true;
    case "reset": if (m.step !== 1) return false; await c.reset(); m.picked = false; return true;
    case "age": if (m.step !== 0) return false; await c.age(a); return true;
    case "begin": { const s = await c.state(); if (m.done) return false; await c.begin(); m.done = true; const r = await page.evaluate(() => ({ pid: G.me.app && G.me.app.pid, saved: JSON.parse(saveText()).G.me.app.pid, g: G.me.app.g, face: (/portraits\/([^/]+?)[a-e]\.webp/.exec((document.querySelector(".hdr img.pf, header img.pf, img.pf") || {}).src || "") || [])[1] }));
      if (r.g !== m.g) throw new Error(`after "begin": the career's presentation is ${NAME[r.g]}, the sequence chose ${NAME[m.g]}`);
      if (m.picked && r.pid !== m.pickId) throw new Error(`after "begin": the career's face is ${r.pid}, the explicitly picked face was ${m.pickId}`);
      if (r.pid !== r.saved) throw new Error(`after "begin": the save holds ${r.saved}, the career holds ${r.pid}`);
      if (s.previewFace && r.pid && s.previewFace.id !== r.pid) throw new Error(`after "begin": the creator previewed ${s.previewFace.id} but the career has ${r.pid}`);
      return true; }
  }
  throw new Error("unknown command " + op);
}
async function runSequence(browser, cmds) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "en-US", timezoneId: "UTC", colorScheme: "dark" }), page = await ctx.newPage(), app = await wire(page), done = [];
  try {
    const c = new Creator(page); await app.goto(); await c.open(); const m = { g: (await c.state()).a.g, step: 0, picked: false }; await invariants(c, m, "open the creator");
    for (const cmd of cmds) { if (m.done) break; const ran = await apply(c, m, cmd); if (ran) { done.push(cmd); if (!m.done) await invariants(c, m, JSON.stringify(cmd)); } }
    expect(app.errors, "uncaught page errors").toEqual([]); return done;
  } catch (e) { e.message += `\n  commands run: ${JSON.stringify(done)}`; throw e; } finally { await ctx.close(); }
}
const arb = fc.array(fc.oneof({ weight: 3, arbitrary: fc.tuple(fc.constant("presentation"), fc.constantFrom(0, 1, 2)) }, { weight: 5, arbitrary: fc.constant(["next"]) }, { weight: 4, arbitrary: fc.constant(["back"]) },
  { weight: 3, arbitrary: fc.tuple(fc.constant("skin"), fc.integer({ min: 0, max: 7 })) }, { weight: 2, arbitrary: fc.tuple(fc.constant("hair"), fc.integer({ min: 0, max: 9 })) },
  { weight: 2, arbitrary: fc.tuple(fc.constant("facial"), fc.integer({ min: 0, max: 5 })) }, { weight: 2, arbitrary: fc.tuple(fc.constant("glasses"), fc.integer({ min: 0, max: 3 })) },
  { weight: 5, arbitrary: fc.tuple(fc.constant("pick"), fc.integer({ min: 0, max: 11 })) }, { weight: 2, arbitrary: fc.constant(["randomize"]) }, { weight: 1, arbitrary: fc.constant(["reset"]) },
  { weight: 1, arbitrary: fc.tuple(fc.constant("age"), fc.integer({ min: 25, max: 70 })) }, { weight: 1, arbitrary: fc.constant(["begin"]) }), { minLength: 3, maxLength: +(process.env.QA_LEN || 14) });

test("[CR-100] creator-model: randomly generated click sequences never contradict the chosen presentation, the picked face or the saved career @semantic", async ({ browser }, info) => {
  test.setTimeout(10 * 60 * 1000); const seed = +(process.env.QA_SEED || 20260101), runs = +(process.env.QA_RUNS || 25), p = process.env.QA_PATH; let executed = 0;
  info.annotations.push({ type: "seed", description: String(seed) }, { type: "control", description: "creator:model-sequences:" + runs });
  const prop = fc.asyncProperty(arb, async cmds => { executed++; await runSequence(browser, cmds); });
  const r = await fc.check(prop, { seed, numRuns: runs, path: p || undefined, endOnFailure: false });
  info.annotations.push({ type: "sequences", description: `${executed} executed` });
  if (r.failed) throw new Error(`a generated sequence broke an invariant.\n  seed ${seed} path "${r.counterexamplePath}" after ${r.numRuns} runs, shrunk ${r.numShrinks} times\n  shortest failing sequence: ${JSON.stringify(r.counterexample[0])}\n  ${String(r.errorInstance && r.errorInstance.message).split("\n")[0]}\n  replay: QA_SEED=${seed} QA_PATH=${r.counterexamplePath} node tools/qa/qa.js contracts --grep CR-100`);
});
for (const sq of CORPUS) {
  test(`[CR-1${sq.id.replace("SEQ-", "")}] creator-model: corpus ${sq.id} (${sq.found}) @semantic`, async ({ browser }, info) => {
    info.annotations.push({ type: "control", description: "creator:corpus:" + sq.id }); const done = await runSequence(browser, sq.commands);
    expect(done.length, "commands that actually ran (a corpus path that no longer applies must be rewritten, not ignored)").toBe(sq.commands.length);
  });
}
