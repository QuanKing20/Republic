"use strict";
// Chamber 03 integration foundation contracts: Opening C lock, #284 security closure, #285 carry decision,
// scoped Chamber adapter boundary, V5 preview namespace and builder/gallery/extracted-verify contracts.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const ROOT = path.resolve(__dirname, ".."), Q = path.join(ROOT, "tools/qa/comparison-v5");
const read = n => fs.readFileSync(path.join(Q, n), "utf8");
const repo = n => fs.readFileSync(path.join(ROOT, n), "utf8");
const plain = x => JSON.parse(JSON.stringify(x));

function adapterSandbox(extra = {}) {
 const sandbox = { window: {}, console, ...extra };
 vm.createContext(sandbox);
 vm.runInContext(read("chamber-adapter.js") + "\nglobalThis.__Chamber=Chamber;", sandbox, { filename: "chamber-adapter.js" });
 return { C: sandbox.__Chamber, sandbox };
}
function fakeNode() {
 const attrs = new Map(), classes = new Set();
 return {
  attrs, classes,
  get attributes() { return [...attrs].map(([name, value]) => ({ name, value })); },
  setAttribute(k, v) { attrs.set(k, String(v)); },
  getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
  removeAttribute(k) { attrs.delete(k); },
  hasAttribute(k) { return attrs.has(k); },
  classList: { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c), [Symbol.iterator]: function* () { yield* classes; } },
  snapshot() { return { attrs: [...attrs], classes: [...classes].sort() }; }
 };
}
function previewEnv(search = "", seeded = {}, lanes) {
 const store = new Map(Object.entries(seeded));
 const localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
 const sandbox = { window: { localStorage }, location: { search }, URLSearchParams, console };
 if (lanes) sandbox.CHAMBER_LANES = lanes;
 vm.createContext(sandbox);
 vm.runInContext(read("preview.js") + "\nglobalThis.__Preview=Preview;globalThis.__Storage=comparisonStorage;", sandbox, { filename: "preview.js" });
 return { P: sandbox.__Preview, storage: sandbox.__Storage, store };
}

test("Opening C lock pins the exact #266 files, plate and palette without repainting Opening C", () => {
 const lock = JSON.parse(read("opening-c-lock.json"));
 assert.equal(lock.schema, "federalis.opening-c-lock/1");
 assert.equal(lock.pr, 266);
 assert.equal(lock.commit, "9c2b61e0a7c558863b8dfaa62545a84e3a303156");
 assert.equal(lock.status, "approved_artistic_reference");
 assert.equal(lock.files["opening.css"].sha256, "139398dabc0fd4a1e837f6bc7ce9b963f8dfbe60b3dfcc24a362353598af0f38");
 assert.equal(lock.files["opening.js"].sha256, "c4eb1a9d302a2e99a1537a9a8564ab2ca04a6793ec29fc44d157930cac0acb30");
 assert.equal(lock.files["legislative-chamber.webp"].sha256, "545d5b6527a67f9e730b90638e2f6b204892b28a515dcacc54592ddf93313fe0");
 assert.deepEqual(lock.tokens, { paper: "#10151c", panel: "#1b2128", ink: "#fff4d9", soft: "#d3cabb", line: "#59554e", accent: "#f4cd85", inverse: "#261a10" });
 const b = read("build.py");
 assert.match(b, /'266': '9c2b61e0a7c558863b8dfaa62545a84e3a303156'/);
 assert.match(b, /lock\['commit'\] != pins\['266'\]/);
 assert.match(b, /sha\(data\) != info\['sha256'\]/);
 assert.match(b, /Branch scene plate differs from the approved Opening C plate/);
 assert.match(b, /sha\(\(src \/ 'opening\.css'\)\.read_bytes\(\)\) != lock\['files'\]\['opening\.css'\]\['sha256'\]/);
 // The foundation stylesheet must never target the approved Opening C screen.
 const css = read("chamber-foundation.css").replace(/\/\*[\s\S]*?\*\//g, "");
 assert.doesNotMatch(css, /(^|[,}\s])\.op(?![a-z-])/, "foundation CSS must not target Opening C");
 assert.doesNotMatch(css, /\.op-C/, "foundation CSS must not target .op-C");
 assert.ok(read("start.html").includes("Opening C (Chamber) from exact #266"), "gallery names the Opening C lock");
 assert.match(read("verify.cjs"), /Opening C unchanged by foundation tokens/);
 // The built preview opening.js is verified by the recorded deterministic dispatcher hash, while the source pin stays the #266 lock.
 assert.match(b, /previewSha256/); assert.match(b, /previewTransform/);
 assert.match(read("bundle.py"), /previewSha256/);
 assert.match(read("verify.cjs"), /previewSha256/);
 assert.match(read("start.html"), /opening\.js<\/code> keeps the exact #266 source plus only the reversible preview dispatcher/);
});

test("#284 three-file security closure is integrated byte-for-byte with safe fixtures and argv handling", () => {
 const oldSave = repo("tools/qa/save/old-save.js"), courts = repo("tests/courts-judicial-classification.test.js");
 assert.ok(fs.existsSync(path.join(ROOT, "tests/desktop-security-closure.test.js")), "negative-control test file present");
 assert.match(oldSave, /execFileSync\("git", args/);
 assert.doesNotMatch(oldSave, /execSync\("git "/);
 assert.match(oldSave, /function validateRevision/);
 assert.match(oldSave, /function scratchWorktree/);
 assert.match(oldSave, /REVISION_RE = \/\^\[0-9a-f\]\{7,40\}\$\/i/);
 assert.match(courts, /__qaData/);
 assert.doesNotMatch(courts, /setPh = \(g, lv, phs\) => g\.run\(`\(function\(\)\{const L=sitting\('\$\{lv\}'\}\)/, "judicial fixture must not interpolate code");
 assert.match(courts, /court level must be F or S/);
 assert.match(courts, /finite numbers/);
 const b = read("build.py");
 for (const pin of ["'284': '79e732ca06a77dc5ec2020216ad8f72ecd5db10e'", "'285': 'f0adfc9834b11cdc342d61ab4e2223da0193254e'"]) assert.ok(b.includes(pin), pin);
 assert.match(b, /Branch security closure differs from #284/);
 assert.match(b, /if changed\('281', '284', \['tests', 'tools'\]\) != set\(security_files\)/);
 assert.match(b, /status': 'integrated_on_branch'/);
});

test("#285 carry decision is offered on the Office desk and resolves through the real action handler", () => {
 const screens = repo("src/screens.js");
 assert.match(screens, /!\(i\.ch&&i\.ch!==pch\(\)&&i\.k!=="carry"\)/, "carry is exempt from the wrong-chamber filter");
 const { load } = require("./harness.js");
 const g = load();
 g.run(`render=function(){};newGame({st:"OH",pt:"D",sd:41,ix:-40,se:"comp",nm:"Carry Test",start:"office"});G.intro=0;G.off=0;syncSeat();G.cap=4;G.inbox=[];`);
 g.run(`const b=mkB("Carrier Test Act",[{t:"sp",k:"inf",d:40,o:1}],{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,"SH",false);b.org="SH";b.ch="SS";b.st="committee";const car=carryPick(b,"SS");post("hear",{key:"hT",bill:b.id,ch:"SS",t:"Hearing in the other chamber",body:"x",opts:[{id:"ok",l:"Noted"}]});globalThis.__carry=car&&car.id;globalThis.__bill=b.id;`);
 const kinds = plain(g.run("officeWork().inbox.map(i=>i.k)"));
 assert.ok(kinds.includes("carry"), "carry decision is on the Office desk");
 assert.ok(!kinds.includes("hear"), "other wrong-chamber decisions stay hidden");
 const html = g.run("vOf()");
 assert.match(html, /needs a carrier in the State Senate/);
 assert.match(html, /inboxAct\(\d+,'staff'\)/, "the real carrier option button is rendered");
 const before = g.run("G.inbox.find(i=>i.k==='carry').st");
 assert.equal(before, "open");
 const id = g.run("G.inbox.find(i=>i.k==='carry').id");
 g.run(`inboxAct(${id},'staff')`);
 assert.equal(g.run("G.inbox.find(i=>i.k==='carry').st"), "done");
 assert.match(g.run("G.inbox.find(i=>i.k==='carry').res"), /will carry it in the State Senate/);
 assert.equal(g.run("G.bills.find(x=>x.id===globalThis.__bill).carry"), g.run("globalThis.__carry"));
 assert.equal(g.run("officeWork().inbox.some(i=>i.k==='carry')"), false, "resolved decision leaves the open desk");
});

test("Chamber adapter boundary registers themes and views, applies scoped styles and restores the DOM exactly", () => {
 const { C } = adapterSandbox();
 assert.equal(C.SCHEMA, "federalis.chamber-adapter/1");
 assert.deepEqual(plain(C.TOKENS), { paper: "#10151c", panel: "#1b2128", ink: "#fff4d9", soft: "#d3cabb", line: "#59554e", accent: "#f4cd85", inverse: "#261a10", serif: 'Georgia,"Times New Roman",serif', sans: '"Segoe UI",Arial,sans-serif' });
 assert.deepEqual(plain(C.HOSTS), ["office", "elections", "press", "poll", "legislature", "executive", "night"]);
 assert.deepEqual(plain(C.listThemes().map(t => t.id)), ["foundation", "chamber-a", "chamber-b"]);

 // Foundation theme applies and reverts cleanly.
 const root = fakeNode(); root.setAttribute("data-other", "keep"); root.classList.add("ch-existing");
 assert.equal(C.applyTheme("foundation", root), "foundation");
 assert.equal(root.getAttribute("data-ch-theme"), "foundation");
 assert.equal(root.getAttribute("data-ch-lane"), "theme:foundation");
 assert.equal(C.status().theme, "foundation");
 assert.equal(C.applyTheme("original", root), null);
 assert.equal(root.getAttribute("data-ch-theme"), null);
 assert.equal(root.getAttribute("data-other"), "keep", "unrelated attributes stay");
 assert.deepEqual(plain(root.snapshot()), { attrs: [["data-other", "keep"]], classes: ["ch-existing"] });

 // Chamber 01 themes mount body.chm/data-chm only while active and restore the body exactly.
 const body = fakeNode(); body.setAttribute("data-other", "keep"); body.classList.add("existing-body");
 const { C: C2 } = adapterSandbox({ document: { body, documentElement: fakeNode() } });
 assert.equal(C2.applyTheme("chamber-a", root), "chamber-a");
 assert.ok(body.classList.contains("chm")); assert.equal(body.getAttribute("data-chm"), "a");
 assert.equal(C2.applyTheme("chamber-b", root), "chamber-b");
 assert.ok(body.classList.contains("chm")); assert.equal(body.getAttribute("data-chm"), "b");
 assert.equal(C2.applyTheme("foundation", root), "foundation");
 assert.ok(!body.classList.contains("chm")); assert.equal(body.getAttribute("data-chm"), null);
 assert.equal(C2.applyTheme("original", root), null);
 assert.deepEqual(plain(body.snapshot()), { attrs: [["data-other", "keep"]], classes: ["existing-body"] });
 // Snapshot restore must not resurrect unrelated shell classes that were removed while a theme was active.
 const root2 = fakeNode(); root2.classList.add("proto", "proto-a");
 assert.equal(C.applyTheme("foundation", root2), "foundation");
 root2.classList.remove("proto", "proto-a");
 assert.equal(C.applyTheme("original", root2), null);
 assert.deepEqual(plain(root2.snapshot()), { attrs: [], classes: [] });

 // A synthetic future theme adapter is reversible and namespaced.
 let mounts = 0, unmounts = 0;
 C.registerTheme({ schema: C.SCHEMA, id: "shared", label: "Shared theme", version: "1.0.0", namespace: "ch-shared", mount(r) { mounts++; r.setAttribute("data-ch-theme", "shared"); r.classList.add("ch-shared"); }, unmount(r) { unmounts++; r.removeAttribute("data-ch-theme"); } });
 assert.equal(C.applyTheme("shared", root), "shared");
 assert.equal(mounts, 1); assert.ok(root.classList.contains("ch-shared"));
 assert.equal(C.applyTheme("foundation", root), "foundation");
 assert.equal(unmounts, 1, "switching theme unmounts the previous adapter");
 assert.equal(C.applyTheme("original", root), null);
 assert.ok(!root.classList.contains("ch-shared")); assert.deepEqual(plain(root.snapshot()), { attrs: [["data-other", "keep"]], classes: ["ch-existing"] });

 // Rejections keep the boundary explicit.
 assert.throws(() => C.registerTheme({ schema: C.SCHEMA, id: "shared", version: "1", namespace: "ch-shared", mount() {}, unmount() {} }), /already registered/);
 assert.throws(() => C.registerTheme({ schema: "bad", id: "bad-one", version: "1", namespace: "ch-bad", mount() {}, unmount() {} }), /schema/);
 assert.throws(() => C.registerTheme({ schema: C.SCHEMA, id: "bad-one", version: "1", namespace: "ch-bad", mount() {} }), /mount and unmount/);
 assert.throws(() => C.registerTheme({ schema: C.SCHEMA, id: "bad-one", version: "1", namespace: "bad", mount() {}, unmount() {} }), /namespace/);
 assert.throws(() => C.applyTheme("not-there", root), /Unknown theme/);

 // View adapter mounts, is scoped to its host target and restores the target exactly.
 const target = fakeNode(); target.classList.add("view"); target.setAttribute("data-screen", "Elections");
 const fakeDoc = { querySelector: s => s === '.view[data-screen="Elections"]' ? target : null };
 C.registerView({ schema: C.SCHEMA, host: "elections", id: "gallery", label: "Gallery", version: "1.0.0", namespace: "chv-gallery", mount(t) { t.setAttribute("data-ch-view", "internal"); t.classList.add("chv-gallery"); }, unmount(t) { t.removeAttribute("data-ch-view"); } });
 assert.equal(C.mountView("elections", "gallery", fakeDoc), "gallery");
 assert.equal(target.getAttribute("data-ch-view"), "elections:gallery");
 assert.equal(target.getAttribute("data-ch-lane"), "view:gallery");
 assert.ok(target.classList.contains("chv-gallery"));
 assert.equal(C.mountView("elections", "original", fakeDoc), null);
 assert.deepEqual(plain(target.snapshot()), { attrs: [["data-screen", "Elections"]], classes: ["view"] });
 assert.equal(target.getAttribute("data-ch-view"), null); assert.equal(target.getAttribute("data-ch-lane"), null);
 assert.throws(() => C.registerView({ schema: C.SCHEMA, host: "unknown", id: "bad-view", version: "1", namespace: "chv-bad", mount() {}, unmount() {} }), /host/);
 assert.throws(() => C.mountView("elections", "missing", fakeDoc), /Unknown view/);
 assert.equal(C.restoreAll(fakeDoc), 0);
});

test("V5 preview exposes eight ordered fields, compare09 storage isolation and four previous namespaces", () => {
 const { P } = previewEnv();
 assert.deepEqual(plain(P.fields), ["opening", "shell", "elections", "press", "legislature", "executive", "night", "theme"]);
 assert.deepEqual(plain(P.presets), {
  dusk: ["C", "A", "C", "A", "A", "a", "A", "foundation"], ink: ["A", "A", "A", "A", "A", "a", "A", "foundation"],
  studio: ["B", "B", "B", "B", "B", "b", "B", "foundation"], original: ["original", "original", "original", "original", "original", "original", "original", "original"]
 });
 for (const k of Object.keys(P.presets)) { const q = previewEnv("?look=" + k).P; for (const f of q.fields) assert.equal(q[f], q.presets[k][q.fields.indexOf(f)], k + " " + f); }
 assert.deepEqual(plain([...P.fields.map(k => P[k])]), plain(P.presets.dusk));
 assert.equal(P.namespace, "federalis.compare09.");
 for (const [qs, want] of [["?theme=foundation", "foundation"], ["?theme=chamber", "foundation"], ["?chamber=ch", "foundation"], ["?theme=original", "original"], ["?theme=off", "original"], ["?theme=bad", "foundation"], ["?theme=chamber-a", "chamber-a"], ["?theme=chamber01-b", "chamber-b"], ["?chamber=a", "chamber-a"], ["?chamber=b", "chamber-b"]]) assert.equal(previewEnv(qs).P.theme, want, qs);
 const lanesQ = previewEnv("?look=original&elections=D&press=C&theme=chamber-b").P;
 assert.equal(lanesQ.elections, "D"); assert.equal(lanesQ.press, "C"); assert.equal(lanesQ.theme, "chamber-b");
 assert.equal(previewEnv("?look=original&elections=E&press=D&theme=chamber-a").P.press, "D");
 assert.equal(previewEnv("?look=original&elections=Z&press=Z").P.elections, "original", "invalid Elections choice falls back to preset");
 const q = previewEnv("?look=original&theme=foundation&leg=A&elections=C&night=b&executive=B").P;
 assert.equal(q.opening, "original"); assert.equal(q.theme, "foundation"); assert.equal(q.legislature, "A"); assert.equal(q.elections, "C"); assert.equal(q.night, "B"); assert.equal(q.executive, "b");
 assert.equal(previewEnv("").P.lanes.theme.status, "integrated_in_preview"); assert.equal(previewEnv("").P.lanes.art.status, "integrated_in_preview");
 assert.equal(previewEnv("", {}, { schema: "federalis.chamber-lanes/1", theme: { status: "ready" } }).P.lanes.theme.status, "ready");
});

test("compare09 storage and explicit imports leave normal, compare08, compare07, compare06 and compare05 untouched", () => {
 const { P, storage, store } = previewEnv("", { rps1: "normal" });
 for (const ns of ["compare05", "compare06", "compare07", "compare08"]) store.set("federalis." + ns + ".rps1", ns);
 assert.equal(storage.getItem("rps1"), null);
 storage.setItem("rps1", "new"); storage.removeItem("rps1");
 for (const ns of ["compare05", "compare06", "compare07", "compare08"]) assert.equal(store.get("federalis." + ns + ".rps1"), ns);
 assert.equal(store.get("rps1"), "normal"); assert.equal(store.get("federalis.compare09.rps1"), undefined);
 const seeded = {
  "federalis.compare08.rps1": "save-v4", "federalis.compare08.rpm1": JSON.stringify({ nm: "V4 Preview Career", off: "State Representative", when: "Q2 2027", ts: 1 }),
  "federalis.compare07.rps2": "save-v3", "federalis.compare07.rpm2": JSON.stringify({ nm: "V3 Preview Career", off: "State Representative", when: "Q2 2027", ts: 2 }),
  "federalis.compare06.rps3": "save-v2", "federalis.compare06.rpm3": JSON.stringify({ nm: "V2 Preview Career", off: "State Representative", when: "Q3 2027", ts: 3 }),
  "federalis.compare05.rpsA": "save-v1", "federalis.compare05.rpmA": JSON.stringify({ nm: "Earlier Preview Career", off: "State Senator", when: "Q3 2028", ts: 4 })
 };
 const env = previewEnv("", seeded);
 const slots = plain([...env.P.previousSlots()]);
 assert.deepEqual(slots.map(s => s.ns), ["federalis.compare08.", "federalis.compare07.", "federalis.compare06.", "federalis.compare05."]);
 assert.deepEqual(slots.map(s => s.slot), ["1", "2", "3", "A"]);
 assert.equal(slots[0].label, "V4 preview (compare08)"); assert.equal(slots[1].label, "V3 preview (compare07)"); assert.equal(slots[2].label, "V2 preview (compare06)"); assert.equal(slots[3].label, "Earlier preview (compare05)");
 for (const [ns, slot, prefix] of [["federalis.compare08.", "1", "08"], ["federalis.compare07.", "2", "07"], ["federalis.compare06.", "3", "06"], ["federalis.compare05.", "A", "05"]]) {
  assert.equal(env.P.importPrevious(ns, slot), true);
  assert.equal(env.store.get("federalis.compare09.rps" + slot), seeded[ns + "rps" + slot]);
  assert.equal(env.store.get("federalis.compare09.rpm" + slot), seeded[ns + "rpm" + slot]);
  assert.equal(env.store.get("federalis.compare" + prefix + ".rps" + slot), seeded[ns + "rps" + slot]);
 }
 assert.equal(env.P.importPrevious("federalis.compare09.", "1"), false);
 assert.equal(env.store.get("federalis.compare09.rps1"), "save-v4", "current namespace is not an import source copy");
});

test("builder composes V5 from exact pins, integrates #284/#285 and transfers released Chamber 01/02 lanes", () => {
 const b = read("build.py"), lock = JSON.parse(read("opening-c-lock.json")), lanes = JSON.parse(read("lane-handoffs.json"));
 assert.equal(lanes.schema, "federalis.chamber-lanes/1");
 assert.equal(lanes.theme.status, "integrated_in_preview"); assert.equal(lanes.art.status, "integrated_in_preview");
 assert.equal(lanes.theme.pr, 287); assert.equal(lanes.theme.observedHead, "529e9109adaa7ffd057e1694889d9330bdd1f69c");
 assert.equal(lanes.art.pr, 289); assert.equal(lanes.art.observedHead, "839fbfa1567f5dee7275219ed57f3c6d14489b67");
 assert.equal(lanes.theme.branch, "claude/chamber-design-system-1215"); assert.equal(lanes.art.branch, "freebuff/chamber-art-coherence-1215");
 assert.equal(lanes.theme.transferred.sha256, "86934cf4bb025cb690865cb400ccba365fc854c3d6606b5f6ad33037208092ba");
 assert.equal(lanes.art.transferred.css, "src/chamber-art.css"); assert.equal(lanes.art.transferred.js, "src/chamber-art.js");
 assert.equal(lanes.art.files["tools/qa/chamber-art-coherence/chamber-art.css"].transferredSha256, "a86cb368123c5cabc91529fa28c5c1bd32627e0e2066b3b169051c0dd33b2e72");
 assert.equal(lanes.art.files["tools/qa/chamber-art-coherence/chamber-art.js"].transferredSha256, "877cff081614baee357077081a11ae33e574e26ead482704737a7019781d7b98");
 for (const pin of ["'287': '529e9109adaa7ffd057e1694889d9330bdd1f69c'", "'289': '839fbfa1567f5dee7275219ed57f3c6d14489b67'"]) assert.ok(b.includes(pin), pin);
 assert.match(b, /Chamber 01 CSS differs from #287/);
 assert.match(b, /Chamber 02 transfer differs from pinned token reconciliation/);
 assert.match(b, /Chamber lane must be integrated from a pinned published artifact/);
 assert.match(b, /chamber01\.css/); assert.match(b, /chamber-art\.css/); assert.match(b, /chamber-art\.js/);
 assert.ok(fs.readFileSync(path.join(Q, "chamber01.css"), "utf8").length > 10000);
 assert.match(read("chamber01.css"), /body\.chm/);
 assert.match(read("chamber-art.css"), /\.ca-el|\.ca-press/);
 assert.doesNotMatch(read("chamber-art.css"), /--ca-[a-z-]+\s*:/, "scoped tokens reconciled to shared --ch-* names");
 assert.match(read("chamber-art.js"), /electionsPreviewActive|electionsView|vN/);
 for (const pin of ["'286': 'd8ba303724e1a4ecb9200b8ad5a18474b6da8274'", "'264': '145e968aa46f916a3ae4a51c2b2bff29cf031a03'", "'273': 'f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f'", "'274': 'b24a51ba4a0dc5ec372cd41e6d6800541801fc90'", "'277': '7b9081342c17b983a06c089bed1fee769e2ca600'", "'283': 'aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df'", "'281': 'c0f9bac6d27e95f2192f725cfd7cf8c4e6f2de96'"]) assert.ok(b.includes(pin), pin);

 assert.match(b, /Branch screens\.js differs from #285 carry fix/);
 assert.match(b, /chamber-lanes\.js/);
 assert.match(b, /chamber-adapter\.js/);
 assert.match(b, /'preview': 'federalis\.compare09\.'/);
 assert.match(b, /'previousPreviews': \['federalis\.compare08\.', 'federalis\.compare07\.', 'federalis\.compare06\.', 'federalis\.compare05\.'\]/);
 assert.match(b, /<script src="src\/chamber-lanes\.js"><\/script>\\n<script src="src\/preview\.js"><\/script>/);
 assert.match(b, /for n in \['opening', 'elections', 'media', 'chamber-adapter', 'install', 'chamber-art'\]/);
 assert.match(b, /for n in \['proto', 'opening', 'elections', 'media', 'night', 'chamber-foundation', 'chamber01', 'chamber-art', 'preview', 'comparison-v5'\]/);
 assert.match(b, /status': 'internal_foundation_preview'/);
 assert.equal(lock.tokens.paper, "#10151c");
});

test("foundation CSS is scoped to the chamber theme, exposes reusable primitives and keeps paper inks", () => {
 const css = read("chamber-foundation.css"), bare = css.replace(/\/\*[\s\S]*?\*\//g, "");
 for (const tok of ["--ch-paper: #10151c", "--ch-panel: #1b2128", "--ch-ink: #fff4d9", "--ch-soft: #d3cabb", "--ch-line: #59554e", "--ch-accent: #f4cd85", "--ch-accent-ink: #261a10"]) assert.ok(bare.includes(tok), tok);
 for (const prim of [".ch-kicker", ".ch-panel", ".ch-display", ".ch-meta", ".ch-action", ".ch-rule", ".ch-divider"]) assert.ok(bare.includes(prim), prim);
 assert.match(bare, /html\[data-ch-theme="foundation"\] \.view :is\(button, input, select, textarea, summary, a, \[tabindex\]\):focus-visible:not\(\.mp \*\):not\(\.press-edition \*\):not\(\.ca-el \*\):not\(\.ca-press \*\)/);
 assert.match(bare, /outline: 3px solid var\(--ch-accent\) !important/);
 assert.match(bare, /:is\(\.doc, \.paper:not\(\.press-edition\), \.memo, \.dossier, \.front, \.case\)/);
 assert.ok(bare.includes(':not(.press-edition *)'), "Press original edition is excluded from foundation overrides");
 assert.ok(bare.includes(':not(.mp *)'), "Press A/B is excluded from foundation overrides");
 assert.ok(bare.includes(':not(.ca-el *)'), "Chamber 02 Elections D/E is excluded from foundation overrides");
 assert.ok(bare.includes(':not(.ca-press *)'), "Chamber 02 Press/Poll C/D is excluded from foundation overrides");
 // Every rule is scoped to the foundation theme, including rules nested in media queries.
 const allSelectors = cssText => {
  const out = [];
  for (let i = 0; i < cssText.length;) {
   const open = cssText.indexOf("{", i); if (open < 0) break;
   let j = open + 1, depth = 1;
   while (j < cssText.length && depth) { if (cssText[j] === "{") depth++; else if (cssText[j] === "}") depth--; j++; }
   const head = cssText.slice(i, open).trim();
   if (head.startsWith("@")) out.push(...allSelectors(cssText.slice(open + 1, j - 1)));
   else if (head) out.push(head);
   i = j;
  }
  return out;
 };
 const splitTop = sel => {
  const out = []; let depth = 0, start = 0;
  for (let i = 0; i < sel.length; i++) {
   const c = sel[i]; if (c === "(" || c === "[") depth++; else if (c === ")" || c === "]") depth--;
   else if (c === "," && depth === 0) { out.push(sel.slice(start, i)); start = i + 1; }
  }
  out.push(sel.slice(start));
  return out;
 };
 const rules = allSelectors(bare);
 assert.ok(rules.length > 40, "stylesheet rules were parsed: " + rules.length);
 for (const sel of rules) for (const part of splitTop(sel)) {
  const p = part.trim(); if (!p) continue;
  assert.ok(p.startsWith('html[data-ch-theme="foundation"]'), "unscoped rule: " + p);
 }
});

test("gallery is static escaped-DOM, names the lock and released lane transfers, and verify/bundle contracts cover the extracted copy", () => {
 const s = read("start.html"), b = read("bundle.py"), v = read("verify.cjs"), c = read("check.cjs"), i = read("install.js");
 assert.match(s, /Chamber integration foundation V5/);
 for (const k of ["dusk", "original", "ink", "studio"]) assert.ok(s.includes(`["${k}"`), k);
 for (const k of ["M1", "M2", "A", "B"]) assert.ok(s.includes(`["${k}"`), k);
 for (const k of ["a", "b"]) assert.ok(s.includes(`["${k}",`), k);
 for (const k of ["original", "a", "b"]) assert.ok(s.includes(`["${k}",`), k);
 assert.match(s, /Opening C \(Chamber\) from exact #266/);
 assert.match(s, /Shared Chamber theme \(Claude, PR #287 <code>529e9109<\/code>\): integrated in this preview/);
 assert.match(s, /Scene art alternatives \(Freebuff 2, PR #289 <code>839fbfa1<\/code>\): integrated/);
 assert.ok(s.includes('id="chamber01-grid"') && s.includes('id="chamber02-grid"'), "gallery grids for transferred lanes");
 assert.match(s, /"chamber-a-office\.jpg"/); assert.match(s, /"chamber-b-office\.jpg"/); assert.match(s, /"elections-D\.jpg"/); assert.match(s, /"poll-D\.jpg"/);
 assert.match(s, /federalis\.compare09/); for (const ns of ["compare08", "compare07", "compare06", "compare05"]) assert.ok(s.includes(ns), ns);
 assert.match(s, /<dialog id="dialog" aria-label="Screenshot">/);
 assert.equal((s.match(/<dialog /g) || []).length, 1);
 assert.doesNotMatch(s, /innerHTML\s*=|insertAdjacentHTML|eval\(/);
 assert.match(s, /"foundation","foundation"/); assert.match(s, /Screens\/"\+sizeKey\+"-foundation-"/); assert.match(s, /"data-"\+dataKey/);
 assert.match(i, /Chamber\.restoreViews\(document\)/);
 assert.match(i, /Chamber\.applyTheme\(theme\)/);
 assert.match(i, /!\["chamber-a", "chamber-b"\]\.includes\(theme\) \? Preview\.shell : ""/, "Chamber 01 suppresses proto shell overrides");
 assert.match(i, /Chamber\.syncViews\(viewChoices\(\), document\)/);
 assert.match(i, /n\.textContent = parts\.join\(" "\)/);
 assert.doesNotMatch(i, /lanes-note[^;]*innerHTML/);
 assert.match(b, /'federalis-graphics-comparison-v5'/);
 assert.match(b, /sources\['lanes'\]\['theme'\]\['status'\] == 'integrated_in_preview'/);
 assert.match(b, /sources\['chamber01Integration'\]\['pr'\] == 287/); assert.match(b, /sources\['chamber02Integration'\]\['pr'\] == 289/);
 assert.match(b, /for ch in \['chamber-a-office', 'chamber-b-office', 'elections-D', 'elections-E', 'press-C', 'press-D', 'poll-C', 'poll-D'\]/);
 assert.match(b, /sources\['securityClosure'\]\['status'\] == 'integrated_on_branch'/);
 assert.match(b, /sources\['carryFix'\]\['status'\] == 'integrated_on_branch'/);
 assert.match(b, /sources\['openingC'\]\['commit'\] == sources\['pins'\]\['266'\]/);
 assert.match(b, /for m in presets:/); assert.match(b, /foundation-\{page\}/);
 assert.match(b, /ZipFile\(dest, 'x'\)/);
 assert.ok(v.includes('"federalis-graphics-comparison-v5"'));
 assert.match(v, /m\.inputs\.lanes\.theme\.status, "integrated_in_preview"/);
 assert.match(v, /m\.inputs\.chamber01Integration\.pr, 287/); assert.match(v, /m\.inputs\.chamber02Integration\.pr, 289/);
 assert.match(v, /chamber-a-office.*chamber-b-office/); assert.match(v, /hashes, 118 images/);
 assert.match(v, /m\.inputs\.securityClosure\.status, "integrated_on_branch"/);
 assert.match(v, /m\.inputs\.carryFix\.status, "integrated_on_branch"/);
 assert.match(v, /Opening C unchanged by foundation tokens/);
 assert.match(v, /carry decision visible in extracted build/);
 assert.match(v, /\[4, 1, 5, 3, 3, 2, 6\]/);
 assert.match(v, /a\[data-chamber01\]/); assert.match(v, /a\[data-chamber02\]/);
 assert.match(c, /federalis-graphics-comparison-v5/);
 assert.match(c, /\[1280, 720, 1, "dusk"\], \[1440, 900, 1, "studio"\], \[1920, 1080, 1, "ink"\], \[2560, 1600, 1\.25, "original"\]/);
 assert.match(c, /Opening C must stay pixel\/style-identical/);
 assert.match(c, /Opening C must stay style-identical with Chamber 01 themes/);
 assert.match(c, /Chamber 01 theme mutated save/); assert.match(c, /Elections " \+ mode \+ " mutated save/);
 assert.match(c, /Press " \+ mode \+ " shape/); assert.match(c, /PR #287/); assert.match(c, /PR #289/);
 assert.match(c, /Chamber\.status\(\)\.theme/);
 assert.match(c, /carry decision must be visible on the Office desk/);
 assert.match(c, /compare08.*compare07.*compare06.*compare05/);
 assert.match(c, /campaign actions visible above command bar at 1280/);
 assert.match(c, /axe\.run/);
 assert.match(read("contrast.cjs"), /federalis-comparison-contrast-v5/);
 assert.match(read("contrast.cjs"), /"original","A","B","C","D","E"/); assert.match(read("contrast.cjs"), /"foundation","chamber-a","chamber-b"/);
});
