"use strict";
// Model-based sequences for the portrait-first creator (issue #53). fast-check generates random but reproducible sequences of REAL clicks and keystrokes; after every command the
// page is compared with an independent model of the requirement in PR #52 (the portrait gate, the name gate, pages of 12, one highlighted portrait, the same person at every age).
// A failing sequence is shrunk to the shortest one that still fails and printed with seed and path (QA_SEED=<seed> QA_PATH=<path>) so it can be replayed and added to the corpus.
//   QA_SEED fixed seed (default 20260101: a pull request explores the same sequences every time; a scheduled run passes a new one) · QA_RUNS sequences (default 20) · QA_LEN max commands (default 12)
const fc = require("fast-check"), fs = require("fs"), path = require("path");
const { test, expect, wire } = require("./lib/app"), { Creator } = require("./lib/creator");
const CORPUS = JSON.parse(fs.readFileSync(path.join(__dirname, "corpus", "creator-sequences.json"), "utf8")).sequences, PAGE = 12;
const bandFor = (age, e) => { const n = e.n || 3, w = n === 5 ? (age < 35 ? 0 : age < 50 ? 1 : age < 65 ? 2 : age < 79 ? 3 : 4) : (age < 44 ? 0 : age < 62 ? 1 : 2); return "abcde"[e.b.reduce((best, b) => Math.abs(b - w) < Math.abs(best - w) ? b : best, e.b[0])]; };
const NAMES = ["", "   ", "Ada Lovelace", "<b>x</b> Q", "A".repeat(45), "Zoë O'Brien"];

/** the model: only what the requirement says, never how the game computes it */
const fresh = cat => ({ cat, step: 0, page: 0, sel: null, name: "", age: null, done: false });
const pages = m => Math.ceil(m.cat.length / PAGE);
const gateOk = m => m.step === 0 ? !!m.sel : !!m.sel && !!m.name.trim();   // may Continue be pressed from this step?
const reach = (m, n) => !m.sel && n > 0 ? 0 : (!m.name.trim() && n > 1 ? 1 : n);              // where the stepper takes you

async function invariants(c, m, after) {
  const s = await c.state(), bad = [], cat = m.cat;
  if (s.step !== m.step) bad.push(`on step ${s.step + 1}, expected ${m.step + 1}`);
  if (m.age == null) m.age = s.age; else if (s.age !== m.age) bad.push(`age is ${s.age}, expected ${m.age}`);
  if (s.name !== m.name && s.nameInput !== m.name) bad.push(`name is "${s.name}", expected "${m.name}"`);
  if ((s.selected || null) !== m.sel) bad.push(`the game holds portrait ${s.selected}, the sequence chose ${m.sel}`);
  const wantDisabled = !gateOk(m); if (s.continueDisabled !== wantDisabled) bad.push(`Continue ${s.continueDisabled ? "disabled" : "enabled"}, expected ${wantDisabled ? "disabled" : "enabled"}`);
  if (m.step === 0) {
    const want = cat.slice(m.page * PAGE, (m.page + 1) * PAGE).map(e => e.i); if (JSON.stringify(s.thumbs.map(t => t.id)) !== JSON.stringify(want)) bad.push(`page ${m.page + 1} shows [${s.thumbs.map(t => t.id)}]`);
    if (s.pagesLabel !== `${m.page + 1} / ${pages(m)} · ${cat.length} portraits`) bad.push(`page label "${s.pagesLabel}"`);
    const on = s.thumbs.filter(t => t.on).map(t => t.id), wantOn = m.sel && want.includes(m.sel) ? [m.sel] : []; if (JSON.stringify(on) !== JSON.stringify(wantOn)) bad.push(`highlighted [${on}], expected [${wantOn}]`);
    if (m.sel) { if (!s.preview.face || s.preview.face.id !== m.sel) bad.push(`preview shows ${s.preview.face && s.preview.face.id}, expected ${m.sel}`); } else if (!s.preview.empty) bad.push("preview shows a face although none was chosen");
  }
  if (m.step === 1 && m.sel) { const e = cat.find(x => x.i === m.sel); if (!s.identityPreview.face || s.identityPreview.face.id !== m.sel || s.identityPreview.face.band !== bandFor(m.age, e)) bad.push(`identity portrait ${JSON.stringify(s.identityPreview.face)}, expected ${m.sel}${bandFor(m.age, e)}`); if (s.ageLabel !== String(m.age)) bad.push(`age label ${s.ageLabel}`); }
  if (m.step >= 1 && m.sel) for (const y of s.years) if (y && y.id !== m.sel) bad.push(`'through the years' shows ${y.id}`);
  if (s.overflowX > 1) bad.push(`page is ${s.overflowX}px too wide`);
  if (bad.length) throw new Error(`after ${after}: ` + bad.join("; "));
}
async function apply(c, m, [op, a]) {
  const page = c.page;
  switch (op) {
    case "page": if (m.step !== 0) return false; { const to = Math.max(0, Math.min(pages(m) - 1, m.page + a)); if (to === m.page) return false; await (a > 0 ? c.nextPage() : c.prevPage()); m.page = to; return true; }
    case "pick": { if (m.step !== 0) return false; const id = await c.pickOnPage(a % (await c.state()).thumbs.length); m.sel = id; return true; }
    case "continue": { if (!gateOk(m) || m.step >= 5) return false; await c.continue(); m.step++; return true; }
    case "back": { if (m.step < 1) return false; await c.back(); m.step--; return true; }
    case "rail": { await c.rail(a); m.step = reach(m, a); return true; }
    case "name": { if (m.step !== 1) return false; await c.name(a); m.name = (await c.state()).nameInput; return true; }
    case "suggest": { if (m.step !== 1) return false; await c.suggest(); m.name = (await c.state()).nameInput; if (!m.name.trim()) throw new Error("after Suggest a name: the name box is still empty"); return true; }
    case "age": { if (m.step !== 1) return false; await c.age(a); m.age = a; return true; }
    case "begin": { if (!m.sel || !m.name.trim() || m.done) return false; await c.begin({ id: m.sel, name: m.name }); m.done = true;
      const r = await page.evaluate(() => ({ pid: G.me.app && G.me.app.pid, saved: JSON.parse(saveText()).G.me.app.pid, nm: (() => { const t = document.createElement("textarea"); t.innerHTML = G.me.nm; return t.value; })(), age: ageFor(G.me) })), e = m.cat.find(x => x.i === m.sel);
      if (r.pid !== m.sel) throw new Error(`after Begin: the career's portrait is ${r.pid}, the sequence chose ${m.sel}`); if (r.saved !== m.sel) throw new Error(`after Begin: the save holds ${r.saved}`);
      if (r.nm !== m.name && r.nm !== m.name.trim()) throw new Error(`after Begin: the career is named "${r.nm}", the sequence typed "${m.name}"`); if (r.age !== m.age) throw new Error(`after Begin: the career's age is ${r.age}, the sequence chose ${m.age}`); return true; }
  }
  throw new Error("unknown command " + op);
}
async function runSequence(browser, cmds) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "en-US", timezoneId: "UTC", colorScheme: "dark" }), page = await ctx.newPage(), app = await wire(page), done = [];
  try {
    const c = new Creator(page); await app.goto(); await c.open(); const m = fresh(await c.catalog()); await invariants(c, m, "opening the creator");
    for (const cmd of cmds) { if (m.done) break; const ran = await apply(c, m, cmd); if (ran) { done.push(cmd); if (!m.done) await invariants(c, m, JSON.stringify(cmd)); } }
    expect(app.errors, "uncaught page errors").toEqual([]); return done;
  } catch (e) { e.message += `\n  commands run: ${JSON.stringify(done)}`; throw e; } finally { await ctx.close(); }
}
const W = (w, a) => ({ weight: w, arbitrary: a }), K = fc.constant, T = (n, x) => fc.tuple(K(n), x);
const arb = fc.array(fc.oneof(W(5, T("page", fc.constantFrom(1, -1))), W(6, T("pick", fc.integer({ min: 0, max: 11 }))), W(6, K(["continue"])), W(4, K(["back"])), W(3, T("rail", fc.integer({ min: 0, max: 5 }))), W(4, T("name", fc.constantFrom(...NAMES))), W(1, K(["suggest"])), W(3, T("age", fc.integer({ min: 25, max: 70 }))), W(1, K(["begin"]))), { minLength: 3, maxLength: +(process.env.QA_LEN || 12) });

test("[CR-300] creator-model: randomly generated click sequences never break the portrait gate, the name gate, paging, selection, age stages or the career handed to the game @semantic", async ({ browser }, info) => {
  test.setTimeout(12 * 60 * 1000); const seed = +(process.env.QA_SEED || 20260101), runs = +(process.env.QA_RUNS || 20), p = process.env.QA_PATH; let executed = 0;
  info.annotations.push({ type: "seed", description: String(seed) }, { type: "control", description: "creator:model-sequences:" + runs });
  const r = await fc.check(fc.asyncProperty(arb, async cmds => { executed++; await runSequence(browser, cmds); }), { seed, numRuns: runs, path: p || undefined, endOnFailure: false });
  info.annotations.push({ type: "sequences", description: `${executed} executed` });
  if (r.failed) throw new Error(`a generated sequence broke an invariant.\n  seed ${seed} path "${r.counterexamplePath}" after ${r.numRuns} runs, shrunk ${r.numShrinks} times\n  shortest failing sequence: ${JSON.stringify(r.counterexample[0])}\n  ${String(r.errorInstance && r.errorInstance.message).split("\n")[0]}\n  replay: QA_SEED=${seed} QA_PATH=${r.counterexamplePath} node tools/qa/qa.js contracts --grep CR-300`);
});
for (const sq of CORPUS) test(`[CR-3${sq.id.replace("SEQ-", "")}] creator-model: corpus ${sq.id} (${sq.found}) @semantic`, async ({ browser }, info) => {
  info.annotations.push({ type: "control", description: "creator:corpus:" + sq.id }); const done = await runSequence(browser, sq.commands);
  expect(done.length, "commands that actually ran (a corpus path that no longer applies must be rewritten, not ignored)").toBe(sq.commands.length);
});
