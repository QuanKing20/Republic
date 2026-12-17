"use strict";
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  else root.CH23Vectors = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const roster = [{ id: "J1", skep: .15 }, { id: "J2", skep: .05 }, { id: "J3", skep: .22 }, { id: "J4", skep: .61 }, { id: "J5", skep: .35 }, { id: "J6", skep: .48 }, { id: "J7", skep: .27 }, { id: "J0", skep: 0 }];
  const unicodeRoster = [{ id: "é", skep: .5 }, { id: "漢字", skep: .25 }, { id: "😀", skep: .42 }, { id: "a", skep: .1 }, { id: "b", skep: .3 }];
  const agencies = ["hlt", "inf", "wel", "hou", "com", "jus", "edu", "trn"].map(id => ({ id }));
  const unicodeAgencies = [{ id: "é" }, { id: "漢字" }, { id: "😀" }, { id: "edu" }, { id: "hlt" }, { id: "hou" }];
  const keyVectors = [
    { name: "press-ascii", key: [2, 41317, "press", 0, "int:0"] },
    { name: "staff-ascii", key: [2, 91733, "staff", 14, "S", 12, "edu", "stf:14:12"] },
    { name: "press-accent-cjk-emoji", key: [2, 91733, "press", 3, "é", "漢字", "😀"] },
    { name: "press-astral-id", key: [2, 91733, "press", 3, "𝒜"] },
    { name: "press-lone-surrogate", key: [2, 91733, "press", 3, String.fromCharCode(0xD800) + "x"] },
    { name: "press-controls-quotes", key: [2, 91733, "press", 3, "a\u0000\n\t\"\\'"] },
    { name: "press-number-edges", key: [2, 91733, "press", 0, 2 ** 53 - 1, -(2 ** 53 - 1), 4294967296] },
    { name: "staff-unicode-agency", key: [2, 91733, "staff", 1, "F", 7, "漢字", "stf:1:7"] }
  ];
  const hashStrings = [
    { name: "empty", value: "" }, { name: "abc", value: "abc" }, { name: "block55", value: "a".repeat(55) },
    { name: "block56", value: "a".repeat(56) }, { name: "block64", value: "a".repeat(64) }, { name: "long", value: "republic".repeat(30) },
    { name: "unicode", value: "é漢字😀𝒜" }, { name: "lone-surrogate", value: "x" + String.fromCharCode(0xD800) + "y" }, { name: "controls", value: "a\u0000\n\t\"\\'" }
  ];
  const selectionQueries = {
    press: [
      ...([0, 1, 2, 3, 4].map(q => ({ seed: 91733, q, roster: "ascii", eventId: "int:" + q }))),
      ...([0, 1, 2, 3].map(q => ({ seed: 91733, q, roster: "unicode", eventId: "é:" + q }))),
      ...([0, 1, 2, 3].map(q => ({ seed: 91733, q, roster: "unicodeReversed", eventId: "rev:" + q }))),
      { seed: 91733, q: 3, roster: "ascii", eventId: "story-A" },
      { seed: 91733, q: 3, roster: "ascii", eventId: "story-B" }
    ],
    shift: [
      ...([0, 1, 2, 3].map(q => ({ seed: 91733, q, l: "S", id: q % 5, ag: "edu", agencies: "ascii", eventId: "stf:" + q }))),
      ...([0, 1, 2, 3].map(q => ({ seed: 91733, q, l: "F", id: 12 + q, ag: "hlt", agencies: "unicode", eventId: "é:" + q })))
    ]
  };
  const scheduleCases = [{ n: 2, cmp: "asc" }, { n: 7, cmp: "equal" }, { n: 7, cmp: "desc" }, { n: 16, cmp: "mixed" }, { n: 63, cmp: "asc" }].map(({ n, cmp }) => {
    const items = Array.from({ length: n }, (_, i) => ({ id: `s${i}`, v: (i * 17 % 9) - 4 }));
    return { n, cmp, items };
  });
  const powerInputs = (() => {
    const out = [];
    for (const x of [0, .003, .01, .1, .4, .6, .5, 1, 1.07, 1.36, 2, 3.1779025153841164e307, 2 ** -1022, (2 - 2 ** -52) * 2 ** 1023, -2, -.5, -0])
      for (const y of [0, .35, .6, 1, 1.25, 2, 3, 20, 72, 76]) out.push([x, y]);
    for (const p of [[.5, 1.25], [.6101364522417153, .35], [1.07, 3], [.4, 72], [.003, 3], [1.36, 3], [2, 1022], [2, 1023], [2, -1022], [-2, 3], [-2, 2], [-.5, 3], [-.5, -3], [-1, 1e308], [1 + 2 ** -52, 2], [1 - 2 ** -53, 2], [1e-300, 2], [1e300, .5]]) out.push(p);
    for (let i = 0; i < 160; i++) out.push([(1 + (i * 0.137) % 1) * 2 ** (((i * 37) % 400) - 200), ((i * 19) % 100) / 20 - 1]);
    return out;
  })();
  return { roster, unicodeRoster, agencies, unicodeAgencies, keyVectors, hashStrings, selectionQueries, scheduleCases, powerInputs };
});
