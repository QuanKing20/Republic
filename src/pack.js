"use strict";
// Save packing (src/pack.js). Long careers outgrow the browser's ~5 MB localStorage quota: the state of a
// 35-year career is about 5.5 MB of JSON. Saves are therefore stored packed, and read back transparently.
//
// The format is deliberately small, synchronous and dependency-free so it works from file:// in every browser:
//   "RPP1:" + base64( uint32 original byte length + LZSS tokens )
// LZSS: a 64 KB window, matches of 4..258 bytes, 8 tokens per flag byte. Packing is deterministic
// (no random numbers, no clock), so the same game always packs to the same text.
//
// Nothing here touches GAME state. If stored text is damaged, unpackText returns null and the caller reports a
// damaged save instead of loading something half-read.
const PK_PREFIX = "RPP1:", PK_MIN = 4, PK_MAX = 258, PK_WINDOW = 65535, PK_CHAIN = 12, PK_HASH = 1 << 16, PK_STRIDE = 32, PK_RING = 1 << 16;
// A decoder must never trust the length in a header: a damaged 30-byte save could otherwise ask the browser to
// allocate hundreds of megabytes before the checksum ever runs. Two bounds apply: one token can expand at most
// 258 bytes from 3 bytes (8 tokens share a flag byte, so ~83x overall), and no real save reaches this ceiling.
const PK_EXPAND = 83, PK_MAXOUT = 96 * 1024 * 1024;
// Scratch buffers are reused between saves: a packed autosave runs every quarter, and allocating ~30 MB of
// typed arrays each time would show up as a garbage-collection pause in a long career.
const PK_SCR = { ub: null, lz: null, prev: null, head: null };
// Bytes are stored 15 bits per character (so the text never contains a lone surrogate, which some browsers
// would corrupt) rather than base64: 6.7% overhead instead of 33%, and no extra pass.

function pkUtf8(s) {
  const need = s.length + (s.length >> 2) + 16;
  let b = PK_SCR.ub && PK_SCR.ub.length >= need ? PK_SCR.ub : (PK_SCR.ub = new Uint8Array(need));
  // Native UTF-8 encoding preserves the legacy byte stream for well-formed strings.
  // Keep the original path for old engines and arbitrary malformed input.
  if(typeof TextEncoder==="function"&&typeof s.isWellFormed==="function"&&s.isWellFormed()){
    const enc=new TextEncoder();if(typeof enc.encodeInto==="function"){
      let r=enc.encodeInto(s,b);if(r.read!==s.length){b=PK_SCR.ub=new Uint8Array(s.length*3+16);r=enc.encodeInto(s,b)}
      if(r.read===s.length)return b.subarray(0,r.written);
    }
  }
  let o = 0;
  const grow = n => { if (o + n < b.length) return; const c = new Uint8Array(Math.max(b.length * 2, o + n + 16)); c.set(b.subarray(0, o)); b = PK_SCR.ub = c; };
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c < 0x80) { grow(1); b[o++] = c; }
    else if (c < 0x800) { grow(2); b[o++] = 0xc0 | (c >> 6); b[o++] = 0x80 | (c & 63); }
    else if (c >= 0xd800 && c < 0xdc00 && i + 1 < s.length) {
      const d = s.charCodeAt(++i); c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00);
      grow(4); b[o++] = 0xf0 | (c >> 18); b[o++] = 0x80 | ((c >> 12) & 63); b[o++] = 0x80 | ((c >> 6) & 63); b[o++] = 0x80 | (c & 63);
    } else { grow(3); b[o++] = 0xe0 | (c >> 12); b[o++] = 0x80 | ((c >> 6) & 63); b[o++] = 0x80 | (c & 63); }
  }
  return b.subarray(0, o);
}
function pkStr(b) {
  let s = "", buf = [];
  for (let i = 0; i < b.length;) {
    const c = b[i++];
    if (c < 0x80) buf.push(c);
    else if (c < 0xc0) buf.push(0xfffd);
    else if (c < 0xe0) { const c2 = b[i++] || 0; buf.push(((c & 31) << 6) | (c2 & 63)); }
    else if (c < 0xf0) { const c2 = b[i++] || 0, c3 = b[i++] || 0; buf.push(((c & 15) << 12) | ((c2 & 63) << 6) | (c3 & 63)); }
    else {
      const c2 = b[i++] || 0, c3 = b[i++] || 0, c4 = b[i++] || 0; const cp = (((c & 7) << 18) | ((c2 & 63) << 12) | ((c3 & 63) << 6) | (c4 & 63)) - 0x10000;
      buf.push(0xd800 + (cp >> 10), 0xdc00 + (cp & 1023));
    }
    if (buf.length > 8192) { s += String.fromCharCode.apply(null, buf); buf = []; }
  }
  return buf.length ? s + String.fromCharCode.apply(null, buf) : s;
}
function pk15(bytes) {
  const n = bytes.length, u = new Uint16Array(Math.ceil(n * 8 / 15) + 1);
  let k = 0, acc = 0, bits = 0;
  for (let i = 0; i < n; i++) {
    acc = (acc << 8) | bytes[i]; bits += 8;
    while (bits >= 15) { bits -= 15; u[k++] = (acc >> bits) & 0x7fff; acc &= (1 << bits) - 1; }
  }
  if (bits) u[k++] = (acc << (15 - bits)) & 0x7fff;
  let s = "";
  for (let i = 0; i < k; i += 4096) s += String.fromCharCode.apply(null, u.subarray(i, Math.min(i + 4096, k)));
  return s;
}
function pkUn15(s) {
  const out = new Uint8Array(Math.ceil(s.length * 15 / 8));
  let a = 0, bits = 0, o = 0;
  for (let i = 0; i < s.length; i++) {
    const v = s.charCodeAt(i); if (v > 0x7fff) return null;
    a = ((a << 15) | v) & 0x3fffff; bits += 15;
    while (bits >= 8) { bits -= 8; out[o++] = (a >> bits) & 255; }
    a &= (1 << bits) - 1;
  }
  return out.subarray(0, o);
}
// FNV-1a over the bytes: a damaged payload must be refused, never decoded into a half-read game.
function pkSum(b) { let h = 0x811c9dc5; for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
function pkLz(src) {
  const n = src.length;
  const need = (n >> 1) + 72;
  let out = PK_SCR.lz && PK_SCR.lz.length >= need ? PK_SCR.lz : (PK_SCR.lz = new Uint8Array(need));
  const grow = k => { if (out.length >= k) return; let c = new Uint8Array(Math.max(out.length * 2, k)); c.set(out); out = PK_SCR.lz = c; };
  let w = 0;
  out[w++] = n & 255; out[w++] = (n >> 8) & 255; out[w++] = (n >> 16) & 255; out[w++] = (n >>> 24) & 255;
  const sum = pkSum(src);
  out[w++] = sum & 255; out[w++] = (sum >>> 8) & 255; out[w++] = (sum >>> 16) & 255; out[w++] = (sum >>> 24) & 255;
  const head = (PK_SCR.head || (PK_SCR.head = new Int32Array(PK_HASH))).fill(-1);
  // Absolute positions in head/prev, modulo-addressed links. No live predecessor can alias
  // a newer position: every usable distance is strictly less than PK_RING. The distance
  // guard runs before reading a link. Reinitialized heads isolate successive saves.
  const prev = PK_SCR.prev || (PK_SCR.prev = new Int32Array(PK_RING));
  // No token is shorter than four bytes. Mix the complete minimum prefix so
  // similar JSON keys compete for fewer unrelated entries in the bounded chain.
  const h4 = p => Math.imul((src[p] << 24) | (src[p + 1] << 16) | (src[p + 2] << 8) | src[p + 3], 0x9e3779b1) >>> 16;
  let flagsAt = w; out[w++] = 0; let flags = 0, bit = 0, i = 0;
  while (i < n) {
    let bestLen = 0, bestDist = 0;
    if (i + PK_MIN <= n) {
      let c = head[h4(i)], chain = 0;
      const maxLen = Math.min(PK_MAX, n - i);
      while (c >= 0 && chain++ < PK_CHAIN) {
        const dist = i - c;
        if (dist > PK_WINDOW) break;
        if (src[c + bestLen] === src[i + bestLen]) {
          let l = 0;
          while (l < maxLen && src[c + l] === src[i + l]) l++;
          if (l > bestLen) { bestLen = l; bestDist = dist; if (l >= maxLen) break; }
        }
        c = prev[c & (PK_RING - 1)];
      }
    }
    if (bestLen >= PK_MIN) {
      const len = Math.min(bestLen, PK_MAX), d = bestDist - 1;
      grow(w + 3);
      out[w++] = len - PK_MIN; out[w++] = d >> 8; out[w++] = d & 255;
      flags |= 1 << bit;
      // Index a long match sparsely: inserting every position costs most of the packing time and buys little.
      const step = len > 32 ? PK_STRIDE : 1;
      for (let k = 0; k < len; k += step) { const p = i + k; if (p + 3 < n) { const h = h4(p); prev[p & (PK_RING - 1)] = head[h]; head[h] = p; } }
      i += len;
    } else {
      grow(w + 1);
      out[w++] = src[i];
      if (i + 3 < n) { const h = h4(i); prev[i & (PK_RING - 1)] = head[h]; head[h] = i; }
      i++;
    }
    if (++bit === 8) { out[flagsAt] = flags; flags = 0; bit = 0; flagsAt = w; grow(w + 1); out[w++] = 0; }
  }
  if (bit) out[flagsAt] = flags; else w = flagsAt;
  return out.subarray(0, w);
}
// First pass: walk the token stream without allocating anything. It accepts only a stream that is structurally
// sound, produces exactly the byte count its header claims, and uses every byte it was given. This is what makes
// a damaged save cheap to refuse: nothing is allocated until the stream has been fully validated.
//   chars is the length of the 15-bit text the bytes came from. The encoding pads the final character with zero
//   bits, so the byte stream may end with at most one zero byte; anything else was appended, not written by us.
function pkClaim(b, chars) {
  if (!b || b.length < 8) return null;
  const len = (b[0] | (b[1] << 8) | (b[2] << 16) | ((b[3] << 24) >>> 0)) >>> 0;
  const sum = (b[4] | (b[5] << 8) | (b[6] << 16) | ((b[7] << 24) >>> 0)) >>> 0;
  if (len > PK_MAXOUT) return null;
  // the most this many bytes can legitimately expand to
  if (len > (b.length - 8) * PK_EXPAND + 16) return null;
  let i = 8, o = 0;
  while (i < b.length && o < len) {
    const flags = b[i++];
    for (let k = 0; k < 8 && o < len; k++) {
      if (flags >> k & 1) {
        if (i + 2 >= b.length) return null;
        const l = b[i++] + PK_MIN, d = ((b[i++] << 8) | b[i++]) + 1;
        if (d > o) return null; // a match cannot copy from before the start of the output
        o += Math.min(l, len - o);
      } else { if (i >= b.length) return null; o++; i++; }
    }
  }
  // Canonical: the token stream ends exactly here, and the 15-bit text has exactly the characters those token
  // bytes need. The only tolerated remainder is the zero byte produced by the 15-bit padding. Anything else was
  // appended after the save was written, so the save is refused.
  const tail = b.length - i;
  if (o !== len || tail > 1 || (tail === 1 && b[i] !== 0)) return null;
  if (chars != null && chars !== Math.ceil(i * 8 / 15)) return null;
  return { len, sum };
}
function pkUnLz(b, chars) {
  const claim = pkClaim(b, chars);
  if (!claim) return null;
  const len = claim.len;
  const out = new Uint8Array(len);
  let i = 8, o = 0;
  while (i < b.length && o < len) {
    const flags = b[i++];
    for (let k = 0; k < 8 && o < len; k++) {
      if (flags >> k & 1) {
        const l = b[i++] + PK_MIN, d = ((b[i++] << 8) | b[i++]) + 1;
        for (let j = 0; j < l && o < len; j++) out[o] = out[o - d], o++;
      } else out[o++] = b[i++];
    }
  }
  return pkSum(out) === claim.sum ? out : null;
}
// Pack a save text. Returns "" when the text is not worth packing (shorter than a kilobyte).
function packText(txt) {
  if (typeof txt !== "string" || txt.length < 1024) return "";
  try {
    const packed = PK_PREFIX + pk15(pkLz(pkUtf8(txt)));
    return packed.length < txt.length ? packed : "";
  } catch (e) { return ""; }
}
// Unpack stored text: packed saves are decoded, plain JSON (saves written before packing existed, and exports)
// is returned unchanged. Returns null when a packed value is damaged.
function unpackText(stored) {
  if (typeof stored !== "string") return null;
  if (stored.slice(0, PK_PREFIX.length) !== PK_PREFIX) return stored;
  try {
    const payload = stored.slice(PK_PREFIX.length);
    const bytes = pkUn15(payload);
    const raw = bytes && pkUnLz(bytes, payload.length);
    return raw ? pkStr(raw) : null;
  } catch (e) { return null; }
}
// True when the text looks like one of our packed saves (used by tests and by save-slot reporting).
const isPacked = s => typeof s === "string" && s.slice(0, PK_PREFIX.length) === PK_PREFIX;
