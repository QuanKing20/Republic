const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]||'.');
const evidence=path.resolve(process.argv[3]||'evidence');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'docs/portrait-refinement/manifest-574.json')));
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const reports=['screening-001-020.json','screening-021-040.json','screening-041-058.json'];
const expected=new Map(manifest.families.map(f=>[f.id,f]));
const seen=new Map(),pages=new Map(),native=new Set(),counts={};
const sources=[];
for(const name of reports){
  const bytes=fs.readFileSync(path.join(evidence,name)),report=JSON.parse(bytes);
  assert.equal(report.sourceCommit,manifest.sourceCommit);assert.equal(report.inventorySha256,manifest.inventorySha256);
  sources.push({file:name,sha256:hash(bytes),reviewer:report.reviewer});
  for(const family of report.families){
    assert(!seen.has(family.id),'Duplicate family review: '+family.id);const frozen=expected.get(family.id);assert(frozen,'Unknown reviewed family');
    const bindings=Array.isArray(family.stageBindings)?Object.fromEntries(family.stageBindings.map(x=>[x.file,x.sha256])):family.stageBindings;
    assert.deepEqual(bindings,Object.fromEntries(frozen.stages.map(x=>[x.file,x.sha256])),'Stale or incomplete stage bindings: '+family.id);
    assert(['no-material-issue-seen','advisory','hold'].includes(family.screening));
    const pageFile='catalog-pages/page-'+String(family.page).padStart(3,'0')+'.png';
    const pageHash=hash(fs.readFileSync(path.join(evidence,pageFile)));
    assert.equal(pageHash,family.contactSheetSha256||family.contactPageEvidence.sha256,'Contact evidence changed');
    pages.set(family.page,pageHash);counts[family.screening]=(counts[family.screening]||0)+1;
    for(const file of family.nativeInspectionFiles||[])native.add(file);
    seen.set(family.id,{id:family.id,chronology:frozen.order,baselineContact:family.screening,report:name,page:family.page,notes:family.notes,flaggedStages:family.flaggedStages});
  }
  for(const item of report.nativeInspections||[])native.add(item.file);
}
assert.deepEqual([...seen.keys()].sort(),[...expected.keys()].sort(),'Catalog contact coverage is incomplete');
assert.deepEqual([...pages.keys()].sort((a,b)=>a-b),Array.from({length:58},(_,i)=>i+1));
const triageBytes=fs.readFileSync(path.join(evidence,'native-hold-triage-001-020.json')),triage=JSON.parse(triageBytes);
for(const family of triage.families)for(const item of family.nativeFiles){const frozen=expected.get(family.id).stages.find(x=>x.file===item.assetPath);assert(frozen&&frozen.sha256===item.sha256,'Native source binding changed');native.add(item.assetPath);}
const repairs=JSON.parse(fs.readFileSync(path.join(root,'docs/portrait-refinement/repairs.json')));
const summary={schema:'republic.portrait-screening-consolidated/1',sourceCommit:manifest.sourceCommit,inventorySha256:manifest.inventorySha256,coverage:{families:seen.size,paintings:[...expected.values()].reduce((n,f)=>n+f.stages.length,0),contactPages:pages.size,distinctOriginalNativeFilesInPartitionAndTriageRecords:native.size},baselineContactCounts:counts,nativeTriage:{initialContactHoldFamilies:counts.hold,confirmedRepairStages:repairs.changes.length,downgradedHoldFamilies:triage.families.filter(x=>x.decision==='advisory-uncertain').length},candidateRepairs:repairs.changes.map(x=>({id:x.id,stage:x.stage,ageBand:x.ageBand,originalSha256:x.originalSha256,candidateSha256:x.candidateSha256})),finalFamilyArtisticAcceptances:0,sources,triageSource:{file:'native-hold-triage-001-020.json',sha256:hash(triageBytes)},nativeOriginalFiles:[...native].sort(),contactEvidence:[...pages].map(([page,sha256])=>({page,sha256})),families:manifest.families.map(f=>seen.get(f.id)),limits:['The original contact findings remain tied to original source hashes; candidate repair evidence is separate.','Native review is targeted, not a claim that every original painting received a full-size inspection.','The 106-file native count covers named partition/triage records; generated candidates, concurrent additions and gameplay frames are counted separately.','Advisories request further evaluation; neither an advisory nor small source dimensions alone establishes a defect.','Existing historical holds, external assignments and production acceptance gates are not overridden by this screening.']};
fs.writeFileSync(path.join(evidence,'catalog-audit-summary.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify({coverage:summary.coverage,baselineContactCounts:counts,nativeTriage:summary.nativeTriage,finalFamilyArtisticAcceptances:0}));
