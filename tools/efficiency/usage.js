"use strict";

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const http = require("node:http");
const {performance} = require("node:perf_hooks");
const {spawnSync} = require("node:child_process");
const { randomUUID, createHash } = require("node:crypto");

const lanes = ["claude1","claude2","work","freebuff","local"];
const providers = {claude1:"claude",claude2:"claude",work:"work",freebuff:"freebuff",local:"ollama"};
const billing = ["subscription","api","free","local","unknown"];
const units = ["wallMs","backendMs","apiWaitMs","inferenceMs","prefillMs","loadMs","toolMs","testMs","inputTokens","outputTokens",
  "cacheReadTokens","cacheWriteTokens","totalTokens","errors","retryAttemptsObserved","estimatedUsd","billedApiUsd","credits","allowanceUsedPct"];
const bounded = (n, integer = false) => typeof n === "number" && Number.isFinite(n) && n >= 0 &&
  n <= Number.MAX_SAFE_INTEGER && (!integer || Number.isSafeInteger(n));
function validate(m, lane, source) {
  if (!m || Object.getPrototypeOf(m) !== Object.prototype || !billing.includes(m.billing) ||
      (lane === "work" && !["subscription","unknown"].includes(m.billing)) ||
      (lane === "local" && m.billing !== "local") ||
      Object.keys(m).length < 2 || Object.entries(m).some(([k,v]) => k !== "billing" &&
      (!units.includes(k) || !bounded(v,/Tokens$|^errors$|^retry/.test(k)) ||
        (k === "allowanceUsedPct" && v > 100) || (k === "billedApiUsd" && m.billing !== "api")))) {
    throw Error("Invalid usage fields or billing class");
  }
  return {version:1,day:new Date().toISOString().slice(0,10),provider:providers[lane],source,...m};
}
function fromOtel(payload, mode) {
  if (!Array.isArray(payload?.resourceLogs)) throw Error("Invalid OTLP envelope");
  const observations = [];
  let ignored = 0;
  for (const resource of payload.resourceLogs) for (const scope of resource.scopeLogs) for (const row of scope.logRecords) {
    const attrs = new Map((row.attributes ?? []).map(({key,value}) => [key,value]));
    const str = k => attrs.get(k)?.stringValue;
    const number = k => {
      const v = attrs.get(k);
      if (typeof v?.doubleValue === "number") return v.doubleValue;
      if (typeof v?.intValue === "number" || /^\d+$/.test(v?.intValue ?? "")) return Number(v.intValue);
      if (/^\d+(?:\.\d+)?$/.test(v?.stringValue ?? "")) return Number(v.stringValue);
      return undefined;
    };
    const event = str("event.name") ?? row.body?.stringValue?.replace(/^claude_code\./,"");
    const m = {billing:mode};
    const add = (key, field) => { const n = number(field); if (n !== undefined) m[key] = n; };
    switch (event) {
      case "api_request":
        for (const [k,v] of Object.entries({apiWaitMs:"duration_ms",inputTokens:"input_tokens",outputTokens:"output_tokens",
          cacheReadTokens:"cache_read_tokens",cacheWriteTokens:"cache_creation_tokens",estimatedUsd:"cost_usd"})) add(k,v);
        if (m.estimatedUsd === undefined && number("cost_usd_micros") !== undefined) m.estimatedUsd = number("cost_usd_micros") / 1e6;
        if (["inputTokens","outputTokens","cacheReadTokens","cacheWriteTokens"].every(k => k in m)) {
          m.totalTokens = m.inputTokens + m.outputTokens + m.cacheReadTokens + m.cacheWriteTokens;
        }
        break;
      case "api_error":
        m.errors = 1;
        add("apiWaitMs","duration_ms");
        if (number("attempt") > 1) m.retryAttemptsObserved = 1;
        break;
      case "tool_result":
        add("toolMs","duration_ms");
        if (str("success") === "false" || attrs.get("success")?.boolValue === false) m.errors = 1;
        break;
      default: ignored++; continue;
    }
    if (Object.keys(m).length === 1) { ignored++; continue; }
    // Replay keys stay in memory. Hash the event structure, never persist IDs or raw payload.
    observations.push({m,key:createHash("sha256").update(JSON.stringify(row)).digest("hex")});
  }
  return {observations,ignored};
}
function dir(lane) {
  if (!lanes.includes(lane)) throw Error("Unknown usage lane");
  const base = process.env.LOCALAPPDATA || path.join(os.homedir(),".local","state");
  return path.join(base,"Federalis","Efficiency","usage-v1",lane);
}
const filename = /^\d{4}-\d{2}-\d{2}_[a-f0-9-]{36}\.json$/;
function prune(root, today = Date.now()) {
  if (!fs.existsSync(root)) return [];
  const cutoff = new Date(today - 29 * 86400000).toISOString().slice(0,10);
  return fs.readdirSync(root,{withFileTypes:true}).filter(e => e.isFile() && filename.test(e.name)).map(e => e.name).sort().filter(name => {
    if (name.slice(0,10) >= cutoff) return true;
    fs.rmSync(path.join(root,name),{force:true});
    return false;
  });
}
function record(root, m) {
  fs.mkdirSync(root,{recursive:true,mode:0o700});
  const id = m.day + "_" + randomUUID();
  const tmp = path.join(root,id + ".tmp");
  fs.writeFileSync(tmp,JSON.stringify(m) + "\n",{flag:"wx",mode:0o600});
  fs.renameSync(tmp,path.join(root,id + ".json"));
}
function report(root,lane) {
  const groups = new Map();
  for (const name of prune(root)) {
    const {version,day,provider,source,...m} = JSON.parse(fs.readFileSync(path.join(root,name),"utf8"));
    validate(m,lane,source);
    if (version !== 1 || day !== name.slice(0,10) || provider !== providers[lane] || !["manual","otlp","benchmark"].includes(source)) throw Error("Invalid stored usage record");
    const key = [provider,source,m.billing].join("/");
    if (!groups.has(key)) groups.set(key,{provider,source,billing:m.billing,observations:0,metrics:{}});
    const g = groups.get(key);
    g.observations++;
    for (const key of units) if (key in m) {
      const v = g.metrics[key] ??= {count:0,min:m[key],max:m[key]};
      v.count++;
      v.min = Math.min(v.min,m[key]); v.max = Math.max(v.max,m[key]);
      if (key !== "allowanceUsedPct") v.sum = (v.sum ?? 0) + m[key];
    }
  }
  return {retentionDays:30,groups:[...groups.values()],note:"Missing fields are unmeasured. Durations can overlap. Manual periods must be disjoint. Estimates are separate from bills."};
}
function serve(lane, port, mode) {
  if (!["claude1","claude2"].includes(lane) || !Number.isInteger(port) || port < 1024 || port > 65535 ||
      !["subscription","api","unknown"].includes(mode)) throw Error("Supply a Claude lane, local port and billing class");
  const server = receiver(dir(lane),lane,mode);
  server.listen(port,"127.0.0.1",() => console.log("Local Claude OTLP receiver ready"));
}
function receiver(root,lane,mode) {
  const seen = new Set();
  prune(root);
  const cleanup = setInterval(() => { try { prune(root); } catch { console.error("Usage retention sweep failed"); } }, 3600000);
  cleanup.unref();
  const server = http.createServer(async (req,res) => {
    if (req.url !== "/v1/logs" || req.method !== "POST" || req.headers.host !== "127.0.0.1:" + server.address().port ||
        req.headers.origin || req.headers["content-type"]?.split(";")[0] !== "application/json") { res.writeHead(400).end(); return; }
    try {
      const chunks = [];
      let bytes = 0;
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes > 2 * 1024 * 1024) { res.writeHead(413).end(); return; }
        chunks.push(chunk);
      }
      const {observations,ignored} = fromOtel(JSON.parse(Buffer.concat(chunks)),mode);
      const safe = observations.map(({m,key}) => [validate(m,lane,"otlp"),key]);
      for (const [m,key] of safe) {
        if (seen.has(key)) continue;
        record(root,m);
        seen.add(key);
        if (seen.size > 10000) seen.delete(seen.values().next().value);
      }
      if (ignored) console.error("OTLP events excluded by numeric policy:",ignored);
      res.writeHead(200,{"Content-Type":"application/json"}).end("{}");
    } catch { console.error("OTLP input rejected or storage failed"); res.writeHead(400).end(); }
  });
  server.on("close",()=>clearInterval(cleanup));
  return server;
}

function recordBenchmark(rows) {
  const lane = "local", root = dir(lane);
  prune(root);
  for (const row of rows) {
    if (row.status === "not-installed") continue;
    const m = {billing:"local"};
    if (row.status) m.errors = 1;
    for (const k of ["wallMs","backendMs","inferenceMs","prefillMs","loadMs","inputTokens","outputTokens"]) if (row[k] !== null && row[k] !== undefined) m[k] = row[k];
    if ("inputTokens" in m && "outputTokens" in m) m.totalTokens = m.inputTokens + m.outputTokens;
    record(root,validate(m,lane,"benchmark"));
  }
}

function statusline(data) {
  const cost = data.cost ?? {};
  const fields = [["session ms",cost.total_duration_ms],["API wait ms",cost.total_api_duration_ms],
    ["input tokens",data.context_window?.total_input_tokens],["output tokens",data.context_window?.total_output_tokens],
    ["last cache read tokens",data.context_window?.current_usage?.cache_read_input_tokens],
    ["last cache write tokens",data.context_window?.current_usage?.cache_creation_input_tokens]];
  return fields.filter(([,n]) => bounded(n)).map(([key,n]) => key + " " + n).join(" | ");
}
function main([action,lane,value,mode,...rest]) {
  if (action === "statusline") { console.log(statusline(JSON.parse(fs.readFileSync(0,"utf8")))); return; }
  if (action === "serve") { serve(lane,Number(value),mode); return; }
  const root = dir(lane);
  if (action === "test") {
    const files = [value,mode,...rest].filter(x=>x!==undefined);
    if (!files.length || files.some(x=>!/^tests[\\/][\w./\\-]+\.test\.js$/.test(x) || x.split(/[\/\\]/).includes(".."))) throw Error("Supply explicit paths under tests/");
    const start = performance.now();
    const result = spawnSync(process.execPath,["--test",...files],{cwd:path.resolve(__dirname,"../.."),stdio:"inherit",windowsHide:true});
    const testMs = Math.round(performance.now()-start);
    const m = validate({billing:lane==="local" ? "local":"unknown",testMs,errors:Number(result.status!==0)},lane,"manual");
    prune(root); record(root,m); process.exitCode = result.status ?? 1;
    return;
  }
  if (action === "manual") {
    const safe = validate(JSON.parse(fs.readFileSync(0,"utf8")),lane,"manual");
    prune(root); record(root,safe);
  } else if (action === "report") console.log(JSON.stringify(report(root,lane),null,2));
  else if (action === "prune") prune(root);
  else throw Error("Use statusline, serve LANE PORT BILLING, manual LANE, report LANE or prune LANE");
}
if (require.main === module) {
  try { main(process.argv.slice(2)); } catch { console.error("Usage command failed. Check lane, arguments, numeric schema and local storage."); process.exitCode = 1; }
}
module.exports = {validate,fromOtel,statusline,report,prune,record,recordBenchmark,receiver};
