"use strict";
// CH78 read-only seed panel loader and invariants. The JSON panel is frozen before any run.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const PANEL_PATH = path.join(__dirname, "seed-panel.json");

function loadPanel(file = PANEL_PATH) {
  const raw = fs.readFileSync(file, "utf8");
  const panel = JSON.parse(raw);
  const sha256 = crypto.createHash("sha256").update(Buffer.from(raw.replace(/\r\n/g, "\n"), "utf8")).digest("hex");
  return { panel, raw, sha256, file };
}

function controls(panel) {
  return [
    { ...panel.policies.fixture601, id: "c601", kind: "control" },
    ...panel.policies.holdout.rows.map(r => ({ ...r, kind: "control", strategy: r.strategy })),
  ];
}

function jobsFor(panel, stageName) {
  const stage = panel.stages[stageName];
  if (!stage) throw Error("unknown stage " + stageName);
  const byId = new Map(panel.freshPanel.map(r => [r.id, r]));
  const allControls = controls(panel);
  const ctlById = new Map(allControls.map(r => [r.id, r]));
  const rows = [];
  const freshIds = stage.fresh === "all 24" ? panel.freshPanel.map(x => x.id) : stage.fresh;
  for (const id of freshIds) {
    const r = byId.get(id); if (!r) throw Error("missing fresh id " + id);
    const p = panel.policies[r.route]; if (!p) throw Error("missing policy route " + r.route);
    rows.push({ ...r, kind: "fresh", strategy: p.strategy, start: p.start, horizon: stage.horizon });
  }
  for (const id of stage.controls) {
    const r = ctlById.get(id); if (!r) throw Error("missing control id " + id);
    rows.push({ ...r, horizon: stage.horizon, start: r.start || (panel.policies[r.route] && panel.policies[r.route].start) });
  }
  return rows;
}

function validate(panel) {
  const errs = [];
  if (panel.schema !== "republic-ch78-seed-panel/1") errs.push("schema");
  const fresh = panel.freshPanel || [];
  if (new Set(fresh.map(r => r.id)).size !== fresh.length) errs.push("duplicate fresh id");
  if (new Set(fresh.map(r => r.sd)).size !== fresh.length) errs.push("duplicate fresh seed");
  if (fresh.length < 12) errs.push("need >=12 fresh seeds");
  if (new Set(fresh.map(r => r.st)).size < 3) errs.push("need >=3 states");
  if (new Set(fresh.map(r => r.pt)).size < 2) errs.push("need both parties");
  if (new Set(fresh.map(r => r.route)).size < 2) errs.push("need both career routes");
  const freshSeeds = new Set(fresh.map(r => Number(r.sd)));
  const ctlSeeds = panel.policies.holdout.rows.map(r => Number(r.sd)).concat([Number(panel.policies.fixture601.sd)]);
  for (const s of ctlSeeds) if (freshSeeds.has(s)) errs.push("fresh seed overlaps control " + s);
  if (freshSeeds.size !== fresh.length) errs.push("fresh seeds not distinct");
  for (const [name, stage] of Object.entries(panel.stages || {})) {
    if (!Number.isInteger(stage.horizon) || stage.horizon <= 0) errs.push(name + " horizon");
    const freshIds = stage.fresh === "all 24" ? fresh.map(r => r.id) : stage.fresh;
    if (!freshIds.length) errs.push(name + " no fresh rows");
    for (const id of freshIds) if (!fresh.some(r => r.id === id)) errs.push(name + " unknown fresh " + id);
    for (const id of stage.controls) if (!controls(panel).some(r => r.id === id)) errs.push(name + " unknown control " + id);
  }
  if (errs.length) throw Error("invalid CH78 panel: " + errs.join("; "));
  return {
    fresh: fresh.length, seeds: fresh.length, states: [...new Set(fresh.map(r => r.st))].sort(),
    parties: [...new Set(fresh.map(r => r.pt))].sort(), routes: [...new Set(fresh.map(r => r.route))].sort(),
    controls: controls(panel).length, stages: Object.keys(panel.stages),
  };
}

module.exports = { PANEL_PATH, loadPanel, jobsFor, validate, controls };
