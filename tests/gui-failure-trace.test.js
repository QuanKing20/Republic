"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { startFailureTrace } = require("../tools/qa/gui/failure-trace");
function mock() {
  const calls = [];
  const context = { tracing: {
    async start(option) { calls.push(["start", option]); },
    async stop(option) { calls.push(["stop", option]); if (option?.path) fs.writeFileSync(option.path,"mock"); }
  }};
  return { calls, context };
}
test("default GUI tracing is disabled without touching browser or filesystem", async () => {
  const {context,calls}=mock();
  assert.equal(await (await startFailureTrace(context, {})).finish(true), null);
  assert.deepEqual(calls, []);
});
test("opt-in success discards trace and finish is idempotent", async t => {
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-trace-test-"));
  t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
  const {context,calls}=mock();
  const trace=await startFailureTrace(context,{directory});
  assert.equal(await trace.finish(false),null);
  assert.equal(await trace.finish(true),null);
  assert.deepEqual(calls,[["start",{screenshots:true,snapshots:true,sources:false}],["stop",undefined]]);
  assert.deepEqual(fs.readdirSync(directory),[]);
});
test("high failure retains a unique trace outside the repository", async t => {
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-trace-test-"));
  t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
  const {context}=mock();
  const options={directory,width:1440,height:900,seed:42};
  const first=await (await startFailureTrace(context,options)).finish(true);
  const second=await (await startFailureTrace(context,options)).finish(true);
  assert.notEqual(first,second);
  assert.equal(fs.readFileSync(first,"utf8"),"mock");
  assert.ok(path.relative(directory,first).startsWith("federalis-gui-1440-900-42-"));
});
test("relative paths and repository paths rejected without tracing", async () => {
  const {context,calls}=mock();const warnings=[];
  for(const directory of ["relative",path.resolve(__dirname,"..","trace-private")]) {
    const trace=await startFailureTrace(context,{directory,warn:m=>warnings.push(m)});
    assert.equal(await trace.finish(true),null);
  }
  assert.deepEqual(calls,[]);
  assert.equal(warnings.length,2);
});
test("trace start or stop failure is visible but does not affect gameplay verdict", async t => {
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-trace-test-"));
  t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
  const warnings=[];
  let trace=await startFailureTrace({tracing:{async start(){throw Error("start fail")}}},{directory,warn:m=>warnings.push(m)});
  assert.equal(await trace.finish(true),null);
  trace=await startFailureTrace({tracing:{async start(){},async stop(){throw Error("stop fail")}}},{directory,warn:m=>warnings.push(m)});
  assert.equal(await trace.finish(true),null);
  assert.equal(warnings.length,2);
  assert.deepEqual(fs.readdirSync(directory),[]);
});
