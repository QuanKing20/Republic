"use strict";
// CH71-76 describe the immutable pre-rename comparison packages. The Federalis
// source tree and desktop build have separate contracts and stay untouched.
const cp=require("node:child_process"),fs=require("node:fs"),path=require("node:path");
const {ensureAncestry}=require("./ch76/gate-lib");
const live=path.resolve(__dirname,"../..");
const archive="79fe1d33796527e8e0b9d60a8392ae7647b5de13";
const renamed="ff2ae5264af88c135ca823a8cc108124193d44aa";
const git=(cwd,...args)=>cp.execFileSync("git",args,{cwd,encoding:"utf8",stdio:["ignore","pipe","inherit"]}).trim();
const folder=path.resolve(live,"..",path.basename(live)+"-chamber-"+archive.slice(0,12));
function checkLive(){
  ensureAncestry(live);
  git(live,"merge-base","--is-ancestor",archive,renamed);
  git(live,"merge-base","--is-ancestor",renamed,"HEAD");
  // Preserve the post-rename source contract too. Never use a historical
  // package to certify a change to the root game or its comparison builders.
  git(live,"diff","--exit-code","--name-only",renamed,"--","src","index.html","assets",
    "tools/qa/comparison-*","tools/qa/ch[0-9]*","tools/package.js",
    "docs/ch[0-9]*",".github/workflows/ch[0-9]*","tools/qa/source-integrity.*","tools/runtime-profile",
    ":(exclude)tools/runtime-profile/accept.cjs");
  // The renamed launcher serves the renamed overlay. Only that literal
  // may differ in the live desktop receipt checker.
  const checker="tools/runtime-profile/accept.cjs";
  const expected=git(live,"show",renamed+":"+checker).replace(
    "55b601210abe302ccbfa430efe1f4be12b1a2a046d32dd30dfd92fa69a86757c",
    "aae7d85d5b9eb9f98d2307b5696edb051e430a3476f305f3a269b9e83fe42d9c");
  if(fs.readFileSync(path.join(live,checker),"utf8").replace(/\r\n/g,"\n").trim()!==expected)
    throw Error("Unexpected change to desktop receipt checker");
}
function historicalRoot(){
  if(!fs.existsSync(path.join(folder,".git"))||git(folder,"rev-parse","HEAD")!==archive)
    throw Error("Missing exact Chamber archive. Run node tools/qa/historical-chamber.cjs --prepare first.");
  // The build regenerates its three receipts. The package gate checks those
  // against the actual ZIP bytes. All other inputs must remain at the pin.
  git(folder,"diff","--exit-code","--name-only",archive,"--","index.html","src","assets","tools",
    "tests",".github/workflows","docs/ch[0-9]*",":(exclude)docs/ch71/package.json",
    ":(exclude)docs/ch73/package.json",":(exclude)docs/ch76/package.json");
  return folder;
}
if(require.main===module){
  const mode=process.argv[2];
  if(!["--init","--prepare","--check"].includes(mode))throw Error("Specify --init, --prepare or --check");
  checkLive();
  if(mode!=="--check"&&!fs.existsSync(folder)){
    fs.mkdirSync(path.dirname(folder),{recursive:true});
    git(live,"worktree","add","--detach",folder,archive);
  }
  if(mode!=="--init")cp.execFileSync(process.execPath,["tools/qa/ch76/ci-package-gate.js",mode],
    {cwd:historicalRoot(),stdio:"inherit"});
  historicalRoot();
  console.log("Verified comparison archive",archive,"and Federalis source baseline",renamed);
}
// A standalone comparison workflow builds its own package in the checkout.
// Test that package directly. Regression shards always use the pinned archive.
function comparison(){
  const standalone=["ch65-comparison-package","ch68-combined-successor","ch71-combined-ch70",
    "ch73-package-gate-keyboard","ch76-qualified-combined"].includes(process.env.GITHUB_WORKFLOW);
  return standalone ? {root:live,brand:"Federalis"} : {root:historicalRoot(),brand:"Republic"};
}
module.exports={historicalRoot,checkLive,comparison};
