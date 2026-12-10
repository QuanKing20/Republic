"use strict";
// The archive adapter joins Lane 1's quality-diversity pack to the critic's own captures. It must never turn a stored
// producer field into an independent verdict, and it must name what is missing instead of guessing.
const test = require("node:test"), assert = require("node:assert");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { readPack, scoreArchive, REQUIRED } = require("../tools/qa/art-critic/archive-adapter");

function writePack() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "archive-pack-"));
  fs.writeFileSync(path.join(dir, "pack.json"), JSON.stringify({
    schema: "republic.art.gallery.pack/1", screen: "Executive", version: 7, viewport: { widths: [1440, 1920], height: 900 },
    structure: { A: { nodes: 287, blocks: 22, columns: 2, height: 4000, firstHeading: "State of the administration", heads: ["a", "b"] } },
    accessibility: { A: { controls: 19, focusable: 19, unnamed: 0, lowContrastTotal: 0 } },
    functional: { A: { rendered: true, clicked: true, changed: true } },
    rejects: [{ dir: "B", why: "1440px: the design scrolls sideways by 40px" }],
  }));
  fs.writeFileSync(path.join(dir, "gallery-manifest.json"), JSON.stringify({
    schema: "republic.art.gallery/1", screen: "Executive", version: 7,
    candidates: [
      { id: "design-1", dir: "A", file: "renders/A-1440.png", sha256: { 1440: "aa" } },
      { id: "design-2", dir: "B", file: "renders/B-1440.png", sha256: { 1440: "bb" } },
    ],
  }));
  return dir;
}

test("a pack is read through the producer's own layout, not a guessed one", () => {
  const pack = readPack(writePack());
  assert.equal(pack.screen, "Executive");
  assert.equal(pack.version, 7);
  assert.deepEqual(pack.candidates.map(c => c.dir), ["A", "B"]);
  assert.equal(pack.structure.A.blocks, 22);
  assert.equal(readPack(fs.mkdtempSync(path.join(os.tmpdir(), "empty-pack-"))), null);
});

test("without an independent capture every direction abstains and names what is missing", () => {
  const r = scoreArchive(readPack(writePack()), null);
  assert.equal(r.directions, 2);
  assert.equal(r.judged, 0);
  assert.equal(r.abstain, 2);
  assert.equal(r.agreementWithArchiveRejects, null);
  assert.deepEqual(r.rows[0].missing, REQUIRED);
  assert.ok(r.rows[0].missing.includes("clipped-region box heights"));
  assert.equal(r.rows[0].decision, "abstain");
});

test("a stored clean accessibility count is not an acceptance", () => {
  const pack = readPack(writePack());
  // The pack reports lowContrastTotal 0 and a working control for A. That is the producer's measurement, not a verdict.
  const r = scoreArchive(pack, null);
  assert.notEqual(r.rows[0].decision, "accept");
  assert.equal(r.rows[0].decision, "abstain");
});

test("a capture decides the direction, and disagreement with the archive's own reject is visible", () => {
  const pack = readPack(writePack());
  const captures = { cases: [
    { dir: "A", decision: "accept", functional: "pass", artistic: "pass", score: 1, fails: [], image: "executive-A-1440.png" },
    { dir: "B", decision: "reject", functional: "fail", artistic: "pass", score: 1,
      fails: [{ id: "overflow", action: "Constrain the wide child." }], image: "executive-B-1440.png" },
  ] };
  const r = scoreArchive(pack, captures);
  assert.equal(r.judged, 2);
  assert.equal(r.accept, 1);
  assert.equal(r.reject, 1);
  assert.equal(r.agreementWithArchiveRejects, 100);
  assert.deepEqual(r.rows[1].actions, ["Constrain the wide child."]);
  assert.equal(r.rows[1].archiveReject, "1440px: the design scrolls sideways by 40px");
});

test("a captured direction the critic revised counts against a clean archive entry", () => {
  const pack = readPack(writePack());
  const r = scoreArchive(pack, { cases: [
    { dir: "A", decision: "revise", functional: "pass", artistic: "fail", score: 0.83, fails: [{ id: "hierarchy", action: "Raise the heading step." }] },
    { dir: "B", decision: "reject", functional: "fail", artistic: "pass", score: 1, fails: [] },
  ] });
  assert.equal(r.agreementWithArchiveRejects, 50, "A was not rejected by the archive, so a revise disagrees");
  assert.equal(r.rows[0].decision, "revise");
});

test("the adapter never writes an owner label", () => {
  const r = scoreArchive(readPack(writePack()), null);
  const text = JSON.stringify(r);
  assert.ok(!/"(approved|rejectedByOwner|ownerVerdict)"/.test(text));
  assert.equal(r.schema, "republic.art.critic.archive/2");
});
