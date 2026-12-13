"use strict";
const fs = require("node:fs"), path = require("node:path");
const {execFileSync} = require("node:child_process");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");
const {career} = require("../gui/career-interface");
const plan = require("./plan.json"), policy = require("./policy");
const root = path.resolve(__dirname,"../../..");
const git = (cwd,...args) => execFileSync("git",args,{cwd,encoding:"utf8"}).trim();
async function main() {
  if (!process.argv[2]) throw Error("Supply the clean reference checkout");
  const roots = {reference:path.resolve(process.argv[2]),candidate:root};
  const revision = git(root,"rev-parse","HEAD");
  for (const [world,dir] of Object.entries(roots)) {
    if (git(dir,"status","--porcelain","--","src","assets","index.html","tools/qa","tests"))
      throw Error("Dirty inputs: "+dir);
    git(dir,"diff","--exit-code",plan.worlds[world],"HEAD","--","index.html","src","assets");
    if(git(dir,"rev-parse",plan.worlds[world]+":tools/qa/gui/career-gate.js")!==git(root,"rev-parse","HEAD:tools/qa/gui/career-contract.js"))throw Error("Changed baseline contract");
    if (world === "reference" && git(dir,"rev-parse","HEAD")!==plan.worlds.reference)
      throw Error("Wrong reference");
  }
  const out=path.join(root,"qa-report","political",revision);
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.mkdirSync(out); // never mix runs
  const browser = await chromium.launch();
  const started=Date.now(), rows=[];
  const pending=policy.matrix().flatMap(s=>Object.keys(roots).map(world=>({s,world})));
  async function worker(){
    while(pending.length){
      const {s,world}=pending.shift();
      const dir=path.join(out,world);
      const row=await career(browser,s,{dir,policy:s.group==="cohort"?policy:null,
        url:pathToFileURL(path.join(roots[world],"index.html")).href});
      rows.push({world,row});
    }
  }
  try {
    await Promise.all(Array.from({length:4},worker));
    const result={revision,worlds:plan.worlds,browser:browser.version(),ms:Date.now()-started,rows};
    fs.writeFileSync(path.join(out,"raw.json"),JSON.stringify(result));
  } finally {await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
