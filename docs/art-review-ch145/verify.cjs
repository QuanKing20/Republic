#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');

const pkg = __dirname;
const root = path.resolve(pkg, '../..');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const d = JSON.parse(fs.readFileSync(path.join(pkg, 'verdicts.json'), 'utf8'));

function jpegSize(buf) {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xFF) { i++; continue; }
    const m = buf[i + 1];
    if (m === 0xD8 || m === 0xD9) { i += 2; continue; }
    const len = buf.readUInt16BE(i + 2);
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  throw new Error('no JPEG SOF marker');
}

assert.equal(d.schema, 'republic-art-review-ch145/1');
assert.equal(d.pin, 'aa9614abc6947886206272fddb882d678404b88d');
assert.equal(d.branch, 'freebuff/ch145-art-review-1222');

const famKeys = ['civic4301', 'civic4302', 'civic4303', 'studio0038', 'studio0039', 'studio0044'];
assert.deepEqual(Object.keys(d.families).sort(), [...famKeys].sort());
const rank = { PASS: 0, ADVISORY: 1, HOLD: 2 };
const seen = new Set();
let targetCount = 0, neighborCount = 0, priorCount = 0;

for (const [key, f] of Object.entries(d.frames)) {
  assert.match(f.sha256, /^[0-9a-f]{64}$/, key);
  assert(!seen.has(f.sha256), 'duplicate hash ' + key);
  seen.add(f.sha256);
  assert(Number.isInteger(f.bytes) && f.bytes > 0, key);
  assert.equal(f.width * 5, f.height * 4, key + ' must be 4:5');
  assert(f.width >= 640 && f.height >= 800, key + ' native bounds');
  assert.equal(f.format, 'WEBP VP8', key);
  assert.equal(f.aspect, '4:5', key);
  assert(['target', 'neighbor', 'prior-baseline'].includes(f.role), key);
  if (f.role === 'prior-baseline') {
    assert.equal(f.status, 'superseded-baseline', key);
    assert.equal(f.verdict, null, key);
    priorCount++;
  } else {
    assert(['PASS', 'ADVISORY', 'HOLD'].includes(f.verdict), key);
    if (f.role === 'target') targetCount++; else neighborCount++;
  }
  if (f.crop) {
    const [x, y, cw, ch] = f.crop;
    assert(x >= 0 && y >= 0 && x + cw <= f.sourceSize[0] && y + ch <= f.sourceSize[1], key + ' crop bounds');
    assert.equal(cw, f.width, key + ' crop width');
    assert.equal(ch, f.height, key + ' crop height');
    assert.equal(f.upscaled, false, key + ' upscaled');
  } else {
    assert(f.role === 'neighbor' || f.role === 'prior-baseline', key + ' manifest metadata');
  }
}
assert.equal(targetCount, 26);
assert.equal(neighborCount, 16);
assert.equal(priorCount, 5);
assert.equal(Object.keys(d.frames).length, 47);

for (const fam of famKeys) {
  const F = d.families[fam];
  assert(['PASS', 'ADVISORY', 'HOLD'].includes(F.verdict), fam);
  assert(Array.isArray(F.targets) && F.targets.length > 0, fam);
  assert(Array.isArray(F.neighbors) && Array.isArray(F.priorBaselines), fam);
  for (const id of F.targets) assert(d.frames[id] && d.frames[id].family === fam && d.frames[id].role === 'target', id);
  for (const id of F.neighbors) assert(d.frames[id] && d.frames[id].family === fam && d.frames[id].role === 'neighbor', id);
  for (const id of F.priorBaselines) assert(d.frames[id] && d.frames[id].family === fam && d.frames[id].role === 'prior-baseline', id);
  const frameIds = Object.keys(d.frames).filter(k => d.frames[k].family === fam && d.frames[k].role !== 'prior-baseline');
  assert.deepEqual(frameIds.sort(), [...F.targets, ...F.neighbors].sort(), fam + ' frame membership');
  const maxRank = Math.max(...frameIds.map(k => rank[d.frames[k].verdict]));
  assert.equal(rank[F.verdict], maxRank, fam + ' family verdict equals worst frame');
}

function counts(role) {
  const c = { PASS: 0, ADVISORY: 0, HOLD: 0 };
  for (const f of Object.values(d.frames)) if (f.role === role) c[f.verdict]++;
  return c;
}
const tc = counts('target');
assert.deepEqual(d.summary.targetVerdicts, tc);
assert.deepEqual(d.summary.neighborVerdicts, counts('neighbor'));
assert.equal(d.summary.targetPaintings, 26);
assert.equal(d.summary.unchangedNeighbors, 16);
assert.equal(d.summary.priorBaselinesCompared, 5);
assert.equal(d.summary.totalReviewedFrameFiles, 47);
assert.deepEqual(d.summary.familyVerdicts, Object.fromEntries(famKeys.map(f => [f, d.families[f].verdict])));
assert.equal(tc.PASS, 22);
assert.equal(tc.ADVISORY, 4);
assert.equal(tc.HOLD, 0);

const sheetDir = path.join(pkg, 'sheets');
const sheetFiles = fs.readdirSync(sheetDir).sort();
assert.deepEqual(d.evidenceSheets.map(s => s.file).sort(), sheetFiles.map(f => 'sheets/' + f));
for (const s of d.evidenceSheets) {
  const p = path.join(pkg, s.file);
  const b = fs.readFileSync(p);
  assert.equal(sha(b), s.sha256, s.file);
  assert.equal(b.length, s.bytes, s.file);
  assert.equal(s.format, 'JPEG', s.file);
  const dim = jpegSize(b);
  assert.equal(dim.width, s.width, s.file + ' width');
  assert.equal(dim.height, s.height, s.file + ' height');
}

for (const st of 'abcdefg') {
  const rel = `desktop-preview/assets/portraits/civic4301${st}.webp`;
  const p = path.join(root, rel);
  assert(fs.existsSync(p), rel);
  assert.equal(sha(fs.readFileSync(p)), d.frames['civic4301' + st].sha256, rel);
}

const shLines = fs.readFileSync(path.join(pkg, 'source-hashes.sha256'), 'utf8').trim().split(/\r?\n/);
assert.equal(shLines.length, 47);
const shMap = new Map();
for (const line of shLines) {
  const m = line.match(/^([0-9a-f]{64})\s+(.*?)\s+#\s+(\S+)\s+(\S+)$/);
  assert(m, 'bad source hash line: ' + line);
  shMap.set(m[3], { sha: m[1], file: m[2], role: m[4] });
}
for (const [k, f] of Object.entries(d.frames)) {
  const e = shMap.get(k);
  assert(e, 'missing source hash for ' + k);
  assert.equal(e.sha, f.sha256, k);
  assert.equal(e.role, f.role, k);
  assert(e.file.includes(f.sourcePath), k);
}

const sumLines = fs.readFileSync(path.join(pkg, 'SHA256SUMS.txt'), 'utf8').trim().split(/\r?\n/);
const listed = new Map();
for (const line of sumLines) {
  const m = line.match(/^([0-9a-f]{64})\s+\*?(.+)$/);
  assert(m, 'bad SHA256SUMS line: ' + line);
  const rel = m[2].replace(/^\.\//, '');
  const p = path.join(pkg, rel);
  assert(fs.existsSync(p), 'SHA256SUMS missing ' + rel);
  assert.equal(sha(fs.readFileSync(p)), m[1], 'SHA256SUMS mismatch ' + rel);
  listed.set(rel, m[1]);
}
const expectedFiles = [];
(function walk(dir, base) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? base + '/' + ent.name : ent.name;
    if (ent.isDirectory()) walk(path.join(dir, ent.name), rel);
    else if (rel !== 'SHA256SUMS.txt') expectedFiles.push(rel);
  }
})(pkg, '');
expectedFiles.sort();
assert.deepEqual([...listed.keys()].sort(), expectedFiles, 'SHA256SUMS must cover every evidence file');

console.log(`PASS CH145 evidence: 26 targets (${tc.PASS} PASS, ${tc.ADVISORY} ADVISORY, ${tc.HOLD} HOLD), 16 neighbors, 5 prior baselines, 6 family verdicts, ${d.evidenceSheets.length} sheets, pin civic4301 hashes, ${sumLines.length} checksum entries`);
