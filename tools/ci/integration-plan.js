"use strict";
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const safe = /^(docs\/[^/].*\.md|README\.md|DEVELOPMENT\.md|QA\/[^/]+\.cmd|tools\/dev\/[^/]+\.(js|ps1)|tests\/dev(?:tools|select)\.test\.js)$/;
const storage = /(?:save|storage|codec|indexeddb|\bidb\b|migrat|persist|compress|serialize|pool|history)/i;
function classify(paths) {
  if (!Array.isArray(paths) || !paths.length || paths.some(p => typeof p !== "string" || !p)) throw Error("No trustworthy changed-path inventory");
  const risky = paths.filter(p => !safe.test(p));
  const full = risky.length > 0;
  const endurance = risky.some(p => storage.test(p) || p === "index.html" || p === "tests/harness.js" || p.startsWith(".github/workflows/") || !/^(src\/|assets\/|tests\/|tools\/qa\/)/.test(p));
  return {full, endurance, paths:paths.length};
}
function git(...args) { return execFileSync("git",args,{encoding:"utf8",maxBuffer:32*1024*1024}).trimEnd(); }
function main(env=process.env) {
  const {GITHUB_SHA:sha, BASE_SHA:base, HEAD_SHA:head, GITHUB_OUTPUT:out, GITHUB_EVENT_NAME:event} = env;
  if (![sha,base,head].every(s => /^[a-f0-9]{40}$/.test(s||"")) || !out) throw Error("Missing exact revision inputs");
  if (git("rev-parse","HEAD") !== sha) throw Error("Checkout revision differs from event revision");
  if(event === "pull_request"){
    if(git("rev-parse","HEAD^1") !== base || git("rev-parse","HEAD^2") !== head) throw Error("PR merge parents do not match event base and head");
  } else if(event === "push"){
    if(head !== sha) throw Error("Push head mismatch");
    execFileSync("git",["merge-base","--is-ancestor",base,sha]);
  } else throw Error("Unsupported event");
  const paths = git("diff","--name-only","--no-renames","-z",base,sha).split("\0").filter(Boolean);
  const plan=classify(paths);
  console.log(JSON.stringify({base,head,combined:sha,...plan},null,2));
  fs.appendFileSync(out,["full="+plan.full,"endurance="+plan.endurance,"combined="+sha].join("\n")+"\n");
}
if(require.main===module) main();
module.exports={classify};
