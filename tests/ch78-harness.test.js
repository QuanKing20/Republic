"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const root = path.join(__dirname, "..");
const { loadPanel, validate, jobsFor, controls, PANEL_PATH } = require("../tools/qa/ch78/panel");
const { snapDiff, median, range, groupStats, rowMetrics } = require("../tools/qa/ch78/summarize");

test("CH78 frozen seed panel is complete, balanced, pre-registered and unchanged", () => {
  const { panel, sha256 } = loadPanel(PANEL_PATH);
  assert.equal(panel.schema, "republic-ch78-seed-panel/1");
  assert.equal(sha256, "e356c94fb1c2972c5d22260c7ece0998da62ab95258d3a57e74a62b49cba1f08", "frozen panel SHA-256 must not change after pre-registration");
  const s = validate(panel);
  assert.equal(s.fresh, 24); assert.equal(s.seeds, 24); assert.deepEqual(s.states, ["CA", "OH", "TX"]);
  assert.deepEqual(s.parties, ["D", "R"]); assert.deepEqual(s.routes, ["citizen", "office"]); assert.equal(s.controls, 6);
  const fresh = panel.freshPanel, seeds = fresh.map(r => r.sd);
  assert.equal(new Set(seeds).size, 24);
  assert.ok(seeds.every(x => x >= 7801 && x <= 7824), "fresh seeds are the frozen 7801-7824 range");
  for (const c of controls(panel)) assert.ok(!seeds.includes(c.sd), "fresh panel does not reuse control seed " + c.sd);
  assert.equal(panel.policies.holdout.rows.length, 5);
  assert.equal(panel.policies.fixture601.sd, 601);
});

test("CH78 staged matrix is fixed before execution with separate controls", () => {
  const { panel } = loadPanel(PANEL_PATH);
  const q64 = jobsFor(panel, "q64"), q160 = jobsFor(panel, "q160"), q450 = jobsFor(panel, "q450");
  assert.equal(q64.length, 30); assert.equal(q64.filter(x => x.kind === "fresh").length, 24); assert.equal(q64.filter(x => x.kind === "control").length, 6);
  assert.equal(q64.filter(x => x.kind === "fresh").every(x => x.horizon === 64), true);
  assert.deepEqual(q160.map(x => x.id), ["f01", "f06", "f08", "f11", "c601"]);
  assert.deepEqual(q450.map(x => x.id), ["f01", "f08", "f09", "c601"]);
  assert.equal(panel.stages.q160.horizon, 160); assert.equal(panel.stages.q450.horizon, 450);
  for (const x of q64.filter(x => x.kind === "fresh")) assert.ok(panel.policies[x.route], "route has exact natural policy");
});

test("CH78 panel validation rejects seed shopping, overlap and imbalance", () => {
  const { panel } = loadPanel(PANEL_PATH);
  const bad = mut => { const p = JSON.parse(JSON.stringify(panel)); mut(p); assert.throws(() => validate(p), /invalid CH78 panel/); };
  bad(p => { p.freshPanel[1].sd = p.freshPanel[0].sd; });
  bad(p => { p.freshPanel[0].sd = 601; });
  bad(p => { p.freshPanel = p.freshPanel.slice(0, 11); });
  bad(p => { for (const r of p.freshPanel) r.st = "OH"; });
  bad(p => { for (const r of p.freshPanel) r.pt = "D"; });
  bad(p => { for (const r of p.freshPanel) r.route = "office"; });
  bad(p => { p.stages.q450.fresh.push("f99"); });
});

test("CH78 snapshot diff finds first differing quarter and exact variables", () => {
  const a = { snapKeys: ["q", "R", "u", "prod"], snaps: [{ q: 1, R: 5, u: 4, prod: 1 }, { q: 2, R: 9, u: 4, prod: 1 }, { q: 3, R: 9, u: 4, prod: 1 }] };
  assert.equal(snapDiff(a, a).same, true);
  const b = JSON.parse(JSON.stringify(a)); b.snaps[2].R = 10; b.snaps[2].prod = 1.1;
  const d = snapDiff(a, b); assert.equal(d.same, false); assert.equal(d.q, 3); assert.deepEqual(d.keys, ["R", "prod"]);
  const c = JSON.parse(JSON.stringify(a)); c.snaps = c.snaps.slice(0, 2); assert.equal(snapDiff(a, c).keys[0], "length");
});

test("CH78 summary distributions keep full denominators and medians/ranges", () => {
  assert.equal(median([1, 4, 2, 3]), 2.5); assert.deepEqual(range([1, 4, 2, 3]), { min: 1, median: 2.5, max: 4, n: 4 });
  const mk = (id, rev, runtime, prod, u, won) => ({ rev, runtime, job: { id, kind: "fresh", horizon: 64 }, crashed: false, errors: [], snaps: [{ q: 64, prod, u, held: 1, cash: 10, debt: 100 }], final: { held: 1, cash: 10, age: 50, off: 0, top: 1, won, lost: 0, elections: won, declared: [{ q: 8, k: "ss" }], reentries: 0, offices: ["State House"], bills: { filed: 1, enacted: 0 }, ladder: { ss: { open: 5, legal: 2 } }, repeat: { ratio: .8 }, story: { storyKinds: 2, storyActed: 1, newsUnique: 5 } }, mem: { rssKb: 100 }, save: { kb: 100 }, roundTrip: { ok: true, same: true }, ms: 10 });
  const rows = [mk("f01", "ch74", "node26", 1.2, 5, 1), mk("f02", "ch74", "node26", 1.4, 7, 0)];
  const s = groupStats(rows, "q64"); assert.equal(s.n, 2); assert.equal(s.filedAny, 2); assert.equal(s.declaredTotal, 2); assert.equal(s.winTotal, 1); assert.equal(s.prod.median, 1.3); assert.equal(s.roundTripSame, 2);
  assert.equal(rowMetrics(rows[0], "q64").declared, 1);
});

for (const [stage, n, hz] of [["q64", 180, 64], ["q160", 30, 160], ["q450", 24, 450]]) {
  test(`CH78 raw ${stage} receipts cover the full frozen matrix with exact panel SHA`, () => {
    const p = path.join(root, "docs/ch78/raw", stage + "-runs.json");
    if (!fs.existsSync(p)) return; // raw receipts are published in docs/ch78/raw; tests also pass before a run
    const d = JSON.parse(fs.readFileSync(p, "utf8")), { sha256 } = loadPanel(PANEL_PATH);
    assert.equal(d.panelSha256, sha256); assert.equal(d.rows.length, n);
    assert.equal(d.rows.filter(r => r.crashed || r.dead).length, 0, stage + " no crashed/dead rows");
    for (const r of d.rows) {
      assert.equal(r.snaps.length, hz, `${stage} ${r.rev}/${r.runtime}/${r.job.id} reaches horizon`);
      assert.equal(r.snaps[r.snaps.length - 1].q, hz);
      assert.ok(r.snapDigest && r.panelSha256 === sha256);
      assert.ok(r.roundTrip && r.roundTrip.ok && r.roundTrip.same, `${stage} ${r.rev}/${r.runtime}/${r.job.id} save/load round trip`);
    }
    for (const rev of Object.keys(d.revisions)) for (const rt of ["node22", "node26"]) assert.ok(d.rows.some(r => r.rev === rev && r.runtime === rt));
  });
}
