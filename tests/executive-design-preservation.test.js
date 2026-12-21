"use strict";
// Design lock for the accepted Executive tab (PR #192): the hero ("At your desk"), the "Administration priorities" brief with its four
// working-agenda cards, and the anchors those cards reveal. An older branch that rebuilds the Executive header (for example the
// adminStripH strip from the Courts/Justice prototypes, which a plain merge substitutes silently) fails here.
// The test renders the real vX() from live game state; the contract is a pure function, and negative controls prove it can fail.
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness.js");

const skeleton = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, "<svg/>").replace(/ style="[^"]*"/g, "").replace(/>[^<]+</g, "><");
const head = (h) => h.slice(0, h.indexOf('<div class="cols"'));

// The exact element skeleton of the brief (tags, classes, ids, handlers; text and numbers removed).
const TASK = (id) => `<div class="career-task"><div><b></b><small></small></div><button class="s" data-action-kind="inspect" aria-controls="${id}" onclick="revealWorkspaceSection('${id}')"></button></div>`;
const BRIEF = '<section class="c career-brief"><div class="career-brief-head"><div><small class="command-kicker"></small><h3></h3><p></p></div><div class="career-brief-stat"><b></b><small></small></div></div><div class="career-tasks">'
  + TASK("exec-decisions") + TASK("exec-program") + TASK("exec-program") + TASK("exec-cabinet") + "</div></section>";
const HERO = '<div class="xhero">';

function violations(html, { executive }) {
  const v = [], h = head(html);
  if (!h.startsWith(HERO)) v.push("Executive tab does not open with the xhero banner");
  if (!/class="ht"><div><small>[^<]+<\/small><h2>[^<]+<\/h2><\/div><div class="m">/.test(h)) v.push("hero lacks its kicker, title and status line");
  if (/admin-?strip|exec-adminstrip|class="[^"]*\badmin-strip/i.test(html)) v.push("an administration strip replaced the hero");
  if (executive) {
    if (!skeleton(h).includes(BRIEF)) v.push("the Administration priorities brief differs from the accepted skeleton");
    if (!/<h3>Administration priorities<\/h3>/.test(h)) v.push("brief heading missing");
    if (!/<small>At your desk<\/small>/.test(h)) v.push("hero kicker 'At your desk' missing");
    for (const id of ["exec-decisions", "exec-program", "exec-cabinet"])
      if (!new RegExp(`id="${id}"`).test(html)) v.push(`brief targets #${id} but the page has no such section`);
  } else if (/career-brief/.test(html)) v.push("a legislator is shown the executive brief");
  return v;
}

const exec = (office, seed) => {
  const g = newGame("OH", "D", seed);
  g.run(`render=function(){};G.intro=0;G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=${office === "pres" ? 2 : 1};syncSeat();setExec('${office}',G.me);tab='Executive'`);
  return g;
};

for (const [office, title] of [["gov", "The Governor’s Mansion"], ["pres", "The Oval Office"]]) {
  test(`the ${office === "gov" ? "governor" : "president"}'s Executive tab keeps the accepted hero and priorities brief`, () => {
    const g = exec(office, 21), html = g.run("vX()");
    assert.deepEqual(violations(html, { executive: true }), []);
    assert.ok(head(html).includes(`<h2>${title}</h2>`), "hero names the office: " + title);
    assert.equal((head(html).match(/class="career-task"/g) || []).length, 4, "four working-agenda cards");
    assert.equal(g.run("typeof heroH+typeof executiveBriefH+typeof revealWorkspaceSection"), "functionfunctionfunction", "the accepted builders exist");
    assert.equal(g.run("typeof adminStripH"), "undefined", "no competing header builder is defined");
  });
}

test("a legislator sees the hero for the executive they serve under, without the executive brief", () => {
  const g = newGame("OH", "D", 21);
  g.run("render=function(){};G.intro=0;G.inbox=[];for(let i=0;i<4;i++)tick(1);tab='Executive'");
  assert.equal(g.run("exLv()||0"), 0, "the player holds no executive office");
  assert.deepEqual(violations(g.run("vX()"), { executive: false }), []);
});

test("the brief's counts come from live state and its buttons reveal sections that exist", () => {
  const g = exec("gov", 33);
  g.run("tick(1)"); // executive decisions arrive with the first quarter in office
  const before = g.run("vX()"), n0 = +(before.match(/<b>(\d+) · Executive decisions<\/b>/) || [])[1];
  assert.ok(Number.isFinite(n0), "decisions count is printed");
  assert.equal(n0, g.run("openI().filter(i=>i.k==='exec').length"), "decision count equals the real open executive items");
  assert.ok(n0 >= 1, "this seed has a real executive decision to copy: " + n0);
  g.run("(()=>{const i=openI().find(i=>i.k==='exec');G.inbox.push({...JSON.parse(JSON.stringify(i)),id:98765})})()");
  assert.equal(g.run("openI().filter(i=>i.k==='exec').length"), n0 + 1, "the probe item is an open executive decision");
  assert.equal(+(g.run("vX()").match(/<b>(\d+) · Executive decisions<\/b>/) || [])[1], n0 + 1, "the brief follows the inbox");
  assert.match(g.run("revealWorkspaceSection.toString()"), /getElementById|querySelector/, "reveal handler resolves a real element");
});

test("negative controls: the contract rejects an overwritten Executive header", () => {
  const html = exec("gov", 21).run("vX()");
  assert.deepEqual(violations(html, { executive: true }), [], "control: the real page passes");
  const strip = html.replace(/<div class="xhero">[\s\S]*?<section class="c career-brief">/, '<div class="admin-strip"><b>Administration</b></div><section class="c career-brief">');
  assert.ok(violations(strip, { executive: true }).length >= 2, "replacing the hero with a strip is caught: " + violations(strip, { executive: true }));
  const nobrief = html.replace(/<section class="c career-brief">[\s\S]*?<\/section>/, "");
  assert.ok(violations(nobrief, { executive: true }).length >= 1, "deleting the brief is caught");
  const lost = html.replace('id="exec-cabinet"', 'id="exec-cabinet-x"');
  assert.ok(violations(lost, { executive: true }).some((m) => /exec-cabinet/.test(m)), "a renamed anchor is caught");
  const fewer = html.replace(/<div class="career-task">/, '<div class="career-tasks-removed">');
  assert.ok(violations(fewer, { executive: true }).length >= 1, "dropping a card is caught");
});
