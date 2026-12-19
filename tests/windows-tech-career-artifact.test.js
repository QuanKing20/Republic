"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { PIN, verifyArtifact } = require("../tools/qa/windows-tech-career/verify-artifact.cjs");

test("pins the exact delivered #415 integrated technology lab archive", () => {
  assert.deepEqual(PIN, {
    name: "Republic-Integrated-Technology-Lab.zip",
    bytes: 19620413,
    sha256: "c8332613c3495dcacb325e7a888f830f3d540ec46aa8c0fc8d00a7f3ee79b46e",
  });
});

test("fails closed when the artifact is missing", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wintech-pin-"));
  try {
    const r = verifyArtifact(path.join(dir, PIN.name));
    assert.equal(r.ok, false);
    assert.equal(r.reason, "missing");
    assert.equal(r.pin.sha256, PIN.sha256);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("rejects wrong size even if the file exists", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wintech-pin-"));
  try {
    const f = path.join(dir, PIN.name);
    fs.writeFileSync(f, "not the lab");
    const r = verifyArtifact(f);
    assert.equal(r.ok, false);
    assert.equal(r.reason, "size_mismatch");
    assert.equal(r.actual_bytes, Buffer.byteLength("not the lab"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("rejects exact-size but wrong-content substitute", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wintech-pin-"));
  try {
    const f = path.join(dir, PIN.name);
    const fd = fs.openSync(f, "w");
    fs.ftruncateSync(fd, PIN.bytes);
    fs.closeSync(fd);
    const r = verifyArtifact(f);
    assert.equal(r.ok, false);
    assert.equal(r.reason, "sha256_mismatch");
    assert.equal(r.actual_bytes, PIN.bytes);
    assert.match(r.actual_sha256, /^[0-9a-f]{64}$/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
