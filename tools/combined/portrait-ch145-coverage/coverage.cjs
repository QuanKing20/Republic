// CH145 coverage recheck on the exact pin runtime.
//   node coverage.cjs <repo_root> <out_json>
// Loads the actual desktop-preview classic scripts in a VM, runs eight seeded
// career fixtures, aggregates requested appearance groups and compares exact
// catalog availability before and after appending the staged catalog.
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const repo = path.resolve(process.argv[2]);
const outPath = process.argv[3];
const root = path.join(repo, 'desktop-preview');
const append = JSON.parse(fs.readFileSync(path.join(repo, 'tools/combined/portrait-ch145-coverage/catalog-append.json'), 'utf8'));
const noop = () => {}, node = { style: { setProperty: noop }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, setAttribute: noop, removeAttribute: noop, getAttribute: () => null, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], appendChild: noop, append: noop };
const ctx = vm.createContext({ MutationObserver: class { observe() {} disconnect() {} }, console, URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, performance, location: { search: '?pid75=1&ch102=1&ch80=1&ch57cat=1', protocol: 'http:', href: 'http://localhost/' }, document: { documentElement: node, body: node, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ ...node }) }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, setTimeout: noop, clearTimeout: noop, requestAnimationFrame: noop, addEventListener: noop, innerWidth: 1600, innerHeight: 1000, navigator: {}, matchMedia: () => ({ matches: false, addListener: noop, addEventListener: noop }) });
ctx.window = ctx;
for (const m of fs.readFileSync(root + '/index.html', 'utf8').matchAll(/<script src="([^"]+)"/g)) {
  if (['src/main.js', 'src/install.js'].includes(m[1])) continue;
  vm.runInContext(fs.readFileSync(root + '/' + m[1], 'utf8'), ctx, { filename: m[1] });
}
const run = s => vm.runInContext(s, ctx);
const cases = [{ st: 'OH', pt: 'D', sd: 7 }, { st: 'AL', pt: 'R', sd: 95 }, { st: 'CA', pt: 'D', sd: 71 }, { st: 'TX', pt: 'R', sd: 43 }, { st: 'TX', pt: 'D', sd: 55 }, { st: 'CA', pt: 'R', sd: 17 }, { st: 'NE', pt: 'R', sd: 43 }, { st: 'AL', pt: 'D', sd: 19 }];
const baseline = run('PFL.length');
const ids = append.map(e => e.i);
assert.equal(new Set(ids).size, ids.length);
for (const id of ids) assert.equal(run(`PFL.some(e=>e.i===${JSON.stringify(id)})`), false, 'staged id already active: ' + id);
const agg = {}, receipts = [];
for (const c of cases) {
  const res = JSON.parse(run(`(()=>{render=()=>{};startFresh();newGame(${JSON.stringify({ ...c, nm: 'CH145 coverage', start: 'office', age: 30 })});const groups={};for(const [t,id,m] of pid75Roster()){const a=lookOf(m);const k=[a.g??0,a.sk??3,PFHC[(a.hairC??1)%10],+(!!a.facial),+(!!a.glasses)].join(':');const v=groups[k]??(groups[k]={demand:0,exact:PFL.filter(e=>pfCost(a,e)===0).length,stagedExact:0,look:null});if(!v.look)v.look={g:a.g??0,sk:a.sk??3,hairC:(a.hairC??1)%10};v.demand++;}return JSON.stringify({stats:pid75Stats(),groups})})()`));
  assert.equal(res.stats.gaps, 0);
  for (const [k, v] of Object.entries(res.groups)) {
    const cur = agg[k] ?? (agg[k] = { key: k, demand: 0, exact: v.exact, look: v.look, perCase: [] });
    cur.demand += v.demand; cur.perCase.push({ case: c.st + c.pt + c.sd, demand: v.demand });
  }
  receipts.push({ case: c, stats: res.stats });
}
// Project exact availability after appending the staged catalog entries.
for (const e of append) {
  for (const [k, g] of Object.entries(agg)) {
    const zero = run(`pfCost(${JSON.stringify(g.look)}, ${JSON.stringify(e)})===0`);
    if (zero) { g.stagedExact = (g.stagedExact || 0) + 1; (g.stagedGroups ||= []).push(e.i); }
  }
}
const ranks = Object.values(agg).map(g => ({ ...g, gap: g.demand - g.exact })).sort((a, b) => (b.demand - b.exact) - (a.demand - a.exact));
const targets = [
  { id: 'civic4304', group: '0:5:1:0:0', label: 'feminine medium-dark skin (5), brown hair, no facial hair, no glasses' },
  { id: 'civic4305', group: '0:3:2:0:0', label: 'feminine light-medium skin (3), red hair, no facial hair, no glasses' },
];
const targetRows = targets.map(t => {
  const b = ranks.find(r => r.key === t.group);
  assert.ok(b, 'missing target group ' + t.group);
  assert.equal(b.exact, run(`PFL.filter(e=>pfCost(${JSON.stringify(b.look)},e)===0).length`));
  assert.equal(b.stagedExact, 1, 'staged entries exact for ' + t.group);
  const entry = append.find(e => e.i === t.id);
  assert.equal(run(`pfCost(${JSON.stringify(b.look)}, ${JSON.stringify(entry)})===0`), true);
  return { ...t, baselineDemand: b.demand, baselineExact: b.exact, baselineGap: b.gap, stagedExactAddition: b.stagedExact, projectedExact: b.exact + b.stagedExact, projectedGap: b.demand - b.exact - b.stagedExact, perCase: b.perCase, rankAmongGroups: ranks.indexOf(b) + 1 };
});
const out = {
  schema: 'republic-portrait-ch145-coverage/1',
  pin: 'aa9614abc6947886206272fddb882d678404b88d',
  method: 'Actual desktop-preview runtime classic scripts in Node VM; lookOf(m) for every pid75Roster member; group = presentation:skinTone:libraryHairGroup:facialHair:glasses; exact = entries with pfCost(look, entry) === 0. Demand sums eight seeded career fixtures and is not a disjoint quota.',
  runtimeIdentities: baseline,
  fixtures: cases,
  totalRequests: Object.values(agg).reduce((a, g) => a + g.demand, 0),
  distinctGroups: Object.keys(agg).length,
  topUnmetByGap: ranks.slice(0, 12).map(r => ({ group: r.key, demand: r.demand, exact: r.exact, gap: r.gap, stagedExact: r.stagedExact || 0 })),
  targets: targetRows,
  stagedEntries: append.map(e => ({ id: e.i, g: e.g, sk: e.sk, hc: e.hc, fh: e.fh, gl: e.gl })),
  receipts,
};
fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify({ runtimeIdentities: baseline, targets: targetRows, top: out.topUnmetByGap.slice(0, 6) }, null, 2));
