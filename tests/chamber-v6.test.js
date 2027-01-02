"use strict";
// CHAMBER 07 consolidated V6 contracts: 13-field preview, compare10 namespace, previous-preview imports, transferred
// People/Courts and Stories/Laws CSS/JS, canonical tokens, #291 refinement, accessibility fixes, gallery/bundle/verify.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, ".."), Q = path.join(ROOT, "tools/qa/comparison-v6");
const read = n => fs.readFileSync(path.join(Q, n), "utf8");
const plain = x => JSON.parse(JSON.stringify(x));
const sha = n => crypto.createHash("sha256").update(fs.readFileSync(path.join(Q, n))).digest("hex");
function previewEnv(search = "", seeded = {}, lanes) {
 const store = new Map(Object.entries(seeded));
 const localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
 const sandbox = { window: { localStorage }, location: { search }, URLSearchParams, console };
 if (lanes) sandbox.CHAMBER_LANES = lanes;
 vm.createContext(sandbox);
 vm.runInContext(read("preview.js") + "\nglobalThis.__Preview=Preview;globalThis.__Storage=comparisonStorage;", sandbox, { filename: "preview.js" });
 return { P: sandbox.__Preview, storage: sandbox.__Storage, store };
}
test("V6 preview exposes thirteen ordered fields, V6 presets and compare10 isolation", () => {
 const { P } = previewEnv();
 assert.deepEqual(plain(P.fields), ["opening", "shell", "elections", "press", "legislature", "executive", "night", "theme", "people", "courts", "stories", "laws", "refine"]);
 assert.deepEqual(plain(P.presets), {
  dusk: ["C", "A", "C", "A", "A", "a", "A", "foundation", "A", "A", "A", "A", "on"],
  ink: ["A", "A", "A", "A", "A", "a", "A", "foundation", "A", "A", "A", "A", "on"],
  studio: ["B", "B", "B", "B", "B", "b", "B", "foundation", "B", "B", "B", "B", "on"],
  original: ["original", "original", "original", "original", "original", "original", "original", "original", "original", "original", "original", "original", "on"]
 });
 for (const k of Object.keys(P.presets)) { const q = previewEnv("?look=" + k).P; for (const f of q.fields) assert.equal(q[f], q.presets[k][q.fields.indexOf(f)], k + " " + f); }
 assert.deepEqual(plain([...P.fields.map(k => P[k])]), plain(P.presets.dusk), "default preset is dusk");
 assert.equal(P.namespace, "federalis.compare10.");
 for (const [qs, field, want] of [
  ["?people=b", "people", "B"], ["?people=off", "people", "original"], ["?courts=A", "courts", "A"], ["?courts=bad", "courts", "original"],
  ["?stories=b", "stories", "B"], ["?laws=A", "laws", "A"], ["?laws=zzz", "laws", "original"], ["?refine=classic", "refine", "classic"],
  ["?refine=off", "refine", "classic"], ["?refine=on", "refine", "on"], ["?refine=bad", "refine", "on"]
 ]) { const q = previewEnv("?look=original&" + qs.slice(1)).P; assert.equal(q[field], want, qs); }
 const q = previewEnv("?look=original&people=B&courts=A&stories=B&laws=A&refine=classic&theme=chamber-b").P;
 assert.equal(q.people, "B"); assert.equal(q.courts, "A"); assert.equal(q.stories, "B"); assert.equal(q.laws, "A"); assert.equal(q.refine, "classic"); assert.equal(q.theme, "chamber-b");
});
test("compare10 storage and explicit imports preserve normal, compare09..compare05 namespaces", () => {
 const { P, storage, store } = previewEnv("", { rps1: "normal" });
 for (const ns of ["compare05", "compare06", "compare07", "compare08", "compare09"]) store.set("federalis." + ns + ".rps1", ns);
 assert.equal(storage.getItem("rps1"), null);
 storage.setItem("rps1", "new"); storage.removeItem("rps1");
 for (const ns of ["compare05", "compare06", "compare07", "compare08", "compare09"]) assert.equal(store.get("federalis." + ns + ".rps1"), ns);
 assert.equal(store.get("rps1"), "normal"); assert.equal(store.get("federalis.compare10.rps1"), undefined);
 const seeded = {
  "federalis.compare09.rps1": "save-v5", "federalis.compare09.rpm1": JSON.stringify({ nm: "V5 Preview Career", off: "Governor", when: "Q4 2030", ts: 1 }),
  "federalis.compare08.rps2": "save-v4", "federalis.compare08.rpm2": JSON.stringify({ nm: "V4 Preview Career", off: "State Representative", when: "Q2 2027", ts: 2 }),
  "federalis.compare07.rps3": "save-v3", "federalis.compare07.rpm3": JSON.stringify({ nm: "V3 Preview Career", off: "State Representative", when: "Q2 2027", ts: 3 }),
  "federalis.compare06.rpsA": "save-v2", "federalis.compare06.rpmA": JSON.stringify({ nm: "V2 Preview Career", off: "State Representative", when: "Q2 2027", ts: 4 }),
  "federalis.compare05.rps2": "save-v1", "federalis.compare05.rpm2": JSON.stringify({ nm: "Earlier Preview Career", off: "State Senator", when: "Q3 2028", ts: 5 })
 };
 const env = previewEnv("", seeded);
 const slots = plain([...env.P.previousSlots()]);
 assert.deepEqual(slots.map(s => s.ns), ["federalis.compare09.", "federalis.compare08.", "federalis.compare07.", "federalis.compare06.", "federalis.compare05."]);
 assert.deepEqual(slots.map(s => s.slot), ["1", "2", "3", "A", "2"]);
 assert.equal(slots[0].label, "V5 preview (compare09)"); assert.equal(slots[1].label, "V4 preview (compare08)"); assert.equal(slots[2].label, "V3 preview (compare07)"); assert.equal(slots[3].label, "V2 preview (compare06)"); assert.equal(slots[4].label, "Earlier preview (compare05)");
 for (const [ns, slot] of [["federalis.compare09.", "1"], ["federalis.compare08.", "2"], ["federalis.compare07.", "3"], ["federalis.compare06.", "A"], ["federalis.compare05.", "2"]]) {
  assert.equal(env.P.importPrevious(ns, slot), true);
  assert.equal(env.store.get("federalis.compare10.rps" + slot), seeded[ns + "rps" + slot]);
  assert.equal(env.store.get("federalis.compare10.rpm" + slot), seeded[ns + "rpm" + slot]);
  assert.equal(env.store.get("federalis.compare09.rps1"), seeded["federalis.compare09.rps1"], "existing preview copy stays intact");
 }
 assert.equal(env.P.importPrevious("federalis.compare10.", "1"), false, "current namespace is not an import source");
 assert.equal(env.P.importPrevious("federalis.compare04.", "1"), false, "unknown namespace refused");
});
test("V6 lane contracts use schema v2, pinned hashes and deterministic body-scope transfers", () => {
 const lanes = JSON.parse(read("lane-handoffs.json"));
 assert.equal(lanes.schema, "federalis.chamber-lanes/2");
 for (const k of ["theme", "art", "peopleCourts", "storiesLaws", "institutional"]) { assert.equal(lanes[k].status, "integrated_in_preview", k); assert.equal(lanes[k].imported, undefined, k); }
 assert.equal(lanes.peopleCourts.pr, 288); assert.equal(lanes.storiesLaws.head, "b488f1a9bb71e36896d1a9832631f3ab3c63ddbf"); assert.equal(lanes.institutional.pr, 291);
 assert.equal(sha("people-courts.css"), "28d5c8e5256e51be0e78c2ac1caf4d4108b6fce4682a7c91cf218e9f536fbf88");
 assert.equal(sha("stories-laws.css"), "7385333f5536ce1951829d1039e675bd7926d94d9f0df34c4dd49d85b2bf4bd8");
 assert.equal(sha("chamber-institutional.css"), "841510e4cc81da96e1afddd9c77cee69e67dc7ba99c4ab3d2b43074256b68725");
 assert.equal(sha("chamber-institutional.js"), "843ddaaf4ce6204ac849cd464c7a9c4d3874b5d9e213a1df9c5772a704595b4b");
 assert.equal(lanes.peopleCourts.files["chamber/pj.css"].transferredSha256, sha("people-courts.css"));
 assert.equal(lanes.storiesLaws.files["chamber/sl.css"].transferredSha256, sha("stories-laws.css"));
 const pc = read("people-courts.css"), sl = read("stories-laws.css");
 assert.doesNotMatch(pc, /body\.chm/, "People/Courts scope transform replaced body.chm"); assert.doesNotMatch(sl, /body\.chm/, "Stories/Laws scope transform replaced body.chm");
 for (const sel of ["body[data-pp=a]", "body[data-pp=b]", "body[data-pc=a]", "body[data-pc=b]"]) assert.ok(pc.includes(sel), sel);
 for (const sel of ["body[data-ss=a]", "body[data-ss=b]", "body[data-sl=a]", "body[data-sl=b]"]) assert.ok(sl.includes(sel), sel);
 assert.match(pc, /people-grid/); assert.match(pc, /judicial-bench/); assert.match(sl, /side-files/); assert.match(sl, /draft-columns/);
 const css = read("comparison-v6.css");
 for (const tok of ["--ch-paper", "--ch-panel", "--ch-ink", "--ch-soft", "--ch-line", "--ch-accent", "--ch-inverse", "--ch-serif", "--ch-sans"]) assert.ok(css.includes(tok), tok);
 assert.ok(css.includes("body:is(.chm,[data-pp],[data-pc],[data-ss],[data-sl])"), "canonical tokens apply to every lane under every theme");
 assert.ok(css.includes(".lgx.cir-refined") && css.includes(".xg.cir-exec"), "canonical tokens cover refined screens");
 assert.ok(css.includes("var(--ch-paper)") || css.includes("--ch-paper:"), "lane tokens defined");
});
test("install.js owns 13 fields, lane attributes, refinement bridge and accessibility fixes", () => {
 const i = read("install.js");
 assert.match(i, /Preview\.fields/); assert.match(i, /federalis\.compare10/); assert.ok(i.includes('["on", "On · Institutional refinement"]')); assert.ok(i.includes('["classic", "Classic A/B"]'));
 assert.match(i, /applyLaneAttributes/); for (const a of ["data-pp", "data-pc", "data-ss", "data-sl"]) assert.ok(i.includes(a), a);
 assert.match(i, /b\.removeAttribute\(attr\)/); assert.match(i, /__CIR_REFINE__ = Preview\.refine !== "classic"/);
 assert.match(i, /\.view\[data-screen="People"\] \.person-card\[aria-label\]/, "People cards use content names for WCAG 2.5.3");
 assert.match(i, /Project vote:/, "Project vote accessible name includes visible text");
 assert.match(i, /lastTabName/, "tab changes reset the content pane to the top"); assert.ok(i.includes("main.scrollTop = 0"));
 assert.match(i, /\["foundation", "Foundation · tokens and materials"\]/); assert.match(i, /Chamber 01 · A · Institutional/); assert.match(i, /People"|Portrait gallery|Influence roll/);
 assert.ok(i.includes("integrated in this preview")); for (const lane of ["peopleCourts", "storiesLaws", "institutional"]) assert.ok(i.includes(lane), lane); assert.ok(i.includes("const label = lane.label") || i.includes("lane.label")); assert.ok(i.includes("owner choice not inferred"));
 assert.doesNotMatch(i, /federalis\.chamber0[45]\./); assert.doesNotMatch(i, /pj-sw|sl-sw/);
});
test("builder composes V6 from exact pins, verifies scoped transforms and keeps V5 separate", () => {
 const b = read("build.py"), lanes = JSON.parse(read("lane-handoffs.json"));
 for (const pin of ["'288': 'eed83de2ff525ec22c005cbb52bfbbb640afafc2'", "'ch05': 'b488f1a9bb71e36896d1a9832631f3ab3c63ddbf'", "'291': '86cba824b1a40a801fd003c285edb5bb4aa4e2c1'", "'v5': 'db53b58f72a5ec0a0b09a1e314c99d9ba6044775'"]) assert.ok(b.includes(pin), pin);
 assert.ok(b.includes("path=dist/ChamberV6") || b.includes("Path('dist/ChamberV6')"));
 assert.match(b, /Unexpected #288 chamber scope/); assert.match(b, /Unexpected CH05 chamber scope/); assert.match(b, /Unexpected #291 tool\/test scope/);
 assert.match(b, /People\/Courts transfer differs/); assert.match(b, /Stories\/Laws transfer differs/); assert.match(b, /Institutional refinement transfer differs/);
 assert.match(b, /body\.chm/); assert.ok(b.includes("people-courts.css") && b.includes("stories-laws.css") && b.includes("chamber-institutional.css") && b.includes("chamber-institutional.js"));
 assert.match(b, /'preview': 'federalis\.compare10\.'/);
 assert.match(b, /'previousPreviews': \['federalis\.compare09\.', 'federalis\.compare08\.', 'federalis\.compare07\.', 'federalis\.compare06\.', 'federalis\.compare05\.'/);
 assert.match(b, /'status': 'internal_consolidated_preview'/);
 assert.match(b, /tools\/qa\/comparison-v5\/build\.py/); assert.match(b, /Missing V5 comparison package/);
 assert.equal(lanes.institutional.files["tools/qa/chamber-institutional-refinement/chamber-institutional.css"].transferredSha256, sha("chamber-institutional.css"));
 assert.ok(String(lanes.peopleCourts.transform).includes("body.chm -> body")); assert.ok(String(lanes.storiesLaws.transform).includes("body.chm -> body"));
});
test("gallery exposes the consolidated V6 grids and preserves Opening C and previous previews", () => {
 const s = read("start.html");
 assert.match(s, /Chamber consolidated V6/); assert.ok(s.includes("Opening C (Chamber) from exact #266"));
 for (const id of ["people-grid", "sl-grid", "refine-grid", "presets", "found-grid", "leg-grid", "exec-grid", "night-grid", "chamber01-grid", "chamber02-grid"]) assert.ok(s.includes(`id="${id}"`), id);
 assert.ok(s.includes('const attr=key==="people"?"people":"courts"')); for (const attr of ["people", "courts", "stories", "laws", "draft", "refine"]) assert.ok(s.includes('"' + attr + '"') || s.includes(attr + '.jpg'), attr); assert.ok(s.includes('"data-"+dataKey'), "link data attributes built from the grid key");
 for (const name of ['"people-A.jpg"', '"courts-B.jpg"', '"stories-A.jpg"', '"laws-B.jpg"', '"draft-A.jpg"', '"draft-B.jpg"', '"leg-A-classic.jpg"', '"exec-a-classic.jpg"']) assert.ok(s.includes(name), name);
 assert.ok(s.includes("federalis.compare10")); for (const ns of ["compare09", "compare08", "compare07", "compare06", "compare05"]) assert.ok(s.includes(ns), ns);
 assert.ok(s.includes("#293") && s.includes("#294") && s.includes("not qualified"));
 assert.equal((s.match(/<dialog /g) || []).length, 1); assert.doesNotMatch(s, /innerHTML\s*=|insertAdjacentHTML|eval\(/);
 assert.match(s, /setAttribute\("data-"\+dataKey,dataValue\)/);
});
test("bundle, check, contrast and verify contracts cover all V6 lanes and gates", () => {
 const b = read("bundle.py"), c = read("check.cjs"), ct = read("contrast.cjs"), v = read("verify.cjs");
 assert.ok(b.includes("'federalis-graphics-comparison-v6'")); assert.ok(b.includes("'federalis.chamber-lanes/2'"));
 for (const pin of ["'288'", "'ch05'", "'291'", "'v5'"]) assert.ok(b.includes(pin), pin);
 assert.ok(b.includes("people-A") && b.includes("draft-B") && b.includes("leg-A-classic") && b.includes("exec-a-classic"));
 assert.match(b, /ZipFile\(dest, 'x'\)/); assert.ok(b.includes("peopleCourtsIntegration") && b.includes("storiesLawsIntegration") && b.includes("institutionalIntegration"));
 assert.ok(c.includes("federalis-graphics-comparison-v6")); assert.match(c, /\[1280, 720, 1, "dusk"\], \[1440, 900, 1, "studio"\], \[1920, 1080, 1, "ink"\], \[2560, 1600, 1\.25, "original"\]/);
 for (const token of ["People \" + mode + \" body attribute", "Courts \" + mode + \" body attribute", "Stories \" + mode + \" body attribute", "Laws \" + mode + \" body attribute", "Draft \" + mode + \" follows laws attribute", "portraitIntegrity", "Legislature \" + leg + \" refined shape", "Executive A refined shape", "Classic A/B restores", "Project vote changes the real seating projection", "compare05"]) assert.ok(c.includes(token), token);
 assert.ok(c.includes("axe.run"), "axe.run");
 assert.ok(ct.includes("federalis-comparison-contrast-v6")); for (const x of ["people", "courts", "stories", "laws", "Drafting", "legislature-A-classic", "executive-a-classic"]) assert.ok(ct.includes(x), x);
 assert.ok(v.includes("federalis-graphics-comparison-v6")); for (const x of ["a[data-${attr}]", '"people", "A", "people", "A"', '"draft", "A", "laws", "A"', '"refine", "leg-A-classic", "refine", "classic"', '"refine", "exec-a-classic", "refine", "classic"', "Executive A Sign records the real decision", "Executive A Veto records the real decision", "Executive B Sign records the real decision", "Project vote aria-label includes visible text", "Draft \" + mode + \" analyzes the bill", "People \" + mode + \" dossier opens", "142 images"]) assert.ok(v.includes(x), x);
 assert.ok(v.includes("[4, 1, 5, 3, 3, 2, 6, 4, 6, 6]"));
});
test("byte-exact V6 lane files are marked -text for LF-preserving checkouts", () => {
 const ga = fs.readFileSync(path.join(ROOT, ".gitattributes"), "utf8");
 for (const f of ["tools/qa/comparison-v6/chamber01.css", "tools/qa/comparison-v6/chamber-art.css", "tools/qa/comparison-v6/chamber-art.js", "tools/qa/comparison-v6/people-courts.css", "tools/qa/comparison-v6/stories-laws.css", "tools/qa/comparison-v6/chamber-institutional.css", "tools/qa/comparison-v6/chamber-institutional.js"]) assert.ok(ga.includes(f + " -text"), f);
 assert.ok(ga.includes("tools/qa/comparison-v5/chamber01.css -text"), "V5 byte-exact entries preserved");
});
