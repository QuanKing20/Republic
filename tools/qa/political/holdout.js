"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const gate = require("../gui/career-gate");
const plan = require("./holdout.json");
const policy = require("./policy");
const root = path.resolve(__dirname, "../../..");
const git = (...args) =>
  execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
function matrix() {
  return plan.states.flatMap((state) =>
    plan.seeds.map((seed, i) => ({
      state,
      seed,
      mode: plan.modes[i],
      group: plan.policy,
    })),
  );
}
function score(rows) {
  const expected = matrix();
  if (!Array.isArray(rows) || rows.length !== expected.length)
    throw Error("Wrong holdout size");
  const cases = expected.map((s) => {
    const hits = rows.filter((r) =>
      Object.keys(s).every((k) => s[k] === r?.scenario?.[k]),
    );
    if (hits.length !== 1)
      throw Error("Missing or duplicated holdout " + JSON.stringify(s));
    const row = hits[0];
    return { ...s, ms: row.ms, ...gate.evaluate(row) };
  });
  const byState = {};
  for (const state of plan.states) {
    const sample = cases.filter((x) => x.state === state);
    byState[state] = {
      n: sample.length,
      signed: sample.filter((x) => x.outcome === "signed").length,
      full: sample.filter((x) => x.status === "legislative-slice-reached")
        .length,
      defeats: sample.filter((x) => x.status === "political-defeat").length,
    };
  }
  const diagnosticPassed =
    cases.every((x) => x.integrity === "consistent") &&
    cases.some((x) => x.status === "political-defeat") &&
    cases.some((x) => x.status === "legislative-slice-reached");
  return { diagnosticPassed, releaseAuthority: false, byState, cases };
}
async function main() {
  const revision = git("rev-parse", "HEAD");
  if (
    git(
      "status",
      "--porcelain",
      "--",
      "src",
      "assets",
      "index.html",
      "tools/qa",
      "tests",
    )
  )
    throw Error("Dirty inputs");
  git(
    "diff",
    "--exit-code",
    plan.base,
    "HEAD",
    "--",
    "src",
    "assets",
    "index.html",
  );
  const dir = path.join(root, "qa-report", "holdout", revision);
  fs.mkdirSync(path.dirname(dir), { recursive: true });
  fs.mkdirSync(dir);
  const { career } = require("../gui/career-interface");
  const browser = await require("playwright").chromium.launch();
  const url = pathToFileURL(path.join(root, "index.html")).href;
  const started = Date.now(),
    pending = matrix(),
    rows = [];
  async function worker() {
    while (pending.length) {
      const s = pending.shift();
      rows.push(await career(browser, s, { dir, policy, url }));
    }
  }
  try {
    await Promise.all(Array.from({ length: 4 }, worker));
    const meta = {
      revision,
      base: plan.base,
      browser: browser.version(),
      node: process.version,
      ms: Date.now() - started,
    };
    fs.writeFileSync(
      path.join(dir, "raw.json"),
      JSON.stringify({ ...meta, rows }),
    );
    const report = { ...meta, ...score(rows) };
    fs.writeFileSync(
      path.join(dir, "report.json"),
      JSON.stringify(report, null, 2),
    );
    console.log(report.byState);
    if (!report.diagnosticPassed) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
module.exports = { score, matrix };
if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
