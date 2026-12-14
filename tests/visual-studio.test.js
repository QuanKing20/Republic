"use strict";
// Visual studio tests. No browser, no GPU: the boot script, the served page and the section markup, on fixtures.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const VS = require("../tools/qa/art-director/visual-studio.js");

const ROOT = path.join(__dirname, "..");
const HTML = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

test("every scenario boots a real screen through the game's own functions", () => {
  const ids = VS.SCENARIOS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, "two scenarios share an id");
  for (const s of VS.SCENARIOS) {
    assert.ok(s.label && s.tab && s.purpose, s.id + " is missing a label, tab or purpose");
    const src = VS.sceneScript(s.id);
    assert.match(src, /newGame\(/, s.id + " does not start a real game");
    assert.ok(src.includes('tab = "' + s.tab + '"'), s.id + " does not open its tab");
    assert.ok(src.includes("render()"), s.id + " never draws");
    assert.ok(!/location\.(href|assign)/.test(src), s.id + " navigates away instead of using the game's own state");
  }
  assert.equal(VS.sceneScript("no-such-screen"), null);
});

test("the served page is the shipped page plus a base and one boot script, and nothing else", () => {
  const page = VS.scenePage("office", HTML);
  assert.match(page, /<base href="\/game\/">/);
  assert.match(page, /<script data-studio-scene="office">/);
  assert.ok(page.includes("newGame("));
  // Strip the two additions: the shipped markup must be byte-identical, so the studio cannot change the game it shows.
  const stripped = page
    .replace(/<base href="\/game\/">/, "")
    .replace(/<script data-studio-scene="office">[\s\S]*?<\/script>/, "");
  assert.equal(stripped, HTML);
});

test("an unknown scenario and a page with no body are refused, not served blank", () => {
  assert.equal(VS.scenePage("nope", HTML), null);
  assert.throws(() => VS.scenePage("office", "<html><head></head></html>"), /no head or body/);
});

const h = {
  esc: (s) => String(s == null ? "" : s),
  num: (v, d = 3) => (v == null || !isFinite(v) ? "—" : Number(v).toFixed(d)),
  kpi: (b, s) => `<div class="kpi"><b>${b}</b><small>${s}</small></div>`,
  prefButtons: (id) => `<div class="pref" data-id="${id}"><button type="button" data-val="keep">Keep</button></div>`,
  // Every picture is absent in this fixture: the section must still render its text and its cards.
  pageAsset: () => null,
};

const record = {
  faults: {
    summary: { screens: 1 },
    rows: [{
      screen: "office", kind: "painting", selector: ".office-head", short: 254, luminance: 0.11,
      surfaceLevel: 0.3673, surfaceBreach: false, material: [], boundsFrom: "approved paintings at full size",
    }, {
      screen: "people-portrait", kind: "portrait", selector: "img.pt.pf", short: 96, luminance: 0.19,
      surfaceLevel: 0.2219, surfaceBreach: false, material: ["oversharp"], boundsFrom: "approved paintings resized to 96 px",
    }],
  },
  next: {
    retry: {
      rows: [{
        case: "cast025a-oversharp", verdict: "corrected", source: "holdout/cast025a/decoy/oversharp.png",
        correction: { file: "retry/cast025a-oversharp-corrected.png", control: 0.684, cleared: ["oversharp"], added: [],
          paired: { oversharp: -0.2, halo: -0.01, added: [] } },
      }],
    },
  },
  study: { frames: [{ id: "guide-citizen-office-adv-060", file: "guide-citizen-office-adv-060.png", scene: "citizen-office" }] },
  judge: { ensemble: { axesByFrame: { "guide-citizen-office-adv-060": { technical: 55, house: 60, merit: 48, semantics: 51 } } } },
  ingame: { width: 1440, summary: { candidates: 3, minRatio: 4.9, captionFails: 0 } },
};

test("the studio section draws the launcher, the inspection table and the pair reading", () => {
  const html = VS.studioSection({ base: ROOT, ...record, h });
  assert.ok(html.includes('data-scene="office"'), "no scenario button");
  assert.ok(html.includes('aria-controls="studioLive"'), "the button does not name the frame it loads");
  assert.ok(html.includes('<iframe id="studioLive"'), "no live screen");
  assert.ok(html.includes('id="studioStatus"') && html.includes('aria-live="polite"'), "the status line is not announced");
  assert.ok(html.includes("approved paintings resized to 96 px"), "the size-calibrated bound is not shown");
  assert.ok(html.includes("oversharp"), "the material fault is not shown");
  assert.ok(html.includes("<figcaption>before</figcaption>") && html.includes("<figcaption>after</figcaption>"),
    "the before and after frames are not labelled");
  assert.ok(html.includes("pair oversharp -0.2"), "the pair reading is missing");
  assert.ok(html.includes('data-id="guide-citizen-office-adv-060"'), "the scored frame has no choice buttons");
});

test("the section contains no absolute file link, so the copied folder stays self-contained", () => {
  const html = VS.studioSection({ base: ROOT, ...record, h });
  for (const m of html.matchAll(/(?:src|href)="([^"]*)"/g)) {
    assert.ok(!m[1].startsWith("/"), "absolute link " + m[1] + " would leave the served folder");
    assert.ok(!/^[a-z]+:\/\//i.test(m[1]), "external link " + m[1]);
  }
  assert.ok(html.includes('data-scene='), "the launcher disappeared");
});
