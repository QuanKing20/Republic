"use strict";
const roster = [{ id: "b", skep: .5 }, { id: "a", skep: .5 }, { id: "c", skep: .9 }, { id: "d", skep: .2 }];
const unicodeRoster = [{ id: "é", skep: .5 }, { id: "漢字", skep: .25 }, { id: "😀", skep: .42 }, { id: "a", skep: .1 }, { id: "b", skep: .3 }];
const agencies = ["hlt", "inf", "wel", "hou", "com", "jus"].map(id => ({ id }));
const unicodeAgencies = [{ id: "é" }, { id: "漢字" }, { id: "😀" }, { id: "edu" }, { id: "hlt" }];
const keyVectors = [
  { name: "press-ascii", key: ["lottery1", 41317, "press", 0] },
  { name: "staff-ascii", key: ["lottery1", 91733, "staff", 14, 0, 12, "edu"] },
  { name: "press-accent-cjk-emoji", key: ["lottery1", 91733, "press", 3, "é", "漢字", "😀"] },
  { name: "press-astral-id", key: ["lottery1", 91733, "press", 3, "𝒜"] },
  { name: "press-lone-surrogate", key: ["lottery1", 91733, "press", 3, String.fromCharCode(0xD800)] },
  { name: "press-controls-quotes", key: ["lottery1", 91733, "press", 3, "a\u0000\n\t\"\\'"] },
  { name: "press-number-edges", key: ["lottery1", 91733, "press", -0, 2 ** 53, -(2 ** 53), 4294967296] },
  { name: "press-json-null-normalization", key: ["lottery1", 91733, "press", undefined, null, NaN, Infinity] },
  { name: "staff-unicode-agency", key: ["lottery1", 91733, "staff", 1, "é", 7, "漢字"] }
];
const selectionQueries = {
  press: [
    ...([0, 1, 2, 3, 4].map(q => ({ seed: 91733, q, roster: "ascii" }))),
    ...([0, 1, 2, 3].map(q => ({ seed: 91733, q, roster: "unicode" }))),
    ...([0, 1, 2, 3].map(q => ({ seed: 91733, q, roster: "unicodeReversed" })))
  ],
  shift: [
    ...([0, 1, 2, 3].map(q => ({ seed: 91733, q, l: "S", id: q % 5, ag: "edu", agencies: "ascii" }))),
    ...([0, 1, 2, 3].map(q => ({ seed: 91733, q, l: "S", id: q % 5, ag: "hlt", agencies: "unicode" })))
  ]
};
const scheduleCases = [{ n: 2, cmp: "asc" }, { n: 7, cmp: "equal" }, { n: 7, cmp: "desc" }, { n: 16, cmp: "mixed" }].map(({ n, cmp }) => {
  const items = Array.from({ length: n }, (_, i) => ({ id: `s${i}`, v: (i * 17 % 9) - 4 }));
  return { n, cmp, items };
});
function powerInputs() {
  const out = [];
  for (const x of [0, .01, .1, .5, 1, 1.07, 1.36, 2, 3.1779025153841164e307, Number.MIN_NORMAL, 1.7976931348623157e308]) for (const y of [0, .35, .6, 1, 1.25, 2, 3, 20]) out.push([x, y]);
  const pairs = [[.5, 1.25], [.6101364522417153, .35], [1.07, 3], [.4, 72], [.003, 3], [1.36, 3], [2, 1022], [2, -1021], [1e-300, 2], [1e300, .5]];
  for (const p of pairs) out.push(p);
  for (let i = 0; i < 120; i++) out.push([(1 + (i * 0.137) % 1) * 2 ** (((i * 37) % 400) - 200), ((i * 19) % 100) / 20 - 1]);
  return out.map(([x, y]) => [x, y]);
}
module.exports = { roster, unicodeRoster, agencies, unicodeAgencies, keyVectors, selectionQueries, scheduleCases, powerInputs: powerInputs() };
