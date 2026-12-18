"use strict";
// Checkout-independent identity for the frozen base portrait index.
// Git stores assets/portraits/index.js with LF. On Windows, core.autocrlf may check it out as CRLF, so hashing the
// working-tree bytes directly produced a platform-specific pin (845b... on Windows CRLF, c723... on Linux LF).
// Canonical identity: decode UTF-8, normalize CRLF to LF, then hash those canonical bytes. The SHA-256 then matches
// the committed LF blob bytes on every platform, and the git blob SHA-1 is recorded as a second independent check.
const crypto = require("crypto");
const sha256 = buf => crypto.createHash("sha256").update(buf).digest("hex");
const sha1 = buf => crypto.createHash("sha1").update(buf).digest("hex");
function canonicalText(input) {
  const text = Buffer.isBuffer(input) ? input.toString("utf8") : String(input);
  return Buffer.from(text.replace(/\r\n/g, "\n"), "utf8");
}
function hashBaseIndex(input) {
  const raw = Buffer.isBuffer(input) ? input : Buffer.from(String(input), "utf8");
  const canonical = canonicalText(raw);
  return {
    canonical,
    sha256: sha256(canonical),
    gitBlob: sha1(Buffer.concat([Buffer.from("blob " + canonical.length + "\0", "ascii"), canonical])),
    workingTreeSha256: sha256(raw),
    workingTreeIsCrlf: raw.includes(Buffer.from("\r\n", "ascii"))
  };
}
module.exports = { canonicalText, sha256, sha1, hashBaseIndex };
