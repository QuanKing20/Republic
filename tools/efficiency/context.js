"use strict";

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");

const PILOT = "9bb788076d54ab42b732fc5fe80cfa8e4575abec";
const KNOWLEDGE = "aacbe22b2f486ccc8e5e261b79f2e050aec569ca";
const ACTORS = {claude1:"claude1",claude2:"claude2",work:"chatgpt",freebuff:"freebuff"};
const SCOPES = {
  ci:{topic:"exact revision integration gate workflow evidence",paths:["docs/OWNER-DIRECTIVE.md","docs/research/integration-throughput.md","tools/ci/integration-plan.js"],route:"Use deterministic evidence tooling first. Use a reasoning agent for provenance changes and independent review."},
  simulation:{topic:"career simulation deterministic replay and QA seed plan",paths:["CLAUDE.md","tools/qa/qa.js","tests/harness.js"],route:"Use the existing simulation lane for cross-system behavior. Use an independent QA lane and exact seeded cases."},
  desktop:{topic:"desktop visual acceptance layout occlusion contrast durable saves",paths:["docs/OWNER-DIRECTIVE.md","docs/STYLE.md","docs/COMPLETION.md"],route:"Use the desktop lane and direct browser evidence. Local vision can extract observations with human verification."},
  retrieval:{topic:"knowledge retrieval source provenance exact code navigation",paths:["docs/COORDINATION.md","docs/OPERATIONS.md"],route:"Use exact symbols and paths before lexical retrieval. Use a local embedding supplement only for a measured retrieval gap."}
};
function pinned(checkout, sha, relevant) {
  const root = path.resolve(checkout);
  const cmd = (...args) => execFileSync("git",args,{cwd:root,encoding:"utf8",windowsHide:true}).trim();
  if (cmd("rev-parse","HEAD")!==sha || cmd("status","--porcelain","--untracked-files=all","--",...relevant)) {
    throw Error("Expected the clean, reviewed adapter revision "+sha);
  }
  return root;
}
const cappedExec = (file,args,options) => execFileSync(file,args,{encoding:"utf8",maxBuffer:24*1024,windowsHide:true,...options}).trim();
function brief([lane,scope,coord,knowledge,db,mode]) {
  if (!Object.hasOwn(ACTORS,lane) || !Object.hasOwn(SCOPES,scope) || !coord ||
      (knowledge!==undefined && (!db || !["lexical","semantic",undefined].includes(mode)))) {
    throw Error("Use LANE ci|simulation|desktop|retrieval COORD_CHECKOUT [KNOWLEDGE_CHECKOUT DB lexical|semantic]");
  }
  const actor = ACTORS[lane], spec = SCOPES[scope];
  const root = pinned(coord,PILOT,["tools/coordination"]);
  const cache = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(),".local","state"),
    "Federalis","Efficiency","coordination",lane,"cache");
  const env = {...process.env};
  delete env.FEDERALIS_DEV; delete env.FEDERALIS_COORD_STORE;
  const output = {advisory:true,lane,scope,route:spec.route,repoFiles:spec.paths,coordinationRevision:PILOT};
  try {
    output.registry = cappedExec(process.execPath,[path.join(root,"tools/coordination/cli.js"),"context","--as="+actor,
      "--store=git:https://github.com/QuanKing20/Federalis.git#coordination/registry","--cache="+cache],{cwd:root,env});
  } catch { output.registryStatus = "unavailable; inspect the ledger before relying on assignments"; }
  if (knowledge) {
    try {
      const repo = pinned(knowledge,KNOWLEDGE,["tools/qa/federalis-knowledge.py"]);
      if (!fs.statSync(db).isFile()) throw Error("Expected an indexed database");
      const args = [path.join(repo,"tools/qa/federalis-knowledge.py"),"--repo",path.resolve(__dirname,"../.."),"--db",path.resolve(db),
        "brief",spec.topic,"--limit","4","--max-chars","3500"];
      const query = extra => cappedExec("python",[...args,...extra],{cwd:repo,env});
      if (mode==="semantic") {
        try {
          output.knowledge = {revision:KNOWLEDGE,mode,brief:query(["--supplement","--model","embeddinggemma:latest"])};
        } catch {
          output.knowledgeStatus = "semantic supplement failed or Ollama is occupied; lexical results follow";
        }
      }
      output.knowledge ??= {revision:KNOWLEDGE,mode:"lexical",brief:query([])};
    } catch { output.knowledgeStatus = "unavailable; use the scoped repository files above"; }
  }
  console.log(JSON.stringify(output,null,2));
  if (output.registryStatus || output.knowledgeStatus) process.exitCode = 1;
}
if (require.main===module) {
  try { brief(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode=1; }
}
