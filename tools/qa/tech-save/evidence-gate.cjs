"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const PIN="9e8c9fae6591e734fc77346dfe12ba22b5fd22df1ad73349ddfc9f3fc56bc204";
const MODE=[{worker:false,w:1280,h:720},{worker:false,w:1920,h:1080},{worker:true,w:1440,h:900},{worker:true,w:2560,h:1600}];
const two=[MODE[0],MODE[2]],mode=m=>m&&[m.worker,m.w,m.h].join("/");
const hex=v=>typeof v==="string"&&/^[0-9a-f]{64}$/.test(v);
const expected=new Map([["manual-race",MODE],["confirmation-race",MODE],["abort-recovery",two],["corrupt-record",two],["disabled-parity",two],["quarter-autosave",two]].flatMap(([t,ms])=>ms.map(m=>[t+"/"+mode(m),t])));
expected.set("unsupported-origin/undefined","unsupported-origin");
function check(r){
 assert.equal(r.schema,"republic.tech-save-ui/1");assert.equal(r.pass,true);assert.equal(r.build.archiveSha256,PIN);assert.equal(r.build.manifestMembers,768);assert.equal(r.build.unchanged,767);assert.ok(hex(r.build.entrySha256));
 assert.deepEqual(Object.keys(r.build.changed).sort(),["Game/src/preview.js","Game/src/save-browser.js"]);
 for(const v of Object.values(r.build.changed))assert.ok(hex(v.before)&&hex(v.after)&&v.before!==v.after);
 assert.deepEqual(r.frozenModes,MODE);assert.deepEqual(r.verifiedRoots,{exact:769,candidate:770});assert.ok(typeof r.browser==="string"&&r.browser.length>1);assert.deepEqual(r.errors,[]);
 assert.equal(r.rows.length,expected.size);const seen=new Set();
 const yes=(row,...keys)=>keys.forEach(k=>assert.equal(row[k],true,k));
 for(const row of r.rows){const key=row.type+"/"+mode(row.mode);assert.ok(expected.has(key)&&!seen.has(key),"unknown/duplicate "+key);seen.add(key);yes(row,"pass");
 switch(row.type){
 case "manual-race":yes(row,"staleRetryBlocked","exportExact","cancelExact","semanticLoadExact","ordinaryPreserved");assert.ok([0,1].includes(row.winner)&&hex(row.winningHash)&&row.winningRevision===1&&row.nextRevision===2);assert.ok(Number.isInteger(row.workers)&&(row.mode.worker?row.workers>0:row.workers===0));break;
 case "confirmation-race":yes(row,"staleDestinationPreserved","stillOpen","exportExact","cancelExact","continueExact");assert.equal(row.updatedNextSlot,3);assert.ok(hex(row.savedHash)&&hex(row.loadedHash)&&row.savedHash!==row.loadedHash);break;
 case "abort-recovery":yes(row,"syntheticQuotaInjection","priorSlotPreserved","failedExitRetainedCareer","retryExitExact");break;
 case "corrupt-record":yes(row,"badRecordPreserved","validSlotUsable");break;
 case "disabled-parity":yes(row,"stateExact","domExact","quarterExact","legacyBackendPreserved");break;
 case "quarter-autosave":yes(row,"reloadExact","cancelImportExact","explicitImportExact");assert.equal(row.records.length,4);assert.equal(new Set(row.records.map(x=>x.hash)).size,4);row.records.forEach((x,i)=>{assert.ok(x.q===i+1&&x.revision===i+1&&hex(x.hash)&&Number.isSafeInteger(x.bytes)&&x.bytes>0&&Number.isFinite(x.clickToCommitMs)&&x.clickToCommitMs>0)});break;
 case "unsupported-origin":assert.deepEqual(row.result,{enabled:true,allowed:false,store:false,bad:4,ns:"republic.techsave.ch98."});break;
 default:throw Error("unhandled row");
 }}
 return true;
}
if(require.main===module){const p=process.argv[2],receipt=JSON.parse(fs.readFileSync(p)),mutators=[
 r=>r.verifiedRoots.exact=0,r=>r.rows.pop(),r=>r.rows[0]=r.rows[1],r=>r.rows[0].ordinaryPreserved=false,r=>r.rows[0].winningHash="not-a-hash",r=>r.rows[0].nextRevision=1,r=>r.rows[1].continueExact=false,r=>r.build.archiveSha256="0".repeat(64),r=>r.errors.push("error"),r=>r.rows.find(x=>x.type==="quarter-autosave").records[1].clickToCommitMs=-1,r=>r.rows.find(x=>x.type==="quarter-autosave").records[1].revision=1,r=>r.rows.find(x=>x.type==="unsupported-origin").result.store=true,r=>r.rows.find(x=>x.type==="abort-recovery").priorSlotPreserved=false,r=>r.rows.find(x=>x.type==="manual-race"&&x.mode.worker).workers=0
 ];check(receipt);for(const mutate of mutators){let r=structuredClone(receipt);mutate(r);assert.throws(()=>check(r))}console.log(JSON.stringify({pass:true,actualRows:receipt.rows.length,negativeControls:mutators.length,receiptSha256:crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex")},null,2))}
module.exports={check};
