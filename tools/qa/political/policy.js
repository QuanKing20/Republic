"use strict";
const plan = require("./plan.json");
const normal = ["fund()", "adBuy('rec',0)", "fieldBuy(0)", "outreach()", "prepDebate()"];
function campaign(state, previous = []) {
  const retry = state.losses > 0 || state.primaryLoss || previous.some(q => q.primaryLoss);
  return (retry ? [normal[2], normal[3], normal[0], normal[4], normal[1]] : normal)
    .slice(0, plan.limits.campaignChoices);
}
function swings(count) {
  return Math.min(plan.limits.swingContacts, count.y < count.need ? 3 : 2);
}
function matrix() {
  return [
    ...plan.anchors.flatMap(([state, seed]) => plan.modes.map(mode =>
      ({state, seed, mode, group:"anchor"}))),
    ...plan.cohort.states.flatMap(state => plan.cohort.seeds.map(seed =>
      ({state, seed, mode:(seed-1)%3, group:"cohort"})))
  ];
}
module.exports = {campaign, swings, matrix};
