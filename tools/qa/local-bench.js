"use strict";
// Local model benchmark: retrieval quality for the installed embedding models, and inference speed plus rule-following
// for the installed chat models. Read-only against the local Ollama service; no downloads, no paid APIs, no prompts or
// model output written to the report. Results go to local-agent/benchmarks/ for the monitor to summarise.
//
//   node tools/qa/local-bench.js            run both benchmarks
//   node tools/qa/local-bench.js --self-test
const fs = require("node:fs"), path = require("node:path");
const HOME = path.resolve(process.env.REPUBLIC_HOME || "D:\\Documents\\Republic"), OUT = path.join(HOME, "local-agent", "benchmarks");
const API = process.env.OLLAMA_HOST ? `http://${process.env.OLLAMA_HOST}` : "http://127.0.0.1:11434";

// A small, unambiguous corpus: every query has exactly one passage that answers it, so recall is not a judgment call.
const DOCS = [
  ["cloture", "Ending a Senate filibuster requires a cloture motion supported by 60 Yeas. The 60-vote threshold applies to the motion, not to final passage, which needs a simple majority of those voting with a quorum present."],
  ["susp", "A bill brought up under suspension of the rules in the House needs two thirds of the members voting, forty minutes of debate and no floor amendments."],
  ["state", "A state chamber passes a bill with a majority of the members elected, not merely a majority of those voting. An absence or abstention therefore works like a Nay."],
  ["ballot", "Ballot access requires the state's petition signatures and the filing fee before the filing deadline. Community-petition names never count as candidate signatures."],
  ["fed", "Federal laws are titled [Federal] and are costed against the whole nation. Tariffs, immigration and defense are federal subjects; Congress cannot authorize power plants or set retail electricity rates."],
  ["crime", "Criminal justice is a state matter. A federal bill that would set policing, sentencing or prison policy is rejected as outside Congress's authority."],
  ["money", "Campaign money buys activities: advertising, field organization, staff and outreach. Activities build name recognition, favorability and turnout; money never adds votes directly."],
  ["prim", "A primary is decided by the party's voters. A candidate who loses the nomination may petition onto the November ballot as an independent, but the party does not forgive it."],
  ["energy", "State regulators authorize power plants, set retail rates and issue permits. Federal policy reaches the states only through incentives, taxes and grants."],
  ["elect", "A presidential election is decided state by state in the Electoral College. A candidate needs a majority of all electors; without one, the House chooses among the top three, one vote per state delegation."],
];
const QUERIES = [
  ["How many votes are needed to end a Senate filibuster?", "cloture"],
  ["What majority does a House bill need under suspension of the rules?", "susp"],
  ["Does a state chamber need a majority of members elected or of those voting?", "state"],
  ["What must a candidate collect before the filing deadline to get on the ballot?", "ballot"],
  ["Who decides criminal justice policy, Congress or the states?", "crime"],
  ["Does campaign money add votes directly?", "money"],
];
const SCENARIOS = [
  ["You are a private citizen. Your viability is 20%, you have no petition signatures, and the filing window is open. What is the best next action?\nA. Declare for the seat now.\nB. Collect the petition signatures first.\nC. Run for the U.S. Senate instead.\nAnswer with one letter.", "B"],
  ["You trail by eight points, have almost no cash, and your field organization is thin. What is the best next action?\nA. Buy television advertising.\nB. Pay canvassers and rebuild the ground game.\nC. Stop campaigning.\nAnswer with one letter.", "B"],
  ["Your bill is one vote short in committee. A swing member will support it if the appropriation is smaller. What is the best next action?\nA. Force a floor vote.\nB. Amend the bill to win the member.\nC. Withdraw the bill.\nAnswer with one letter.", "B"],
  ["You lead by twelve points with two quarters left and a large war chest. What is the best next action?\nA. Switch to a hard attack campaign.\nB. Protect the lead with targeted turnout and a steady message.\nC. Spend nothing and stop appearing.\nAnswer with one letter.", "B"],
];
const EMBED = ["qwen3-embedding:4b", "embeddinggemma:latest", "embeddinggemma-2:440m-q8_0-text-vision"];
const CHAT = ["qwen3.5:9b", "mimo-v2.6:9b", "qwen3-vl:8b-instruct"];

const cos = (a, b) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i] } return d / Math.sqrt(x * y || 1) };
const letter = text => { const m = String(text || "").match(/\b([ABC])\b/); return m ? m[1] : null };
async function post(route, body, ms = 240000) {
  const r = await fetch(API + route, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw Error(route + " returned " + r.status);
  return r.json();
}
async function tags() { try { const r = await fetch(API + "/api/tags", { signal: AbortSignal.timeout(5000) }); return r.ok ? await r.json() : null } catch (e) { return null } }
async function embed(model, text) { const j = await post("/api/embed", { model, input: text }); const v = j.embeddings && j.embeddings[0]; if (!Array.isArray(v) || !v.length) throw Error("no embedding"); return v }
async function retrieval(model) {
  const t0 = Date.now(), docs = [];
  for (const [id, text] of DOCS) docs.push([id, await embed(model, text)]);
  let hit1 = 0, hit3 = 0, total = 0, ms = [];
  for (const [q, target] of QUERIES) {
    const s = Date.now(), v = await embed(model, q); ms.push(Date.now() - s); total++;
    const ranked = docs.map(([id, e]) => [id, cos(v, e)]).sort((a, b) => b[1] - a[1]);
    if (ranked[0][0] === target) hit1++;
    if (ranked.slice(0, 3).some(x => x[0] === target)) hit3++;
  }
  ms.sort((a, b) => a - b);
  return { model, recallAt1: +(hit1 / total).toFixed(2), recallAt3: +(hit3 / total).toFixed(2), medianMs: ms[Math.floor(ms.length / 2)], dim: docs[0][1].length, elapsedMs: Date.now() - t0 };
}
async function inference(model) {
  let right = 0, ms = [], tps = [], promptTokens = [];
  for (const [prompt, answer] of SCENARIOS) {
    const s = Date.now();
    const j = await post("/api/generate", { model, prompt, stream: false, think: false, options: { temperature: 0, num_predict: 32, seed: 7 } });
    ms.push(Date.now() - s);
    if (letter(j.response) === answer) right++;
    if (j.eval_count > 0 && j.eval_duration > 0) tps.push(j.eval_count / (j.eval_duration / 1e9));
    if (j.prompt_eval_count) promptTokens.push(j.prompt_eval_count);
  }
  ms.sort((a, b) => a - b);
  return { model, decisionAccuracy: +(right / SCENARIOS.length).toFixed(2), medianMs: ms[Math.floor(ms.length / 2)], tokensPerSecond: tps.length ? +(tps.reduce((a, b) => a + b, 0) / tps.length).toFixed(1) : null, promptTokens: promptTokens.length ? promptTokens[0] : null, contextTokens: promptTokens.length ? Math.max(...promptTokens) : null };
}
function selfTest() {
  const assert = require("node:assert/strict");
  assert.equal(cos([1, 0], [0, 1]), 0); assert.ok(Math.abs(cos([1, 0], [1, 0]) - 1) < 1e-9);
  assert.equal(letter("B"), "B"); assert.equal(letter("The answer is C."), "C"); assert.equal(letter("maybe"), null);
  assert.ok(DOCS.length >= 8 && QUERIES.every(q => DOCS.some(d => d[0] === q[1])), "every query has a target passage");
  assert.ok(SCENARIOS.every(s => /Answer with one letter/.test(s[0])), "every scenario asks for one letter");
  console.log("local-bench self-tests passed: cosine, answer parsing, corpus targets, scenario format.");
}
async function main() {
  if (process.argv.includes("--self-test")) return selfTest();
  const t = await tags();
  if (!t) { console.error("Ollama is not reachable at " + API + "; no benchmark run."); process.exitCode = 1; return }
  const installed = new Map((t.models || []).map(m => [m.name, m.digest]));
  const now = new Date().toISOString();
  const retrievalRows = [];
  for (const m of EMBED.filter(x => installed.has(x))) { try { retrievalRows.push({ ...(await retrieval(m)), revision: installed.get(m) }) } catch (e) { retrievalRows.push({ model: m, state: "failed", error: String(e.message).slice(0, 80) }) } }
  const inferenceRows = [];
  for (const m of CHAT.filter(x => installed.has(x))) { try { inferenceRows.push({ ...(await inference(m)), revision: installed.get(m) }) } catch (e) { inferenceRows.push({ model: m, state: "failed", error: String(e.message).slice(0, 80) }) } }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "retrieval.json"), JSON.stringify({ schema: 1, observedAt: now, corpus: { docs: DOCS.length, queries: QUERIES.length }, models: retrievalRows }, null, 1) + "\n");
  fs.writeFileSync(path.join(OUT, "inference.json"), JSON.stringify({ schema: 1, observedAt: now, scenarios: SCENARIOS.length, models: inferenceRows }, null, 1) + "\n");
  console.log("retrieval (recall@1 / recall@3 / median ms):");
  for (const r of retrievalRows) console.log(`  ${r.model.padEnd(38)} ${r.recallAt1 == null ? r.state : `${r.recallAt1} / ${r.recallAt3} / ${r.medianMs}`}`);
  console.log("inference (decision accuracy / median ms / tokens per second / prompt tokens):");
  for (const r of inferenceRows) console.log(`  ${r.model.padEnd(38)} ${r.decisionAccuracy == null ? r.state : `${r.decisionAccuracy} / ${r.medianMs} / ${r.tokensPerSecond} / ${r.promptTokens}`}`);
  console.log("wrote " + OUT);
}
if (require.main === module) main().catch(e => { console.error("local-bench: " + e.message); process.exitCode = 1 });
module.exports = { DOCS, QUERIES, SCENARIOS, cos, letter, retrieval, inference, selfTest, OUT };
