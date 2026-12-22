// Machine verifier for CH145 staged demand-led portrait families.
//   node verify.cjs
// Checks manifest/receipts/hashes/native WebP frames/metadata/chronology/
// staged isolation/coverage receipts. Art quality judgement stays with the
// independent reviewer; this verifies measurable claims only.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), vm = require('node:vm'), { execFileSync } = require('node:child_process');
const here = __dirname, repo = path.resolve(here, '../../..');
const m = require('./manifest.json'), append = require('./catalog-append.json'), cov = require('./coverage.json'), receipts = require('./receipts.json');
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
const STAGES = 'abcdefg';
const REQUEST = {
  civic4304: { g: 0, sk: 5, hc: 1, fh: 0, gl: 0, look: { g: 0, sk: 5, hairC: 2, facial: 0, glasses: 0 } },
  civic4305: { g: 0, sk: 3, hc: 2, fh: 0, gl: 0, look: { g: 0, sk: 3, hairC: 4, facial: 0, glasses: 0 } },
};
assert.equal(m.pin, 'aa9614abc6947886206272fddb882d678404b88d');
assert.equal(m.status, 'staged only; independent review pending');
assert.equal(m.families.length, 2);
assert.equal(m.frames.length, 14);
assert.equal(append.length, 2);
// Runtime portrait payload set (staged files must not reuse any active payload).
const activeDirs = ['desktop-preview/assets/portraits', 'assets/portraits'];
const activeHashes = new Map();
for (const d of activeDirs) for (const f of fs.readdirSync(path.join(repo, d))) if (f.endsWith('.webp')) {
  const h = hash(fs.readFileSync(path.join(repo, d, f)));
  if (!activeHashes.has(h)) activeHashes.set(h, []);
  activeHashes.get(h).push(d + '/' + f);
}
assert.ok(activeHashes.size > 1500, 'runtime asset scan unexpectedly small');
const seen = new Set();
const perId = {};
for (const f of m.frames) {
  assert.ok(REQUEST[f.id], 'unexpected id ' + f.id);
  const i = STAGES.indexOf(f.stage);
  assert.ok(i >= 0);
  assert.equal(f.file, `proposals/${f.id}${f.stage}.webp`);
  const p = path.join(here, f.file);
  assert.ok(fs.existsSync(p), 'missing ' + f.file);
  const b = fs.readFileSync(p);
  assert.equal(b.length, f.bytes, f.file + ' bytes');
  assert.equal(hash(b), f.sha256, f.file + ' sha256');
  assert.equal(b.toString('ascii', 8, 16), 'WEBPVP8 ', f.file + ' VP8 payload');
  const w = b.readUInt16LE(26) & 16383, h = b.readUInt16LE(28) & 16383;
  assert.equal(w, f.width); assert.equal(h, f.height);
  assert.equal(w, 640); assert.equal(h, 800);
  assert(w >= 640 && h >= 800, 'native minimum');
  assert.equal(w * 5, h * 4, '4:5 portrait ratio');
  assert.equal(f.upscaled, false);
  assert.deepEqual(f.sourceSize, [640, 800]);
  assert.deepEqual(f.crop, [0, 0, 640, 800]);
  const [cx, cy, cw, ch] = f.crop;
  assert(cx >= 0 && cy >= 0 && cx + cw <= f.sourceSize[0] && cy + ch <= f.sourceSize[1] && cw === w && ch === h);
  assert(!seen.has(f.sha256), 'duplicate staged payload ' + f.file); seen.add(f.sha256);
  assert(!activeHashes.has(f.sha256), 'payload collision with active portrait ' + f.file);
  const r = receipts[path.basename(f.file)];
  assert.ok(r, 'receipt missing ' + f.file);
  assert.equal(r.sha256, f.sha256); assert.equal(r.raw_sha256, f.sourceHash);
  assert.equal(f.sourceHash, r.raw_sha256);
  assert.equal(r.steps, 28); assert.equal(r.cfg, 6.5); assert.equal(r.sampler, 'dpmpp_2m'); assert.equal(r.scheduler, 'karras');
  assert.equal(r.checkpoint, 'sd_xl_base_1.0.safetensors'); assert.equal(r.webp_quality, 90); assert.equal(r.webp_method, 6);
  assert.equal(r.format, 'WEBP');
  assert(!/^site|^assets\//.test(f.file));
  (perId[f.id] ||= []).push(f.stage);
}
for (const id of Object.keys(REQUEST)) {
  assert.deepEqual(perId[id], [...STAGES], id + ' seven chronological stages');
}
// catalog-append metadata matches requested appearance groups and manifest.
for (const e of append) {
  const req = REQUEST[e.i];
  assert.ok(req, 'unexpected staged catalog id ' + e.i);
  assert.equal(e.g, req.g); assert.equal(e.hc, req.hc); assert.equal(e.fh, req.fh); assert.equal(e.gl, req.gl);
  assert.deepEqual(e.sk, [req.sk]);
  assert.deepEqual(e.b, [0, 1, 2, 3, 4, 5, 6]); assert.equal(e.n, 7);
  const fam = m.families.find(x => x.id === e.i);
  assert.ok(fam); assert.deepEqual(fam.metadata, e);
  assert.deepEqual(fam.requestedGroup, [e.g, ...e.sk, e.hc, e.fh, e.gl].join(':'));
}
// Runtime checks: ids absent, chronology abcdefg, pfCost exact 0, and coverage projection.
const root = path.join(repo, 'desktop-preview');
const noop = () => {}, node = { style: { setProperty: noop }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, removeAttribute: noop, getAttribute: () => null, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop };
const ctx = vm.createContext({ MutationObserver: class { observe() {} disconnect() {} }, console, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, performance, location: { search: '?pid75=1&ch102=1&ch80=1&ch57cat=1', protocol: 'http:', href: 'http://localhost/' }, document: { documentElement: node, body: node, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ ...node }) }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, setTimeout: noop, clearTimeout: noop, requestAnimationFrame: noop, addEventListener: noop, innerWidth: 1600, innerHeight: 1000, navigator: {}, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }) });
ctx.window = ctx;
for (const sc of fs.readFileSync(root + '/index.html', 'utf8').matchAll(/<script src="([^"]+)"/g)) {
  if (['src/main.js', 'src/install.js'].includes(sc[1])) continue;
  vm.runInContext(fs.readFileSync(root + '/' + sc[1], 'utf8'), ctx, { filename: sc[1] });
}
const run = s => vm.runInContext(s, ctx);
for (const e of append) {
  assert.equal(run(`PFL.some(x=>x.i===${JSON.stringify(e.i)})`), false, 'staged id active in runtime: ' + e.i);
  assert.equal(run(`pfStages(${JSON.stringify(e)})`), 'abcdefg', 'chronology ' + e.i);
  const req = REQUEST[e.i];
  assert.equal(run(`pfCost(${JSON.stringify(req.look)}, ${JSON.stringify(e)})`), 0, 'metadata exact match ' + e.i);
  assert.equal(run(`pfCompatible(${JSON.stringify(req.look)}, ${JSON.stringify(e)})`), true, 'compatible ' + e.i);
}
for (const t of cov.targets) {
  assert.equal(t.baselineExact, run(`PFL.filter(e=>pfCost(${JSON.stringify(REQUEST[t.id].look)},e)===0).length`));
  assert.equal(t.stagedExactAddition, 1);
  assert.equal(t.projectedExact, t.baselineExact + 1);
  assert.equal(t.projectedGap, t.baselineDemand - t.projectedExact);
}
assert.equal(cov.runtimeIdentities, run('PFL.length'));
// Staged frame paths are absent from the runtime portrait directories.
for (const f of m.frames) {
  for (const d of activeDirs) assert.equal(fs.existsSync(path.join(repo, d, path.basename(f.file))), false, 'staged asset already active ' + f.file);
}
// Only the new evidence/staging folder changed versus the exact pin.
const changed = execFileSync('git', ['-C', repo, 'status', '--porcelain'], { encoding: 'utf8' }).trim().split(/\r?\n/).filter(Boolean);
for (const line of changed) {
  const p = line.slice(3).replace(/\\/g, '/');
  assert.ok(p.startsWith('tools/combined/portrait-ch145-coverage/'), 'unexpected changed path: ' + p);
}
console.log('PASS CH145: 2 staged seven-age families, 14 native 640x800 WebP frames, unique payloads, no active collision, staged-only metadata exact for both requested groups, coverage delta +1 exact each, only new staging folder changed.');
