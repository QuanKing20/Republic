"use strict";
// Writes desktop-preview/assets/portraits-new/index.js from the batch files and the pictures, then re-pins the launcher:  node tools/new-portraits/index.js
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "../.."), ART = path.join(ROOT, "art/new-portraits"), DIR = path.join(ROOT, "desktop-preview/assets/portraits-new");
function read() {
  const labels = {}, people = [], judges = new Set();
  for (const f of fs.readdirSync(ART).filter(f => /^batch-\d+\.json$/.test(f)).sort()) { const b = JSON.parse(fs.readFileSync(path.join(ART, f), "utf8")); Object.assign(labels, b.people); (b.judges || []).forEach(i => judges.add(i)); people.push(...(b.new || [])); } // new: catalog entries of people who were never painted
  const cast = Object.keys(labels).sort(), known = new Set([...cast, ...judges]);
  const retired = [...new Set(fs.readdirSync(DIR).filter(f => f.endsWith(".webp")).map(f => f.slice(0, -6)))].filter(i => !known.has(i)).sort();
  return { cast, judges: [...judges].sort(), retired, labels, ...(people.length ? { people } : {}) };
}
const text = () => "const NEW_PORTRAITS=" + JSON.stringify(read()) + ";\n";
if (require.main === module) {
  fs.writeFileSync(path.join(DIR, "index.js"), text());
  const inv = Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, "desktop-preview/tools/runtime-profile/inventory.json"), "utf8"))), has = new Set(inv);
  const add = fs.readdirSync(DIR).map(f => "assets/portraits-new/" + f).filter(f => !has.has(f));
  require("child_process").execFileSync("node", [path.join(ROOT, "tools/qa/repin.js"), ...add], { stdio: ["ignore", "ignore", "inherit"] });
  const r = read(); console.log(r.cast.length + " cast, " + r.judges.length + " judges, " + r.retired.length + " retired");
}
module.exports = { read, text };
