"use strict";
// Resumable runs. Every finished job is written to disk the moment it completes, keyed by the job description and by the exact code that
// ran it. After a crash, a closed window or a Ctrl-C, `--resume` reuses only results produced by the SAME game and QA source and runs the rest.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const PV = require("./provenance");
/** JSON with sorted object keys: the same job described with its keys in another order is the same job */
function canon(v) { return JSON.stringify(v, (k, x) => (x && typeof x === "object" && !Array.isArray(x)) ? Object.fromEntries(Object.keys(x).sort().map(n => [n, x[n]])) : x); }
let seq = 0;
/** write atomically under a name no other process or call can share, so two runs in one folder cannot clobber each other's partial file */
function writeAtomic(file, text) {
  const tmp = file + "." + process.pid + "." + (++seq) + "." + crypto.randomBytes(4).toString("hex") + ".tmp";
  try { fs.writeFileSync(tmp, text, { flag: "wx" }); fs.renameSync(tmp, file); } catch (e) { try { fs.unlinkSync(tmp); } catch (_) { } throw e; }
}
class JobStore {
  // The default stamp names the exact game, QA tools and tests, and the Node that ran the job; a result is reused only when all agree.
  constructor(dir, stamp) { this.dir = dir; this.stamp = stamp || (PV.gameHash() + "-" + PV.qaHash() + "-" + process.version); fs.mkdirSync(dir, { recursive: true }); }
  key(job) { return crypto.createHash("sha256").update(canon(job)).digest("hex").slice(0, 32); }
  file(job) { return path.join(this.dir, this.key(job) + ".json"); }
  /** a stored result is returned only if it was a success, produced by the same code, and for exactly this job (never trust the file name alone) */
  get(job) { try { const x = JSON.parse(fs.readFileSync(this.file(job), "utf8")); return x.stamp === this.stamp && x.ok === true && canon(x.job) === canon(job) ? x : null; } catch (e) { return null; } }
  put(job, r) { if (!r || !r.ok) return; writeAtomic(this.file(job), JSON.stringify({ stamp: this.stamp, ok: true, job, res: r.res, ms: r.ms, wall: r.wall })); }
  clear() { for (const f of fs.readdirSync(this.dir)) if (/\.(json|tmp)$/.test(f)) { try { fs.unlinkSync(path.join(this.dir, f)); } catch (e) { } } }
  /** how many jobs of a plan are already done by this code */
  count(jobs) { return jobs.filter(j => this.get(j)).length; }
  /** write/read a manifest so `resume` can say what it is resuming */
  manifest(m) { const f = path.join(this.dir, "_run.json"); if (m) { writeAtomic(f, JSON.stringify(m)); return m; } try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return null; } }
}
module.exports = { JobStore, canon };
