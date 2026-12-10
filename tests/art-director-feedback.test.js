"use strict";
// Lane 1 intake: the owner's answers stay separated by kind, bound to the review they answer, and durable.
//
// These tests build their own verdict files from repository bytes, so they can fail: a shortlist that becomes a
// preference, a tie that disappears, a session that is not checked, an edited image, a rebuilt pack, a tampered
// ledger line, a recolour counted as a new composition, and a synthesis with no owner evidence behind it.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), crypto = require("crypto"), os = require("os");
const S = require("../tools/qa/art-director/studio");
const F = require("../tools/qa/art-director/feedback");
const A = require("../tools/qa/art-director/archive");

const ROOT = path.resolve(__dirname, "..");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const FILES = ["tools/qa/art-director/studio.js", "tools/qa/art-director/pack-rules.js", "tools/qa/art-director/features.js"]
  .map(p => ({ path: p, sha256: sha(fs.readFileSync(path.join(ROOT, p))) }));
const shot = i => ({ "1440": { path: FILES[i].path, sha256: FILES[i].sha256 } });
const tmpdir = () => fs.mkdtempSync(path.join(os.tmpdir(), "rp-feedback-"));

/** A gallery verdict as the page writes it, bound to the manifest it answered. */
function galleryDoc(over = {}, bind = null) {
  const doc = Object.assign({
    schema: "republic.art.gallery/1", screen: "Executive", version: 7, widths: ["1440"],
    decisions: [
      { id: "design-1", screen: "Executive", favorite: true, components: { artwork: "good" }, note: "", images: shot(0) },
      { id: "design-2", screen: "Executive", favorite: true, components: { layout: "good" }, note: "", images: shot(1) },
      { id: "design-3", screen: "Executive", favorite: false, components: {}, note: "", images: shot(2) },
    ],
    favorites: ["design-1", "design-2"], finals: [], rejectedAll: false,
  }, over);
  if (bind === null) return doc;
  const manifest = S.manifestDigestOf(doc);
  return Object.assign(doc, { manifest, manifestPath: bind, session: { id: "session-t1-abc", started: "2026-12-09T10:00:00.000Z", manifest } });
}

test("a bound verdict is accepted only with its manifest, session and the pack it names", () => {
  const tmp = tmpdir();
  try {
    const doc = galleryDoc();
    const digest = S.manifestDigestOf(doc);
    const pack = path.join(tmp, "gallery.json");
    fs.writeFileSync(pack, JSON.stringify({ schema: "republic.art.gallery.built/1", manifest: digest }));

    const ok = S.importVerdicts(galleryDoc({}, pack));
    assert.equal(ok.binding, "verified", "a matching manifest, session and pack verify");
    assert.equal(ok.session.id, "session-t1-abc");
    assert.equal(ok.pairs.length, 0, "a shortlist is still not a preference");

    const edited = galleryDoc({}, pack);
    edited.decisions[0].images["1440"].sha256 = "0".repeat(64);
    assert.throws(() => S.importVerdicts(edited), /does not match its own manifest/, "an edited image breaks the digest");

    const anonymous = galleryDoc({}, pack);
    delete anonymous.session;
    assert.throws(() => S.importVerdicts(anonymous), /review session/, "a bound verdict needs the session that produced it");

    fs.writeFileSync(path.join(tmp, "other.json"), JSON.stringify({ manifest: "sha256:" + "0".repeat(64) }));
    assert.throws(() => S.importVerdicts(galleryDoc({}, path.join(tmp, "other.json"))), /rebuilt after the review/, "a rebuilt pack is refused");

    assert.equal(S.importVerdicts(galleryDoc()).binding, "legacy", "an old verdict without a digest is labelled, never called verified");
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("the built page carries its manifest, a per-review session key and no claim of approval", () => {
  const candidate = { id: "design-1", files: { 1440: FILES[0].path }, copies: { 1440: "assets/design-1-1440.png" },
    paths: { 1440: FILES[0].path }, sha256: { 1440: FILES[0].sha256 } };
  const html = S.galleryPage("Executive", { screen: "Executive", version: 7, widths: [1440], manifest: "sha256:" + "a".repeat(64), manifestPath: "pack/gallery.json" }, [candidate]);
  assert.ok(html.includes('"manifest":"sha256:' + "a".repeat(64) + '"'), "the page knows the manifest it shows");
  assert.ok(html.includes("republic.art.gallery.session/"), "answers are stored under a session key");
  assert.ok(html.includes("absoluteApproval: false"), "the export states that a shortlist is not approval");
  assert.match(html, /Design 1/, "the page stays blind");
});

test("a built pack is immutable and refuses a manifest whose renders changed", () => {
  const tmp = tmpdir();
  try {
    const out = path.join(tmp, "pack"); fs.mkdirSync(out);
    fs.writeFileSync(path.join(out, "index.html"), "<!doctype html>");
    const manifest = path.join(tmp, "manifest.json");
    fs.writeFileSync(manifest, JSON.stringify({ schema: "republic.art.gallery/1", screen: "Executive", version: 8, widths: [1440],
      candidates: [{ id: "design-1", files: { 1440: FILES[0].path } }, { id: "design-2", files: { 1440: FILES[1].path } }] }));
    assert.throws(() => S.buildGallery(manifest, out), /packs are immutable/, "an existing pack cannot be rebuilt in place");

    const out2 = path.join(tmp, "pack2");
    const forged = path.join(tmp, "forged.json");
    fs.writeFileSync(forged, JSON.stringify({ schema: "republic.art.gallery/1", screen: "Executive", version: 9, widths: [1440],
      candidates: [{ id: "design-1", files: { 1440: FILES[0].path }, sha256: { 1440: "0".repeat(64) } }, { id: "design-2", files: { 1440: FILES[1].path } }] }));
    assert.throws(() => S.buildGallery(forged, out2), /changed after the manifest was written/, "the digest is measured from the bytes");

    const built = S.buildGallery(manifest, out2);
    assert.match(built.manifest, /^sha256:[a-f0-9]{64}$/, "a build records the manifest digest");
    assert.equal(JSON.parse(fs.readFileSync(path.join(out2, "gallery.json"), "utf8")).manifest, built.manifest);
    assert.ok(fs.readFileSync(path.join(out2, "index.html"), "utf8").includes(built.manifest), "the page and the pack name the same manifest");
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("ties, rejections, favourites and component marks are persisted as separate channels", () => {
  const tmp = tmpdir();
  const ledger = path.join(tmp, "ledger.jsonl");
  try {
    const tied = galleryDoc({ finals: [{ a: "design-1", b: "design-2", choice: "tie" }], manifest: undefined });
    const got = F.ingest(tied, { ledger });
    assert.equal(got.ok, true);
    const mem = F.memory(ledger);
    assert.equal(mem.counts.preferences, 0, "a tie is not a preference");
    assert.equal(mem.counts.ties, 1);
    assert.equal(mem.counts.favorites, 2, "both shortlisted designs are kept");
    assert.equal(mem.counts.good, 2, "component marks survive");
    assert.equal(mem.counts.rejected, 0, "a shortlist is not a rejection");
    assert.equal(mem.favorites[0].components.artwork, "good");

    const none = { schema: "republic.art.studio/1", decisions: [{ id: "p001", screen: "Executive", choice: "neither",
      left: { path: FILES[0].path, sha256: FILES[0].sha256 }, right: { path: FILES[1].path, sha256: FILES[1].sha256 } }] };
    assert.equal(F.ingest(none, { ledger }).ok, true);
    const after = F.memory(ledger);
    assert.equal(after.counts.rejected, 2, "both rejected sides are remembered");
    assert.equal(after.counts.preferences, 0);

    const rejectedAll = galleryDoc({ favorites: [], finals: [], rejectedAll: true, manifest: undefined });
    assert.equal(F.ingest(rejectedAll, { ledger }).ok, true);
    assert.equal(F.memory(ledger).counts.rejected, 5, "rejecting the whole gallery remembers every design");
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("the ledger is append-only, hash-chained and does not count one session twice", () => {
  const tmp = tmpdir();
  const ledger = path.join(tmp, "ledger.jsonl");
  try {
    const pack = path.join(tmp, "pack.json");
    const doc = galleryDoc();
    fs.writeFileSync(pack, JSON.stringify({ manifest: S.manifestDigestOf(doc) }));
    const bound = galleryDoc({}, pack);

    assert.equal(F.ingest(bound, { ledger }).duplicate, false);
    assert.equal(F.ingest(bound, { ledger }).duplicate, true, "the same session's same verdict is not counted again");
    assert.equal(F.read(ledger).length, 1);
    assert.equal(F.verify(ledger).ok, true);

    const other = galleryDoc({}, pack);
    other.session.id = "session-t1-def";
    assert.equal(F.ingest(other, { ledger }).duplicate, false);
    const chain = F.verify(ledger);
    assert.equal(chain.ok, true);
    assert.equal(chain.entries, 2);

    const lines = fs.readFileSync(ledger, "utf8").split("\n").filter(Boolean);
    const tampered = JSON.parse(lines[0]); tampered.channels.favorites[0].id = "design-9";
    fs.writeFileSync(ledger, [JSON.stringify(tampered), lines[1]].join("\n") + "\n");
    const bad = F.verify(ledger);
    assert.equal(bad.ok, false, "an edited entry is detected");
    assert.match(bad.errors.join(" "), /changed after it was written/);

    fs.writeFileSync(ledger, lines[1] + "\n");
    assert.equal(F.verify(ledger).ok, false, "a removed entry breaks the chain, not just the count");
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("the owner's written gallery-v7 record is a shortlist with component evidence, never approval", () => {
  const tmp = tmpdir();
  const ledger = path.join(tmp, "ledger.jsonl");
  try {
    const record = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/qa/art-director/owner-feedback/executive-v7.json"), "utf8"));
    const got = F.ingestOwnerRecord(Object.assign({}, record, { manifest: "qa-report/does-not-exist/gallery-manifest.json" }), { ledger });
    assert.equal(got.verification, "pack-missing", "a record is not called pack-verified when the pack is absent");
    const mem = F.memory(ledger);
    assert.deepEqual(mem.favorites.map(f => f.id).sort(), ["design-2", "design-4", "design-7"]);
    assert.equal(mem.favorites.find(f => f.id === "design-2").components.artwork, "good");
    assert.equal(mem.favorites.find(f => f.id === "design-7").components.layout, "good");
    assert.equal(mem.counts.preferences, 0, "no finalist comparison is invented");
    assert.equal(mem.counts.rejected, 0, "no blanket rejection is invented");
    assert.equal(mem.counts.good, 3, "the marks the owner wrote are preserved");
    assert.throws(() => F.ingestOwnerRecord(Object.assign({}, record, { absoluteApproval: true }), { ledger }), /not approval/);
    assert.throws(() => F.ingestOwnerRecord(Object.assign({}, record, { transcript: "" }), { ledger }), /transcript/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

const structure = over => Object.assign({ nodes: 200, blocks: 10, columns: 2, height: 1500, firstHeading: "The Republic",
  heads: ["The Republic", "Decisions"] }, over);
const design = (id, over = {}, suf) => ({ id, screen: "Executive", dir: id.slice(-1), structure: structure(over),
  sha256: { 1440: (suf || "a").repeat(64) } });

test("the archive keeps one elite per measured composition and calls a recolour a recolour", () => {
  const a = design("exec-A", {}, "a"), b = design("exec-B", {}, "b"), c = design("exec-C", { columns: 4, blocks: 24, height: 3200, nodes: 420 }, "c");
  assert.equal(A.layoutDistance(A.describe(a.structure), A.describe(b.structure)), 0, "same structure, zero distance");
  const same = A.build([a, b]);
  assert.equal(same.filled, 1, "two designs with one composition fill one niche");
  assert.equal(same.cells[0].members.length, 2);
  assert.equal(same.cells[0].recolors, 2, "the pair is reported as a recolour, not new composition");
  const two = A.build([a, b, c]);
  assert.equal(two.filled, 2, "a genuinely different structure opens a new niche");
  assert.ok(A.layoutDistance(A.describe(a.structure), A.describe(c.structure)) > 0.05);
  const niches = A.nextNiches(two, 6);
  assert.ok(niches.length > 0 && niches.every(n => !two.cells.some(k => k.key === n.cell)), "empty niches are proposals, never filled ones");
});

test("archive fitness is the owner's evidence: a rejected design never wins its niche", () => {
  const a = design("exec-A", {}, "a"), b = design("exec-B", {}, "b");
  const rejected = { rejected: [{ sha256: { 1440: a.sha256["1440"] }, reason: "neither" }] };
  const arch = A.build([a, b], rejected);
  assert.equal(arch.cells[0].elite.id, "exec-B", "the rejected member is not the elite");
  assert.equal(arch.cells[0].elite.support, 0);
  const kept = A.build([a, b], { favorites: [{ sha256: { 1440: b.sha256["1440"] } }] });
  assert.equal(kept.cells[0].elite.id, "exec-B");
  assert.equal(kept.cells[0].elite.support, 1, "a shortlist counts as one kept observation, not as approval");
});

test("synthesis uses only components the owner marked good, and refuses without evidence", () => {
  const a = design("exec-A", {}, "a"), c = design("exec-C", { columns: 4, blocks: 24, height: 3200 }, "c");
  const none = A.synthesize([a, c], {});
  assert.deepEqual(none.components, []);
  assert.match(none.reason, /no component has positive owner evidence/);

  const marks = [
    { component: "artwork", mark: "good", sha256: { 1440: a.sha256["1440"] }, session: "session-t1-abc" },
    { component: "layout", mark: "good", sha256: { 1440: c.sha256["1440"] }, session: "session-t1-abc" },
  ];
  const got = A.synthesize([a, c], { componentMarks: marks });
  assert.deepEqual(got.components.map(x => x.component).sort(), ["artwork", "layout"]);
  assert.equal(got.components.find(x => x.component === "artwork").from.id, "exec-A");
  assert.equal(got.components.find(x => x.component === "layout").from.id, "exec-C");

  const conflicted = marks.concat([{ component: "layout", mark: "poor", sha256: { 1440: c.sha256["1440"] } }]);
  const refused = A.synthesize([a, c], { componentMarks: conflicted });
  assert.deepEqual(refused.components.map(x => x.component), ["artwork"], "a poor mark disqualifies that component");
});

test("an explicitly rejected design is never an elite and its components are never synthesized", () => {
  const a = design("exec-A", {}, "a"), b = design("exec-B", {}, "b");
  const shaA = a.sha256["1440"];
  const mem = { favorites: [{ sha256: { 1440: shaA } }], rejected: [{ sha256: { 1440: shaA } }] };
  const arch = A.build([a, b], mem);
  assert.equal(arch.cells[0].elite.id, "exec-B", "support cannot outrank an explicit rejection");
  assert.equal(arch.cells[0].elite.rejected, false);
  const exhausted = A.build([a], mem);
  assert.equal(exhausted.cells[0].elite, null, "a niche whose only design was rejected has no elite");
  assert.deepEqual(exhausted.exhausted, [exhausted.cells[0].key]);

  const synth = A.synthesize([a], { rejected: mem.rejected,
    componentMarks: [{ component: "artwork", mark: "good", sha256: { 1440: shaA } }] });
  assert.deepEqual(synth.components, [], "a rejected design cannot lend a component");
});

test("a preference is credited to the side the owner chose, not always to a", () => {
  const a = design("exec-A", {}, "a"), b = design("exec-B", {}, "b");
  const mem = { preferences: [{ a: a.sha256["1440"], b: b.sha256["1440"], winner: "b" }] };
  const arch = A.build([a, b], mem);
  assert.equal(arch.cells[0].elite.id, "exec-B", "a win for b is not a win for a");
  assert.equal(arch.cells[0].elite.support, 2);
  const reversed = A.build([a, b], { preferences: [{ a: a.sha256["1440"], b: b.sha256["1440"], winner: "a" }] });
  assert.equal(reversed.cells[0].elite.id, "exec-A");
});

test("the archive refuses to describe an unmeasured design and keeps workspaces apart", () => {
  assert.equal(A.describe(undefined), null, "a missing structure has no composition");
  const unmeasured = A.build([{ id: "exec-X", screen: "Executive" }]);
  assert.equal(unmeasured.filled, 0);
  assert.equal(unmeasured.skipped.length, 1, "it is reported as unclassified, not filed as a valid niche");
  const a = design("exec-A", {}, "a"), other = Object.assign(design("courts-A", {}, "c"), { screen: "Courts" });
  const arch = A.build([a, other]);
  assert.equal(arch.filled, 2, "the same shape in another workspace is another niche");
  assert.deepEqual(arch.cells.map(c => c.screen).sort(), ["Courts", "Executive"]);
});

test("a sessionless legacy verdict is still not counted twice", () => {
  const tmp = tmpdir();
  const ledger = path.join(tmp, "ledger.jsonl");
  try {
    const doc = galleryDoc();
    assert.equal(F.ingest(doc, { ledger }).duplicate, false);
    assert.equal(F.ingest(doc, { ledger }).duplicate, true, "the verdict digest deduplicates a repeated export");
    assert.equal(F.read(ledger).length, 1);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("memory refuses a ledger whose chain was edited, and owner records must match the published bytes", () => {
  const tmp = tmpdir();
  const ledger = path.join(tmp, "ledger.jsonl");
  try {
    F.ingest(galleryDoc(), { ledger });
    const lines = fs.readFileSync(ledger, "utf8").split("\n").filter(Boolean);
    const tampered = JSON.parse(lines[0]); tampered.channels.favorites = [];
    fs.writeFileSync(ledger, JSON.stringify(tampered) + "\n");
    assert.throws(() => F.memory(ledger), /failed verification/, "no learning from a broken chain");

    const manifest = path.join(tmp, "manifest.json");
    fs.writeFileSync(manifest, JSON.stringify({ manifest: "sha256:" + "a".repeat(64), widths: [1440],
      candidates: [{ id: "design-2", sha256: { 1440: FILES[0].sha256 }, files: { 1440: FILES[0].path } }] }));
    const record = { schema: "republic.art.owner-feedback/1", screen: "Executive", transcript: "fixture", absoluteApproval: false,
      favorites: [2], labels: { 2: "design-2" }, components: {}, images: { "design-2": { 1440: FILES[0].sha256 } }, manifest };
    const ok = F.ingestOwnerRecord(record, { ledger: path.join(tmp, "ok.jsonl") });
    assert.equal(ok.verification, "pack-verified", "matching bytes verify");
    assert.equal(ok.entry.channels.favorites.length, 1);
    const forged = F.ingestOwnerRecord(Object.assign({}, record, { images: { "design-2": { 1440: "0".repeat(64) } } }), { ledger: path.join(tmp, "bad.jsonl") });
    assert.equal(forged.ok, false, "a render that is not the reviewed one abstains");
    assert.equal(forged.verification, "pack-mismatch");
    assert.ok(!fs.existsSync(path.join(tmp, "bad.jsonl")));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
