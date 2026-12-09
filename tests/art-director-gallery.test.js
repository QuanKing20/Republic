"use strict";
// The design gallery only records what the owner actually said (#169, gallery round).
//
// A shortlist is an unranked set: turning "I kept these three" into A beats B would train the preference model on a
// judgement nobody made. Only an explicit head-to-head between shortlisted designs becomes an evidence pair.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const S = require("../tools/qa/art-director/studio");

const ROOT = path.resolve(__dirname, "..");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
// Any two repository files stand in for renders: the importer only ever re-reads bytes and compares digests.
const FILES = ["tools/qa/art-director/studio.js", "tools/qa/art-director/pack-rules.js"].map(p => ({ path: p, sha256: sha(fs.readFileSync(path.join(ROOT, p))) }));
const images = i => ({ "1440": { path: FILES[i].path, sha256: FILES[i].sha256 } });

function doc(over = {}) {
  return Object.assign({
    schema: "republic.art.gallery/1", screen: "Executive", version: 4, widths: ["1440", "1920"],
    decisions: [
      { id: "design-1", screen: "Executive", favorite: true, components: { layout: "good" }, note: "", images: images(0) },
      { id: "design-2", screen: "Executive", favorite: true, components: {}, note: "warmer", images: images(1) },
    ],
    favorites: ["design-1", "design-2"], finals: [], rejectedAll: false,
  }, over);
}

test("a shortlist alone is not a preference between the designs on it", () => {
  const got = S.importVerdicts(doc());
  assert.equal(got.pairs.length, 0, "unranked favorites must not become pairs");
  assert.equal(got.favorites.length, 2);
  assert.equal(got.favorites[0].components.layout, "good");
  assert.equal(got.favorites[1].note, "warmer");
  assert.deepEqual(got.errors, []);
});

test("an explicit finalist choice becomes one hash-bound pair, in the direction the owner chose", () => {
  const got = S.importVerdicts(doc({ finals: [{ a: "design-1", b: "design-2", choice: "a" }] }));
  assert.equal(got.pairs.length, 1);
  assert.equal(got.pairs[0].a, FILES[0].sha256);
  assert.equal(got.pairs[0].b, FILES[1].sha256);
  assert.equal(got.pairs[0].patha, FILES[0].path);
  assert.match(got.pairs[0].why, /finalist/i);
});

test("a finalist tie and a rejection of everything are recorded as voids, never as preferences", () => {
  const tie = S.importVerdicts(doc({ finals: [{ a: "design-1", b: "design-2", choice: "tie" }] }));
  assert.equal(tie.pairs.length, 0);
  assert.equal(tie.voided.length, 1);
  const none = S.importVerdicts(doc({ favorites: [], finals: [], rejectedAll: true }));
  assert.equal(none.pairs.length, 0);
  assert.equal(none.rejectedAll, true);
  assert.ok(none.voided.some(v => /rejected every design/.test(v.reason)));
});

test("an image that changed after the review is refused instead of being credited to the owner", () => {
  const forged = doc({ finals: [{ a: "design-1", b: "design-2", choice: "b" }] });
  forged.decisions[0].images["1440"].sha256 = "0".repeat(64);
  const got = S.importVerdicts(forged);
  assert.equal(got.pairs.length, 0);
  assert.match(got.errors.join(" "), /changed since the review/);
});

test("a missing render is an error, not a silent skip", () => {
  const gone = doc();
  gone.decisions[1].images["1440"].path = "qa-report/does-not-exist.png";
  const got = S.importVerdicts(gone);
  assert.equal(got.pairs.length, 0);
  assert.match(got.errors.join(" "), /is missing/);
});

test("the gallery page is blind: it names designs by number and never by direction or baseline", () => {
  const html = S.galleryPage("Executive — directions", { screen: "Executive", version: 4, widths: ["1440", "1920"] },
    [{ id: "design-1", files: { 1440: "a.png", 1920: "b.png" }, copies: { 1440: "assets/design-1-1440.png", 1920: "assets/design-1-1920.png" }, paths: { 1440: "x/design-1-1440.png", 1920: "x/design-1-1920.png" }, sha256: { 1440: "a".repeat(64), 1920: "b".repeat(64) } }]);
  assert.match(html, /Design 1/);
  // "baseline" also occurs as a CSS alignment keyword, so the leak test looks at the data and the visible labels.
  for (const leak of ["direction A", "direction D", "the build as it ships", "current build", "xp-", "\"dir\""]) {
    assert.ok(!html.includes(leak), "the page must not reveal " + leak);
  }
  assert.match(html, /Nothing here works/, "the owner must be able to reject every design");
  assert.match(html, /Compare finalists/, "head-to-head exists only for the shortlist");
});

test("a studio verdict file is still accepted unchanged", () => {
  const studio = {
    schema: "republic.art.studio/1",
    decisions: [{ id: "p001", screen: "Executive", choice: "left", left: { path: FILES[0].path, sha256: FILES[0].sha256 }, right: { path: FILES[1].path, sha256: FILES[1].sha256 } }],
  };
  const got = S.importVerdicts(studio);
  assert.equal(got.gallery, undefined);
  assert.equal(got.pairs.length, 1);
});

test("a verdict whose wide render changed is refused even when the 1440 copy still matches", () => {
  const forged = doc({
    widths: ["1440", "1920"],
    decisions: [
      { id: "design-1", screen: "Executive", favorite: true, components: {}, note: "", images: {
        "1440": { path: FILES[0].path, sha256: FILES[0].sha256 },
        "1920": { path: FILES[1].path, sha256: "f".repeat(64) },
      } },
    ],
    favorites: [],
    finals: [{ a: "design-1", b: "design-1", choice: "a" }],
  });
  const got = S.importVerdicts(forged);
  assert.equal(got.pairs.length, 0);
  assert.match(got.errors.join(" "), /changed since the review/, "the 1920 image is verified too");
});

test("the action check follows the screen's contract instead of one hard-coded budget step", () => {
  const { act } = require("../tools/qa/art-director/probe");
  const clicked = { id: "" };
  const button = { click() { clicked.id = "pressed"; } };
  global.window = { EXPROTO: { render: () => true } };
  global.document = { querySelector: () => ({ querySelector: sel => (sel === "#other" ? button : null) }) };
  global.G = { marker: 0 };
  const before = act("D", null);
  assert.equal(before.clicked, false, "the default selector does not match this stub");
  const got = act("D", { selector: "#other", reset: "G.marker = 0", read: "String(G.marker)" });
  assert.equal(got.clicked, true);
  assert.equal(clicked.id, "pressed", "the contract's own control was clicked");
  assert.equal(got.changed, false, "a read that did not move reports unchanged rather than guessing");
  const broken = act("D", { selector: "#other", reset: "throw new Error('no state')" });
  assert.equal(broken.clicked, false);
  assert.match(broken.error, /contract reset failed/);
  delete global.window; delete global.document; delete global.G;
});

test("the gallery restores the captured state before every photograph and separates the action check", () => {
  const src = fs.readFileSync(path.join(ROOT, "tools/qa/art-director/gallery.js"), "utf8").split("\r\n").join("\n");
  assert.ok(src.includes("const SNAPSHOT = await page.evaluate(() => saveText())"), "one validated snapshot");
  const loop = src.indexOf("for (const w of WIDTHS) {", src.indexOf("for (const dir of dirs)"));
  const restoreAt = src.indexOf("await restore();", loop);
  const renderAt = src.indexOf("await page.evaluate(d => window.EXPROTO.render(d), dir);", loop);
  assert.ok(loop > 0 && restoreAt > loop && renderAt > restoreAt, "each width is captured from the restored state");
  assert.ok(src.includes("functional[dir] = await page.evaluate(act, dir, spec.contract || null)"), "the action check uses the screen contract");
  const captureAt = src.indexOf("shots[dir][w] = await shot(dir, w)");
  const actionAt = src.indexOf("functional[dir] = await page.evaluate(act");
  assert.ok(captureAt > 0 && actionAt > captureAt, "the click happens after the last capture, never inside it");
  assert.ok(src.includes("accessibilityByWidth: a11yWidths"), "accessibility is recorded per width");
});
