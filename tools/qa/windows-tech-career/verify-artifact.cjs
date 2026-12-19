#!/usr/bin/env node
"use strict";
// Fail-closed identity check for the exact #415 Republic Integrated Technology Lab ZIP.
const fs = require("node:fs");
const crypto = require("node:crypto");
const path = require("node:path");

const PIN = Object.freeze({
  name: "Republic-Integrated-Technology-Lab.zip",
  bytes: 19620413,
  sha256: "c8332613c3495dcacb325e7a888f830f3d540ec46aa8c0fc8d00a7f3ee79b46e",
});

function sha256File(file) {
  const hash = crypto.createHash("sha256");
  const fd = fs.openSync(file, "r");
  try {
    const buf = Buffer.allocUnsafe(1024 * 1024);
    let n;
    while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) hash.update(buf.subarray(0, n));
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest("hex");
}

function verifyArtifact(file) {
  const resolved = path.resolve(file);
  let st;
  try {
    st = fs.statSync(resolved);
  } catch (e) {
    return { ok: false, pin: PIN, path: resolved, reason: "missing", error: e.code || String(e) };
  }
  if (!st.isFile()) return { ok: false, pin: PIN, path: resolved, reason: "not_a_file" };
  if (st.size !== PIN.bytes) {
    return { ok: false, pin: PIN, path: resolved, reason: "size_mismatch", actual_bytes: st.size };
  }
  const actual = sha256File(resolved);
  if (actual !== PIN.sha256) {
    return { ok: false, pin: PIN, path: resolved, reason: "sha256_mismatch", actual_bytes: st.size, actual_sha256: actual };
  }
  return { ok: true, pin: PIN, path: resolved, actual_bytes: st.size, actual_sha256: actual };
}

if (require.main === module) {
  const [file] = process.argv.slice(2);
  if (!file) {
    console.error(JSON.stringify({ ok: false, pin: PIN, reason: "usage: node tools/qa/windows-tech-career/verify-artifact.cjs <path-to-zip>" }, null, 2));
    process.exitCode = 2;
  } else {
    const result = verifyArtifact(file);
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.ok ? 0 : 1;
  }
}

module.exports = { PIN, sha256File, verifyArtifact };
