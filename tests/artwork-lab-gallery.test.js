"use strict";
// Artwork-lab owner gallery tests. No browser, no GPU, no real capture: every case is a small fixture in a temp folder.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn, spawnSync } = require("child_process");

const { build } = require("../tools/qa/art-director/artwork-lab-gallery.js");

const BUILDER = path.join(__dirname, "..", "tools", "qa", "art-director", "artwork-lab-gallery.js");
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==",
  "base64"
);

function tmpRoot() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "artwork-lab-gallery-"));
}

function put(root, rel, body) {
  const p = path.join(root, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, body);
  return p;
}

const png = (root, rel) => put(root, rel, PNG);

function courtsRecord(root, files) {
  put(
    root,
    "QA/screenshots/courts-directions/comfort.json",
    JSON.stringify({
      schema: "republic.courts.comfort/1",
      revision: "874dba0af358769774908940d1665c3d3f447a26",
      gate: { bright95: 0.04, meanLum: 0.42, dark15: 0.15, contrast: 4.2 },
      summary: { directions: 3, distinctPairs: 3, pairs: 3, meanPairSsim: 0.339 },
      directions: [
        { variant: "shipped", file: files[0], mean: 0.137, bright95: 0.0004, dark15: 0.686, defects: 0, controls: 20, competitive: true, reasons: [] },
        { variant: "caseboard", file: files[1], mean: 0.15, bright95: 0.001, dark15: 0.6, defects: 0, controls: 20, competitive: true, reasons: [] },
        { variant: "bench-ledger", file: files[2], mean: 0.646, bright95: 0.09, dark15: 0.1, defects: 2, controls: 20, competitive: false, reasons: ["near-white 9 % > 4 %"] },
      ],
      note: "No direction is selected here.",
    })
  );
}

function lawsRecord(root, files) {
  put(
    root,
    "QA/screenshots/game-lines/directions.json",
    JSON.stringify({
      schema: "republic.game.directions/1",
      record: { revision: "84bd8fecbcdef672e67ca8a8c66ea041bcf72b89" },
      gate: { bright95: 0.04, meanLum: 0.42, dark15: 0.15, distinct: "ssim < 0.72 or dhash > 22 against every other direction" },
      screens: [
        {
          screen: "laws",
          directions: [
            { variant: "shipped", file: files[0], luminance: { mean: 0.15, bright95: 0.0001, dark15: 0.625 }, type: { steps: 5 }, content: { chars: 743 }, counts: { technical: 0, budget: 0, preference: 1 }, findings: [{ code: "sparse", kind: "preference" }] },
            { variant: "01-law-catalogue", file: files[1], luminance: { mean: 0.267, bright95: 0.0001, dark15: 0.697 }, type: { steps: 5 }, content: { chars: 739 }, counts: { technical: 0, budget: 0, preference: 1 }, findings: [{ code: "sparse", kind: "preference" }] },
          ],
          summary: { directions: 1, competitive: ["01-law-catalogue"], rejected: [], distinctPairs: 1, pairs: 1, meanPairSsim: 0.5458 },
          pairs: [{ a: "shipped", b: "01-law-catalogue", ssim: 0.5143, dhash: 26, histogram: 0.2217, distinct: true }],
        },
      ],
      note: "No direction is selected here.",
    })
  );
}

function artRecord(root, files) {
  put(
    root,
    "QA/screenshots/artwork-lab/artwork-lab.json",
    JSON.stringify({
      schema: "republic.art.lab/1",
      checkpoint: { path: "models/sd_xl_base_1.0.safetensors", bytes: 6938078334, sha256: "a".repeat(64) },
      palette: { anchor: [24, 32, 44], note: "dark navy ground" },
      stability: { images: 5, secondsMean: 11.2, secondsMax: 13.4, peakReservedMiB: 5910, tempMaxC: 71 },
      items: [
        {
          id: "p1", theme: "governor portrait", kind: "portrait", file: files[0], prompt: "editorial oil portrait", seed: 781201,
          attempt: 0, kept: true, decision: "keep",
          scores: { sharpness: 412.5, luminance: 0.19, spread: 0.21, clipped: 0, saturation: 0.18, paletteDistance: 0.04, thirds: 0.34, cast: 0.01 },
          review: { model: "qwen3-vl:4b-instruct", score: 4, issues: [] },
        },
        {
          id: "s1", theme: "courtroom", kind: "scene", file: files[1], prompt: "courtroom interior", seed: 781300,
          attempt: 1, kept: true, decision: "repair",
          scores: { sharpness: 300.1, luminance: 0.14, spread: 0.1, clipped: 0.001, saturation: 0.2, paletteDistance: 0.09, thirds: 0.28, cast: 0.03 },
          review: { model: "qwen3-vl:8b-instruct", score: 3, issues: ["flat frame"] },
        },
      ],
      rejected: [
        {
          id: "s2", theme: "press room", kind: "scene", file: files[2], prompt: "press room", seed: 781301, attempt: 2, kept: false,
          decision: "reject", scores: { sharpness: 120, luminance: 0.5 }, review: { model: "qwen3-vl:4b-instruct", score: 2, issues: ["invented text"] },
        },
      ],
    })
  );
}

test("all three sources render one page with the three sections and no broken link", () => {
  const root = tmpRoot();
  courtsRecord(root, [
    png(root, "QA/screenshots/courts-directions/shipped/a.png"),
    png(root, "QA/screenshots/courts-directions/caseboard/b.png"),
    png(root, "QA/screenshots/courts-directions/bench-ledger/c.png"),
  ]);
  lawsRecord(root, [
    png(root, "QA/screenshots/game-lines/screens/laws.png"),
    png(root, "QA/screenshots/game-lines/screens/laws--01.png"),
  ]);
  artRecord(root, [
    png(root, "QA/screenshots/artwork-lab/primary-1.png"),
    png(root, "QA/screenshots/artwork-lab/primary-2.png"),
    png(root, "QA/screenshots/artwork-lab/primary-3.png"),
  ]);

  const out = path.join(root, "gallery");
  const { summary, missing } = build({ base: root, out });
  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");

  assert.equal(missing.length, 0, "every image resolves");
  assert.match(html, /Courts directions/);
  assert.match(html, /Laws layouts/);
  assert.match(html, /Artwork candidates/);
  assert.match(html, /caseboard/);
  assert.match(html, /bench-ledger/, "a rejected direction is shown, not dropped");
  assert.match(html, /01-law-catalogue/);
  assert.match(html, /governor portrait/);
  assert.match(html, /attempt 1/, "a repaired candidate says which attempt survived");
  assert.match(html, /press room/, "a rejected attempt stays on the page");

  assert.deepEqual(summary.counts, { courts: 2, laws: 2, artwork: 2, artworkRejected: 1 });
  assert.equal(summary.links.missing.length, 0);
  assert.ok(summary.links.checked >= 8, "the link check looked at every image");
  assert.equal(JSON.parse(fs.readFileSync(path.join(out, "gallery.json"), "utf8")).sources.artwork.found, true);

  fs.rmSync(root, { recursive: true, force: true });
});

test("an absent source renders a stated panel instead of a broken page", () => {
  const root = tmpRoot();
  courtsRecord(root, [
    png(root, "QA/screenshots/courts-directions/shipped/a.png"),
    png(root, "QA/screenshots/courts-directions/caseboard/b.png"),
    png(root, "QA/screenshots/courts-directions/bench-ledger/c.png"),
  ]);
  // No laws record and no artwork record.
  const out = path.join(root, "gallery");
  const { summary, missing } = build({ base: root, out });
  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");

  assert.equal(missing.length, 0, "a stated panel is not a broken link");
  assert.match(html, /Laws directions: not captured yet\./);
  assert.match(html, /Artwork candidates: not captured yet\./);
  assert.match(html, /comments\/directions\.json|game-lines\/directions\.json/, "the panel says which file it expects");
  assert.match(html, /artwork-lab\/artwork-lab\.json/);
  assert.equal(summary.sources.laws.found, false);
  assert.equal(summary.sources.artwork.found, false);
  assert.equal(summary.counts.artwork, 0);

  fs.rmSync(root, { recursive: true, force: true });
});

test("a picture named by a record but missing on disk fails the build", () => {
  const root = tmpRoot();
  courtsRecord(root, [
    png(root, "QA/screenshots/courts-directions/shipped/a.png"),
    "QA/screenshots/courts-directions/caseboard/not-written.png",
    png(root, "QA/screenshots/courts-directions/bench-ledger/c.png"),
  ]);
  const out = path.join(root, "gallery");
  const { missing } = build({ base: root, out });

  assert.equal(missing.length, 1);
  assert.match(missing[0], /not-written\.png$/);

  // The command line reports it and exits non-zero.
  const run = spawnSync(process.execPath, [BUILDER, `--dir=${root}`, `--out=${out}`], { encoding: "utf8" });
  assert.equal(run.status, 1, "the builder refuses to publish a page with a dangling image");
  assert.match(run.stderr, /broken links: .*not-written\.png/);

  fs.rmSync(root, { recursive: true, force: true });
});

// ------------------------------------------------------------------------------------------------ ranking and variety
function artRecordWith(root, { items, pairwise }) {
  put(
    root,
    "QA/screenshots/artwork-lab/artwork-lab.json",
    JSON.stringify({
      schema: "republic.art.lab/1",
      thresholds: { clipped: 0.05, spread: 0.25, castAgainstHouse: 0.09, paletteAgainstHouse: 0.4, thirdsMin: 0.2 },
      items,
      rejected: [],
      ...(pairwise ? { pairwise: { pairs: pairwise.length, rows: pairwise } } : {}),
    })
  );
}

const candidate = (id, theme, file, scores, review) => ({
  id,
  theme,
  kind: "scene",
  file,
  prompt: id + " prompt",
  seed: 1,
  attempt: 0,
  kept: true,
  decision: "keep",
  scores,
  review,
});

const goodScores = { paletteAgainstHouse: 0.05, castAgainstHouse: 0.01, spread: 0.5, clipped: 0, thirds: [0.5, 0.3, 0.2], sharpnessVsHouse: 1.7 };
const weakScores = { paletteAgainstHouse: 0.36, castAgainstHouse: 0.08, spread: 0.26, clipped: 0.045, thirds: [0.21, 0.4, 0.39], sharpnessVsHouse: 0.1 };

test("candidates are ordered by the control, not by the reviewer's score", () => {
  const root = tmpRoot();
  const files = [png(root, "QA/screenshots/artwork-lab/a.png"), png(root, "QA/screenshots/artwork-lab/b.png")];
  artRecordWith(root, {
    items: [
      candidate("weak", "weak theme", files[1], weakScores, { model: "qwen3-vl:8b-instruct", score: 5, issues: [] }),
      candidate("strong", "strong theme", files[0], goodScores, { model: "qwen3-vl:8b-instruct", score: 2, issues: ["anatomy"] }),
    ],
  });
  const out = path.join(root, "gallery");
  const { summary } = build({ base: root, out });
  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");

  assert.equal(summary.ranking.top[0].id, "strong", "the frame with better numbers ranks first despite the lower review score");
  assert.ok(summary.ranking.top[0].score > summary.ranking.top[1].score);
  assert.match(html, /rank 1/);
  assert.match(html, /control 0\.\d\d/);
  assert.match(html, /a control<\/b>|control, not an approval|control<\/b>, not an approval/i);
  assert.match(html, /Review: qwen3-vl:8b-instruct scored 5/, "the reviewer score stays visible beside the card");
  assert.equal(summary.ranking.top.length, 2, "two directions, so both are offered");

  fs.rmSync(root, { recursive: true, force: true });
});

test("a frame at the record's floor scores 0.5 on the parts that use that floor", () => {
  const { controlScore } = require("../tools/qa/art-director/artwork-lab-gallery.js");
  const atFloor = controlScore(
    { scores: { paletteAgainstHouse: 0.4, castAgainstHouse: 0.09, spread: 0.25, clipped: 0.05, thirds: [0.2, 0.2, 0.2], sharpnessVsHouse: 1 } },
    { clipped: 0.05, spread: 0.25, castAgainstHouse: 0.09, paletteAgainstHouse: 0.4, thirdsMin: 0.2 }
  );
  assert.deepEqual(Object.keys(atFloor.parts).sort(), ["cast", "clipping", "composition", "contrast", "palette", "sharpness"]);
  for (const [k, v] of Object.entries(atFloor.parts)) assert.ok(Math.abs(v - 0.5) < 1e-9, `${k} sits at 0.5 on the floor`);
  assert.ok(Math.abs(atFloor.score - 0.5) < 1e-9);
});

test("the variety pass keeps one candidate per direction and demotes a near-copy", () => {
  const root = tmpRoot();
  const files = [
    png(root, "QA/screenshots/artwork-lab/a.png"),
    png(root, "QA/screenshots/artwork-lab/b.png"),
    png(root, "QA/screenshots/artwork-lab/c.png"),
  ];
  artRecordWith(root, {
    items: [
      candidate("court-1", "court", files[0], goodScores, { model: "qwen3-vl:8b-instruct", score: 4, issues: [] }),
      candidate("court-2", "court", files[1], goodScores, { model: "qwen3-vl:8b-instruct", score: 4, issues: [] }),
      candidate("press", "press", files[2], goodScores, { model: "qwen3-vl:8b-instruct", score: 4, issues: [] }),
    ],
    // press is a near-copy of court-1: a second choice that is really the same choice.
    pairwise: [{ a: "court-1", b: "press", mae: 0.03 }, { a: "court-1", b: "court-2", mae: 0.4 }],
  });
  const out = path.join(root, "gallery");
  const { summary } = build({ base: root, out });
  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");

  assert.deepEqual(summary.ranking.top.map((x) => x.id), ["court-1"], "one candidate per direction is shown first");
  assert.deepEqual(summary.ranking.rest.map((x) => x.id).sort(), ["court-2", "press"]);
  assert.match(html, /Best of each direction/);
  assert.match(html, /More candidates/);
  assert.match(html, /at most one candidate per direction/);
  assert.match(html, /near-copy of court-1/);
  fs.rmSync(root, { recursive: true, force: true });
});

test("without a pairwise block every candidate is ranked and the page says the variety pass did not run", () => {
  const root = tmpRoot();
  const files = [png(root, "QA/screenshots/artwork-lab/a.png"), png(root, "QA/screenshots/artwork-lab/b.png")];
  artRecordWith(root, {
    items: [
      candidate("p1", "portrait one", files[0], goodScores, { model: "qwen3-vl:8b-instruct", score: 4, issues: [] }),
      candidate("p2", "portrait two", files[1], weakScores, { model: "qwen3-vl:8b-instruct", score: 3, issues: [] }),
    ],
  });
  const out = path.join(root, "gallery");
  const { summary } = build({ base: root, out });
  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");
  assert.equal(summary.ranking.top.length, 2);
  assert.match(summary.ranking.variety, /not run/);
  assert.match(html, /did not run/);
  fs.rmSync(root, { recursive: true, force: true });
});

// ------------------------------------------------------------------------------------------------------- launcher
const net = require("net");

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const port = s.address().port;
      s.close(() => resolve(port));
    });
  });
}

test("--serve builds the page, answers on loopback, and stops when killed", async () => {
  const root = tmpRoot();
  courtsRecord(root, [png(root, "QA/screenshots/courts-directions/shipped/a.png"), png(root, "QA/screenshots/courts-directions/caseboard/b.png"), png(root, "QA/screenshots/courts-directions/bench-ledger/c.png")]);
  const out = path.join(root, "gallery");
  const port = await freePort();
  const child = spawn(process.execPath, [BUILDER, `--dir=${root}`, `--out=${out}`, `--serve=${port}`], {
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (d) => (output += d.toString()));

  try {
    let response = null;
    for (let i = 0; i < 60 && !response; i++) {
      await new Promise((r) => setTimeout(r, 150));
      try {
        response = await fetch(`http://127.0.0.1:${port}/`);
      } catch (e) {
        response = null;
      }
    }
    assert.ok(response, "the server answered within nine seconds");
    assert.equal(response.status, 200);
    const body = await response.text();
    assert.match(body, /^<!doctype html>/i);
    assert.match(body, /Owner review: Courts, Laws and new artwork/);
    assert.match(output, new RegExp(`http://127\.0\.0\.1:${port}/`), "the URL is printed for the reviewer");
    assert.ok(fs.existsSync(path.join(out, "index.html")), "the build ran before the server listened");
  } finally {
    child.kill();
    const stopped = await new Promise((resolve) => {
      const timer = setTimeout(() => resolve(false), 5000);
      child.on("exit", () => {
        clearTimeout(timer);
        resolve(true);
      });
    });
    assert.ok(stopped, "the server process stopped when killed");
    fs.rmSync(root, { recursive: true, force: true });
  }
});
