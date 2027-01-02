"use strict";

const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs");
const path = require("node:path"), os = require("node:os");
const U = require("../tools/efficiency/usage");
const C = require("../tools/efficiency/compact-log");
const {telemetry} = require("../tools/efficiency/ollama");

test("Claude OTLP strips nested content and identifiers before persistence", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),"Federalis usage with spaces "));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const attr = (key,value) => ({key,value});
  const secret = "example-secret-with-newline\nsecond line";
  const row = (event,attrs) => ({body:{stringValue:secret},traceId:secret,attributes:[attr("event.name",{stringValue:event}),...attrs]});
  const numbers = Object.entries({input_tokens:4,output_tokens:6,cache_read_tokens:7,cache_creation_tokens:2,duration_ms:13})
    .map(([k,v])=>attr(k,{intValue:String(v)}));
  const resourceLogs = [{resource:{attributes:[attr("user.email",{stringValue:secret})]},scopeLogs:[{logRecords:[
    row("api_request",[...numbers,attr("request_id",{stringValue:secret}),attr("tool_input",{stringValue:secret})]),
    row("api_error",[attr("attempt",{intValue:"2"}),attr("error",{stringValue:secret})]),
    row("user_prompt",[attr("prompt",{stringValue:secret})])
  ]}]}];
  const result = U.fromOtel({resourceLogs},"subscription");
  assert.equal(result.ignored,1);
  assert.equal(result.observations[0].m.totalTokens,19);
  assert.equal(result.observations[1].m.retryAttemptsObserved,1);
  for (const e of result.observations) U.record(root,U.validate(e.m,"claude1","otlp"));
  for (const file of fs.readdirSync(root)) assert.doesNotMatch(fs.readFileSync(path.join(root,file),"utf8"),/secret|trace|request_id|prompt|email|example/);
  assert.equal(U.report(root,"claude1").groups[0].observations,2);
  assert.throws(()=>U.validate({billing:"subscription",billedApiUsd:1},"claude1","manual"));
  assert.throws(()=>U.validate({billing:"subscription",prompt:secret},"work","manual"));
  assert.throws(()=>U.validate({billing:"subscription",credits:Infinity},"work","manual"));
  fs.writeFileSync(path.join(root,"2000-01-01_11111111-1111-1111-1111-111111111111.json"),"old");
  assert.equal(U.prune(root).length,2);
  assert.equal(fs.readdirSync(root).length,2);
  assert.equal(U.statusline({session_id:secret,cwd:secret,cost:{total_duration_ms:22}}),"session ms 22");
});

test("compact extraction is deterministic and keeps exact raw line references without text",()=>{
  const secret = "fake token, path C:\\Users\\someone\\private";
  const input = Buffer.from("unknown "+secret+"\r\nnot ok 1 "+secret+"\n\x1b[31mError: "+secret+"\x1b[0m\n# fail 1\r");
  const p = {commit:"a".repeat(40),tree:"b".repeat(40),exitCode:1,untrusted:secret};
  const x = C.extract(input,p,2);
  assert.deepEqual(x,C.extract(input,p,2));
  assert.equal(x.raw.bytes,input.length);
  assert.equal(x.raw.lines,4);
  assert.equal(x.omittedMatchingLines,1);
  assert.equal(x.unclassifiedLines,1);
  assert.deepEqual(x.details.map(d=>d.line),[2,3]);
  assert.doesNotMatch(JSON.stringify(x),/someone|private|fake token/);
  assert.throws(()=>C.extract(input,{...p,tree:"wrong"}));
});

test("Ollama timings preserve unknown values instead of assuming zero",()=>{
  assert.deepEqual(telemetry({total_duration:2000001,load_duration:1000000,eval_count:2,response:"content"}),{
    backendMs:2,loadMs:1,prefillMs:null,inferenceMs:null,inputTokens:null,outputTokens:2
  });
});

test("local OTLP HTTP replay drops raw payload, foreign origins and duplicate events", async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),"Federalis OTLP "));
  const server = U.receiver(root,"claude2","subscription");
  await new Promise((resolve,reject)=>{
    server.once("error",reject);
    server.listen(0,"127.0.0.1",resolve);
  });
  t.after(()=>{server.close();fs.rmSync(root,{recursive:true,force:true});});
  const uri = "http://127.0.0.1:"+server.address().port+"/v1/logs";
  const payload = {resourceLogs:[{scopeLogs:[{logRecords:[{attributes:[
    {key:"event.name",value:{stringValue:"tool_result"}},
    {key:"duration_ms",value:{doubleValue:5.5}},
    {key:"tool_input",value:{stringValue:"adversarial contents"}}
  ]}]}]}]};
  const send = headers => fetch(uri,{method:"POST",headers:{"Content-Type":"application/json",...headers},body:JSON.stringify(payload)});
  assert.equal((await send({Origin:"https://example.org"})).status,400);
  assert.equal((await send({})).status,200);
  assert.equal((await send({})).status,200);
  assert.equal(U.report(root,"claude2").groups[0].observations,1);
  assert.doesNotMatch(fs.readFileSync(path.join(root,fs.readdirSync(root)[0]),"utf8"),/adversarial/);
});
test("QA summary refuses mismatched or incomplete reports and preserves failure index order",()=>{
  const p = {commit:"a".repeat(40),tree:"b".repeat(40),exitCode:1};
  const report = {provenance:{commit:p.commit,dirty:0},summary:{total:2},findings:[
    {sev:"low",q:7,known:{id:"known"},actual:"sensitive details"},
    {sev:"high",q:8,actual:"sensitive details"}
  ]};
  const bytes = Buffer.from(JSON.stringify(report));
  const x = C.extractReport(bytes,p,1);
  assert.deepEqual(x.details,[{index:1,severity:"high",known:false,quarter:8}]);
  assert.equal(x.omittedFindings,1);
  assert.equal(x.known,1);
  assert.doesNotMatch(JSON.stringify(x),/sensitive/);
  assert.throws(()=>C.extractReport(bytes,{...p,commit:"c".repeat(40)}),/exact commit/);
  assert.throws(()=>C.extractReport(Buffer.from(JSON.stringify({...report,findings:[]})),p),/complete report/);
});