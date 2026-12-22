"use strict";
// CHAMBER 18: checkout-independent integrity for pinned source transfers.
// The canonical source is the exact LF Git blob. A working tree may hold that
// blob as LF (Linux, or -text attributes) or as a complete CRLF translation
// (Windows autocrlf); both are accepted. Mixed endings, lone CR, invalid UTF-8
// and any content change are rejected.
const crypto = require("node:crypto");
const manifest = require("./source-integrity.json");

function sha256(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function gitBlob(buf) {
  return crypto.createHash("sha1").update("blob " + buf.length + "\0").update(buf).digest("hex");
}

function canonicalLf(raw, label = "source") {
  if (!Buffer.isBuffer(raw)) throw new TypeError(label + ": expected a Buffer");
  if (!Buffer.from(raw.toString("utf8"), "utf8").equals(raw)) throw new Error(label + ": source is not valid UTF-8");
  let crlf = 0, lf = 0;
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === 0x0d) {
      if (raw[i + 1] !== 0x0a) throw new Error(label + ": lone carriage return at byte " + i);
      crlf++;
    } else if (raw[i] === 0x0a) {
      lf++;
    }
  }
  if (crlf && crlf !== lf) throw new Error(label + ": mixed line endings (" + crlf + " CRLF, " + (lf - crlf) + " LF)");
  if (!crlf) return raw;
  const out = Buffer.alloc(raw.length - crlf);
  for (let i = 0, j = 0; i < raw.length; i++, j++) {
    if (raw[i] === 0x0d) {
      out[j] = 0x0a;
      i++;
    } else {
      out[j] = raw[i];
    }
  }
  return out;
}

function toCrlf(lf) {
  return Buffer.from(lf.toString("utf8").replace(/\n/g, "\r\n"), "utf8");
}

function inspect(raw, entry, label = "source") {
  const lf = canonicalLf(raw, label);
  const sha = sha256(lf), blob = gitBlob(lf);
  const errors = [];
  if (sha !== entry.lfSha256) errors.push(label + ": canonical LF SHA-256 mismatch (actual " + sha + ", expected " + entry.lfSha256 + ")");
  if (blob !== entry.gitBlob) errors.push(label + ": Git blob SHA-1 mismatch (actual " + blob + ", expected " + entry.gitBlob + ")");
  return { ok: errors.length === 0, errors, lf, sha256: sha, gitBlob: blob, eol: raw.includes(0x0d) ? "crlf" : "lf" };
}

function verify(raw, entry, label = "source") {
  const result = inspect(raw, entry, label);
  if (!result.ok) throw new Error(result.errors.join("; "));
  return result;
}

module.exports = { manifest, sha256, gitBlob, canonicalLf, toCrlf, inspect, verify };
