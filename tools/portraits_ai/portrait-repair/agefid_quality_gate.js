'use strict';
// PORTRAIT-AGE-FIDELITY-1219 quality gate.
// Machine validation is limited to measurable file/asset/UI facts. Visual judgment is
// recorded separately and is NOT scored or certified by this script.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const DOCS = path.join(ROOT, 'docs', 'portrait-repair');
const NEW = path.join(ROOT, 'docs', 'portrait-repair-age-fidelity');
const ASSETS = path.join(ROOT, 'assets', 'portraits');
const FIRST_OV = path.join(DOCS, 'overlay', 'assets', 'portraits');
const REV_OV = path.join(NEW, 'overlay', 'assets', 'portraits');
const OUT = path.join(NEW, 'quality-gate.json');
const TARGETS = ['cast251e', 'cast253d', 'cast253e', 'cast103e', 'cast238d', 'cast280e', 'cast261e', 'cast127d', 'cast127e'];
const EXPECTED_CHANGED_FROM_FIRST = ['cast127d', 'cast127e', 'cast238d', 'cast251e', 'cast253d', 'cast253e', 'cast261e', 'cast280e'];
const RETAINED_FROM_FIRST = ['cast103e'];
const LETTERS = 'abcde';
const shaFile = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const shaStr = s => crypto.createHash('sha256').update(Buffer.from(s, 'utf8')).digest('hex');
const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml' };

function serverStart() {
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400); res.end('bad'); return; }
      let f;
      if (p.startsWith('/__overlay/first/')) f = path.join(FIRST_OV, path.basename(p));
      else if (p.startsWith('/__overlay/revised/')) f = path.join(REV_OV, path.basename(p));
      else { if (p === '/') p = '/index.html'; f = path.resolve(ROOT, '.' + p); }
      if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'Content-Type': mime[path.extname(f).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
    srv.on('error', reject); srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

function pngDims(f) {
  const b = fs.readFileSync(f);
  if (b.length < 24 || b.slice(0, 8).toString('hex') !== '89504e470d0a1a0a' || b.slice(12, 16).toString() !== 'IHDR') return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

async function decodeBatch(page, base, items) {
  return page.evaluate(async ({ base, items }) => {
    const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 800;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const out = new Array(items.length);
    let next = 0;
    async function worker() {
      while (true) {
        const i = next++; if (i >= items.length) return;
        const it = items[i];
        try {
          const img = new Image();
          img.src = base + it.url + '?g=' + it.sha.slice(0, 12);
          await img.decode();
          if (img.naturalWidth < 540 || img.naturalHeight < 675 || Math.abs(img.naturalWidth / img.naturalHeight - 0.8) > 0.01) { out[i] = { ok: false, reason: 'dimensions ' + img.naturalWidth + 'x' + img.naturalHeight }; continue; }
          ctx.clearRect(0, 0, 640, 800); ctx.drawImage(img, 0, 0, 640, 800);
          const d = ctx.getImageData(0, 0, 640, 800).data;
          let sum = 0, n = 0;
          for (let k = 0; k < d.length; k += 4 * 997) { sum += d[k] + d[k + 1] + d[k + 2]; n++; }
          if (!(sum > 0)) { out[i] = { ok: false, reason: 'blank decoded pixels' }; continue; }
          out[i] = { ok: true, width: img.naturalWidth, height: img.naturalHeight, meanSample: +(sum / (n * 3)).toFixed(2) };
        } catch (e) { out[i] = { ok: false, reason: String(e && e.message || e) }; }
      }
    }
    await Promise.all(Array.from({ length: 16 }, worker));
    return out;
  }, { base, items });
}

(async () => {
  const checks = [];
  const add = (id, ok, detail) => { checks.push({ id, ok: !!ok, detail }); };
  const firstReceipts = readJson(path.join(DOCS, 'receipts.json'));
  const firstCapture = readJson(path.join(DOCS, 'capture-report.json'));
  const capture = readJson(path.join(NEW, 'capture-report.json'));
  const selection = readJson(path.join(NEW, 'selection.json'));

  // --- inventory & baseline preservation
  const assetFiles = fs.readdirSync(ASSETS).filter(x => x.endsWith('.webp')).sort();
  const parseStage = f => { const m = /^(.+)([a-e])\.webp$/.exec(f); return m ? { id: m[1], letter: m[2] } : null; };
  const ids = [...new Set(assetFiles.map(parseStage).filter(Boolean).map(x => x.id))].sort();
  const missingStages = [];
  for (const id of ids) for (const l of LETTERS) if (!assetFiles.includes(id + l + '.webp')) missingStages.push(id + l);
  const unparsedAssetFiles = assetFiles.filter(f => !parseStage(f));
  add('exact-stage-coverage', assetFiles.length === 500 && ids.length === 100 && missingStages.length === 0 && unparsedAssetFiles.length === 0, { identityCount: ids.length, stageCount: assetFiles.length, missingStages, unparsedAssetFiles, legacyNonCastIdentities: ids.filter(id => !id.startsWith('cast')) });
  const indexSha = shaFile(path.join(ASSETS, 'index.js'));
  add('index-unchanged', indexSha === firstReceipts.library.index_sha256, { indexSha256: indexSha, expectedFromFirstReceipts: firstReceipts.library.index_sha256 });

  const firstHashes = {}; const revHashes = {};
  for (const tid of TARGETS) {
    firstHashes[tid] = { sha256: shaFile(path.join(FIRST_OV, tid + '.webp')), bytes: fs.statSync(path.join(FIRST_OV, tid + '.webp')).size };
    revHashes[tid] = { sha256: shaFile(path.join(REV_OV, tid + '.webp')), bytes: fs.statSync(path.join(REV_OV, tid + '.webp')).size };
  }
  const firstPreserved = TARGETS.every(t => firstHashes[t].sha256 === firstReceipts.repairs[t].new.sha256);
  const originalsMatchBaseline = TARGETS.every(t => shaFile(path.join(ASSETS, t + '.webp')) === firstReceipts.repairs[t].old.sha256);
  add('first-candidates-preserved', firstPreserved, { checked: TARGETS.length });
  add('originals-byte-identical', originalsMatchBaseline, { checked: TARGETS.length, comparedTo: 'docs/portrait-repair/receipts.json old sha256' });
  add('first-capture-preserved', shaFile(path.join(DOCS, 'capture-report.json')) === firstReceipts.screenshots.capture_report_sha256 && firstCapture.ok === true, { sha256: shaFile(path.join(DOCS, 'capture-report.json')) });

  // --- overlay inventory
  const firstOvFiles = fs.readdirSync(FIRST_OV).filter(x => x.endsWith('.webp')).sort();
  const revOvFiles = fs.readdirSync(REV_OV).filter(x => x.endsWith('.webp')).sort();
  const expectOv = TARGETS.map(t => t + '.webp').sort();
  add('overlay-inventory', JSON.stringify(revOvFiles) === JSON.stringify(expectOv) && JSON.stringify(firstOvFiles) === JSON.stringify(expectOv), { revised: revOvFiles, firstFileCount: firstOvFiles.length });
  const oldAssetHashes = {}; for (const f of assetFiles) oldAssetHashes[f] = shaFile(path.join(ASSETS, f));
  const resulting = assetFiles.map(f => {
    const tid = f.replace('.webp', '');
    const over = fs.existsSync(path.join(REV_OV, f)) ? path.join(REV_OV, f) : path.join(ASSETS, f);
    return { file: f, source: over, sha256: shaFile(over), bytes: fs.statSync(over).size };
  });
  const resultingHashes = resulting.map(r => r.sha256);
  const dupGroups = resultingHashes.length - new Set(resultingHashes).size;
  add('distinct-payloads', new Set(resultingHashes).size === 500 && dupGroups === 0 && new Set(TARGETS.map(t => revHashes[t].sha256)).size === 9, { resultingUnique: new Set(resultingHashes).size, duplicates: dupGroups, revisedOverlayUnique: new Set(TARGETS.map(t => revHashes[t].sha256)).size });
  const revDifferFromOriginal = TARGETS.filter(t => revHashes[t].sha256 !== oldAssetHashes[t + '.webp']).sort();
  const changedFromFirst = TARGETS.filter(t => revHashes[t].sha256 !== firstHashes[t].sha256).sort();
  const retainedFromFirst = TARGETS.filter(t => revHashes[t].sha256 === firstHashes[t].sha256).sort();
  add('changed-stage-inventory', revDifferFromOriginal.length === 9 && JSON.stringify(changedFromFirst) === JSON.stringify(EXPECTED_CHANGED_FROM_FIRST) && JSON.stringify(retainedFromFirst) === JSON.stringify(RETAINED_FROM_FIRST), { repairedStages: revDifferFromOriginal, changedFromFirst, retainedFromFirst, newIdentitiesAdded: 0 });

  // --- size & decode
  const smallFiles = [];
  for (const f of assetFiles) if (fs.statSync(path.join(ASSETS, f)).size < 1000) smallFiles.push('assets/' + f);
  for (const t of TARGETS) for (const base of [FIRST_OV, REV_OV]) { const f = path.join(base, t + '.webp'); if (fs.statSync(f).size < 1000) smallFiles.push(path.relative(ROOT, f)); }
  add('file-size-nonzero', smallFiles.length === 0, { minimumBytesThreshold: 1000, smallFiles, revisedOverlayBytes: Object.fromEntries(TARGETS.map(t => [t, revHashes[t].bytes])) });

  const srv = await serverStart(); const port = srv.address().port; const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ headless: true });
  let decodeDetails = {};
  try {
    const page = await browser.newPage();
    await page.goto(base + '/index.html', { waitUntil: 'domcontentloaded' });
    const items = assetFiles.map(f => ({ url: '/assets/portraits/' + f, sha: oldAssetHashes[f], kind: 'original', file: f }));
    for (const f of firstOvFiles) items.push({ url: '/__overlay/first/' + f, sha: firstHashes[f.replace('.webp', '')].sha256, kind: 'first', file: f });
    for (const f of revOvFiles) items.push({ url: '/__overlay/revised/' + f, sha: revHashes[f.replace('.webp', '')].sha256, kind: 'revised', file: f });
    const res = await decodeBatch(page, base, items);
    const failures = items.map((it, i) => ({ it, r: res[i] })).filter(x => !x.r || !x.r.ok);
    const nonExactOriginals = items.map((it, i) => ({ it, r: res[i] })).filter(x => x.it.kind === 'original' && x.r && x.r.ok && (x.r.width !== 640 || x.r.height !== 800)).map(x => ({ file: x.it.file, width: x.r.width, height: x.r.height }));
    const overlayNot640 = items.map((it, i) => ({ it, r: res[i] })).filter(x => x.it.kind !== 'original' && x.r && x.r.ok && (x.r.width !== 640 || x.r.height !== 800));
    decodeDetails = { total: items.length, originals: assetFiles.length, firstOverlays: firstOvFiles.length, revisedOverlays: revOvFiles.length, failed: failures.slice(0, 20).map(x => ({ kind: x.it.kind, file: x.it.file, reason: x.r && x.r.reason })), preexistingNon640Originals: nonExactOriginals };
    add('image-decode-4to5', failures.length === 0 && nonExactOriginals.every(x => /^unique05[a-e]\.webp$/.test(x.file)) && overlayNot640.length === 0, decodeDetails);
  } finally { await browser.close(); srv.close(); }

  // --- capture report & screenshots
  const shotCount = capture.screenshots ? capture.screenshots.length : 0;
  const shotsOk = shotCount === 18 && capture.screenshots.every(s => fs.existsSync(path.join(NEW, s.file)) && shaFile(path.join(NEW, s.file)) === s.sha256 && (() => { const d = pngDims(path.join(NEW, s.file)); return d && d.width > 500 && d.height > 500; })());
  add('individual-before-after-pngs', shotsOk, { count: shotCount, expected: 18 });
  const stripsOk = capture.strips && capture.strips.length === 21 && capture.strips.every(s => fs.existsSync(path.join(ROOT, s.file)) && shaFile(path.join(ROOT, s.file)) === s.sha256 && (() => { const d = pngDims(path.join(ROOT, s.file)); return d && d.width > 1000 && d.height > 300; })());
  add('five-stage-strips', stripsOk, { count: capture.strips ? capture.strips.length : 0, expected: 21 });
  const reviewsOk = capture.reviewSheets && capture.reviewSheets.length === 7 && capture.reviewSheets.every(s => fs.existsSync(path.join(ROOT, s.file)) && shaFile(path.join(ROOT, s.file)) === s.sha256 && (() => { const d = pngDims(path.join(ROOT, s.file)); return d && d.width > 1000 && d.height > 1000; })());
  add('side-by-side-review-sheets', reviewsOk, { count: capture.reviewSheets ? capture.reviewSheets.length : 0, expected: 7 });
  const realUiOk = Array.isArray(capture.realUiSaveLoad) && capture.realUiSaveLoad.length === 3 && capture.realUiSaveLoad.every(r => r.ok &&
    r.exactRelevantState && r.exactRelevantState.sameStateJson && r.exactRelevantState.samePid && r.exactRelevantState.sameAge && r.exactRelevantState.sameFile && r.exactRelevantState.sameApp && r.exactRelevantState.renderedExpected &&
    r.before.pid === r.after.pid && r.before.age === r.after.age && r.before.file === r.after.file && r.saved.slotTextEqualsBeforeSaveText && r.saved.metaPid === r.before.pid && r.saved.metaAge === r.before.age &&
    r.overlayServed && r.overlayServed.matches === true && r.overlayServed.file === r.stage + '.webp' && r.before.stateSha256 === r.after.stateSha256);
  add('real-ui-save-continue-proof', realUiOk, { checks: capture.realUiSaveLoad ? capture.realUiSaveLoad.length : 0, identities: capture.realUiSaveLoad ? capture.realUiSaveLoad.map(r => ({ identity: r.identity, stage: r.stage, age: r.age, ok: r.ok, exactState: r.exactRelevantState && r.exactRelevantState.sameStateJson })) : [] });
  const ovRequestsOk = capture.overlayRequests && capture.overlayRequests.original.length === 0 &&
    JSON.stringify(capture.overlayRequests.first) === JSON.stringify(expectOv) && JSON.stringify(capture.overlayRequests.revised) === JSON.stringify(expectOv);
  add('candidate-overlay-requests', ovRequestsOk, capture.overlayRequests || null);
  const ovBytesOk = ['first', 'revised'].every(k => capture.overlayBytes && capture.overlayBytes[k].length === 9 && capture.overlayBytes[k].every(b => b.matches && b.expectedSha256 === b.servedSha256));
  add('candidate-overlay-served-bytes', ovBytesOk, { first: capture.overlayBytes ? capture.overlayBytes.first.length : 0, revised: capture.overlayBytes ? capture.overlayBytes.revised.length : 0 });
  const syntheticParityOk = Array.isArray(capture.parity) && capture.parity.length === 14 && capture.parity.every(p => p.syntheticStageSnapshot === true && p.ok && p.samePid && p.sameApp && p.sameFile);
  add('synthetic-stage-parity-labelled', syntheticParityOk, { count: capture.parity ? capture.parity.length : 0, note: 'Synthetic direct newGame/age/q snapshot checks; not natural career aging.' });
  add('capture-report-ok', capture.ok === true && capture.errors.length === 0, { ok: capture.ok, errors: capture.errors });

  // --- selection & visual separation
  const selStages = Object.keys(selection.stages || {});
  const selectionOk = TARGETS.every(t => selStages.includes(t) && selection.stages[t].axes && selection.stages[t].visual_review_policy === undefined) && selection.visual_review_policy.length > 0;
  add('selection-variants-documented', selectionOk, { stages: selStages.length, visualReviewPolicy: selection.visual_review_policy });

  const machineOk = checks.every(c => c.ok);
  const variants = {};
  for (const t of TARGETS) {
    variants[t] = {
      identity_id: t.slice(0, 7), stage: t.slice(7), age: selection.stages[t].age, variant: selection.stages[t].variant,
      decision: selection.stages[t].decision,
      original: { path: `assets/portraits/${t}.webp`, sha256: oldAssetHashes[t + '.webp'], bytes: fs.statSync(path.join(ASSETS, t + '.webp')).size },
      first: { path: `docs/portrait-repair/overlay/assets/portraits/${t}.webp`, sha256: firstHashes[t].sha256, bytes: firstHashes[t].bytes },
      revised: { path: `docs/portrait-repair-age-fidelity/overlay/assets/portraits/${t}.webp`, sha256: revHashes[t].sha256, bytes: revHashes[t].bytes },
      revisedDiffersFromOriginal: revHashes[t].sha256 !== oldAssetHashes[t + '.webp'],
      revisedDiffersFromFirst: revHashes[t].sha256 !== firstHashes[t].sha256,
    };
  }
  const byIdentity = {};
  for (const id of [...new Set(TARGETS.map(t => t.slice(0, 7)))]) {
    byIdentity[id] = {
      reviewSheet: `screenshots/review_${id}.png`,
      strips: { original: `screenshots/strip_original_${id}.png`, first: `screenshots/strip_first_${id}.png`, revised: `screenshots/strip_revised_${id}.png` },
      individual: Object.fromEntries(TARGETS.filter(t => t.startsWith(id)).flatMap(t => [[`before_${t}`, `screenshots/before_${t}.png`], [`after_${t}`, `screenshots/after_${t}.png`]])),
    };
  }
  const report = {
    schema: 'republic.portrait-age-fidelity.quality-gate/1',
    generatedAt: capture.createdAt || null,
    branch: selection.branch,
    baseCommit: selection.base_commit,
    machineValidation: {
      ok: machineOk,
      note: 'Machine checks validate measurable file, decode, coverage, hash and real-UI save/load facts only. They do not judge or certify artwork.',
      checks,
      summary: { total: checks.length, passed: checks.filter(c => c.ok).length, failed: checks.filter(c => !c.ok).map(c => c.id) },
    },
    inventory: {
      identityCount: ids.length, stageCount: assetFiles.length, overlayStages: TARGETS.length, newIdentitiesAdded: 0,
      resultingUniquePayloads: new Set(resultingHashes).size, duplicatePayloadGroups: dupGroups,
      indexSha256: indexSha,
      changedFromFirst, retainedFromFirst, differsFromOriginal: revDifferFromOriginal,
    },
    variants,
    visualReview: {
      machineCertified: false,
      ownerAcceptance: 'pending',
      policy: selection.visual_review_policy,
      criteria: ['crop and scale continuity', 'age progression (face detail, hair, skin - not stereotypes or a numeric biological age score)', 'identity continuity', 'painterly texture (matte, no plastic/gloss)', 'unintended accessory or artifact checks', 'side-by-side owner review'],
      agentNotes: Object.fromEntries(TARGETS.map(t => [t, { axes: selection.stages[t].axes, limitations: selection.stages[t].limitations, rejected_variants: selection.stages[t].rejected_variants }])),
      ownerReviewLinks: byIdentity,
      disclaimer: 'Agent visual notes are not owner approval and are not generated by an automatic visual score.',
    },
    ownerReviewLinks: byIdentity,
    decodeDetails,
  };
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ ok: machineOk, checks: checks.map(c => ({ id: c.id, ok: c.ok })), failed: checks.filter(c => !c.ok) }, null, 2));
  if (!machineOk) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
