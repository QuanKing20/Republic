// One quarter of data is a value, not a trend: the chart used to draw a 300 px plot with a single dot in it.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness.js");
const chart = (d, labels) => load().run(`lineChart([{n:"Growth",c:"var(--br)",d:[${d}]}],{labels:[${labels.map(x => `"${x}"`).join(",")}]})`);

test("a single quarter reports its value instead of an empty plot", () => {
  const h = chart([2], ["Q1 2027"]);
  assert.match(h, /class="onept"/, "the one-point state is used");
  assert.doesNotMatch(h, /<svg/, "no axis box is drawn around a single dot");
  assert.match(h, /A second quarter draws the line/, "the player is told why the chart is empty");
  assert.match(h, />2</, "the current value is still shown");
});

test("two quarters draw the real line again", () => {
  const h = chart([2, 2.4], ["Q1 2027", "Q2 2027"]);
  assert.doesNotMatch(h, /class="onept"/);
  assert.match(h, /<svg/);
});
