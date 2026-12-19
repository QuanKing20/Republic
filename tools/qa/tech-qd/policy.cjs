"use strict";
// TECH-QD pure, deterministic coverage-guided policy helpers (v2).
// No game state writes, no RNG, no I/O. Shared by discover.cjs and tests.

const POLICY_VERSION = 2;

// Same meaningful-action rule used by summarize.cjs: navigation, quarter advance and overlays are tools, not behavior actions.
const MEANINGFUL_KIND = /^(inbox|story|bill|campaign|network|election|office|save)/;

function meaningfulKind(kind) {
  return MEANINGFUL_KIND.test(String(kind || ""));
}

function actionCell(category, stage) {
  return `act|${category}|office=${stage.office}|camp=${stage.camp}`;
}

function inboxCell(itemKind, optionId, stage) {
  return actionCell(`inbox:${itemKind}:${optionId}`, stage);
}

function storyCell(actionId, choice, stage) {
  return actionCell(`story:${actionId}:${choice}`, stage);
}

/**
 * Rank real available candidate actions for the exploration arm.
 * A candidate is {cat, cells:[expected categories], prio, id?}. Unseen expected
 * behavior cells dominate; ties go to the least-used category, then fixed priority/order.
 * The result is deterministic and never depends on RNG or wall-clock time.
 */
function rankAdaptive(candidates, ctx) {
  const seen = ctx && ctx.seen instanceof Set ? ctx.seen : new Set(ctx && ctx.seen || []);
  const used = (ctx && ctx.used) || {};
  const stage = (ctx && ctx.stage) || { office: "", camp: "" };
  const list = candidates || [];
  return list
    .map((c, index) => {
      const cells = (c.cells && c.cells.length ? c.cells : [c.cat]).map(x => actionCell(x, stage));
      const fresh = cells.filter(k => !seen.has(k)).length;
      const uses = +(used[c.cat] || 0);
      const score = fresh * 1000 - uses * 10 + (+(c.prio) || 0);
      return { ...c, index, fresh, uses, score };
    })
    .sort((a, b) => (b.score - a.score) || (b.fresh - a.fresh) || (a.uses - b.uses) || (a.index - b.index));
}

function chooseInboxOption(options, itemKind, ctx) {
  const list = options || [];
  if (!list.length) return null;
  if (ctx && ctx.arm !== "exploration") return list[0];
  const seen = (ctx && ctx.seen) || new Set();
  const used = (ctx && ctx.used) || {};
  const stage = (ctx && ctx.stage) || { office: "", camp: "" };
  let best = null;
  for (let i = 0; i < list.length; i++) {
    const o = list[i];
    const key = `${itemKind}:${o.id}`;
    const fresh = seen.has(inboxCell(itemKind, o.id, stage)) ? 0 : 1;
    const uses = +(used[key] || 0);
    const score = fresh * 1000 - uses * 10 - i;
    if (!best || score > best.score) best = { option: o, key, score };
  }
  return best ? best.option : list[0];
}

function chooseStoryButton(buttons, ctx) {
  const list = buttons || [];
  if (!list.length) return null;
  if (ctx && ctx.arm !== "exploration") return list[0];
  const seen = (ctx && ctx.seen) || new Set();
  const used = (ctx && ctx.used) || {};
  const stage = (ctx && ctx.stage) || { office: "", camp: "" };
  let best = null;
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    const key = `${b.actionId}:${b.choice}`;
    const fresh = seen.has(storyCell(b.actionId, b.choice, stage)) ? 0 : 1;
    const uses = +(used[key] || 0);
    const score = fresh * 1000 - uses * 10 - i;
    if (!best || score > best.score) best = { button: b, key, score };
  }
  return best ? best.button : list[0];
}

// Fixed baseline policy: frozen order tried once per quarter; no adaptive scoring.
const BASELINE_ORDER = ["bill:draft", "campaign:fund", "network:call-round", "election", "office:fundraise"];

module.exports = { POLICY_VERSION, MEANINGFUL_KIND, meaningfulKind, actionCell, inboxCell, storyCell, rankAdaptive, chooseInboxOption, chooseStoryButton, BASELINE_ORDER };
