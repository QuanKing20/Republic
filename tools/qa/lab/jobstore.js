"use strict";
// Resumable runs. Every finished job is written to disk the moment it completes, keyed by the job description and by the exact code that
// ran it. After a crash, a closed window or a Ctrl-C, `--resume` reuses only results produced by the SAME game and QA source and runs the rest.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const PV = require("./provenance");
class JobStore {
  constructor(dir, stamp) { this.dir = dir; this.stamp = stamp || (PV.gameHash() + "-" + PV.qaHash()); fs.mkdirSync(dir, { recursive: true }); }
  key(job) { return crypto.createHash("sha1").update(JSON.stringify(job)).digest("hex").slice(0, 16); }
  file(job) { return path.join(this.dir, this.key(job) + ".json"); }
  get(job) { try { const x = JSON.parse(fs.readFileSync(this.file(job), "utf8")); return x.stamp === this.stamp && x.ok ? x : null; } catch (e) { return null; } }
  put(job, r) { if (!r || !r.ok) return; const tmp = this.file(job) + ".tmp"; fs.writeFileSync(tmp, JSON.stringify({ stamp: this.stamp, ok: true, job, res: r.res, ms: r.ms, wall: r.wall })); fs.renameSync(tmp, this.file(job)); }
  clear() { for (const f of fs.readdirSync(this.dir)) if (/\.(json|tmp)$/.test(f)) { try { fs.unlinkSync(path.join(this.dir, f)); } catch (e) { } } }
  /** how many jobs of a plan are already done by this code */
  count(jobs) { return jobs.filter(j => this.get(j)).length; }
  /** write/read a manifest so `resume` can say what it is resuming */
  manifest(m) { const f = path.join(this.dir, "_run.json"); if (m) { fs.writeFileSync(f, JSON.stringify(m)); return m; } try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return null; } }
}
module.exports = { JobStore };
