"use strict";
// Re-pin desktop-preview after an edit to a shipped file: rewrites the sha256 of every changed file in
// tools/runtime-profile/inventory.json and the INVENTORY_SHA that launch.cjs checks. Adds no files and removes none.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const root = path.join(__dirname, "..", "..", "..", "desktop-preview"), sha = b => crypto.createHash("sha256").update(b).digest("hex");
const invPath = path.join(root, "tools/runtime-profile/inventory.json"), launchPath = path.join(root, "tools/runtime-profile/launch.cjs");
const raw = fs.readFileSync(invPath, "utf8"), inv = JSON.parse(raw);
if (JSON.stringify(inv, null, 2) + (raw.endsWith("\n") ? "\n" : "") !== raw) throw new Error("inventory.json formatting is not the expected 2-space JSON; refusing to rewrite it");
let changed = 0;
for (const f of Object.keys(inv)) { const h = sha(fs.readFileSync(path.join(root, f))); if (h !== inv[f]) { inv[f] = h; changed++; } }
const out = JSON.stringify(inv, null, 2) + (raw.endsWith("\n") ? "\n" : "");
fs.writeFileSync(invPath, out);
const launch = fs.readFileSync(launchPath, "utf8"), next = launch.replace(/const INVENTORY_SHA="[0-9a-f]{64}"/, `const INVENTORY_SHA="${sha(out)}"`);
if (next === launch && changed) throw new Error("INVENTORY_SHA not found in launch.cjs");
fs.writeFileSync(launchPath, next);
console.log(`${changed} file hash(es) updated; inventory sha ${sha(out)}`);
