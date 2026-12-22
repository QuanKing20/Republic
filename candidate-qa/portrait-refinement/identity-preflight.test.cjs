"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const cp = require("node:child_process");
const { identityPreflight, SOURCES, BANDS } = require("./identity-preflight.cjs");
const sha = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
const json = value => JSON.stringify(value, null, 2) + "\n";
const inventoryPath = "tools/runtime-profile/inventory.json";
const stagePath = (id, suffix) => "assets/portraits/" + id + suffix + ".webp";
function write(root, file, bytes) { const p = path.join(root, file); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, bytes); }
function entry(id, overrides = {}) { return { i: id, g: 2, sk: [0,1], hc: 3, fh: 0, gl: 1, b: [0,1,2,3,4,5,6], n: 7, ...overrides }; }

// Literal metadata pair recorded in evidence/delta-native-review.json. The
// collision is between #574 (1273a425...) and #576 (87a5a692...), not invented.
const studio2041Before = entry("studio2041");
const studio2041Collision = entry("studio2041", { sk: [2,3], hc: 0, gl: 0 });

function model(ids = ["studio2041", "fixture2"]) {
  return { groups: [ids.map(id => entry(id)), [], [], []], orders: Object.fromEntries(ids.map(id => [id, "fagbcde"])), payloads: {} };
}
function writeRuntime(root, data) {
  const all = data.groups.flat();
  const source = [
    "const PLIB=" + JSON.stringify(data.groups[0]) + ";\n",
    "const CH57_CATALOG={added:" + JSON.stringify(data.groups[1]) + "};\n",
    "const CH102_ART=" + JSON.stringify(data.groups[2]) + ";\n",
    "const PF_OVERLAY_CATALOG=" + JSON.stringify(data.groups[3]) + ";\n",
    "const pfChronology=new Map(" + JSON.stringify(Object.entries(data.orders)) + ");\n" +
      "const pfStages=e=>pfChronology.get(e.i)||(e.n===7?'abcdefg':'fagbcde');\n" +
      "const pfBandOf=age=>age<25?0:age<35?1:age<45?2:age<55?3:age<65?4:age<75?5:6;\n" +
      "function pfBand(age,e){return pfStages(e)[pfBandOf(age)]}\n"
  ];
  const inventory = {};
  for (let i=0;i<SOURCES.length;i++) { write(root,SOURCES[i],source[i]); inventory[SOURCES[i]]=sha(source[i]); }
  for (const e of all) for (const s of "abcdefg") {
    const file=stagePath(e.i,s);
    // The guard checks byte identity, not image decoding. Synthetic payloads
    // intentionally are not artwork or evidence of a pixel-decoder pass.
    const bytes=data.payloads[file] || Buffer.from("synthetic-stage:"+e.i+":"+s);
    write(root,file,bytes); inventory[file]=sha(bytes);
  }
  write(root,inventoryPath,json(inventory));
  return inventory;
}
function fixture(t, ids) {
  const temporary=fs.mkdtempSync(path.join(os.tmpdir(),"republic identity preflight "));
  t.after(()=>fs.rmSync(temporary,{recursive:true,force:true}));
  const baselineRoot=path.join(temporary,"baseline"), candidateRoot=path.join(temporary,"candidate"), repairsPath=path.join(temporary,"repairs.json");
  const before=model(ids), after=structuredClone(before);
  function save(){writeRuntime(baselineRoot,before);writeRuntime(candidateRoot,after);}
  save();
  function repairs(changes) {
    const value={schema:"republic.portrait-refinement-candidates/1", originalInventorySha256:sha(fs.readFileSync(path.join(baselineRoot,inventoryPath))), candidateInventorySha256:sha(fs.readFileSync(path.join(candidateRoot,inventoryPath))), changes};
    write(temporary,"repairs.json",json(value));return value;
  }
  function change(id="studio2041",suffix="g") {
    const file=stagePath(id,suffix), order=before.orders[id];
    return {id,stage:suffix,path:file,ageBand:BANDS[order.indexOf(suffix)],originalSha256:sha(fs.readFileSync(path.join(baselineRoot,file))),candidateSha256:sha(fs.readFileSync(path.join(candidateRoot,file)))};
  }
  return {temporary,baselineRoot,candidateRoot,repairsPath,before,after,save,repairs,change,
    run:options=>identityPreflight({baselineRoot,candidateRoot,...options})};
}
function repin(root,file,bytes) {write(root,file,bytes); const inv=JSON.parse(fs.readFileSync(path.join(root,inventoryPath))); inv[file]=sha(bytes); write(root,inventoryPath,json(inv));}
function treeHashes(root) {
  const result={};
  for(const e of fs.readdirSync(root,{recursive:true,withFileTypes:true})) if(e.isFile()) {
    const absolute=path.join(e.parentPath || e.path,e.name);
    result[path.relative(root,absolute)]=sha(fs.readFileSync(absolute));
  }
  return result;
}

test("unchanged explicit trees pass with dynamic family counts and no acceptance grant",t=>{
  const f=fixture(t,["one","two","three"]), r=f.run();
  assert.equal(r.existingIdentitiesPreserved,3); assert.equal(r.unchangedExistingStages,21);
  assert.deepEqual(r.approvedStageRepairs,[]); assert.deepEqual(r.addedFamilies,[]);
  assert.equal(r.readOnly,true); assert.equal(r.artisticApproval,false); assert.equal(r.gameplayApproval,false); assert.equal(r.productionApproval,false);
});
test("a uniquely named family may be added through another consumed catalog",t=>{
  const f=fixture(t); f.after.groups[2].push(entry("newUnique")); f.after.orders.newUnique="abcdefg"; f.save();
  const r=f.run(); assert.equal(r.baseline.families,2); assert.equal(r.candidate.families,3);
  assert.equal(r.addedFamilies[0].id,"newUnique"); assert.equal(r.addedFamilies[0].stages.length,7);
});
test("duplicate IDs across catalog sources are rejected even with identical metadata",t=>{
  const f=fixture(t); f.after.groups[3].push({...f.after.groups[0][0]}); f.save();
  assert.throws(()=>f.run(),/Candidate duplicate portrait ID: studio2041/);
});
test("a duplicate in the baseline is also rejected",t=>{
  const f=fixture(t); f.before.groups[1].push({...f.before.groups[0][0]}); f.save();
  assert.throws(()=>f.run(),/Baseline duplicate portrait ID/);
});
test("the observed studio2041 catalog identity collision is blocked after inventories are refreshed",t=>{
  const f=fixture(t); f.before.groups[0][0]={...studio2041Before}; f.after.groups[0][0]={...studio2041Collision}; f.save();
  assert.throws(()=>f.run(),/Identity metadata changed for studio2041: sk/);
});
for(const [field,value] of [["g",0],["sk",[1,2]],["hc",0],["fh",1],["gl",0]]) test("existing identity field "+field+" cannot silently change",t=>{
  const f=fixture(t); f.after.groups[0][0][field]=value; f.save();
  assert.throws(()=>f.run(),new RegExp("Identity metadata changed for studio2041: "+field));
});
test("removing an existing ID is rejected even when the candidate catalogs and inventory agree",t=>{
  const f=fixture(t); f.after.groups[0]=f.after.groups[0].filter(x=>x.i!=="studio2041"); delete f.after.orders.studio2041; f.save();
  assert.throws(()=>f.run(),/Removed existing portrait ID: studio2041/);
});
test("reordering existing ages cannot be hidden behind unchanged stage bytes",t=>{
  const f=fixture(t); f.after.orders.studio2041="abcdefg"; f.save();
  assert.throws(()=>f.run(),/Chronology changed for existing portrait ID: studio2041/);
});
test("new families require an explicit reviewed chronology rather than a fallback",t=>{
  const f=fixture(t); f.after.groups[2].push(entry("newUnique")); f.save();
  assert.throws(()=>f.run(),/missing explicit chronology: newUnique/);
});
for(const side of ["baselineRoot","candidateRoot"]) test(side+" consumed source hashes must match that tree's inventory",t=>{
  const f=fixture(t), p=path.join(f[side],SOURCES[0]); fs.appendFileSync(p,"// changed without inventory\n");
  assert.throws(()=>f.run(),/source inventory hash mismatch/);
});
for(const side of ["baselineRoot","candidateRoot"]) test(side+" actual stage payloads must match that tree's inventory",t=>{
  const f=fixture(t); write(f[side],stagePath("studio2041","a"),"unrecorded edit");
  assert.throws(()=>f.run(),/stage inventory hash mismatch/);
});
test("unapproved art remains blocked after its candidate inventory is recomputed",t=>{
  const f=fixture(t); f.after.payloads[stagePath("studio2041","g")]=Buffer.from("approved-looking but unlisted"); f.save();
  assert.throws(()=>f.run(),/Unapproved portrait payload change/);
});
test("an exact approved original-to-candidate stage repair passes in nonalphabetical age order",t=>{
  const f=fixture(t); f.after.payloads[stagePath("studio2041","g")]=Buffer.from("new candidate art"); f.save(); f.repairs([f.change()]);
  const r=f.run({repairsPath:f.repairsPath}); assert.equal(r.approvedStageRepairs.length,1); assert.equal(r.approvedStageRepairs[0].ageBand,"35–44"); assert.equal(r.unchangedExistingStages,13);
});
for(const key of ["originalSha256","candidateSha256"]) test("stale art allowlist "+key+" is rejected despite current inventory pins",t=>{
  const f=fixture(t); f.after.payloads[stagePath("studio2041","g")]=Buffer.from("new art"); f.save();
  const change=f.change(); change[key]="f".repeat(64); f.repairs([change]);
  assert.throws(()=>f.run({repairsPath:f.repairsPath}),/Stale repair (original|candidate) hash/);
});
test("stale inventory scope cannot reuse an otherwise valid art approval",t=>{
  const f=fixture(t); f.after.payloads[stagePath("studio2041","g")]=Buffer.from("new art"); f.save(); const r=f.repairs([f.change()]);
  r.candidateInventorySha256="e".repeat(64); write(f.temporary,"repairs.json",json(r));
  assert.throws(()=>f.run({repairsPath:f.repairsPath}),/Stale repairs candidate inventory hash/);
});
test("unused/no-op allowlist entries are rejected",t=>{
  const f=fixture(t); f.repairs([f.change()]);
  assert.throws(()=>f.run({repairsPath:f.repairsPath}),/Stale\/no-op repair/);
});
test("duplicate repair entries cannot inflate the approved count",t=>{
  const f=fixture(t); f.after.payloads[stagePath("studio2041","g")]=Buffer.from("new art"); f.save(); const c=f.change(); f.repairs([c,{...c}]);
  assert.throws(()=>f.run({repairsPath:f.repairsPath}),/Duplicate repair path/);
});
test("a valid art approval can never authorize the observed metadata collision",t=>{
  const f=fixture(t); f.after.groups[0][0]={...studio2041Collision}; f.after.payloads[stagePath("studio2041","g")]=Buffer.from("new art"); f.save(); f.repairs([f.change()]);
  assert.throws(()=>f.run({repairsPath:f.repairsPath}),/Identity metadata changed/);
});
test("a repair cannot relabel its stage age",t=>{
  const f=fixture(t); f.after.payloads[stagePath("studio2041","g")]=Buffer.from("new art"); f.save(); const c=f.change(); c.ageBand="75+"; f.repairs([c]);
  assert.throws(()=>f.run({repairsPath:f.repairsPath}),/Repair age band differs/);
});
test("changing global age boundaries is rejected even if all chronology strings stay unchanged",t=>{
  const f=fixture(t), file="src/pface.js";
  repin(f.candidateRoot,file,fs.readFileSync(path.join(f.candidateRoot,file),"utf8").replace("age<25?0","age<26?0"));
  assert.throws(()=>f.run(),/age-band boundaries changed/);
});
test("changing runtime pfBand selection cannot bypass preserved chronology",t=>{
  const f=fixture(t), file="src/pface.js";
  repin(f.candidateRoot,file,fs.readFileSync(path.join(f.candidateRoot,file),"utf8").replace("return pfStages(e)[pfBandOf(age)]","return 'a'"));
  assert.throws(()=>f.run(),/runtime stage selection disagrees/);
});
test("an incorrect stage selected only at an upper-edge age is rejected",t=>{
  const f=fixture(t), file="src/pface.js";
  repin(f.candidateRoot,file,fs.readFileSync(path.join(f.candidateRoot,file),"utf8").replace("return pfStages(e)[pfBandOf(age)]","return age===24?pfStages(e)[1]:pfStages(e)[pfBandOf(age)]"));
  assert.throws(()=>f.run(),/runtime stage selection disagrees with chronology: studio2041/);
});
test("a missing consumed stage inventory entry is rejected",t=>{
  const f=fixture(t), inv=JSON.parse(fs.readFileSync(path.join(f.candidateRoot,inventoryPath)));
  delete inv[stagePath("studio2041","g")]; write(f.candidateRoot,inventoryPath,json(inv));
  assert.throws(()=>f.run(),/inventory omits portrait stage/);
});
test("a symlink cannot substitute for a consumed portrait source",t=>{
  const f=fixture(t), file=stagePath("studio2041","a"), p=path.join(f.candidateRoot,file);
  fs.unlinkSync(p); fs.symlinkSync(path.join(f.baselineRoot,file),p);
  assert.throws(()=>f.run(),/Symlink source rejected/);
});
test("the caller must provide two distinct runtime roots",t=>{
  const f=fixture(t);
  assert.throws(()=>identityPreflight({baselineRoot:f.baselineRoot,candidateRoot:f.baselineRoot}),/distinct runtime trees/);
  assert.throws(()=>identityPreflight({candidateRoot:f.candidateRoot}),/Baseline runtime root must be explicit/);
});
test("CLI emits a receipt and is read-only; collision exits nonzero",t=>{
  const f=fixture(t), before=treeHashes(f.temporary), cli=path.join(__dirname,"identity-preflight.cjs");
  const r=cp.spawnSync(process.execPath,[cli,f.baselineRoot,f.candidateRoot],{encoding:"utf8"});
  assert.equal(r.status,0,r.stderr); assert.equal(JSON.parse(r.stdout).ok,true); assert.equal(r.stderr,""); assert.deepEqual(treeHashes(f.temporary),before);
  f.after.groups[0][0]={...studio2041Collision}; f.save(); const failed=cp.spawnSync(process.execPath,[cli,f.baselineRoot,f.candidateRoot],{encoding:"utf8"});
  assert.equal(failed.status,1); assert.equal(failed.stdout,""); assert.match(JSON.parse(failed.stderr).error,/Identity metadata changed/);
});
