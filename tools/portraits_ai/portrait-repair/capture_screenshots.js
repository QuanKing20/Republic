'use strict';
// Capture before/after repairs with the real game renderer and a non-destructive asset overlay.
// No file in assets/portraits, no save slot and no runtime source is modified.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const OVERLAY = path.join(ROOT, 'docs', 'portrait-repair', 'overlay', 'assets', 'portraits');
const OUT = path.join(ROOT, 'docs', 'portrait-repair', 'screenshots');
const REPORT = path.join(ROOT, 'docs', 'portrait-repair', 'capture-report.json');
fs.mkdirSync(OUT, { recursive: true });
const SEED = '1219', VIEWPORT = { width: 1440, height: 900 }, DPR = 2;
const AGES = [28, 42, 57, 72, 85], LETTERS = 'abcde';
const IDENTITIES = ['cast251', 'cast253', 'cast103', 'cast238', 'cast280', 'cast261', 'cast127'];
const TARGETS = {
  cast251e: 'cast251', cast253d: 'cast253', cast253e: 'cast253', cast103e: 'cast103',
  cast238d: 'cast238', cast280e: 'cast280', cast261e: 'cast261', cast127d: 'cast127', cast127e: 'cast127',
};
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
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
async function composeStrip(browser, tiles, pid, version) {
  const page = await browser.newPage({ viewport: { width: 1830, height: 560 }, deviceScaleFactor: 1 });
  const cells = tiles.map((t, i) => `<div class="cell"><img src="data:image/png;base64,${t.b64}"><div class="lab"><b>${LETTERS[i]}</b><span>age ${AGES[i]}</span><em>${t.overlay ? 'overlay' : 'original'}</em></div></div>`).join('');
  const html = `<!doctype html><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;background:#141a24;color:#f1e7d3;font-family:Georgia,'Times New Roman',serif}
    .wrap{padding:20px 22px 18px}.top{display:flex;align-items:baseline;gap:16px;margin-bottom:14px}
    h1{font-size:27px;line-height:1;margin:0;color:#f7efdf;letter-spacing:.3px} .ver{font:600 13px/1 Arial,sans-serif;letter-spacing:1.3px;text-transform:uppercase;color:${version === 'after' ? '#e4b866' : '#9fb2c9'}}
    .note{margin-left:auto;font:12px Arial,sans-serif;color:#9eacbd}.row{display:flex;gap:12px}.cell{width:340px;background:#1c2431;border:1px solid #334155;padding:5px}
    img{display:block;width:328px;height:410px;object-fit:cover;border:1px solid #465266}.lab{display:flex;align-items:center;gap:8px;padding:7px 4px 3px;font:13px Arial,sans-serif;color:#e7dcc8}
    .lab b{color:#e4b866;font-size:15px}.lab span{color:#c8d3e0}.lab em{margin-left:auto;font-style:normal;font-size:11px;color:#8ea0b6;text-transform:uppercase;letter-spacing:.6px}
    .foot{margin-top:10px;font:11px Arial,sans-serif;color:#8192a6}</style><div class="wrap"><div class="top"><h1>${pid} — full five-stage aging strip</h1><span class="ver">${version === 'after' ? 'Repaired overlay' : 'Current original'}</span><span class="note">Real game render · 1440×900 viewport · seed ${SEED} · same identity</span></div><div class="row">${cells}</div><div class="foot">Tiles are cropped from the actual Office screen in Republic at 1440×900 CSS px, device scale 2. Only the stage image changes in the overlay.</div></div>`;
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); });
  const dest = path.join(OUT, `${version}_${pid}_strip.png`);
  await page.screenshot({ path: dest, fullPage: true });
  await page.close();
  return dest;
}
(async () => {
  const srv = await serverStart(); const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const browser = await chromium.launch({ headless: true });
  const report = {
    schema: 'republic.portrait-repair.capture/1', createdAt: new Date().toISOString(), branch: 'freebuff/portrait-repair-1219',
    seed: SEED, viewport: VIEWPORT, deviceScaleFactor: DPR, identities: IDENTITIES, targets: TARGETS, screenshots: [], strips: [], parity: [], overlayHits: { before: [], after: [] }, errors: []
  };
  try {
    for (const version of ['before', 'after']) {
      for (const pid of IDENTITIES) {
        const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: DPR });
        const page = await ctx.newPage();
        const hits = new Set();
        page.on('pageerror', e => report.errors.push(`${version}:${pid}: ${e.message}`));
        if (version === 'after') {
          await ctx.route('**/assets/portraits/*.webp', async route => {
            const url = new URL(route.request().url()); const name = path.basename(url.pathname);
            const f = path.join(OVERLAY, name);
            if (fs.existsSync(f)) { hits.add(name); await route.fulfill({ status: 200, contentType: 'image/webp', body: fs.readFileSync(f) }); }
            else await route.continue();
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
          tiles.push({ b64: clip.toString('base64'), overlay: version === 'after' && fs.existsSync(path.join(OVERLAY, stage + '.webp')) });
          if (Object.prototype.hasOwnProperty.call(TARGETS, stage)) {
            const dest = path.join(OUT, `${version}_${stage}.png`);
            await page.screenshot({ path: dest, scale: 'css' });
            report.screenshots.push({ version, stage, identity: pid, age, file: `screenshots/${version}_${stage}.png`,
              sha256: sha(dest), viewport: VIEWPORT, renderedSrc: info.src, renderedNatural: info.natural, renderedFile: info.file,
              overlaySource: version === 'after' && fs.existsSync(path.join(OVERLAY, stage + '.webp')) ? `overlay/assets/portraits/${stage}.webp` : `assets/portraits/${stage}.webp` });
          }
        }
        const parity = await saveParityOnPage(page);
        report.parity.push({ version, identity: pid, ...parity, initial: init });
        if (version === 'after') for (const h of hits) report.overlayHits.after.push(h);
        const strip = await composeStrip(browser, tiles, pid, version);
        report.strips.push({ version, identity: pid, file: path.relative(ROOT, strip).split(path.sep).join('/'), sha256: sha(strip) });
        await ctx.close();
        console.log('captured', version, pid, 'overlay hits', hits.size, 'parity', JSON.stringify(parity));
      }
    }
  } finally { await browser.close(); srv.close(); }
  report.overlayHits.before = [];
  report.overlayHits.after = [...new Set(report.overlayHits.after)].sort();
  const overlayFiles = fs.readdirSync(OVERLAY).filter(x => x.endsWith('.webp')).sort();
  for (const f of overlayFiles) {
    if (!report.overlayHits.after.includes(f)) report.errors.push(`overlay not requested: ${f}`);
  }
  for (const f of report.overlayHits.after) if (!overlayFiles.includes(f)) report.errors.push(`unexpected overlay hit: ${f}`);
  report.screenshotCount = report.screenshots.length;
  report.stripCount = report.strips.length;
  report.ok = report.errors.length === 0 && report.screenshotCount === Object.keys(TARGETS).length * 2 && report.stripCount === IDENTITIES.length * 2 && report.parity.every(p => p.ok && p.samePid && p.sameApp && p.sameFile) && report.overlayHits.before.length === 0;
  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ ok: report.ok, screenshots: report.screenshotCount, strips: report.stripCount, parity: report.parity.length, overlayHitsBefore: report.overlayHits.before, overlayHitsAfter: report.overlayHits.after.length, errors: report.errors }, null, 2));
  if (!report.ok) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
