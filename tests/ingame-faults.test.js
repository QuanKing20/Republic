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
const PYTHON = [process.env.REPUBLIC_PYTHON, path.join(__dirname, "..", "..", "..", "Republic", ".venv", "Scripts", "python.exe"),
  "python"].filter(Boolean).find((p) => p === "python" || fs.existsSync(p));
const HAVE_PIL = (() => {
  const r = spawnSync(PYTHON, ["-c", "import PIL"], { encoding: "utf8" });
  return r.status === 0;
})();
const opts = HAVE_PIL ? {} : { skip: "no python with Pillow on this machine" };

function tmp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "ingame-faults-"));
}

function solid(file, rgb) {
  const py = `from PIL import Image;Image.new("RGB",(96,64),tuple(${JSON.stringify(rgb)})).save(r"${file}")`;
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
  solid(path.join(shots, "grey.png"), [110, 110, 110]);
  fs.writeFileSync(
    path.join(dir, "screens.json"),
    JSON.stringify({
      schema: "republic.art.ingame-screens/1",
      rows: [
        { screen: "office", tab: "Office", kind: "painting", selector: ".office-head", shot: "shots/bright.png" },
        { screen: "legislature", tab: "Legislature", kind: "vector", selector: ".chamber-plan", shot: "shots/grey.png" },
      ],
    })
  );
  fs.writeFileSync(path.join(dir, "next.json"), JSON.stringify({ schema: "republic.art.next/1", faultBounds: BOUNDS }));
  return { dir, shots };
}

function run(dir, shots) {
  const out = path.join(dir, "out.json");
  const r = spawnSync(PYTHON, [SCRIPT, "--screens", path.join(dir, "screens.json"),
    "--record", path.join(dir, "next.json"), "--out", out], { encoding: "utf8", cwd: path.join(__dirname, "..") });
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

test("a capture that is listed but missing stops the report instead of scoring a zero", opts, () => {
  const { dir, shots } = fixture();
  fs.unlinkSync(path.join(shots, "grey.png"));
  const r = run(dir, shots);
  assert.equal(r.code, 2, "a missing capture must exit 2, got " + r.code);
  assert.match(r.stdout + r.stderr, /grey\.png/);
});

test("no house bounds is an error, not an empty pass", opts, () => {
  const { dir, shots } = fixture();
  fs.writeFileSync(path.join(dir, "next.json"), JSON.stringify({ schema: "republic.art.next/1" }));
  const r = run(dir, shots);
  assert.equal(r.code, 2);
  assert.match(r.stdout + r.stderr, /faultBounds/);
});
