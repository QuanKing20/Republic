'use strict';
// PORTRAIT-AGE-FIDELITY-1219: capture original, first-repair and revised portrait candidates
// with the real game renderer, plus isolated real-UI Save/Continue proof.
// No file in assets/portraits, no save slot file and no runtime source is modified.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const OUTROOT = path.join(ROOT, 'docs', 'portrait-repair-age-fidelity');
const OVERLAY_FIRST = path.join(ROOT, 'docs', 'portrait-repair', 'overlay', 'assets', 'portraits');
const OVERLAY_REVISED = path.join(OUTROOT, 'overlay', 'assets', 'portraits');
const OUT = path.join(OUTROOT, 'screenshots');
const REPORT = path.join(OUTROOT, 'capture-report.json');
fs.mkdirSync(OUT, { recursive: true });
const SEED = '1219', VIEWPORT = { width: 1440, height: 900 }, DPR = 2;
const AGES = [28, 42, 57, 72, 85], LETTERS = 'abcde';
const IDENTITIES = ['cast251', 'cast253', 'cast103', 'cast238', 'cast280', 'cast261', 'cast127'];
const TARGETS = {
  cast251e: 'cast251', cast253d: 'cast253', cast253e: 'cast253', cast103e: 'cast103',
  cast238d: 'cast238', cast280e: 'cast280', cast261e: 'cast261', cast127d: 'cast127', cast127e: 'cast127',
};
const STAGE_AGE = { cast251e: 85, cast253d: 72, cast253e: 85, cast103e: 85, cast238d: 72, cast280e: 85, cast261e: 85, cast127d: 72, cast127e: 85 };
const REAL_UI = [
  { identity: 'cast251', age: 85, stage: 'cast251e' },
  { identity: 'cast280', age: 85, stage: 'cast280e' },
  { identity: 'cast238', age: 72, stage: 'cast238d' },
];
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const shaBuf = b => crypto.createHash('sha256').update(b).digest('hex');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml' };
function serverStart() {
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400); res.end('bad'); return; }
      if (p === '/') p = '/index.html';
      const f = path.resolve(ROOT, '.' + p);
      if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'Content-Type': mime[path.extname(f).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
    srv.on('error', reject); srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}
async function setupState(page, pid, age) {
  return page.evaluate(({ pid, age, seed }) => {
    ST.pf = 1; ST.ts = 100; ST.sc = 100; ST.au = 0; ST.fx = 0; ST.rm = 0; ST.toast = 0; stApply();
    const e = pfIdx().get(pid); if (!e) throw Error('missing catalog id ' + pid);
    const app = { pid, g: e.g, sk: e.sk[0], hairC: Math.max(0, PFHC.indexOf(e.hc)), facial: e.fh ? 1 : 0, glasses: e.gl ? 1 : 0 };
    newGame({ st: 'OH', pt: 'D', sd: seed, ix: -40, app, se: 'comp', nm: 'Dana Whitfield', age, bg: 'teacher', pri: ['edu', 'hlt'], start: 'office' });
    G.intro = 0; G.plat = ['edu', 'hlt']; G.foc = null; G.n.q = 0; G.me.age0 = age; G.me.app.pid = pid; tab = 'Office'; PRO = null; HLP = 0; MNU = 0; render(); window.scrollTo(0, 0);
    return { pid: G.me.app.pid, age: ageFor(G.me), app: { ...G.me.app } };
  }, { pid, age, seed: SEED });
}
async function setAgeAndWait(page, pid, age) {
  const expected = pid + LETTERS[AGES.indexOf(age)];
  await page.evaluate(({ pid, age }) => { G.n.q = 0; G.me.age0 = age; G.me.app.pid = pid; tab = 'Office'; render(); window.scrollTo(0, 0); }, { pid, age });
  await page.waitForFunction(exp => {
    const i = document.querySelector('.office-head-portrait img.pt.pf');
    return !!(i && i.getAttribute('src') === 'assets/portraits/' + exp + '.webp' && i.complete && i.naturalWidth === 640 && i.naturalHeight === 800);
  }, expected, { timeout: 8000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  await page.waitForTimeout(120);
  return page.evaluate(() => {
    const i = document.querySelector('.office-head-portrait img.pt.pf');
    const r = i.getBoundingClientRect(), box = document.querySelector('.office-head-portrait').getBoundingClientRect();
    return { src: i.getAttribute('src'), natural: [i.naturalWidth, i.naturalHeight], complete: i.complete,
      imgRect: { x: r.x, y: r.y, w: r.width, h: r.height }, boxRect: { x: box.x, y: box.y, width: box.width, height: box.height },
      pid: G.me.app.pid, age: ageFor(G.me), file: pfFile(G.me), off: G.off, tab };
  });
}
function saveParityOnPage(page) {
  return page.evaluate(() => {
    const before = saveText();
    const pid0 = G.me.app.pid, file0 = pfFile(G.me), app0 = JSON.stringify(G.me.app);
    const ok = loadText(before);
    return { ok, samePid: G.me.app.pid === pid0, sameApp: JSON.stringify(G.me.app) === app0, sameFile: pfFile(G.me) === file0, pid: G.me.app.pid, file: pfFile(G.me) };
  });
}
async function composeStrip(browser, tiles, pid, version, label) {
  const page = await browser.newPage({ viewport: { width: 1830, height: 560 }, deviceScaleFactor: 1 });
  const cells = tiles.map((t, i) => `<div class="cell"><img src="data:image/png;base64,${t.b64}"><div class="lab"><b>${LETTERS[i]}</b><span>age ${AGES[i]}</span><em>${t.overlay ? 'candidate' : 'original'}</em></div></div>`).join('');
  const html = `<!doctype html><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;background:#141a24;color:#f1e7d3;font-family:Georgia,'Times New Roman',serif}
    .wrap{padding:20px 22px 18px}.top{display:flex;align-items:baseline;gap:16px;margin-bottom:14px}
    h1{font-size:27px;line-height:1;margin:0;color:#f7efdf;letter-spacing:.3px} .ver{font:600 13px/1 Arial,sans-serif;letter-spacing:1.3px;text-transform:uppercase;color:#e4b866}
    .note{margin-left:auto;font:12px Arial,sans-serif;color:#9eacbd}.row{display:flex;gap:12px}.cell{width:340px;background:#1c2431;border:1px solid #334155;padding:5px}
    img{display:block;width:328px;height:410px;object-fit:cover;border:1px solid #465266}.lab{display:flex;align-items:center;gap:8px;padding:7px 4px 3px;font:13px Arial,sans-serif;color:#e7dcc8}
    .lab b{color:#e4b866;font-size:15px}.lab span{color:#c8d3e0}.lab em{margin-left:auto;font-style:normal;font-size:11px;color:#8ea0b6;text-transform:uppercase;letter-spacing:.6px}
    .foot{margin-top:10px;font:11px Arial,sans-serif;color:#8192a6}</style><div class="wrap"><div class="top"><h1>${pid} — full five-stage aging strip</h1><span class="ver">${label}</span><span class="note">Real game render · 1440×900 viewport · seed ${SEED} · same identity</span></div><div class="row">${cells}</div><div class="foot">Tiles are cropped from the actual Office screen in Republic at 1440×900 CSS px, device scale 2. Only the stage image changes.</div></div>`;
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); });
  const dest = path.join(OUT, `strip_${version}_${pid}.png`);
  await page.screenshot({ path: dest, fullPage: true });
  await page.close();
  return dest;
}
async function composeReview(browser, rows, pid) {
  // rows: [{label, tiles:[{b64}]}]
  const page = await browser.newPage({ viewport: { width: 1830, height: 1660 }, deviceScaleFactor: 1 });
  const rowHtml = rows.map(row => `<div class="r"><div class="rl">${row.label}</div><div class="row">${row.tiles.map((t, i) => `<div class="cell"><img src="data:image/png;base64,${t.b64}"><div class="lab"><b>${LETTERS[i]}</b><span>age ${AGES[i]}</span></div></div>`).join('')}</div></div>`).join('');
  const html = `<!doctype html><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;background:#141a24;color:#f1e7d3;font-family:Georgia,'Times New Roman',serif}
    .wrap{padding:18px 22px 16px}.top{display:flex;align-items:baseline;gap:16px;margin-bottom:12px}
    h1{font-size:27px;line-height:1;margin:0;color:#f7efdf;letter-spacing:.3px} .ver{font:600 13px/1 Arial,sans-serif;letter-spacing:1.3px;text-transform:uppercase;color:#e4b866}
    .note{margin-left:auto;font:12px Arial,sans-serif;color:#9eacbd}.r{margin-bottom:8px}.rl{font:700 13px Arial,sans-serif;letter-spacing:1px;text-transform:uppercase;color:#e7dcc8;margin:0 0 5px 2px}
    .row{display:flex;gap:12px}.cell{width:340px;background:#1c2431;border:1px solid #334155;padding:5px}
    img{display:block;width:328px;height:410px;object-fit:cover;border:1px solid #465266}.lab{display:flex;align-items:center;gap:8px;padding:7px 4px 3px;font:13px Arial,sans-serif;color:#e7dcc8}
    .lab b{color:#e4b866;font-size:15px}.lab span{color:#c8d3e0}
    .foot{margin-top:6px;font:11px Arial,sans-serif;color:#8192a6}</style><div class="wrap"><div class="top"><h1>${pid} — original / first repair / revised candidate</h1><span class="ver">Owner review sheet</span><span class="note">Real game render · 1440×900 · seed ${SEED}</span></div>${rowHtml}<div class="foot">Rows use identical viewport, seed, identity and office state; only the stage image asset changes. Machine checks do not certify artwork; owner visual review remains pending.</div></div>`;
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); });
  const dest = path.join(OUT, `review_${pid}.png`);
  await page.screenshot({ path: dest, fullPage: true });
  await page.close();
  return dest;
}
async function realUiProof(browser) {
  const base = `http://127.0.0.1:${global.__port}/index.html`;
  const results = [];
  for (const item of REAL_UI) {
    const { identity: pid, age, stage } = item;
    const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: DPR });
    const page = await ctx.newPage();
    const served = new Map();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await ctx.route('**/assets/portraits/*.webp', async route => {
      const name = path.basename(new URL(route.request().url()).pathname);
      const f = path.join(OVERLAY_REVISED, name);
      if (fs.existsSync(f)) {
        const body = fs.readFileSync(f);
        served.set(name, { file: name, expectedSha256: sha(f), servedSha256: shaBuf(body), bytes: body.length, matches: shaBuf(body) === sha(f) });
        await route.fulfill({ status: 200, contentType: 'image/webp', body });
      } else await route.continue();
    });
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof newGame === 'function' && typeof render === 'function' && typeof PFL !== 'undefined' && PFL.length > 0, null, { timeout: 15000 });
    await setupState(page, pid, age);
    const info = await setAgeAndWait(page, pid, age);
    const expectedSrc = 'assets/portraits/' + stage + '.webp';
    if (info.src !== expectedSrc || info.pid !== pid || info.age !== age) throw Error('real UI setup mismatch ' + pid + ': ' + JSON.stringify(info));
    const before = await page.evaluate(() => {
      const state = JSON.stringify([G, R]);
      return { stateJson: state, saveText: saveText(), pid: G.me.app.pid, age: ageFor(G.me), file: pfFile(G.me), app: JSON.stringify(G.me.app), q: G.n.q, off: G.off, name: G.me.nm, home: G.home };
    });
    const beforeHash = shaBuf(Buffer.from(before.stateJson, 'utf8'));
    // Real UI: open Save & Load drawer, choose slot 2, click Save.
    await page.locator('button.nv[aria-label="Save and load"]').click();
    await page.waitForSelector('.drawer[aria-label="Game menu"]');
    await page.locator('.drawer #sl').selectOption('2');
    await page.locator('.drawer').getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForFunction(() => localStorage.getItem('rps2') !== null);
    await page.waitForTimeout(150);
    const saveShot = path.join(OUT, `ui_save_${pid}.png`);
    await page.screenshot({ path: saveShot, scale: 'css' });
    const saved = await page.evaluate(() => ({
      rawPresent: localStorage.getItem('rps2') !== null,
      meta: JSON.parse(localStorage.getItem('rpm2') || 'null'),
      slotText: slotText('2'),
      saveText: saveText(),
      pid: G.me.app.pid, age: ageFor(G.me), file: pfFile(G.me), app: JSON.stringify(G.me.app),
    }));
    const slotExact = saved.slotText === before.saveText;
    const metaPid = saved.meta && saved.meta.app && saved.meta.app.pid;
    const metaAge = saved.meta ? saved.meta.age : null;
    // Real UI: reload to main menu, verify Continue appears and click it (Continue loads the only save, slot 2).
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => typeof mnLoad === 'function' && typeof MN !== 'undefined' && MN && MN.v === 'main', null, { timeout: 15000 });
    const cont = page.getByRole('button', { name: /^Continue/ }).first();
    await cont.waitFor({ state: 'visible', timeout: 8000 });
    const continueText = (await cont.innerText()).replace(/\s+/g, ' ').trim();
    const menuShot = path.join(OUT, `ui_continue_menu_${pid}.png`);
    await page.screenshot({ path: menuShot, scale: 'css' });
    await cont.click();
    await page.waitForFunction(exp => {
      if (typeof G === 'undefined' || !G || MN.on) return false;
      const i = document.querySelector('.office-head-portrait img.pt.pf');
      return !!(i && i.getAttribute('src') === 'assets/portraits/' + exp + '.webp' && i.complete && i.naturalWidth === 640 && i.naturalHeight === 800);
    }, stage, { timeout: 10000 });
    await page.waitForTimeout(150);
    const loadedShot = path.join(OUT, `ui_continue_loaded_${pid}.png`);
    await page.screenshot({ path: loadedShot, scale: 'css' });
    const after = await page.evaluate(() => {
      const i = document.querySelector('.office-head-portrait img.pt.pf');
      return { stateJson: JSON.stringify([G, R]), pid: G.me.app.pid, age: ageFor(G.me), file: pfFile(G.me), app: JSON.stringify(G.me.app), q: G.n.q, off: G.off, name: G.me.nm, home: G.home, src: i ? i.getAttribute('src') : null, natural: i ? [i.naturalWidth, i.naturalHeight] : null };
    });
    const afterHash = shaBuf(Buffer.from(after.stateJson, 'utf8'));
    const exactState = after.stateJson === before.stateJson;
    const sameApp = after.app === before.app;
    const samePid = after.pid === before.pid;
    const sameAge = after.age === before.age;
    const sameFile = after.file === before.file;
    const renderedExpected = after.src === expectedSrc && after.natural && after.natural[0] === 640 && after.natural[1] === 800;
    const servedOverlay = served.get(stage + '.webp');
    const ok = saved.rawPresent && slotExact && metaPid === pid && metaAge === age && exactState && sameApp && samePid && sameAge && sameFile && renderedExpected && !!servedOverlay && servedOverlay.matches && errors.length === 0;
    results.push({
      identity: pid, stage, age, uiFlow: 'real UI Save button in Save & Load drawer (slot 2) -> page reload -> main menu Continue button', continueText,
      before: { pid: before.pid, age: before.age, file: before.file, q: before.q, off: before.off, name: before.name, home: before.home, stateSha256: beforeHash, saveTextSha256: shaBuf(Buffer.from(before.saveText, 'utf8')) },
      saved: { slot: '2', rawPresent: saved.rawPresent, slotTextEqualsBeforeSaveText: slotExact, metaPid, metaAge, pid: saved.pid, age: saved.age, file: saved.file },
      after: { pid: after.pid, age: after.age, file: after.file, q: after.q, off: after.off, name: after.name, home: after.home, src: after.src, natural: after.natural, stateSha256: afterHash },
      exactRelevantState: { sameStateJson: exactState, sameApp, samePid, sameAge, sameFile, renderedExpected },
      overlayServed: servedOverlay || null,
      screenshots: [path.relative(ROOT, saveShot).split(path.sep).join('/'), path.relative(ROOT, menuShot).split(path.sep).join('/'), path.relative(ROOT, loadedShot).split(path.sep).join('/')],
      errors, ok,
    });
    console.log('real-ui', pid, 'ok', ok, 'exact', exactState, 'slotExact', slotExact, 'pid', after.pid, 'age', after.age, 'file', after.file);
    await ctx.close();
  }
  return results;
}
(async () => {
  const srv = await serverStart(); const port = srv.address().port; global.__port = port;
  const base = `http://127.0.0.1:${port}/index.html`;
  const browser = await chromium.launch({ headless: true });
  const report = {
    schema: 'republic.portrait-age-fidelity.capture/1', createdAt: new Date().toISOString(), branch: 'freebuff/portrait-age-fidelity-1219',
    seed: SEED, viewport: VIEWPORT, deviceScaleFactor: DPR, identities: IDENTITIES, targets: TARGETS,
    stageAges: STAGE_AGE,
    syntheticSetup: 'Stage snapshots use direct newGame config plus G.me.age0/G.n.q changes, not natural career aging.',
    variants: ['original', 'first', 'revised'],
    screenshots: [], strips: [], reviewSheets: [], parity: [], overlayRequests: { original: [], first: [], revised: [] },
    overlayBytes: { first: [], revised: [] }, realUiSaveLoad: [], errors: [],
  };
  try {
    const firstHashes = {};
    for (const f of fs.readdirSync(OVERLAY_FIRST).filter(x => x.endsWith('.webp'))) firstHashes[f] = sha(path.join(OVERLAY_FIRST, f));
    for (const version of ['original', 'first', 'revised']) {
      for (const pid of IDENTITIES) {
        const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: DPR });
        const page = await ctx.newPage();
        const hits = new Set(); const bytesServed = [];
        page.on('pageerror', e => report.errors.push(`${version}:${pid}: ${e.message}`));
        if (version !== 'original') {
          const overlayDir = version === 'first' ? OVERLAY_FIRST : OVERLAY_REVISED;
          await ctx.route('**/assets/portraits/*.webp', async route => {
            const name = path.basename(new URL(route.request().url()).pathname);
            const f = path.join(overlayDir, name);
            if (fs.existsSync(f)) {
              const body = fs.readFileSync(f);
              hits.add(name);
              bytesServed.push({ file: name, expectedSha256: sha(f), servedSha256: shaBuf(body), bytes: body.length, matches: shaBuf(body) === sha(f) });
              await route.fulfill({ status: 200, contentType: 'image/webp', body });
            } else await route.continue();
          });
        }
        await page.goto(base, { waitUntil: 'load' });
        await page.waitForFunction(() => typeof newGame === 'function' && typeof render === 'function' && typeof PFL !== 'undefined' && PFL.length > 0, null, { timeout: 15000 });
        const init = await setupState(page, pid, AGES[0]);
        const tiles = [];
        for (const age of AGES) {
          const stage = pid + LETTERS[AGES.indexOf(age)];
          const info = await setAgeAndWait(page, pid, age);
          if (info.src !== 'assets/portraits/' + stage + '.webp' || info.file !== stage || info.pid !== pid || info.age !== age) throw Error(`stage mismatch ${version} ${pid} ${age}: ${JSON.stringify(info)}`);
          const clip = await page.screenshot({ clip: info.boxRect, scale: 'device' });
          tiles.push({ b64: clip.toString('base64'), overlay: version !== 'original' && fs.existsSync(path.join(version === 'first' ? OVERLAY_FIRST : OVERLAY_REVISED, stage + '.webp')) });
          if (Object.prototype.hasOwnProperty.call(TARGETS, stage) && (version === 'original' || version === 'revised')) {
            const prefix = version === 'original' ? 'before' : 'after';
            const dest = path.join(OUT, `${prefix}_${stage}.png`);
            await page.screenshot({ path: dest, scale: 'css' });
            report.screenshots.push({ version, stage, identity: pid, age, file: `screenshots/${prefix}_${stage}.png`, role: prefix, sha256: sha(dest), viewport: VIEWPORT,
              renderedSrc: info.src, renderedNatural: info.natural, renderedFile: info.file,
              overlaySource: version === 'revised' && fs.existsSync(path.join(OVERLAY_REVISED, stage + '.webp')) ? `overlay/assets/portraits/${stage}.webp` : `assets/portraits/${stage}.webp` });
          }
        }
        if (version === 'revised' || version === 'first') {
          const parity = await saveParityOnPage(page);
          report.parity.push({ version, identity: pid, syntheticStageSnapshot: true, ...parity, initial: init });
        }
        if (version !== 'original') {
          for (const b of bytesServed) report.overlayBytes[version].push({ identity: pid, ...b });
        }
        if (version === 'revised') report.overlayRequests.revised.push(...[...hits]);
        if (version === 'first') report.overlayRequests.first.push(...[...hits]);
        const label = version === 'original' ? 'Current original' : version === 'first' ? 'First repair candidate' : 'Revised candidate';
        const strip = await composeStrip(browser, tiles, pid, version, label);
        report.strips.push({ version, identity: pid, file: path.relative(ROOT, strip).split(path.sep).join('/'), sha256: sha(strip) });
        if (version === 'original') global.__tiles = global.__tiles || {};
        if (version === 'original') global.__tiles[pid] = { original: tiles.slice() };
        if (version === 'first') global.__tiles[pid].first = tiles.slice();
        if (version === 'revised') {
          global.__tiles[pid].revised = tiles.slice();
          const review = await composeReview(browser, [
            { label: 'Original asset', tiles: global.__tiles[pid].original },
            { label: 'First repair candidate (preserved in docs/portrait-repair)', tiles: global.__tiles[pid].first },
            { label: 'Revised candidate (this branch)', tiles: global.__tiles[pid].revised },
          ], pid);
          report.reviewSheets.push({ identity: pid, file: path.relative(ROOT, review).split(path.sep).join('/'), sha256: sha(review) });
        }
        await ctx.close();
        console.log('captured', version, pid, 'overlay hits', hits.size, 'bytes', bytesServed.length);
      }
    }
    report.realUiSaveLoad = await realUiProof(browser);
  } finally { await browser.close(); srv.close(); }
  report.overlayRequests.original = [];
  for (const k of ['first', 'revised']) {
    const arr = [...new Set(report.overlayRequests[k])].sort();
    report.overlayRequests[k] = arr;
    const dir = k === 'first' ? OVERLAY_FIRST : OVERLAY_REVISED;
    const files = fs.readdirSync(dir).filter(x => x.endsWith('.webp')).sort();
    if (JSON.stringify(arr) !== JSON.stringify(files)) report.errors.push(`${k} overlay request set mismatch: ${JSON.stringify(arr)} vs ${JSON.stringify(files)}`);
  }
  for (const k of ['first', 'revised']) {
    for (const b of report.overlayBytes[k]) if (!b.matches) report.errors.push(`${k} served bytes mismatch ${b.file}`);
  }
  report.counts = {
    individualPngs: report.screenshots.length, strips: report.strips.length, reviewSheets: report.reviewSheets.length,
    overlayBytesCheckedFirst: report.overlayBytes.first.length, overlayBytesCheckedRevised: report.overlayBytes.revised.length,
    realUiChecks: report.realUiSaveLoad.length,
  };
  report.ok = report.errors.length === 0 &&
    report.screenshots.length === Object.keys(TARGETS).length * 2 &&
    report.strips.length === IDENTITIES.length * 3 &&
    report.reviewSheets.length === IDENTITIES.length &&
    report.parity.every(p => p.ok && p.samePid && p.sameApp && p.sameFile) &&
    report.overlayRequests.original.length === 0 &&
    report.overlayBytes.first.length === fs.readdirSync(OVERLAY_FIRST).filter(x => x.endsWith('.webp')).length &&
    report.overlayBytes.revised.length === fs.readdirSync(OVERLAY_REVISED).filter(x => x.endsWith('.webp')).length &&
    report.realUiSaveLoad.length === 3 && report.realUiSaveLoad.every(r => r.ok);
  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ ok: report.ok, counts: report.counts, errors: report.errors, realUi: report.realUiSaveLoad.map(r => ({ identity: r.identity, ok: r.ok, exact: r.exactRelevantState })) }, null, 2));
  if (!report.ok) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
