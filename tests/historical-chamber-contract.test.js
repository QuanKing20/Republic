"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {historicalRoot,checkLive} = require("../tools/qa/historical-chamber.cjs");
const repo = path.resolve(__dirname, "..");
const read = f => fs.readFileSync(path.join(repo,f),"utf8").replace(/\r\n/g,"\n");
test("the live regression workflow requires archive preparation, verification and all current shard tests",()=>{
  checkLive();
  const workflow=read(".github/workflows/test.yml");
  assert.ok(workflow.includes("tests/chamber-(ch71-combined|ch73)\\.test\\.js"));
  assert.ok(workflow.includes("tests/chamber-ch76\\.test\\.js"));
  assert.match(workflow,/if \[ "\$gate" = 1 \]; then\n +echo [^\n]+\n +#[^\n]+\n +node tools\/qa\/historical-chamber\.cjs --prepare\n +node tools\/qa\/historical-chamber\.cjs --check\n +else\n +node tools\/qa\/historical-chamber\.cjs --init\n +fi\n +node --test "\$\{FILES\[@\]\}"/);
  assert.ok(workflow.includes('test "$SHARD_RESULT" = success'));
  assert.notEqual(fs.realpathSync(historicalRoot()),fs.realpathSync(repo));
});
test("Federalis comparison metadata preserves the renamed build and profile identities",()=>{
  for(const n of [65,68,71,73,76]){
    const manifest=JSON.parse(read("docs/ch"+n+"/manifest.json"));
    assert.ok(manifest.schema.startsWith("federalis-"),manifest.schema);
    assert.match(read("tools/qa/ch"+n+"/LAUNCH.html"),/Federalis/);
  }
  assert.equal(JSON.parse(read("tools/qa/source-integrity.json")).schema,"federalis.source-integrity/1");
});
