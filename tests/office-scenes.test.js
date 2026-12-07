const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");
const fs = require("fs"), path = require("path"), crypto = require("crypto"), vm = require("vm");
const dir = path.join(__dirname, "..", "assets", "scenes");
const catalog = vm.runInNewContext(fs.readFileSync(path.join(dir, "index.js"), "utf8") + "\nSCENE_PAINT;", Object.create(null));

test("the U.S. House and Senate have their own painted offices that match the manifest", () => {
  for (const [key, office] of [["house-office", 4], ["senate-office", 5]]) {
    const m = catalog[key];
    assert.ok(m, key + " missing from the scene manifest");
    assert.equal(m.file, key + ".webp");
    const bytes = fs.readFileSync(path.join(dir, m.file));
    assert.equal(bytes.length, m.bytes, key + " byte count");
    assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"), m.sha256, key + " hash");
    assert.ok(m.width >= 830 && m.height >= 464, key + " resolution");
    const g = load();
    assert.equal(g.run(`officeSceneKey(${office})`), key);
    assert.equal(g.run(`OPTIONAL_SCENE_KEYS.includes(${JSON.stringify(key)})`), true);
    assert.equal(g.run(`officeSceneKey(${office}) === officeSceneKey(0)`), false, key + " must differ from the state legislative office");
  }
});

test("every office tier still maps to a painted room", () => {
  const g = load();
  const expected = { "-1": "citizen-office", 0: "legislative-office", 3: "legislative-office", 1: "governor-office", 2: "president-office" };
  for (const [off, key] of Object.entries(expected)) {
    assert.equal(g.run(`officeSceneKey(${off})`), key, "office " + off);
  }
});
