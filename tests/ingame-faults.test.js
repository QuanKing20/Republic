"use strict";
// In-game fault report tests. No browser, no GPU: a temp folder with two synthetic art regions and a copy of the house
// bounds. The point is the comparison, not the capture.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const SCRIPT = path.join(__dirname, "..", "tools", "gpu", "ingame_faults.py");
// The lane's interpreter, then the sibling checkout's, then PATH. A machine without PIL skips instead of failing.
const PYTHON = [process.env.FEDERALIS_PYTHON, path.join(__dirname, "..", "..", "..", "Federalis", ".venv", "Scripts", "python.exe"),
  "python"].filter(Boolean).find((p) => p === "python" || fs.existsSync(p));
const HAVE_PIL = (() => {
  const r = spawnSync(PYTHON, ["-c", "import PIL"], { encoding: "utf8" });
  return r.status === 0;
})();
const opts = HAVE_PIL ? {} : { skip: "no python with Pillow on this machine" };

function tmp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "ingame-faults-"));
}

function solid(file, rgb, w = 96, h = 64) {
  const py = `from PIL import Image;Image.new("RGB",(${w},${h}),tuple(${JSON.stringify(rgb)})).save(r"${file}")`;
  const r = spawnSync(PYTHON, ["-c", py], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr || "could not make " + file);
}

// The bounds are the committed envelope. A white region must breach clipHigh; a flat grey region must breach flatness
// (the bound is a low quantile, so less detail than any approved painting is a breach).
const BOUNDS = { clipHigh: 0.036, clipLow: 0.0128, flatness: 0.00303, washout: 0.2738, blockiness: 1.4137 };

function fixture() {
  const dir = tmp();
  const shots = path.join(dir, "shots");
  fs.mkdirSync(shots, { recursive: true });
  solid(path.join(shots, "bright.png"), [255, 255, 255]);
  // The vector region is larger than the small-region threshold on purpose: this fixture is about the material class, and
  // a separate case covers the size calibration.
  solid(path.join(shots, "grey.png"), [110, 110, 110], 240, 200);
  fs.writeFileSync(
    path.join(dir, "screens.json"),
    JSON.stringify({
      schema: "federalis.art.ingame-screens/1",
      rows: [
        { screen: "office", tab: "Office", kind: "painting", selector: ".office-head", shot: "shots/bright.png" },
        { screen: "legislature", tab: "Legislature", kind: "vector", selector: ".chamber-plan", shot: "shots/grey.png" },
      ],
    })
  );
  fs.writeFileSync(path.join(dir, "next.json"), JSON.stringify({ schema: "federalis.art.next/1", faultBounds: BOUNDS }));
  return { dir, shots };
}

function run(dir, shots, extra = []) {
  const out = path.join(dir, "out.json");
  const r = spawnSync(PYTHON, [SCRIPT, "--screens", path.join(dir, "screens.json"),
    "--record", path.join(dir, "next.json"), "--out", out, ...extra], { encoding: "utf8", cwd: path.join(__dirname, "..") });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, out: fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : null };
}

test("a white art region breaches the house clipping bound and is reported as bright", opts, () => {
  const { dir, shots } = fixture();
  const r = run(dir, shots);
  assert.equal(r.code, 0, r.stderr);
  const row = r.out.rows.find((x) => x.screen === "office");
  assert.ok(row, "office row missing");
  assert.ok(row.breaches.clipHigh, "white region did not breach clipHigh: " + JSON.stringify(row.values));
  assert.equal(row.bright, true);
  assert.equal(row.luminance, 1);
});

test("the report names the brightest and the darkest screen, and separates vector breaches", opts, () => {
  const { dir, shots } = fixture();
  const r = run(dir, shots);
  assert.equal(r.out.summary.screens, 2);
  assert.equal(r.out.summary.brightest, "office");
  assert.equal(r.out.summary.darkest, "legislature");
  assert.deepEqual(r.out.summary.brightScreens.map((x) => x.screen), ["office"]);
  const vector = r.out.rows.find((x) => x.screen === "legislature");
  assert.ok(vector.breaches.flatness, "flat grey region did not breach flatness");
  assert.deepEqual(vector.material, [], "a flatness breach on vector art is not a material fault");
  assert.deepEqual(vector.vectorOnly, ["flatness"]);
});

const JUDGE = path.join(__dirname, "..", "QA", "screenshots", "art-judgment", "judgment.json");

test("a region the game draws small is judged against approved paintings of that size, not excused",
  { skip: HAVE_PIL && fs.existsSync(JUDGE) ? false : "needs Pillow and the approved-painting record" }, () => {
    const { dir, shots } = fixture();
    const r = run(dir, shots);
    assert.equal(r.code, 0, r.stderr);
    const row = r.out.rows.find((x) => x.screen === "office");
    assert.equal(row.short, 64);
    assert.equal(row.small, true, "a 64 px region was not marked small");
    assert.equal(row.calibrated, true, "a 64 px region was not calibrated");
    assert.match(row.boundsFrom, /resized to 64 px/, "the size-matched bound was not used: " + row.boundsFrom);
    assert.equal(row.margin, 1.25, "a small region must pass the approval margin");
    const table = r.out.summary.sizeBounds["64"];
    assert.ok(table && table.portrait && table.scene, "the record has no per-class bound at this size");
    // A white surface is brighter than any approved painting, which is the over-bright case the report must name.
    assert.equal(row.surfaceBreach, true);
    assert.ok(row.surfaceLevel > 0 && row.surfaceLevel < 1, "the approved surface level is not a luminance");
  });

test("a retina capture is judged at its CSS size, not at its pixel size",
  { skip: HAVE_PIL && fs.existsSync(JUDGE) ? false : "needs Pillow and the approved-painting record" }, () => {
    // A 96 CSS px portrait drawn on a 2x screen is 192 pixels of file. Judged at 192 px it would be compared with a
    // full-size painting, which is the scale error the size-matched envelope exists to remove.
    const { dir, shots } = fixture();
    solid(path.join(shots, "bright.png"), [255, 255, 255], 192, 192);
    const r = run(dir, shots, ["--scale=2"]);
    assert.equal(r.code, 0, r.stderr);
    const row = r.out.rows.find((x) => x.screen === "office");
    assert.equal(row.short, 192, "the pixel size is not recorded");
    assert.equal(row.scale, 2);
    assert.equal(row.cssShort, 96, "the CSS size is not the size the player sees");
    assert.equal(row.small, true);
    assert.equal(row.calibrated, true);
    assert.match(row.boundsFrom, /resized to 96 px/, row.boundsFrom);
    assert.ok(r.out.summary.sizeBounds["96"], "no envelope at the CSS size");
    assert.equal(r.out.summary.sizeBounds["192"], undefined, "the envelope was read at the pixel size");
  });

test("every fault carries the correction the retry stage applies, or says a repaint is needed", opts, () => {
  const { dir, shots } = fixture();
  const r = run(dir, shots);
  assert.equal(r.code, 0, r.stderr);
  const row = r.out.rows.find((x) => x.screen === "office");
  const fix = (f) => (row.advice.find((a) => a.fault === f) || {}).fix || "";
  // A clipped highlight has no pixel op that is honest, so the report asks for a repaint instead of naming a lever.
  assert.match(fix("clipHigh"), /repaint/, "a clipped highlight has no advice");
  assert.deepEqual(row.advice.map((a) => a.fault), row.material, "advice and faults disagree");
  assert.ok(r.out.summary.advice.clipHigh >= 1, "the summary counts no advice");
});

test("a capture that is listed but missing stops the report instead of scoring a zero", opts, () => {
  const { dir, shots } = fixture();
  fs.unlinkSync(path.join(shots, "grey.png"));
  const r = run(dir, shots);
  assert.equal(r.code, 2, "a missing capture must exit 2, got " + r.code);
  assert.match(r.stdout + r.stderr, /grey\.png/);
});

// A record shaped like the studio's: the expected material, the region as the page draws it, and a screen with no art.
function screensV2(dir, shots) {
  const rows = [
    { screen: "press-portrait", tab: "News", kind: "portrait", expected: "portrait", selector: ".press-lead-portrait img.pt",
      shot: "shots/grey.png", element: { natural: [1024, 1536], displayed: [96, 96], fit: "cover", shown: 0.15, shortScale: 1.6 },
      clipped: true },
    { screen: "courts", tab: "Courts", kind: "vector", expected: "painting", selector: ".court-strip",
      shot: "shots/bright.png", element: null, clipped: false },
    { screen: "laws", tab: "Laws", expected: "none", kind: null, shot: null,
      element: null, clipped: null, error: null },
  ];
  fs.writeFileSync(path.join(dir, "screens.json"), JSON.stringify({ schema: "federalis.art.ingame-screens/2", dpr: 1, rows }));
}

test("display faults are read from the rendered page: cropped, enlarged, clipped and misplaced",
  { skip: HAVE_PIL && fs.existsSync(JUDGE) ? false : "needs Pillow and the approved-painting record" }, () => {
    const { dir, shots } = fixture();
    screensV2(dir, shots);
    const r = run(dir, shots);
    assert.equal(r.code, 0, r.stderr);
    const press = r.out.rows.find((x) => x.screen === "press-portrait");
    assert.ok(press.material.includes("upscaled"), "a 96 px frame drawn from a larger face was not reported: " + press.material);
    assert.ok(press.material.includes("cropped"), "a frame showing 15% of the picture was not reported");
    assert.ok(press.material.includes("clipped"), "a region past the viewport edge was not reported");
    assert.equal(press.element.fit, "cover");
    assert.ok(press.shown > 0 && press.shown < 1, "the shown share is not recorded");
    // The expected material is the painting; the screen gave the vector strip.
    const courts = r.out.rows.find((x) => x.screen === "courts");
    assert.ok(courts.material.includes("misplaced"), "a fallback region was accepted as the painted hero");
    assert.match(courts.advice.find((a) => a.fault === "misplaced").fix, /restore it or fix the selector/);
    // The house palette is measured, so a reviewer can see how far a screen sits from it.
    assert.ok(typeof press.style.distance === "number" && press.style.level > 0, "no style distance: " + JSON.stringify(press.style));
  });

test("a screen with no artwork is inventoried, not reported as a missing capture",
  { skip: HAVE_PIL && fs.existsSync(JUDGE) ? false : "needs Pillow and the approved-painting record" }, () => {
    const { dir, shots } = fixture();
    screensV2(dir, shots);
    const r = run(dir, shots);
    assert.equal(r.code, 0, r.stderr);
    assert.deepEqual(r.out.summary.noArt.map((x) => x.screen), ["laws"]);
    assert.equal(r.out.summary.capturedScreens, 3, "the inventory does not cover every screen");
    const laws = r.out.summary.inventory.find((x) => x.screen === "laws");
    assert.equal(laws.art, null);
    assert.equal(laws.priority, 0);
    assert.match(laws.note, /no artwork/);
    assert.ok(laws.rank >= 1, "an inventoried screen has no rank");
    // Worst first: the courts screen has the misplaced fault and can hold no pixel fault, so the press screen leads.
    assert.equal(r.out.summary.inventory[0].screen, "press-portrait");
    assert.deepEqual(r.out.summary.weakest, r.out.summary.inventory.slice(0, 3).map((x) => x.screen));
  });

test("a screen that should carry art and has none still stops the report", opts, () => {
  const { dir, shots } = fixture();
  screensV2(dir, shots);
  const record = JSON.parse(fs.readFileSync(path.join(dir, "screens.json"), "utf8"));
  delete record.rows[1].shot;
  fs.writeFileSync(path.join(dir, "screens.json"), JSON.stringify(record));
  const r = run(dir, shots);
  assert.equal(r.code, 2, "a painted screen with no capture must exit 2, got " + r.code);
  assert.match(r.stdout + r.stderr, /courts/);
});

test("no house bounds is an error, not an empty pass", opts, () => {
  const { dir, shots } = fixture();
  fs.writeFileSync(path.join(dir, "next.json"), JSON.stringify({ schema: "federalis.art.next/1" }));
  const r = run(dir, shots);
  assert.equal(r.code, 2);
  assert.match(r.stdout + r.stderr, /faultBounds/);
});
