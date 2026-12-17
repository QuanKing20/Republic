"use strict";
// Pure probe shared by Node workers and Chromium. No Node APIs.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  else root.CH23Probe = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function attempt(fn) {
    try {
      const v = fn();
      return { ok: true, value: clean(v) };
    } catch (e) { return { ok: false, error: e.name, message: String(e.message || e) }; }
  }
  function clean(v) {
    if (typeof v === "number") {
      if (Number.isNaN(v)) return "NaN";
      if (v === Infinity) return "Infinity";
      if (v === -Infinity) return "-Infinity";
      if (Object.is(v, -0)) return "-0";
      return v;
    }
    if (Array.isArray(v)) return v.map(clean);
    if (v && typeof v === "object") return { id: v.id };
    return v;
  }
  function run(api, v) {
    const out = {};
    const sortedRoster = v.roster.slice().sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    out.keys = v.keyVectors.map(k => ({ name: k.name, encoded: api.encodeKey(k.key), digest: api.hash(api.encodeKey(k.key)), word: parseInt(api.hash(api.encodeKey(k.key)).slice(0, 8), 16) }));
    out.hashStrings = v.hashStrings.map(h => ({ name: h.name, value: h.value, digest: api.hash(h.value) }));
    out.power = v.powerInputs.map(([x, y]) => attempt(() => api.power(x, y)));
    out.powerInputs = v.powerInputs.map(([x, y]) => [Object.is(x, -0) ? "-0" : x, y]);
    out.selection = {
      press: v.selectionQueries.press.map(q => {
        const roster = q.roster === "ascii" ? v.roster : q.roster === "unicode" ? v.unicodeRoster : v.unicodeRoster.slice().reverse();
        return { ...q, picked: attempt(() => api.choice("portable", q.seed).press(roster, q.q, q.eventId).id) };
      }),
      shift: v.selectionQueries.shift.map(q => {
        const ags = q.agencies === "ascii" ? v.agencies : v.unicodeAgencies;
        return { ...q, picked: attempt(() => api.choice("portable", q.seed).shift(ags, q.q, q.l, q.id, q.ag, q.eventId).map(x => x.id)) };
      })
    };
    out.schedule = v.scheduleCases.map(c => {
      const cmp = c.cmp === "asc" ? (a, b) => a.v - b.v : c.cmp === "desc" ? (a, b) => b.v - a.v : c.cmp === "equal" ? () => 0 : (a, b) => ((b.v * 31 + 7) % 13) - ((a.v * 31 + 7) % 13);
      return { ...c, result: attempt(() => api.schedule(c.items, cmp).map(x => x.id)) };
    });
    out.schedule.push({ n: 64, result: attempt(() => api.schedule(Array.from({ length: 64 }, (_, i) => ({ id: "s" + i })), (a, b) => 0)) });
    out.schedule.push({ n: 65, result: attempt(() => api.schedule(Array.from({ length: 65 }, (_, i) => ({ id: "s" + i })), (a, b) => 0)) });
    // Canonical and event-identity checks.
    const pressPicks = [], pressReversed = [];
    for (let q = 0; q < 64; q++) {
      pressPicks.push(api.choice("portable", 91733).press(v.roster, q, "int:" + q).id);
      pressReversed.push(api.choice("portable", 91733).press(v.roster.slice().reverse(), q, "int:" + q).id);
    }
    out.canonical = { same: pressPicks.join(",") === pressReversed.join(","), picks: pressPicks };
    out.eventIdentity = {
      repeatSameEvent: api.choice("portable", 91733).press(v.roster, 7, "same").id === api.choice("portable", 91733).press(v.roster, 7, "same").id,
      distinctEventsSameQuarter: api.choice("portable", 91733).press(v.roster, 7, "A").id !== api.choice("portable", 91733).press(v.roster, 7, "B").id,
      delayNoEffect: api.choice("portable", 91733).press(v.roster, 7, "A").id === api.choice("portable", 91733).press(v.roster, 7, "A").id
    };
    // Strict validation cases.
    const c = api.choice("portable", 91733);
    out.validation = {
      invalidSeeds: [0, -1, 1.5, "91733", NaN, Infinity, 2 ** 53].map(s => ({ seed: String(s), ...attempt(() => api.choice("portable", s)) })),
      invalidRules: ["native", "schedule", "unknown", ""].map(r => ({ rule: r, ...attempt(() => api.choice(r, 91733)) })),
      invalidPress: [
        ["q undefined", () => api.choice("portable", 91733).press(v.roster, undefined, "e")],
        ["q null", () => api.choice("portable", 91733).press(v.roster, null, "e")],
        ["q NaN", () => api.choice("portable", 91733).press(v.roster, NaN, "e")],
        ["q Infinity", () => api.choice("portable", 91733).press(v.roster, Infinity, "e")],
        ["q negative", () => api.choice("portable", 91733).press(v.roster, -1, "e")],
        ["q float", () => api.choice("portable", 91733).press(v.roster, 1.5, "e")],
        ["q string", () => api.choice("portable", 91733).press(v.roster, "1", "e")],
        ["eventId missing", () => api.choice("portable", 91733).press(v.roster, 1)],
        ["eventId null", () => api.choice("portable", 91733).press(v.roster, 1, null)],
        ["eventId empty", () => api.choice("portable", 91733).press(v.roster, 1, "")],
        ["eventId number", () => api.choice("portable", 91733).press(v.roster, 1, 4)]
      ].map(([name, fn]) => ({ name, ...attempt(fn) })),
      invalidShift: [
        ["level null", () => c.shift(v.agencies, 1, null, 12, "edu", "e")],
        ["level undefined", () => c.shift(v.agencies, 1, undefined, 12, "edu", "e")],
        ["level empty", () => c.shift(v.agencies, 1, "", 12, "edu", "e")],
        ["level number", () => c.shift(v.agencies, 1, 0, 12, "edu", "e")],
        ["item undefined", () => c.shift(v.agencies, 1, "S", undefined, "edu", "e")],
        ["item NaN", () => c.shift(v.agencies, 1, "S", NaN, "edu", "e")],
        ["agency empty", () => c.shift(v.agencies, 1, "S", 12, "", "e")],
        ["agency null", () => c.shift(v.agencies, 1, "S", 12, null, "e")],
        ["eventId missing", () => c.shift(v.agencies, 1, "S", 12, "edu")],
        ["eventId empty", () => c.shift(v.agencies, 1, "S", 12, "edu", "")]
      ].map(([name, fn]) => ({ name, ...attempt(fn) })),
      duplicateIds: [
        ["sameObject", () => api.select([v.roster[0], v.roster[0]], 1, [2, 1, "x"], () => 1)],
        ["differentObjects", () => api.select([{ id: "a" }, { id: "a" }], 1, [2, 1, "x"], () => 1)],
        ["emptyId", () => api.select([{ id: "" }], 1, [2, 1, "x"], () => 1)],
        ["missingId", () => api.select([{}], 1, [2, 1, "x"], () => 1)],
        ["numberId", () => api.select([{ id: 1 }], 1, [2, 1, "x"], () => 1)]
      ].map(([name, fn]) => ({ name, ...attempt(fn) })),
      invalidWeights: [-1, 1.5, NaN, Infinity, 2 ** 32 + 1, Number.MAX_SAFE_INTEGER + 1, "1", null, undefined].map(w => ({ weight: String(w), ...attempt(() => api.select([{ id: "a" }], 1, [2, 1, "x"], () => w)) })),
      invalidCounts: [-1, 1.5, NaN, Infinity, "2", null, undefined].map(n => ({ count: String(n), ...attempt(() => api.select(v.roster, n, [2, 1, "x"], () => 1)) })),
      skep: [["string", { id: "a", skep: "0.5" }], ["null", { id: "b", skep: null }], ["negative", { id: "c", skep: -.1 }], ["Infinity", { id: "d", skep: Infinity }]].map(([name, it]) => ({ name, ...attempt(() => api.choice("portable", 91733).press([it, { id: "z", skep: 1 }], 0, "e")) }))
    };
    out.zeroWeight = {
      allZero: attempt(() => api.select([{ id: "a" }, { id: "b" }], 1, [2, 1, "z"], () => 0)),
      empty: attempt(() => api.select([], 1, [2, 1, "z"], () => 1)),
      allZeroPress: attempt(() => api.choice("portable", 91733).press([{ id: "a", skep: 0 }, { id: "b", skep: 0 }], 0, "z")),
      onePositiveCount2: attempt(() => api.select([{ id: "a" }, { id: "b" }], 2, [2, 1, "z"], x => x.id === "b" ? 1 : 0).map(x => x.id))
    };
    const before = JSON.stringify(v.roster);
    api.select(v.roster, 2, [2, 1, "imm"], () => 1);
    out.immutable = JSON.stringify(v.roster) === before;
    // Ticket independent checks + fixed totals and boundary.
    const ticketResults = [];
    for (const total of [1, 3, 257, 2 ** 31 + 1, 2 ** 32 - 1, 2 ** 32]) {
      const key = [2, 91733, "ticket", total];
      ticketResults.push({ total, value: attempt(() => api.ticket(key, total)) });
    }
    out.ticket = ticketResults;
    out.invalidTotals = [0, -1, 1.5, NaN, Infinity, 2 ** 32 + 1, "3", null].map(t => ({ total: String(t), ...attempt(() => api.ticket([2, 1, "x"], t)) }));
    out.boundaries = [];
    for (let target = 0; target < 3; target++) {
      for (let n = 0; n < 5000; n++) {
        const key = [2, 91733, "boundary", target, n];
        if (api.ticket([...key, 0], 3) === target) {
          const picked = api.select([{ id: "a" }, { id: "b" }, { id: "c" }], 1, key, () => 1).map(x => x.id)[0];
          out.boundaries.push({ target, picked, expected: ["a", "b", "c"][target] });
          break;
        }
      }
    }
    // Observe rejection before modulo for a total with rejection probability 1/2.
    const total = 2 ** 31 + 1, limit = Math.floor(2 ** 32 / total) * total;
    out.rejection = (() => {
      for (let n = 0; n < 100; n++) {
        const key = [2, 91733, "reject", total, n];
        const word0 = parseInt(api.hash(api.encodeKey([...key, 0])).slice(0, 8), 16);
        if (word0 >= limit) {
          let c = 1, wc = parseInt(api.hash(api.encodeKey([...key, c])).slice(0, 8), 16);
          while (wc >= limit && c < 64) { c++; wc = parseInt(api.hash(api.encodeKey([...key, c])).slice(0, 8), 16); }
          return { key, firstWord: word0, limit, rejectedCounter: 0, acceptedCounter: c, acceptedWord: wc, expected: wc % total, got: api.ticket(key, total), matches: api.ticket(key, total) === wc % total };
        }
      }
      return null;
    })();
    return out;
  }
  return { version: 1, run };
});
