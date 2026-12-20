// Included in the portable launcher at build time. All runtime bytes are
// allowlisted at build time, then rechecked before binding the loopback port.
function snapshot(root, profileDir) {
 const raw = readSafe(profileDir, "inventory.json");
 assert.equal(sha(raw), INVENTORY_SHA, "Changed package inventory");
 const manifest = JSON.parse(raw), files = new Map();
 for (const [name, digest] of Object.entries(manifest)) {
  const bytes = readSafe(root, name);
  assert.equal(sha(bytes), digest, "Missing or changed package file: " + name);
  files.set("/" + name, {bytes, type: types[path.extname(name)]});
 }
 return {m:{port:47725}, files, receipt:{files:files.size, hash:INVENTORY_SHA}};
}
