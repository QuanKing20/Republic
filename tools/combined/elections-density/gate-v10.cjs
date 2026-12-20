"use strict";
// Runs the unmodified V10 civic gate (tools/combined/v10-civic.cjs) against a V12 package, changing only its one expectation that the
// Race board lists four facts: V12 lists two (cycle, name recognition) because funds and schedule slots are stated once, in the top bar
// and the race header. Everything else in that gate (overflow, legends, plates, save unchanged) runs as written.
//   node tools/combined/elections-density/gate-v10.cjs <packageRoot>
const fs = require("node:fs"), path = require("node:path"), Module = require("node:module");
const file = path.join(__dirname, "..", "v10-civic.cjs"), src = fs.readFileSync(file, "utf8");
const from = 'expected:[String(NEXTY()),hqMoney(G.cash),Math.round(pwNid())+"%",String(G.cap)]', to = 'expected:[String(NEXTY()),Math.round(pwNid())+"%"]';
if (src.split(from).length !== 2) throw Error("v10-civic.cjs changed: expectation not found exactly once");
const m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src.replace(from, to), file);
