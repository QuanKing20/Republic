"use strict";
// Child process: runs one job and sends the JSON result to the parent. A crash or hang in one job never affects the others.
const { playthrough } = require("./play/run");
const { determinism, migrations } = require("./play/determinism");
process.on("message", job => {
  const t0 = Date.now(); let res;
  try {
    if (job.type === "play") res = playthrough(job.spec);
    else if (job.type === "determinism") res = determinism(job.spec);
    else if (job.type === "migrations") res = migrations(job.spec);
    else if (job.type === "perf") res = require("./lab/perf").measure(job.spec);
    else throw new Error("unknown job type " + job.type);
    process.send({ ok: true, job, res, ms: Date.now() - t0 }, () => process.exit(0));
  } catch (e) { process.send({ ok: false, job, error: String(e && e.stack || e), ms: Date.now() - t0 }, () => process.exit(0)); }
});
