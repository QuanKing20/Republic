"use strict";
// CH26 evidence summarizer. Reads raw probe output (probe.cjs --set=holdout|new [--elx=1])
// from the temp directory and writes the compact, reviewable docs/ch26/results.json.
// Usage: node tools/qa/ch26/study.cjs [raw-dir] [out-file]
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const RAW = process.argv[2] || path.join(os.tmpdir(), "ch26");
const OUT = process.argv[3] || path.join(__dirname, "../../../docs/ch26/results.json");
const BASE = "e18805c086e50fcbec8b33a98bfa426f17d65900";
const STRATEGIC = new Set(["statesman", "grassroots"]);
const read = name => JSON.parse(fs.readFileSync(path.join(RAW, name), "utf8"));
const readLog = name => { try { return fs.readFileSync(path.join(RAW, name), "utf8"); } catch { return null; } };
const r3 = n => typeof n === "number" ? +n.toFixed(3) : n;

function slimElection(e, x, node) {
  const m = x.trace.reduce((a, t) => typeof t.appr === "number" && t.appr < a ? t.appr : a, x.final.appr);
  return {
    player: `${x.job.strategy}/${x.job.st}/${x.job.pt}/${x.job.sd}`, node,
    held: x.final.heldAny, office: x.final.office, approval: x.final.appr, minApproval: m,
    nameID: x.final.nid, favorability: x.final.fav,
    won: x.elections.filter(z => z.won).length, lost: x.elections.filter(z => !z.won).length,
    elections: x.elections.map(z => ({
      q: z.q, yr: z.yr, k: z.k, won: !!z.won,
      share: r3(z.en && z.en.myShare), poll: r3(z.en && z.en.myPoll),
      preShare: r3(z.pre && z.pre.sh), preAppr: z.pre && z.pre.appr, preNid: z.pre && z.pre.nid,
      seat: z.pre && z.pre.seat && z.pre.seat.p,
      terms: (z.pre && z.pre.terms || []).slice(0, 8).map(t => [t[0], r3(t[1])]),
      stats: z.pre && z.pre.stats || null
    }))
  };
}
function slimJob(x, node) { return slimElection(x, x, node); }
function aggregate(results) {
  const byStrategy = {};
  for (const x of results) {
    const k = x.job.strategy;
    const o = byStrategy[k] || (byStrategy[k] = { jobs: 0, held: 0, wins: 0, losses: 0, approvals: [] });
    o.jobs++; if (x.final.heldAny) o.held++;
    o.wins += x.elections.filter(e => e.won).length; o.losses += x.elections.filter(e => !e.won).length;
    o.approvals.push(x.final.appr);
  }
  for (const o of Object.values(byStrategy)) {
    o.avgApproval = r3(o.approvals.reduce((a, b) => a + b, 0) / o.jobs); delete o.approvals;
  }
  const sum = keys => keys.reduce((a, k) => {
    const o = byStrategy[k] || { jobs: 0, held: 0, wins: 0, losses: 0 };
    a.jobs += o.jobs; a.held += o.held; a.wins += o.wins; a.losses += o.losses; return a;
  }, { jobs: 0, held: 0, wins: 0, losses: 0 });
  return { byStrategy, strategic: sum(["statesman", "grassroots"]), passiveNoisy: sum(["cautious", "chaos", "idle"]) };
}
function pubSummary(results, node, elx) {
  return {
    jobs: results.length, held: results.filter(x => x.final.heldAny).length,
    aggregate: aggregate(results),
    results: results.map(x => slimJob(x, node))
  };
}
function holdoutSummary(results, node, elx) {
  return {
    jobs: results.length, held: results.filter(x => x.final.heldAny).length,
    gateHoldingMin: 2, gatePassed: results.filter(x => x.final.heldAny).length >= 2,
    wins: results.reduce((a, x) => a + x.elections.filter(e => e.won).length, 0),
    aggregate: aggregate(results),
    results: results.map(x => slimJob(x, node))
  };
}
function keyRaces(results, node) {
  const out = [];
  for (const x of results) for (const e of x.elections) {
    const who = `${x.job.strategy}/${x.job.st}/${x.job.pt}/${x.job.sd}`;
    if ((x.job.strategy === "cautious" && x.job.sd === 301 && e.yr === 2036) ||
        (x.job.strategy === "statesman" && x.job.sd === 304 && e.yr >= 2036)) {
      out.push({ player: who, node, yr: e.yr, k: e.k, won: !!e.won,
        share: r3(e.en && e.en.myShare), poll: r3(e.en && e.en.myPoll), preShare: r3(e.pre && e.pre.sh),
        approval: e.pre && e.pre.appr, terms: (e.pre && e.pre.terms || []).slice(0, 8).map(t => [t[0], r3(t[1])]),
        stats: e.pre && e.pre.stats || null });
    }
  }
  return out;
}

const base = {
  holdout22: read("holdout22b.json"), holdout26: read("holdout26b.json"),
  new22: read("new22.json"), new26: read("new26.json")
};
const elx = {
  holdout22: read("holdout22elx1.json"), holdout26: read("holdout26elx1.json"),
  new22: read("new22elx1.json"), new26: read("new26elx1.json")
};
const out = {
  meta: {
    chamber: "CH26", branch: "freebuff/career-behavior-1217", base: BASE,
    owner: "fb2-career-behavior-1217", claimMarker: "4109c88b3394b982f7570c3e01b859bf62c63c04",
    claimComment: "https://github.com/QuanKing20/Republic/issues/65#issuecomment-7799213086",
    preregistrationComment: "https://github.com/QuanKing20/Republic/issues/65#issuecomment-7799235685",
    holdout: "tests/career-holdout.test.js", holdoutSeeds: [301, 302, 303, 304, 305],
    newSeeds: [401, 402, 403, 404, 405, 406], quarters: 64,
    license: "QA-only; no production rule, test, save or workflow change",
    reproduction: [
      "node tools/qa/ch26/probe.cjs --set=holdout --out=$TMP/ch26/holdout22b.json  # Node 22",
      "node tools/qa/ch26/probe.cjs --set=holdout --out=$TMP/ch26/holdout26b.json  # Node 26",
      "node tools/qa/ch26/probe.cjs --set=new --out=$TMP/ch26/new22.json            # Node 22",
      "node tools/qa/ch26/probe.cjs --set=new --out=$TMP/ch26/new26.json            # Node 26",
      "node tools/qa/ch26/probe.cjs --set=holdout --elx=1 --out=$TMP/ch26/holdout22elx1.json",
      "node tools/qa/ch26/probe.cjs --set=holdout --elx=1 --out=$TMP/ch26/holdout26elx1.json",
      "node tools/qa/ch26/probe.cjs --set=new --elx=1 --out=$TMP/ch26/new22elx1.json",
      "node tools/qa/ch26/probe.cjs --set=new --elx=1 --out=$TMP/ch26/new26elx1.json",
      "node tools/qa/ch26/study.cjs $TMP/ch26 docs/ch26/results.json"
    ]
  },
  baselineGate: {
    node22: { node: base.holdout22.node, exitCode: 1, pass: 3, fail: 1, error: "passive and noisy play is not ejected from every office (1 of 5 hold one)", at: "tests/career-holdout.test.js:43", log: "docs/ch26/logs/baseline22.log" },
    node26: { node: base.holdout26.node, exitCode: 0, pass: 4, fail: 0, error: null, log: "docs/ch26/logs/baseline26.log" }
  },
  baseline: {
    elx: 0,
    holdout: { node22: holdoutSummary(base.holdout22.results, 22, 0), node26: holdoutSummary(base.holdout26.results, 26, 0) },
    newSeeds: { node22: pubSummary(base.new22.results, 22, 0), node26: pubSummary(base.new26.results, 26, 0) },
    keyRaces: keyRaces(base.holdout22.results, 22).concat(keyRaces(base.holdout26.results, 26))
  },
  experimentalCandidate: {
    name: "ELX=1 (existing in-tree experiment switch; moderate record/approval weight)",
    experimental: true, adopted: false,
    whyNotAdopted: "It is an experimental ruleset, not a default-build correction: tests assert ELX off by default, the audit records macro-gate movement (19.2%) if always on, and the new-seed matrix shows it does not separate passive/noisy from strategic play. It must not be enabled silently.",
    holdout: { node22: holdoutSummary(elx.holdout22.results, 22, 1), node26: holdoutSummary(elx.holdout26.results, 26, 1) },
    newSeeds: { node22: pubSummary(elx.new22.results, 22, 1), node26: pubSummary(elx.new26.results, 26, 1) }
  },
  logs: { baseline22: readLog("baseline22.log"), baseline26: readLog("baseline26.log") }
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("wrote", OUT, "bytes", fs.statSync(OUT).size);
for (const [label, s] of [["base holdout 22", out.baseline.holdout.node22], ["base holdout 26", out.baseline.holdout.node26],
  ["elx1 holdout 22", out.experimentalCandidate.holdout.node22], ["elx1 holdout 26", out.experimentalCandidate.holdout.node26]]) {
  console.log(label, "held", s.held + "/5", "pass", s.gatePassed, "passive", s.aggregate.passiveNoisy.held + "/15", "strategic", s.aggregate.strategic.held + "/10");
}
for (const [label, s] of [["base new 22", out.baseline.newSeeds.node22], ["base new 26", out.baseline.newSeeds.node26],
  ["elx1 new 22", out.experimentalCandidate.newSeeds.node22], ["elx1 new 26", out.experimentalCandidate.newSeeds.node26]]) {
  const a = s.aggregate;
  console.log(label, "held", s.held + "/30", "passive", a.passiveNoisy.held + "/18", "strategic", a.strategic.held + "/12",
    "by", Object.entries(a.byStrategy).map(([k, v]) => k + "=" + v.held + "/6").join(" "));
}
