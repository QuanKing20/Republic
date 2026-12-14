"use strict";
// Playtest kit: the form, the review sheet and the export checker.
// These tests hold the promises the kit makes: six areas, fixed session facts,
// no request, no browser detection, and a checker that refuses private data.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const KIT = path.join(ROOT, "QA", "playtest");
const M = require(path.join(KIT, "model.js"));
const X = require(path.join(ROOT, "tools", "qa", "playtest", "feedback-export.js"));

const read = (p) => fs.readFileSync(p, "utf8");
// Code only: the header comments of model.js say what the kit does not do, and
// words like "language" in a sentence must not read as a call.
const codeOnly = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

function goodFeedback() {
  const areas = {};
  M.SECTIONS.forEach((s) => {
    areas[s.id] = s.statements.map((st, i) => ({ id: st.id, v: i === 2 ? 0 : 4 }));
  });
  return {
    schema: M.FEEDBACK_SCHEMA.schema,
    at: "2026-12-14T22:40:00Z",
    consent: true,
    session: { screen: "1440p", zoom: "100%", minutes: "60", progress: "first election", input: "keyboard and mouse" },
    areas: areas,
    biggest: { area: "navigation", severity: "annoys", note: null },
    notes: null
  };
}

function goodArt() {
  return {
    schema: M.ART_SCHEMA.schema,
    at: "2026-12-14T22:41:00Z",
    consent: true,
    verdicts: M.CAPTURES.map((c) => ({ screen: c.screen, scene: c.scene || null, asset: c.asset || null, verdict: "keep", note: null }))
  };
}

test("the six areas are the six the owner asked for, with three statements each", () => {
  assert.deepEqual(M.SECTIONS.map((s) => s.id), ["graphics", "immersion", "depth", "navigation", "enjoyment", "replayability"]);
  M.SECTIONS.forEach((s) => {
    assert.equal(s.statements.length, 3, s.id);
    s.statements.forEach((st) => assert.ok(st.text.length > 12, st.id));
  });
  const ids = M.SECTIONS.flatMap((s) => s.statements.map((st) => st.id));
  assert.equal(new Set(ids).size, 18);
});

test("every session fact is a fixed choice; there is no free-text fact", () => {
  M.SESSION.forEach((f) => {
    assert.ok(Array.isArray(f.options) && f.options.length >= 3, f.id);
    f.options.forEach((o) => assert.equal(typeof o, "string"));
  });
  assert.equal(M.FEEDBACK_SCHEMA.session.length, M.SESSION.length);
});

test("every capture the review sheet shows exists on disk", () => {
  M.CAPTURES.forEach((c) => {
    ["before", "after", "after2x", "beforeFull", "afterFull"].forEach((k) => {
      if (!c[k]) return;
      const p = path.resolve(KIT, c[k]);
      assert.ok(fs.existsSync(p), c.screen + " " + k + " -> " + c[k]);
    });
  });
  assert.equal(M.CAPTURES.length, 7);
});

test("the pages make no network request and load nothing external", () => {
  const files = ["feedback.html", "feedback.js", "art-review.html", "art-review.js", "kit.css", "model.js"];
  const bad = /(fetch\s*\(|XMLHttpRequest|sendBeacon|new\s+WebSocket|new\s+EventSource|src\s*=\s*["']https?:|href\s*=\s*["']https?:|url\(\s*["']?https?:|@import)/;
  files.forEach((f) => {
    const text = codeOnly(read(path.join(KIT, f)));
    assert.equal(bad.test(text), false, f + " must not reach the network");
  });
});

test("the pages detect nothing from the browser", () => {
  const bad = /(navigator\.|screen\.width|screen\.height|window\.screen|userAgent|Intl\.|timeZone|geolocation|language)/;
  ["feedback.js", "art-review.js", "model.js"].forEach((f) => {
    assert.equal(bad.test(codeOnly(read(path.join(KIT, f)))), false, f + " must not read browser facts");
  });
});

test("the export allowlist holds no private field", () => {
  const forbidden = ["name", "email", "e-mail", "ip", "address", "hostname", "machine", "user", "username", "ua", "save", "location", "phone", "account"];
  const keys = [
    ...M.FEEDBACK_SCHEMA.top, ...M.FEEDBACK_SCHEMA.session, ...M.FEEDBACK_SCHEMA.bigKeys,
    ...M.ART_SCHEMA.top, ...M.ART_SCHEMA.rowKeys
  ].map((k) => k.toLowerCase());
  forbidden.forEach((f) => assert.equal(keys.includes(f), false, "export key " + f));
});

test("the checker accepts a complete feedback file", () => {
  const v = X.validateFeedback(goodFeedback());
  assert.deepEqual(v.errors, []);
  assert.equal(v.ok, true);
});

test("the checker refuses a file without consent", () => {
  const d = goodFeedback();
  d.consent = false;
  const v = X.validateFeedback(d);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => /consent/.test(e)));
});

test("the checker refuses an unknown field, so a private field cannot pass by accident", () => {
  const d = goodFeedback();
  d.playerName = "Sam";
  const v = X.validateFeedback(d);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => /playerName is not an allowed field/.test(e)));
});

test("the checker holds the 0 to 5 range, and 0 means not seen", () => {
  const d = goodFeedback();
  d.areas.graphics[0].v = 0;
  assert.equal(X.validateFeedback(d).ok, true);
  d.areas.graphics[0].v = 6;
  assert.equal(X.validateFeedback(d).ok, false);
  d.areas.graphics[0].v = 3.5;
  assert.equal(X.validateFeedback(d).ok, false);
  d.areas.graphics[0].v = "4";
  assert.equal(X.validateFeedback(d).ok, false);
});

test("the checker refuses a statement that is missing", () => {
  const d = goodFeedback();
  d.areas.graphics.pop();
  const v = X.validateFeedback(d);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => /missing G3/.test(e)));
});

test("the checker refuses a session value that is not on the list", () => {
  const d = goodFeedback();
  d.session.screen = "2560x1440 detected";
  const v = X.validateFeedback(d);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => /session\.screen must be one of/.test(e)));
});

test("the checker refuses private data in free text and accepts null notes", () => {
  const d = goodFeedback();
  d.notes = { graphics: "looks fine" };
  assert.equal(X.validateFeedback(d).ok, true);
  d.notes.graphics = "mail me at tester@example.org";
  let v = X.validateFeedback(d);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => /private data \(email\)/.test(e)));
  d.notes.graphics = "saved in C:\\Users\\sam\\Documents\\republic.json";
  v = X.validateFeedback(d);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => /private data \(home-path\)/.test(e)));
  d.notes.graphics = "see https://example.org/play?session=abc";
  assert.equal(X.validateFeedback(d).ok, false);
});

test("the art review accepts keep, hold or new, and nothing else", () => {
  const d = goodArt();
  assert.equal(X.validateArt(d).ok, true);
  d.verdicts[0].verdict = "replace";
  let v = X.validateArt(d);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => /keep, hold or new/.test(e)));
  const d2 = goodArt();
  d2.verdicts[0].asset = "assets/scenes/other.webp";
  v = X.validateArt(d2);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => /asset does not match/.test(e)));
  const d3 = goodArt();
  d3.verdicts.push({ screen: "nowhere", scene: null, asset: null, verdict: "keep", note: null });
  assert.equal(X.validateArt(d3).ok, false);
});

test("the summaries name every area and every verdict", () => {
  const text = X.summariseFeedback(goodFeedback());
  M.SECTIONS.forEach((s) => assert.ok(text.includes("| " + s.name + " |"), s.name));
  assert.ok(/First problem: navigation · annoys/.test(text));
  const art = X.summariseArt(goodArt());
  assert.ok(art.includes("| executive | Keep it |"));
});

test("the guide states the rules the kit depends on", () => {
  const guide = read(path.join(KIT, "README.md"));
  ["consent", "private", "spoiler", "not shared", "Play Republic.cmd"].forEach((w) => {
    assert.ok(guide.toLowerCase().includes(w.toLowerCase()), "guide must mention " + w);
  });
});
