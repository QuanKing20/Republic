"use strict";
// CHAMBER 18: checkout-independent source-integrity guard, pinned source attributes and negative controls.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const root = path.join(__dirname, "..");
const integrity = require("../tools/qa/source-integrity");

test("V8 source integrity validates LF and complete CRLF checkouts of every pinned V7 source", () => {
  for (const [f, entry] of Object.entries(integrity.manifest.files)) {
    const raw = fs.readFileSync(path.join(root, f));
    const actual = integrity.verify(raw, entry, f);
    const lf = integrity.canonicalLf(raw, f);
    const crlf = integrity.toCrlf(lf);
    assert.equal(actual.sha256, entry.lfSha256, f + " working-tree canonical LF hash");
    assert.equal(actual.gitBlob, entry.gitBlob, f + " working-tree Git blob");
    assert.equal(integrity.verify(lf, entry, f).sha256, entry.lfSha256, f + " LF checkout");
    const crlfResult = integrity.verify(crlf, entry, f);
    assert.equal(crlfResult.sha256, entry.lfSha256, f + " CRLF checkout canonicalizes to the LF hash");
    assert.equal(crlfResult.gitBlob, entry.gitBlob, f + " CRLF checkout canonicalizes to the LF Git blob");
    assert.equal(crlfResult.eol, "crlf", f + " CRLF form detected");
    assert.equal(integrity.sha256(crlf), entry.crlfSha256, f + " recorded CRLF raw hash");
    assert.notEqual(integrity.sha256(lf), integrity.sha256(crlf), f + " raw byte hashes differ by checkout EOL");
  }
});

test("V8 source-integrity manifest records the exact upstream pins verified for each source", () => {
  const pins = {
    "src/lg-paper.css": "7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f",
    "src/ui.js": "7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f",
    "src/screens.js": "7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f",
    "src/ui3.css": "7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f",
    "src/ui4.css": "7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f",
    "src/menu.js": "b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461",
    "index.html": "e1c3474e8ccd2aa9b0cd01934afe8762ad8e9f5b"
  };
  const build = fs.readFileSync(path.join(root, "tools/qa/comparison-v7/build.py"), "utf8");
  assert.deepEqual(Object.keys(integrity.manifest.files).sort(), Object.keys(pins).sort());
  for (const [f, commit] of Object.entries(pins)) {
    assert.equal(integrity.manifest.files[f].upstream.commit, commit, f + " upstream commit pin");
    if (f !== "index.html") assert.ok(build.includes("'" + commit + "'"), f + " upstream pin must also be in the V7 build");
  }
});

test("V8 pinned source files carry -text attributes so fresh Windows and Linux checkouts preserve the LF blob", () => {
  const lines = fs.readFileSync(path.join(root, ".gitattributes"), "utf8").split(/\r?\n/).map(line => line.trim());
  for (const f of Object.keys(integrity.manifest.files)) {
    assert.ok(lines.includes(f + " -text"), f + " must be pinned -text in .gitattributes");
  }
});

test("V8 source integrity rejects changed content, mixed endings, lone CR, invalid UTF-8 and wrong Git blobs", () => {
  const file = "src/lg-paper.css", entry = integrity.manifest.files[file];
  const canonical = integrity.canonicalLf(fs.readFileSync(path.join(root, file)), file);
  const text = canonical.toString("utf8");
  assert.throws(() => integrity.verify(Buffer.from(text.replace("\n", "\r\n"), "utf8"), entry, file), /mixed line endings/);
  assert.throws(() => integrity.verify(Buffer.from(text.replace("\n", "\r"), "utf8"), entry, file), /lone carriage return/);
  assert.throws(() => integrity.verify(Buffer.from([0xff, 0xfe, 0x00]), entry, file), /not valid UTF-8/);
  assert.throws(() => integrity.verify(Buffer.concat([canonical, Buffer.from("/* tampered */\n")]), entry, file), /SHA-256 mismatch/);
  for (const [f, e] of Object.entries(integrity.manifest.files)) {
    const base = Buffer.from(integrity.canonicalLf(fs.readFileSync(path.join(root, f)), f));
    const tampered = Buffer.from(base);
    tampered[0] ^= 1;
    assert.throws(() => integrity.verify(tampered, e, f), /SHA-256 mismatch/, f + " one-byte content change must fail");
    assert.throws(() => integrity.verify(base, { ...e, gitBlob: "0".repeat(40) }, f), /Git blob SHA-1 mismatch/, f + " wrong blob pin must fail");
  }
});
