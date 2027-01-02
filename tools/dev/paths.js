"use strict";
// Where shared, regenerable development resources live. Nothing here is part of the game or of a save.
// The owner keeps large caches and artwork on D:; if that volume is absent (CI, another machine) everything falls back
// to a project-local folder so the tools still work.
const fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.resolve(__dirname, "../..");
const CENTRAL = "D:\\Documents\\Federalis\\Federalis-Resources";
function pick() {
  if (process.env.FEDERALIS_RESOURCES) return process.env.FEDERALIS_RESOURCES;
  try { if (process.platform === "win32" && fs.existsSync("D:\\")) return CENTRAL; } catch (e) { }
  return path.join(ROOT, "resources");
}
const BASE = pick();
const DIRS = { base: BASE, reports: path.join(BASE, "reports"), logs: path.join(BASE, "logs"), locks: path.join(BASE, "locks"), cache: path.join(BASE, "cache") };
function ensure() { for (const d of Object.values(DIRS)) fs.mkdirSync(d, { recursive: true }); return DIRS; }
// A path is "public" when it is inside the project; everything else is collapsed before anything is published.
function redact(text) {
  if (typeof text !== "string") return text;
  const user = os.userInfo().username;
  let s = text.split(ROOT).join("<project>").split(BASE).join("<resources>");
  s = s.split(os.homedir()).join("<home>");
  if (user && user.length > 2) s = s.replace(new RegExp(user.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"), "<user>");
  s = s.replace(/\b[A-Z]:\\\\?[^"'\s]*/g, m => (m.startsWith("<") ? m : "<path>"));
  s = s.replace(/\b[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}\b/gi, "<id>");
  return s;
}
module.exports = { ROOT, CENTRAL, BASE, DIRS, ensure, redact, pick };
