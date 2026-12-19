'use strict';
// PORTRAIT-AGE-FIDELITY-1219: verifies the repeatable machine quality gate and its artifacts.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '..');
const NEW = path.join(ROOT, 'docs', 'portrait-repair-age-fidelity');
const GATE = path.join(ROOT, 'tools', 'portraits_ai', 'portrait-repair', 'agefid_quality_gate.js');
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

test('portrait age-fidelity machine quality gate passes and separates visual judgment', () => {
  const run = spawnSync(process.execPath, [GATE], { cwd: ROOT, encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, 'quality gate failed: ' + run.stdout + run.stderr);
  const gate = JSON.parse(fs.readFileSync(path.join(NEW, 'quality-gate.json'), 'utf8'));
  assert.equal(gate.machineValidation.ok, true);
  assert.equal(gate.machineValidation.summary.failed.length, 0);
  assert.ok(gate.machineValidation.checks.length >= 15);
  assert.match(gate.machineValidation.note, /do not judge or certify artwork/i);
  assert.equal(gate.visualReview.machineCertified, false);
  assert.equal(gate.visualReview.ownerAcceptance, 'pending');
  assert.match(gate.visualReview.disclaimer, /not owner approval/i);

  // Inventory and exact stage coverage.
  assert.equal(gate.inventory.identityCount, 100);
  assert.equal(gate.inventory.stageCount, 500);
  assert.equal(gate.inventory.overlayStages, 9);
  assert.equal(gate.inventory.newIdentitiesAdded, 0);
  assert.equal(gate.inventory.resultingUniquePayloads, 500);
  assert.equal(gate.inventory.duplicatePayloadGroups, 0);
  const cov = gate.machineValidation.checks.find(c => c.id === 'exact-stage-coverage');
  assert.equal(cov.ok, true);
  assert.equal(cov.detail.stageCount, 500);
  assert.equal(cov.detail.identityCount, 100);
  assert.deepEqual(cov.detail.missingStages, []);

  // Changed stage inventory: 8 revised from first, cast103e retained unchanged from first.
  assert.deepEqual(gate.inventory.changedFromFirst, ['cast127d', 'cast127e', 'cast238d', 'cast251e', 'cast253d', 'cast253e', 'cast261e', 'cast280e']);
  assert.deepEqual(gate.inventory.retainedFromFirst, ['cast103e']);
  assert.equal(gate.inventory.differsFromOriginal.length, 9);

  // Every variant hash matches the actual files; previous candidates and originals remain preserved.
  const firstReceipts = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'portrait-repair', 'receipts.json'), 'utf8'));
  for (const [tid, v] of Object.entries(gate.variants)) {
    assert.equal(v.original.sha256, sha(path.join(ROOT, v.original.path)), tid + ' original hash');
    assert.equal(v.first.sha256, sha(path.join(ROOT, v.first.path)), tid + ' first hash');
    assert.equal(v.revised.sha256, sha(path.join(ROOT, v.revised.path)), tid + ' revised hash');
    assert.equal(v.first.sha256, firstReceipts.repairs[tid].new.sha256, tid + ' first candidate preserved');
    assert.equal(v.original.sha256, firstReceipts.repairs[tid].old.sha256, tid + ' original asset byte-identical');
    const rawPng = path.join(NEW, 'raw', tid + '.png');
    const head = fs.readFileSync(rawPng).subarray(0, 24);
    assert.equal(head.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', tid + ' raw png signature');
    assert.equal(head.readUInt32BE(16), 640, tid + ' raw png width');
    assert.equal(head.readUInt32BE(20), 800, tid + ' raw png height');
  }

  // Decode: 500 originals + 9 first + 9 revised decode as 4:5 images; all overlays are 640x800.
  const dec = gate.machineValidation.checks.find(c => c.id === 'image-decode-4to5');
  assert.equal(dec.ok, true);
  assert.equal(dec.detail.total, 518);
  assert.deepEqual(dec.detail.failed, []);
  assert.ok(dec.detail.preexistingNon640Originals.every(x => /^unique05[a-e]\.webp$/.test(x.file)));

  // Capture and real-UI Save/Continue proof.
  const cap = JSON.parse(fs.readFileSync(path.join(NEW, 'capture-report.json'), 'utf8'));
  assert.equal(cap.ok, true);
  assert.equal(cap.screenshots.length, 18);
  assert.equal(cap.strips.length, 21);
  assert.equal(cap.reviewSheets.length, 7);
  assert.equal(cap.realUiSaveLoad.length, 3);
  for (const r of cap.realUiSaveLoad) {
    assert.equal(r.ok, true, r.identity);
    assert.equal(r.exactRelevantState.sameStateJson, true);
    assert.equal(r.before.pid, r.after.pid);
    assert.equal(r.before.age, r.after.age);
    assert.equal(r.before.file, r.after.file);
    assert.equal(r.saved.slotTextEqualsBeforeSaveText, true);
    assert.equal(r.overlayServed.matches, true);
    assert.equal(r.overlayServed.file, r.stage + '.webp');
  }
  assert.equal(cap.overlayRequests.original.length, 0);
  assert.equal(cap.overlayRequests.first.length, 9);
  assert.equal(cap.overlayRequests.revised.length, 9);
  assert.equal(cap.overlayBytes.first.length, 9);
  assert.equal(cap.overlayBytes.revised.length, 9);
  assert.ok(cap.overlayBytes.revised.every(b => b.matches && b.expectedSha256 === b.servedSha256));
  assert.ok(cap.parity.every(p => p.syntheticStageSnapshot === true && p.ok && p.samePid && p.sameApp && p.sameFile));
  assert.ok(cap.screenshots.every(s => fs.existsSync(path.join(NEW, s.file)) && sha(path.join(NEW, s.file)) === s.sha256));
  assert.ok(cap.reviewSheets.every(s => fs.existsSync(path.join(ROOT, s.file)) && sha(path.join(ROOT, s.file)) === s.sha256));

  // First candidate evidence untouched.
  assert.equal(sha(path.join(ROOT, 'docs', 'portrait-repair', 'capture-report.json')), firstReceipts.screenshots.capture_report_sha256);
  assert.equal(sha(path.join(ROOT, 'assets', 'portraits', 'index.js')), firstReceipts.library.index_sha256);
});
