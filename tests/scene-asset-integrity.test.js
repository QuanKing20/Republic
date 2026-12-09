"use strict";
// A scene key with no painted file fails silently: scenePaintH() returns an empty string and the screen
// keeps its flat band, which is what the owner saw on Justice (PT-011) and reported as "flat,
// undifferentiated presentation". This test makes that failure loud.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs"), path = require("path"), crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const SCENES = path.join(ROOT, "assets", "scenes");
const sources = f => fs.readFileSync(path.join(ROOT, "src", f), "utf8");
// the manifest itself is generated into the asset folder, not into src
const manifestSrc = () => fs.readFileSync(path.join(SCENES, "index.js"), "utf8");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

test("every scene key the renderer will accept has a painted file", () => {
  const src = sources("scenes.js");
  const optional = src.match(/const OPTIONAL_SCENE_KEYS=\[([^\]]+)\]/)[1].match(/"([^"]+)"/g).map(s => s.slice(1, -1));
  const offices = ["citizen-office", "legislative-office", "governor-office", "president-office"];
  // launder out double quotes so each key is its own word
  const declared = manifestSrc().match(/const SCENE_PAINT\s*=\s*\{([\s\S]*?)\n\};/);
  assert.ok(declared, "the scene manifest must be readable");
  const manifest = [...declared[1].matchAll(/"([a-z-]+)":\s*\{/g)].map(m => m[1]);
  const missing = [...optional, ...offices, ...manifest].filter(k => !fs.existsSync(path.join(SCENES, k + ".webp")));
  assert.deepStrictEqual(missing, [], "scene keys with no asset (they render as an empty band)");
  assert.ok(optional.includes("law-library") && optional.includes("judicial-chamber"));
});

test("the report mast never names a scene it cannot paint", () => {
  // the mast map is the one place that chooses a scene from a title, and it is where the blank band came from
  const src = sources("econui.js");
  const map = src.match(/const kind=\{([\s\S]*?)\}\[kicker\]/);
  assert.ok(map, "the report mast key map must be readable");
  const keys = [...map[1].matchAll(/\["([a-z-]+)",/g)].map(m => m[1]);
  assert.ok(keys.length >= 4, "every mast kind is checked: " + keys.length);
  const missing = keys.filter(k => !fs.existsSync(path.join(SCENES, k + ".webp")));
  assert.deepStrictEqual(missing, [], "the mast requests art that does not exist");
});

test("the manifest's digests match the files on disk", () => {
  const declared = manifestSrc().match(/const SCENE_PAINT\s*=\s*\{([\s\S]*?)\n\};/)[1];
  const entries = [...declared.matchAll(/"([a-z-]+)":\s*\{\s*"file":\s*"([^"]+)",[\s\S]*?"sha256":\s*"([a-f0-9]{64})"/g)];
  assert.ok(entries.length >= 10, "the manifest lists the painted scenes");
  // [full match, key, file, digest]: the file name is the third element, not the second
  const wrong = entries.filter(([, , file, digest]) => {
    const abs = path.join(SCENES, file);
    return !fs.existsSync(abs) || sha(fs.readFileSync(abs)) !== digest;
  }).map(([, , file]) => file);
  assert.deepStrictEqual(wrong, [], "approved artwork changed or is missing");
});
