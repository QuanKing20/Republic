"use strict";
// The frozen contract remains necessary. An outcome alone cannot authorize acceptance.
const contract = require("./career-contract");
const { measure } = require("../political/measure");
const { capabilities } = require("../political/plan.json");

function evaluate(row) {
  const evidence = measure(row);
  const { integrity, outcome, caps } = evidence;
  const result = (status) => ({ ...evidence, status });
  if (integrity === "automation") return result("interaction-failure");
  if (integrity === "contradiction") return result("integrity-failure");
  if (integrity !== "consistent") return result("coverage-gap");
  if (outcome !== "signed") return result("political-defeat");
  try {
    if (
      capabilities.every((c) => caps.includes(c)) &&
      contract.judge(row) === "legislative-slice-reached"
    )
      return result("legislative-slice-reached");
  } catch {
    /* malformed legacy fields cannot establish coverage */
  }
  return result("coverage-gap");
}
const judge = (row) => evaluate(row).status;
function accept(rows) {
  return (
    Array.isArray(rows) &&
    rows.length === contract.scenarios.length &&
    rows.every((r) => judge(r) === "legislative-slice-reached") &&
    contract.accept(rows)
  );
}
module.exports = { judge, accept, evaluate, scenarios: contract.scenarios };
