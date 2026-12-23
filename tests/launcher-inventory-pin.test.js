// CH153: the packaged desktop launcher refuses to start ("Changed package inventory") when launch.cjs's INVENTORY_SHA does not equal the
// hash of inventory.json, or when any listed file differs from its recorded hash. Editing a shipped file without re-pinning breaks the
// launcher while every other test still passes, so check both here.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, "..", "desktop-preview"), sha = b => crypto.createHash("sha256").update(b).digest("hex");
const profile = path.join(root, "tools", "runtime-profile");
test("launch.cjs pins the exact inventory.json bytes", () => {
  const pin = /const INVENTORY_SHA="([0-9a-f]{64})"/.exec(fs.readFileSync(path.join(profile, "launch.cjs"), "utf8"));
  assert.ok(pin, "INVENTORY_SHA not found");
  assert.equal(sha(fs.readFileSync(path.join(profile, "inventory.json"))), pin[1], "re-pin INVENTORY_SHA after changing inventory.json");
});
test("every file listed in the inventory has its recorded hash", () => {
  const inv = JSON.parse(fs.readFileSync(path.join(profile, "inventory.json"), "utf8")), bad = [];
  for (const [f, h] of Object.entries(inv)) { let b; try { b = fs.readFileSync(path.join(root, f)); } catch (e) { bad.push(f + " (missing)"); continue; } if (sha(b) !== h) bad.push(f); }
  assert.deepEqual(bad, [], "re-run the inventory refresh for these files");
});
