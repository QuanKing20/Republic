"use strict";
// Artwork-lab owner gallery tests. No browser, no GPU, no real capture: every case is a small fixture in a temp folder.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn, spawnSync } = require("child_process");

const { build, serve, checkLinks } = require("../tools/qa/art-director/artwork-lab-gallery.js");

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
      schema: "federalis.courts.comfort/1",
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
      schema: "federalis.game.directions/1",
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
      schema: "federalis.art.lab/1",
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

  assert.deepEqual(summary.counts, { courts: 2, laws: 2, artwork: 2, artworkRejected: 1, study: 0 });
  assert.equal(summary.links.missing.length, 0);
  // The fixture repeats one picture file, and a copy is named by the digest of its bytes, so those eight <img> tags
  // share one copy. The count is therefore the number of distinct links, and every one of them must exist in the folder.
  assert.ok(summary.links.checked >= 1, "the link check looked at the page's images");
  assert.deepEqual(summary.links.outside, [], "no link leaves the gallery folder");
  const shown = [...new Set([...html.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]))];
  assert.ok(shown.length >= 1);
  for (const src of shown) assert.ok(fs.existsSync(path.join(out, src)), "every image sits beside the page: " + src);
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
      schema: "federalis.art.lab/1",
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

// ----------------------------------------------------------------------------------------------- guidance study
function studyRecord(root, { frames, bands, agreement, variety, methods }) {
  put(
    root,
    "QA/screenshots/art-study/study.json",
    JSON.stringify({
      schema: "federalis.art.study/1",
      scenes: [{ id: "citizen-office" }],
      frames,
      bands: { band: [1200, 282], dpr: 2, rows: bands },
      methods: methods || { "text-to-image-1344": { n: 1, controlMean: 0.83, styleMean: 0.61, contentCopyMean: -0.02, rubricMean: 3.6, sharpnessMean: 0.004 } },
      variety: variety || { "citizen-office": { n: 1, pairs: 0, distinct: 0, floor: 0.12, minMae: null } },
      rankerCheck: { separated: 4, cases: 4 },
      agreement: agreement || {
        models: ["qwen3-vl:8b-instruct"],
        control: { separated: 12, cases: 12, meanGap: 0.14, thinnestGap: 0.013 },
        "qwen3-vl:8b-instruct": { separated: 8, cases: 12, meanGap: 1.2, thinnestGap: -0.5 },
      },
      retries: { budget: 8, used: 2 },
      outcomes: { frames: frames.length, hires: 1, guide: 1, controlnet: 0, upscale: 1, retriesUsed: 2, retryBudget: 8 },
    })
  );
}

const studyFrame = (root, id, stage, extra) =>
  ({ id, stage, scene: "citizen-office", tag: "wide", file: path.relative(root, png(root, `QA/screenshots/art-study/${id}.png`)),
    method: "text-to-image-1344", prompt: "a district office, wide view", control: 0.83, fails: [],
    scores: { sharpness: 0.004 }, review: { semantic: 4, anatomy: 5, composition: 4, lighting: 5, hierarchy: 4, context: 4, craft: 3 },
    dinov3: { styleToReferences: 0.61, contentCopy: -0.02 }, ...extra });

test("the guidance study shows a before-and-after at the band and the reviewer agreement test", () => {
  const root = tmpRoot();
  const hires = studyFrame(root, "hires-citizen-office-wide", "hires");
  const guide = studyFrame(root, "guide-citizen-office-precise-045", "guide", {
    config: { node: "IPAdapterPreciseStyleTransfer", weight: 0.45, why: "precise style transfer" }, layoutToReference: 0.42, layoutBaseline: 0.36,
  });
  const up = studyFrame(root, "up-citizen-office-lanczos", "upscale", { method: "lanczos-1344" });
  const bands = {
    "shipped-citizen-office": { at1x: { sharpness: 0.0012, spread: 0.4, control: 0.6 }, img1x: path.relative(root, png(root, "QA/screenshots/art-study/bands/shipped-1x.png")), size: [830, 465] },
    [hires.id]: { at1x: { sharpness: 0.0021, spread: 0.45, control: 0.8 }, img1x: path.relative(root, png(root, "QA/screenshots/art-study/bands/hires-1x.png")) },
    [up.id]: { at1x: { sharpness: 0.0014, spread: 0.41, control: 0.65 }, img1x: path.relative(root, png(root, "QA/screenshots/art-study/bands/up-1x.png")) },
  };
  studyRecord(root, { frames: [hires, guide, up], bands });
  const out = path.join(root, "gallery");
  const { summary, missing } = build({ base: root, out });
  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");

  assert.deepEqual(missing, [], "every band cut resolves on disk");
  assert.equal(summary.study.frames, 3);
  assert.match(html, /Before and after, at the artwork band/);
  assert.match(html, /the painting that ships today/);
  assert.match(html, /band detail 1\.8× the shipped painting/, "the band comparison is stated as a ratio, not a feeling");
  assert.match(html, /Reference guidance: keeping the look and dropping the content/);
  assert.match(html, /Do the automated reviewers agree with a known control/);
  assert.match(html, /12 \/ 12/, "the control's own agreement is shown beside the reviewers'");
  assert.match(html, /8 \/ 12/, "the reviewer's disagreement is shown, not hidden");
  assert.match(html, /Bigger: generated, upscaled, or both/);
  fs.rmSync(root, { recursive: true, force: true });
});

test("a band cut that is not on disk fails the build instead of showing an empty frame", () => {
  const root = tmpRoot();
  const hires = studyFrame(root, "hires-citizen-office-wide", "hires");
  const bands = {
    "shipped-citizen-office": { at1x: { sharpness: 0.001, spread: 0.4, control: 0.6 }, img1x: "QA/screenshots/art-study/bands/not-there-1x.png" },
    [hires.id]: { at1x: { sharpness: 0.002, spread: 0.4, control: 0.8 }, img1x: path.relative(root, png(root, "QA/screenshots/art-study/bands/hires-1x.png")) },
  };
  studyRecord(root, { frames: [hires], bands });
  const out = path.join(root, "gallery");
  const { missing } = build({ base: root, out });
  assert.ok(missing.length > 0, "the missing band is caught, not drawn as a hole");
  fs.rmSync(root, { recursive: true, force: true });
});

test("the rubric mean is the seven named dimensions and never an unreviewed frame", () => {
  const { rubricMean } = require("../tools/qa/art-director/artwork-lab-gallery.js");
  assert.equal(rubricMean({ semantic: 4, anatomy: 3, composition: 5, lighting: 4, hierarchy: 3, context: 4, craft: 5 }), 4);
  assert.equal(rubricMean({ semantic: 2, anatomy: 2, composition: 2, lighting: 2, hierarchy: 2, context: 2, craft: 2 }), 2);
  assert.equal(rubricMean({ model: "qwen3-vl:8b-instruct", error: "unparsable" }), null);
  assert.equal(rubricMean(null), null);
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

// ------------------------------------------------------------------------- asset routing over the real server
// The owner gallery used to emit `src="../../art-refinement/x.png"`. A browser opened on the file system loaded it; the
// review server, which serves the gallery folder and refuses every path that climbs out of it, answered 403 and the
// owner saw broken pictures. These tests hold the page to the server: every picture is copied inside the folder, every
// request answers 200, and every image decodes.

// Distinct pictures on purpose: the gallery names its copies by the digest of their bytes, so a fixture made of one
// repeated file would collapse into one copy and the count of loaded pictures would prove nothing.
const zlib = require("zlib");
const CRC = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
  return (buf) => { let c = -1; for (const b of buf) c = t[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ -1) >>> 0; };
})();
function chunk(type, data) {
  const head = Buffer.alloc(4); head.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(CRC(body));
  return Buffer.concat([head, body, crc]);
}
/** A valid 1x1 PNG in a chosen colour, so every record can own a different picture. */
function pngColour(r, g, b) {
  const ihdr = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(Buffer.from([0, r, g, b]))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Width and height from a PNG header, so a 200 with an empty body cannot pass as a picture. */
function pngSize(body) {
  assert.equal(body.slice(1, 4).toString("latin1"), "PNG", "not a PNG");
  return { width: body.readUInt32BE(16), height: body.readUInt32BE(20) };
}

function fullGallery() {
  const root = tmpRoot();
  let n = 0;
  const distinct = (rel) => put(root, rel, pngColour((n++ * 37) % 256, (n * 61) % 256, (n * 97) % 256));
  courtsRecord(root, [
    distinct("QA/screenshots/courts-directions/shipped/a.png"),
    distinct("QA/screenshots/courts-directions/caseboard/b.png"),
    distinct("QA/screenshots/courts-directions/bench-ledger/c.png"),
  ]);
  lawsRecord(root, [distinct("QA/screenshots/game-lines/screens/laws.png"), distinct("QA/screenshots/game-lines/screens/laws--01.png")]);
  artRecord(root, [
    distinct("QA/screenshots/artwork-lab/primary-1.png"),
    distinct("QA/screenshots/artwork-lab/primary-2.png"),
    distinct("QA/screenshots/artwork-lab/primary-3.png"),
  ]);
  return { root, out: path.join(root, "gallery") };
}

function listen(dir) {
  const server = serve(dir, 0);
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    if (server.listening) resolve({ server, port: server.address().port });
    else server.once("listening", () => resolve({ server, port: server.address().port }));
  });
}

const close = (server) => new Promise((resolve) => server.close(resolve));

const pictures = (html) => [...html.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]);

test("every picture is copied beside the page: no link leaves the served folder", () => {
  const { root, out } = fullGallery();
  const { summary, missing, outside } = build({ base: root, out });
  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");
  const srcs = [...new Set(pictures(html))];

  assert.ok(srcs.length >= 5, "the fixture page shows every record's picture");
  assert.deepEqual(outside, [], "no link points outside the gallery folder");
  assert.deepEqual(missing, [], "no link is dangling");
  for (const src of srcs) {
    assert.match(src, /^assets\/[a-f0-9]{16}\.png$/, "a picture is named inside the folder: " + src);
    assert.ok(fs.existsSync(path.join(out, src)), "the copy on disk exists: " + src);
  }
  // The originals stay where the records found them: the gallery copies, it never moves or edits evidence.
  assert.ok(fs.existsSync(path.join(root, "QA/screenshots/courts-directions/shipped/a.png")), "the source picture is untouched");
  assert.equal(summary.links.outside.length, 0);
  assert.ok(summary.links.checked >= srcs.length, "the link check counted every image");
  fs.rmSync(root, { recursive: true, force: true });
});

test("a link outside the gallery folder is a failure even when the file exists", () => {
  const root = tmpRoot();
  const out = path.join(root, "gallery");
  fs.mkdirSync(out, { recursive: true });
  png(root, "QA/screenshots/art-refinement/outside.png");
  const html = '<img src="../QA/screenshots/art-refinement/outside.png"><img src="assets/real.png">';
  png(out, "assets/real.png");

  const links = checkLinks(out, html);
  assert.deepEqual(links.missing, [], "both files exist on disk");
  assert.deepEqual(links.outside, ["../QA/screenshots/art-refinement/outside.png"], "the escaping link is named");
  assert.equal(links.checked, 2);
  fs.rmSync(root, { recursive: true, force: true });
});

test("the server answers 200 for every picture and every picture has real pixels", async () => {
  const { root, out } = fullGallery();
  build({ base: root, out });
  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");
  const srcs = pictures(html);
  const { server, port } = await listen(out);
  try {
    const page = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Owner review: visual studio, Courts, Laws and new artwork/);
    for (const src of srcs) {
      const response = await fetch(`http://127.0.0.1:${port}/${src}`);
      assert.equal(response.status, 200, "the server serves " + src);
      const size = pngSize(Buffer.from(await response.arrayBuffer()));
      assert.ok(size.width > 0 && size.height > 0, "the picture has pixels: " + src);
    }
    // The server is not a file browser: nothing outside the folder is reachable.
    const escape = await fetch(`http://127.0.0.1:${port}/../QA/screenshots/courts-directions/shipped/a.png`);
    assert.ok([403, 404].includes(escape.status), "a path that climbs out is refused, got " + escape.status);
  } finally {
    await close(server);
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// Playwright is installed by the career-interface and qa workflows; elsewhere this test skips rather than fails, and
// the plain-server test above still proves the routing. This one adds what only a browser can see: decoding, and the
// page's real width against the window.
let pw = null;
try { pw = require("playwright"); } catch (e) { }

test("in a browser, every preview decodes over the server and the page never scrolls sideways", { skip: pw ? false : "playwright is not installed" }, async () => {
  const { root, out } = fullGallery();
  build({ base: root, out });
  const { server, port } = await listen(out);
  const browser = await pw.chromium.launch({ headless: true, args: ["--no-sandbox"] });
  try {
    const seen = [];
    for (const width of [1440, 360]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const status = [];
      page.on("response", (r) => { if (/\.png$/i.test(new URL(r.url()).pathname)) status.push({ url: r.url(), code: r.status() }); });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load" });
      await page.evaluate(async () => {
        [...document.images].forEach((i) => { i.loading = "eager"; });
        for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 20)); }
        window.scrollTo(0, 0);
        await Promise.allSettled([...document.images].map((i) => i.decode().catch(() => { })));
      });
      const images = await page.evaluate(() => [...document.images].map((i) => ({ src: i.getAttribute("src"), width: i.naturalWidth, complete: i.complete })));
      const layout = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, inner: innerWidth }));

      assert.ok(images.length >= 7, "the page shows the pictures at " + width + " px");
      for (const i of images) {
        assert.equal(i.complete, true, `${i.src} finished loading at ${width} px`);
        assert.ok(i.width > 0, `${i.src} decoded real pixels at ${width} px`);
      }
      for (const s of status) assert.equal(s.code, 200, `${s.url} answered ${s.code} at ${width} px`);
      assert.equal(layout.scrollWidth, layout.inner, `no horizontal overflow at ${width} px (${layout.scrollWidth} > ${layout.inner})`);
      assert.deepEqual(errors, []);
      seen.push({ width, images: images.length, requests: status.length });
      await page.close();
    }
    assert.deepEqual(seen.map((s) => s.width), [1440, 360]);
    assert.ok(seen.every((s) => s.requests >= s.images), "every picture was requested over HTTP");
  } finally {
    await browser.close();
    await close(server);
    fs.rmSync(root, { recursive: true, force: true });
  }
});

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
    assert.match(body, /Owner review: visual studio, Courts, Laws and new artwork/);
    assert.ok(output.includes(`http://127.0.0.1:${port}/`), "the URL is printed for the reviewer");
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

// ---- the owner's axis and the judgment section

test("every frame carries the owner's three choice buttons, and the bar says where they are kept", () => {
  const root = tmpRoot();
  artRecord(root, [png(root, "QA/screenshots/artwork-lab/primary-1.png")]);
  const out = path.join(root, "gallery");
  build({ base: root, out });
  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");
  assert.match(html, /id="prefbar"/, "the page says the choices are kept in this browser");
  assert.match(html, /Saved in this browser only/, "the promise is stated, not implied");
  assert.match(html, /id="prefExport"/, "there is an export, so a choice does not die in a cache");
  assert.match(html, /id="prefClear"/);
  for (const v of ["keep", "unsure", "no"]) assert.match(html, new RegExp(`data-val="${v}"`), `a ${v} button exists`);
  assert.match(html, /localStorage/, "the store is local, and the script says so");
  assert.doesNotMatch(html, /fetch\(|XMLHttpRequest|navigator\.sendBeacon/, "the preference never leaves the machine");
  fs.rmSync(root, { recursive: true, force: true });
});

test("the judgment section reports the abstention, the false approvals and the semantic limit", () => {
  const root = tmpRoot();
  artRecord(root, [png(root, "QA/screenshots/artwork-lab/primary-1.png")]);
  put(root, "QA/screenshots/art-judgment/judgment.json", JSON.stringify({
    schema: "federalis.art.judge/1",
    revision: "dce22a0c2",
    benchSeparation: { topiq_nr: { total: 21, of: 30, per: { blur: 5, cast: 2, contrast: 4, small: 3, jpeg: 4, desat: 3 } } },
    semantic: { correct: 17, of: 67, nearCorrect: 64, nearOf: 67 },
    ensemble: {
      counts: { approve: 3, abstain: 44, reject: 6 }, falseApprovals: 0,
      axesByFrame: { "hires-a": { technical: 62, house: 55, semantics: 30, merit: 51 } },
      verdicts: { "hires-a": { decision: "abstain", fails: [], uncertain: ["semantics"] } },
      byDamage: { blur: { approve: 0, abstain: 0, reject: 5, n: 5 } },
    },
  }));
  const out = path.join(root, "gallery");
  build({ base: root, out });
  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");
  assert.match(html, /Judgment — four axes/);
  assert.match(html, /abstention/);
  assert.match(html, /false approval/i, "the failure mode is named on the page");
  assert.match(html, /nearest wrong room/, "the easy semantic question is the one reported as passed");
  assert.match(html, /prefpill abstain/, "the frame's verdict is drawn as a verdict, not a number");
  assert.match(html, /21\/30/, "the separation total reaches the page");
  assert.match(html, /dce22a0c2/, "the record's revision is printed");
  fs.rmSync(root, { recursive: true, force: true });
});

test("the page pins the revision it was built from, so the evidence names the code", () => {
  const root = tmpRoot();
  artRecord(root, [png(root, "QA/screenshots/artwork-lab/primary-1.png")]);
  const out = path.join(root, "gallery");
  const { summary } = build({ base: root, out });
  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");
  assert.match(html, /data-revision="[0-9a-f]{7,40}"/, "the body carries the revision");
  assert.match(summary.revision || "", /^[0-9a-f]{40}$/, "the summary carries the same revision");
  fs.rmSync(root, { recursive: true, force: true });
});

// ---- the next lane: holdouts, faults, directions, in-game banners, owner preference

test("the next-generation section reports false approvals before and after the fault detectors", () => {
  const root = tmpRoot();
  artRecord(root, [png(root, "QA/screenshots/artwork-lab/primary-1.png")]);
  const shot = path.relative(root, png(root, "QA/screenshots/art-next/directions/citizen-office-hall-wide.png"));
  put(root, "QA/screenshots/art-next/next.json", JSON.stringify({
    schema: "federalis.art.next/1",
    holdout: { summary: {
      pool: 5, cases: 75,
      clean: { n: 5, anyFault: 0 }, realism: { n: 40, anyFault: 12 }, decoy: { n: 30, anyFault: 18 },
      faults: { bounds: { blockiness: 1.6, letterbox: 0.02 }, flagRate: { blockiness: 0.1, letterbox: 0.06 } },
      ensemble: { v1: { approved: 13, of: 70 }, v2: { approved: 0, of: 70 }, cleanKept: { v1: 5, v2: 5, of: 5 },
        byFamily: { jpeg55: { v1: 4, v2: 0 }, bloom: { v1: 3, v2: 0 } } },
    } },
    directions: {
      rows: [{ id: "citizen-office-hall-wide", scene: "citizen-office", direction: "hall-wide", file: shot, control: 0.82,
        faults: {}, iqa: {} }],
      diversity: { "citizen-office": { pairs: 15, layoutMean: 0.21, layoutMax: 0.44, luminanceSpread: 0.12, controlMean: 0.8 } },
    },
    retry: { rows: [{ case: "cast025a-oversharp", source: shot, fired: ["oversharp"], verdict: "corrected",
      before: { control: 0.9, faults: ["oversharp"] },
      correction: { applied: ["oversharp"], file: shot, control: 0.71, cleared: ["oversharp"], added: [], accepted: true },
      attempts: [{ attempt: 1, control: 0.66, faults: ["oversharp"], accepted: false }] }] },
    controlFloor: { q05: 0.55, of: 40 },
    directionsB: {
      distinctLayout: 0.1,
      rows: [{ id: "citizen-office-hall-wide", scene: "citizen-office", direction: "hall-wide", file: shot, control: 0.79,
        faults: {}, iqa: {} }],
      diversity: { "citizen-office": { pairs: 15, layoutMean: 0.06, layoutMax: 0.22, luminanceSpread: 0.08,
        controlMean: 0.8, distinct: true } },
    },
    directionsCompare: { pairs: 24, layoutMean: 0.31 },
  }));
  const out = path.join(root, "gallery");
  build({ base: root, out });
  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");
  assert.match(html, /Next generation/);
  assert.match(html, /13\/70/, "the false approvals of the four axes alone are stated");
  assert.match(html, /0\/70/, "and the number after the fault detectors");
  assert.match(html, /Six directions per priority scene/);
  assert.match(html, /hall-wide/);
  assert.match(html, /Bounded correction and regeneration/);
  assert.match(html, /Before and after/, "the second composition set is shown against the first");
  assert.match(html, /left: first set\. right: second set/, "each pair says which side is which");
  assert.match(html, /0\.21/, "layout diversity reaches the page");
  assert.match(html, /0\.06/, "the second set's similarity reaches the page");
  fs.rmSync(root, { recursive: true, force: true });
});

test("the in-game section shows the banner as the game draws it, with a caption contrast verdict", () => {
  const root = tmpRoot();
  artRecord(root, [png(root, "QA/screenshots/artwork-lab/primary-1.png")]);
  const shot = path.relative(root, png(root, "QA/screenshots/art-next/ingame/x-office.png"));
  put(root, "QA/screenshots/art-next/ingame/ingame.json", JSON.stringify({
    schema: "federalis.art.ingame/1", screen: "Office", width: 1440,
    summary: { candidates: 1, captionFails: 1, minRatio: 2.4, broken: 0 },
    rows: [{ file: "QA/screenshots/art-next/directions/x.png", shot, minRatio: 2.4, minNeed: 4.5, glare: 3.1, verdict: "caption-fails",
      picture: { lum: 0.42 } }],
  }));
  const out = path.join(root, "gallery");
  build({ base: root, out });
  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");
  assert.match(html, /The painting where the game puts it/);
  assert.match(html, /2\.40/, "the measured ratio is printed");
  assert.match(html, /caption-fails/);
  // The banner is copied beside the page and named by its bytes, so the assertion is on the drawn figure, not the file.
  assert.match(html, /caption 2\.40:1/, "the banner screenshot is drawn with its ratio");
  fs.rmSync(root, { recursive: true, force: true });
});

test("the preference section states how to open the review and export, and labels a simulation as one", () => {
  const root = tmpRoot();
  artRecord(root, [png(root, "QA/screenshots/artwork-lab/primary-1.png")]);
  const out = path.join(root, "gallery");
  build({ base: root, out });
  let html = fs.readFileSync(path.join(out, "index.html"), "utf8");
  assert.match(html, /npm run art:review/, "the exact command to open the gallery");
  assert.match(html, /127\.0\.0\.1:8017/, "the exact address");
  assert.match(html, /Export choices/);
  assert.match(html, /art_prefs\.py --file=/, "the command that reads the export");

  put(root, "QA/screenshots/art-next/prefs.json", JSON.stringify({
    schema: "federalis.art.prefs/1", source: "simulation", votes: 46,
    counts: { "agree-keep": 20, "preference-no": 5, "objective-no": 18, unsure: 3, missing: 0 },
    profile: { technical: { keep: 70.1, no: 44.8, separation: 25.3 } },
    fit: { trained: true, loocv: { correct: 38, of: 46 }, weights: { technical: 1.5 } },
  }));
  build({ base: root, out });
  html = fs.readFileSync(path.join(out, "index.html"), "utf8");
  assert.match(html, /This is a simulation/);
  assert.match(html, /38\/46/);
  assert.match(html, /taste, not a defect/);
  fs.rmSync(root, { recursive: true, force: true });
});

test("the next section states how far the paper can be dimmed and where AA breaks", () => {
  const root = tmpRoot();
  artRecord(root, [png(root, "QA/screenshots/artwork-lab/primary-1.png")]);
  put(root, "QA/screenshots/art-next/next.json", JSON.stringify({ schema: "federalis.art.next/1" }));
  const out = path.join(root, "gallery");
  build({ base: root, out });
  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");
  assert.match(html, /how far paper can be dimmed/);
  assert.match(html, /4\.67:1/, "the safe tone is stated");
  assert.match(html, /4\.49:1/, "and the tone that fails");
  assert.match(html, /tests\/paper-tone\.test\.js/);
  fs.rmSync(root, { recursive: true, force: true });
});
