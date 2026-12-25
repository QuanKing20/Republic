// Grammar scan: plays several careers (parties, states) for six years and checks the generated news, inbox and history text for common errors.
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness.js");
const RULES = [
  ["doubled word", /\b([A-Za-z]{3,})\s+\1\b/],
  ["a before a vowel sound", /\ba (?!us|uni|one|eu|use|ubi|ura|uti)[aeiou]\w+/i],
  ["an before a consonant", /\ban (?!hour|honest|honor|heir|MRI|SUV|FBI|NRC|EPA|FERC|EIA|HVAC|ICE|NGO|HR|X)[bcdfgjklmnpqrstvwxyz]\w+/],
  ["1 with a plural noun", /(?<![\d.,])1 (?:seats|incumbents|pts|points|comebacks|votes|bills)\b/],
  ["abbreviated points", /\d pts\b/],
  ["plus sign on a negative", /\bnet -\d/],
  ["money as raw millions", /\$\d{3,}M\b/],
  ["double space", /\S {2,}\S/],
  ["raw value", /\b(undefined|NaN|\[object|\$\{)/],
  ["possessive without a noun", /(?:Speaker|Gov\.|Governor) [^|.]*’s the /],
  ["sentence starts in lowercase", /(?<!vs|etc|e\.g|i\.e)\. [a-z]{3,} [a-z]/],
];
test("generated news, inbox and history text has no common grammar errors", { timeout: 300000 }, () => {
  const seen = new Set();
  let seed = 100;
  for (const [st, pt] of [["OH", "D"], ["TX", "R"], ["CA", "D"], ["WY", "R"], ["NY", "R"], ["FL", "D"]]) {
    const g = newGame(st, pt, ++seed);
    for (let q = 0; q < 24; q++) {
      g.run("G.cap=4;tick(1)");
      const o = JSON.parse(g.run(`JSON.stringify([...(G.news||[]).slice(0,30).map(x=>[x.h,x.b]),...(G.inbox||[]).map(x=>[x.t||x.h||x.title,x.b||x.body,x.why]),...((G.al&&G.al.log)||[]).slice(-30).map(x=>[x.t||x.x]),...(G.dig||[]).map(x=>[x.t])])`));
      o.flat().forEach(s => typeof s == "string" && seen.add(s));
    }
  }
  assert.ok(seen.size > 500, "the scan must read real text");
  const bad = [];
  for (const s of seen) for (const [name, re] of RULES) if (re.test(s)) bad.push(name + ": " + s);
  assert.deepEqual(bad.slice(0, 10).map(s => s.slice(0, 700)), []);
});
