"use strict";
// Visual baselines and their human approval (issue #53). A baseline image is only trusted when a person has approved exactly that file: baselines/approved.json holds the SHA-256 of every
// approved image with the approver's name and date. A new, changed or unapproved image is reported by the gate; nothing in the test run, the workflow or this module approves anything.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const DIR = path.join(__dirname, "..", "baselines"), MANIFEST = "approved.json";
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
function images(dir = DIR) { const out = []; const walk = d => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.png$/i.test(e.name)) out.push(p); } }; walk(dir); return out.sort(); }
function manifest(dir = DIR) { try { return JSON.parse(fs.readFileSync(path.join(dir, MANIFEST), "utf8")); } catch (e) { return { schema: 1, approved: {} }; } }
/** {files, unapproved:[rel], changed:[rel] (approved earlier, bytes differ now), stale:[rel] (approved but file gone)} */
function status(dir = DIR) {
  const m = manifest(dir).approved || {}, files = images(dir).map(f => path.relative(dir, f).split(path.sep).join("/")), r = { files, unapproved: [], changed: [], stale: [] };
  for (const rel of files) { const a = m[rel]; if (!a) r.unapproved.push(rel); else if (a.sha256 !== sha(path.join(dir, rel))) r.changed.push(rel); }
  for (const rel of Object.keys(m)) if (!files.includes(rel)) r.stale.push(rel); return r;
}
/** record that `by` has looked at these files; only called by approve.js on a person's command */
function approve(rels, by, dir = DIR) {
  if (!by || !String(by).trim()) throw new Error("approving needs the approver's name (--by NAME)");
  const m = manifest(dir); m.schema = 1; m.approved = m.approved || {}; const when = new Date().toISOString().slice(0, 10);
  for (const rel of rels) m.approved[rel] = { sha256: sha(path.join(dir, rel)), by: String(by).trim(), when };
  for (const rel of Object.keys(m.approved)) if (!fs.existsSync(path.join(dir, rel))) delete m.approved[rel];
  fs.writeFileSync(path.join(dir, MANIFEST), JSON.stringify(m, null, 1)); return m;
}
module.exports = { DIR, images, manifest, status, approve, sha };
