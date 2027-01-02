"use strict";
// Local, opt-in traces only. They can contain rendered game state and network data;
// never capture real player sessions or place traces in the tracked repository/report tree.
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.resolve(__dirname, "../../..");

function inside(root, candidate) {
  const rel = path.relative(root, candidate);
  return rel === "" || (!rel.startsWith(".." + path.sep) && rel !== ".." && !path.isAbsolute(rel));
}

async function startFailureTrace(context, { directory, width, height, seed, warn = () => {} } = {}) {
  if (!directory) return { finish: async () => null };
  let dest;
  try {
    if (!path.isAbsolute(directory)) throw new Error("use an absolute private trace directory outside the repository");
    dest = path.resolve(directory);
    if (inside(ROOT, dest)) throw new Error("trace directory must be outside the repository");
    fs.mkdirSync(dest, { recursive: true, mode: 0o700 });
    dest = fs.realpathSync(dest);
    if (inside(fs.realpathSync(ROOT), dest)) throw new Error("trace directory resolves inside the repository");
    await context.tracing.start({ screenshots: true, snapshots: true, sources: false });
  } catch (error) {
    warn("GUI tracing unavailable: " + error.message);
    return { finish: async () => null };
  }
  let finished = false;
  return { async finish(failed) {
    if (finished) return null;
    finished = true;
    let session;
    try {
      if (!failed) { await context.tracing.stop(); return null; }
      const slug = [width, height, seed].map(v => Number.isSafeInteger(v) ? String(v) : "unknown").join("-");
      session = fs.mkdtempSync(path.join(dest, "federalis-gui-" + slug + "-"));
      const file = path.join(session, "trace.zip");
      await context.tracing.stop({ path: file });
      fs.chmodSync(file, 0o600);
      return file;
    } catch (error) {
      if (session) fs.rmSync(session, { recursive: true, force: true });
      warn("GUI trace could not be saved: " + error.message);
      return null;
    }
  }};
}
module.exports = { startFailureTrace };
