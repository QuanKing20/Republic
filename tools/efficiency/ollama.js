"use strict";

const fs = require("node:fs"), path = require("node:path");
const { execFileSync } = require("node:child_process");
const { performance } = require("node:perf_hooks");
const MODELS = ["qwen3.5:9b", "qwen3-vl:8b-instruct", "mimo-v2.6:9b", "embeddinggemma:latest"];
const FIXTURES = [
  { name: "gate-triage", prompt: "Current head is B. Regression passed on A; Windows passed on B; integrated simulation on B was skipped and is required. Return decision (hold or pass) and reason (stale_and_skipped, no_issue or windows_failed).", answer: {decision:"hold",reason:"stale_and_skipped"} },
  { name: "test-navigation", prompt: "A save reload restores the player but loses queued events. Available files: tests/autosave.test.js, tests/election.test.js, tools/ci/shard.js. Return file (one path) and strategy (round_trip or static_scan).", answer: {file:"tests/autosave.test.js",strategy:"round_trip"} },
  { name: "ci-extraction", prompt: "Shard logs: #1 42 passed, #2 missing, #3 51 passed, #4 20 passed and 1 failed. Return passes (integer), failures (integer), missing (integer shard number).", answer:{passes:113,failures:1,missing:2} },
  { name:"desktop-wizard", image:"QA/screenshots/ui/menu/new-1280.png", prompt:"Read the current highlighted setup step, the starting age and the total number of steps from the screenshot. Return step (string with exact capitalization), age (integer) and stepCount (integer).", answer:{step:"Identity",age:53,stepCount:6} }
];
async function api(endpoint, data) {
  const response = await fetch("http://127.0.0.1:11434/api/" + endpoint, {
    redirect: "error", ...(data === undefined ? {} : {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)})
  });
  if (!response.ok) throw Error("Ollama " + endpoint + " HTTP " + response.status);
  return response.json();
}
const gpu = () => {
  try { return Number(execFileSync("nvidia-smi",["--query-gpu=memory.used","--format=csv,noheader,nounits"],{encoding:"utf8",stdio:["ignore","pipe","ignore"]}).split(/\s+/)[0]); }
  catch { return null; }
};
const ms = n => Number.isSafeInteger(n) && n >= 0 ? Math.round(n / 1e6 * 1000) / 1000 : null;
function telemetry(r) {
  return { backendMs:ms(r.total_duration), loadMs:ms(r.load_duration), prefillMs:ms(r.prompt_eval_duration), inferenceMs:ms(r.eval_duration),
    inputTokens:Number.isSafeInteger(r.prompt_eval_count) ? r.prompt_eval_count : null, outputTokens:Number.isSafeInteger(r.eval_count) ? r.eval_count : null };
}

async function bench(repeats) {
  const [{models}, version, running] = await Promise.all([api("tags"),api("version"),api("ps")]);
  if (running.models.length) throw Error("An Ollama model is already loaded. Run during an idle window.");
  const rows = [];
  for (const name of MODELS) {
    const model = models.find(m => m.name === name);
    if (!model) { rows.push({name, status:"not-installed"}); continue; }
    const embedding = name.startsWith("embeddinggemma:");
    try {
      for (let repeat = 1; repeat <= repeats; repeat++) {
        for (const fixture of embedding ? [{name:"save-retrieval"}] : FIXTURES) {
          const start = performance.now();
          const baselineVramMiB = gpu();
          let peak = baselineVramMiB;
          const sampling = setInterval(() => { const sample = gpu(); if (sample !== null) peak = Math.max(peak ?? 0,sample); }, 500);
          let result, quality, schemaValid;
          try {
            if (embedding) {
              result = await api("embed",{model:name,input:["How do I check save and load preserves queued events?", "Autosave reload round trip for event queues", "Congressional floor votes and caucus thresholds", "Portrait GPU batch cropping and face framing"],truncate:false,keep_alive:"2m"});
              const [q,...docs] = result.embeddings ?? [];
              schemaValid = Array.isArray(q) && q.length > 0 && docs.length === 3 && [q,...docs].every(v => Array.isArray(v) && v.length === q.length && v.every(Number.isFinite));
              const scores = schemaValid ? docs.map(v => v.reduce((sum,x,i) => sum+x*q[i],0)) : [];
              quality = schemaValid && scores[0] > Math.max(...scores.slice(1));
            } else {
              const properties = Object.fromEntries(Object.entries(fixture.answer).map(([key,value]) => [key,{type:typeof value === "number" ? "integer":"string"}]));
                            const format = {type:"object",properties,required:Object.keys(properties),additionalProperties:false};
              const images = fixture.image ? [fs.readFileSync(path.resolve(__dirname,"../..",fixture.image)).toString("base64")] : undefined;
              result = await api("generate",{model:name,prompt:fixture.prompt+" Return JSON matching this schema: "+JSON.stringify(format),
                images,stream:false,think:false,keep_alive:"2m",format,options:{num_ctx:4096,seed:20261207,temperature:0}});
              let value;
              try { value = JSON.parse(result.response); } catch { value = null; }
              schemaValid = !!value && typeof value === "object" && Object.keys(value).length === Object.keys(properties).length &&
                Object.keys(properties).every(k => typeof fixture.answer[k] === "number" ? Number.isSafeInteger(value[k]) : typeof value[k] === "string");
              quality = schemaValid && Object.entries(fixture.answer).every(([k,v]) => value[k] === v);
            }
          } finally { clearInterval(sampling); }
          const wallMs = Math.round(performance.now() - start);
          const currentVram = gpu();
          if (currentVram !== null) peak = Math.max(peak ?? 0,currentVram);
          const current = (await api("ps")).models.find(m => m.name === name);
          rows.push({name,digest:model.digest,workload:fixture.name,repeat,schemaValid,quality,wallMs,baselineVramMiB,peakSampledVramMiB:peak,modelVramBytes:current?.size_vram ?? null,...telemetry(result)});
        }
      }
    } catch {
      rows.push({name,digest:model.digest,status:"request-failed"});
    } finally {
      // Unload only the exact model this idle-window benchmark requested.
      if ((await api("ps")).models.some(m => m.name === name)) await api("generate",{model:name,keep_alive:0,stream:false});
    }
  }
  return {protocol:2,version:version.version,rows};
}

if (require.main === module) {
  const repeats = Number(process.argv[2] ?? 3);
  if (!Number.isSafeInteger(repeats) || repeats < 1 || repeats > 20) throw Error("Supply 1–20 repetitions");
  bench(repeats).then(x => {
    if (process.argv.includes("--record")) require("./usage").recordBenchmark(x.rows);
    console.log(JSON.stringify(x,null,2));
    if (x.rows.some(r => r.status)) process.exitCode = 1;
  }).catch(e => { console.error(e.message); process.exitCode = 1; });
}
module.exports = {telemetry};
