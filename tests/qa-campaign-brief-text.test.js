"use strict";
// PR #113 / run 47672094592 (integration gate): the full QA soak reported six HIGH findings from one sentence of the Elections tab, the campaign-strategy card
// (src/hq.js campaignBriefH): "N quarter(s) to the primary" (singular after a count) and a double space after "Largest actionable primary gap: <measure>. ".
// The same "quarter(s)" wording was in the signed-law moment card (src/congress.js). Both now use qCount() (src/helpers.js).
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness.js");
const LINT = [[/\b[02-9]\d* (quarter|year|bill|law|member)\b(?!s)/, "singular after a count"], [/\b1 (quarters|years)\b/, "plural after 1"], [/ {2,}/, "double space"], [/\(s\)/, "optional plural"]];
const text = html => html.replace(/<[^>]+>/g, "\n").replace(/&amp;/g, "&").split("\n").map(x => x.trim()).filter(Boolean);
function begin(seed) {
  const g = load();
  g.run(`newGame({st:"TX",pt:"R",sd:${seed},nm:"Brief Tester",ix:40,start:"citizen",pri:["edu","hlt"],se:"comp"})`); g.run("render=function(){}");
  g.run("G.run='seat';ensureCamp(1);G.me.gr&&(G.me.gr.sig=200);1"); return g;
}
test("qCount: singular for one, plural otherwise, never '(s)'", () => {
  const g = load(); assert.equal(g.run("qCount(1)"), "1 quarter"); assert.equal(g.run("qCount(2)"), "2 quarters"); assert.equal(g.run("qCount(0)"), "0 quarters"); assert.equal(g.run("qCount(12)"), "12 quarters");
});
test("the campaign strategy card reads cleanly in every quarter of a primary, with and without a gap", () => {
  const g = begin(8);
  let seen = 0, withGap = 0, lastQuarter = 0;
  for (let i = 0; i < 12; i++) {
    const html = g.run("(()=>{const C=G.camp;return C?campaignBriefH(C,whyPrimary(C,G.me.p)):''})()");
    if (html) {
      seen++; const lines = text(html).join(" | ");
      assert.match(lines, /to the (primary|general election)\.|is this quarter\./, "the card says how long is left: " + lines);
      if (/Largest actionable primary gap/.test(lines)) withGap++;
      if (/is this quarter/.test(lines)) lastQuarter++;
      for (const l of text(html)) for (const [re, why] of LINT) assert.doesNotMatch(l, re, `${why}: "${l}"`);
    }
    g.run("tick(1)");
  }
  assert.ok(seen >= 3, "the card rendered in several quarters: " + seen);
  assert.ok(withGap >= 1, "the with-gap wording (the double-space case) was exercised: " + withGap);
});
test("source guard: no optional-plural '(s)' after a counted noun in player-facing text", () => {
  // A grep, not a behavior test: the cards are reached only deep in a career (signed law, enactment age, term-limit gap, energy pipeline), where the tool soak found one of them.
  const fs = require("node:fs"), path = require("node:path"), dir = path.join(__dirname, "..", "src"), bad = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".js"))) fs.readFileSync(path.join(dir, f), "utf8").split("\n").forEach((l, i) => { if (/\b(quarter|amendment|project|year)\(s\)/.test(l) && !/^\s*\/\//.test(l)) bad.push(f + ":" + (i + 1)); });
  assert.deepEqual(bad, [], "use qCount()/cnt() instead of '(s)'");
});
