"use strict";
// Local consistency check for an already downloaded GitHub receipt.
// Trust requires the published evidence commit and independent comparison with Actions.
// Never authorize a merge, an alert dismissal or a different commit with this tool.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const head="d15ff9bb758416e823128858797572bf47aa859d",tree="1696fce331658a85b19a69d41ee9bb2094845738";
const required={"career-interface":49340806997,"tests":49340807058,"windows-compatibility":49340807006,"qa":49340807533,"executive-design-lock":49340807037,"portrait-preview":49340807314,"repository-audit":49340806855,"alpha-endurance":49340806983,"desktop-head-security":49340806992};
function verify(r){
  assert.equal(r.head,head);
  assert.equal(r.tree,tree);
  assert.equal(r.base,"a8b20bd849adca5ef5168f3d2ec34b20da808515");
  assert.equal(r.testCommit,"c07601d4231c36357613ec18e47962dc07656687");
  assert.equal(r.zip,"651ac64c39077b0c631ade74e2ebf2a954f9853edac3b48f175d6e29751e5aa0");
  const jobs=new Map(), ids=new Set();
  for(const [name,id] of Object.entries(required)){
    const matching=r.runs.filter(w=>w.name===name);
    assert.equal(matching.length,1,name);
    const w=matching[0];assert.equal(w.id,id);assert.equal(w.conclusion,"success",name);
    for(const j of w.jobs){
      if(j.conclusion==="skipped")continue;
      assert.equal(j.conclusion,"success",j.name);
      assert.equal(j.status,"completed");
      assert.ok(!jobs.has(j.name)&&!ids.has(j.id));
      if(!["test","counts","integrated-simulation"].includes(j.name))
        assert.ok(j.lines.includes(head)||j.lines.includes(r.testCommit), "unbound checkout "+j.name);
      ids.add(j.id);jobs.set(j.name,j.lines);
    }
  }
  function lines(name){
    const l=jobs.get(name);assert.ok(l,name);return l;
  }
  function one(name,re){
    const a=lines(name).filter(x=>re.test(x));assert.equal(a.length,1,name+" "+re);return a[0];
  }
  for(const name of ["quick","windows","inventory","preview","lock","visual-atlas","active-career",
    "integrated-browser","integrated-simulation","integrated-parallel / simulation-assembly","test","counts"])lines(name);
  let pass=0,skip=0;
  for(let i=1;i<=4;i++){
    lines("integrated-parallel / simulation-cases ("+i+")");
    const name="Regression shard "+i+"/4";
    const count=key=>Number(one(name,new RegExp("^# "+key+" [0-9]+$")).split(" ")[2]);
    assert.equal(count("fail"),0);assert.ok(count("pass")>0);
    pass+=count("pass");skip+=count("skipped");
  }
  assert.equal(skip,1);
  assert.equal(pass,1582);
  one("Regression shard 4/4",/five save and load cycles .*# SKIP/);
  one("integrated-browser",/^0 graphical findings/);
  for(const name of ["quick","windows"])one(name,/^QA quick: 0 findings/);
  one("windows",/^WINDOWS_LAUNCHER .*exit=0/);
  for(const lang of ["javascript-typescript","python"]){
    const name="analyze ("+lang+") "+head;
    assert.ok(lines(name).includes(head));
    assert.equal(one(name,/^CODEQL SUMMARY/),"CODEQL SUMMARY runs=1 results=0 rules=0");
  }
  const scan="scan ("+head+")";assert.ok(lines(scan).includes(head));
  const summary=JSON.parse(one(scan,/^\{"trackedFilesScanned".*"historyScanned":true/));
  assert.deepEqual(summary,{trackedFilesScanned:785,treeFindings:0,historyScanned:true,historyFindings:0,historyExcused:3});
  const c=JSON.parse(one("real-interface",/^\{"revision":/));
  assert.equal(c.revision,head);assert.equal(c.accepted,true);
  assert.deepEqual(c.cases.map(x=>[x.state,x.seed,x.mode].join("/")).sort(),["CA/12/0","CA/12/1","CA/12/2","OH/8/0","OH/8/1","OH/8/2"]);
  assert.ok(c.cases.every(x=>x.status==="legislative-slice-reached"&&x.agreements>=1));
  one("real-interface",/^# pass 2$/);one("real-interface",/^# skipped 0$/);
  one("real-interface",/^desktop acceptance .*128\/128 checks pass .* 0 failures/);
  const d="desktop-package";assert.ok(lines(d).includes(head));
  assert.ok(lines(d).includes(r.zip+" *dist/Republic.zip"));
  one(d,/^PASS: 9 of 9/);
  for(const channel of ["msedge","chromium"]){
    const x=JSON.parse(one(d,new RegExp('^\\{"channel":"'+channel+'"')));
    assert.ok(x.upgrade.identical&&x.restart&&x.damagedImportRetained&&x.packedRestart);
    assert.deepEqual(x.packed.map(p=>[p.k,p.q]),[["1",120],["2",160],["3",200]]);
    assert.ok(x.packed.every(p=>p.stored>0&&p.stored<p.characters));
    assert.deepEqual(x.quota,{rejected:true,prior:true,live:true,alert:true,exported:true,recovered:true});
    assert.ok(x.broadcast.manualMatches&&x.broadcast.frames.every(f=>f.focused));
    assert.deepEqual(x.broadcast.frames.map(f=>f.pct),[12,30,50,72,90,100]);
  }
  for(const p of ["TX, R, 8, 160","OH, D, 42, 200"])
    one("browser-endurance ("+p+")",/^No limit broken\./);
  const career=JSON.parse(one("active-career",/^\{"quarters":/));
  assert.equal(career.quarters,160);assert.equal(career.loadFailures,0);assert.equal(career.errors,0);
  const assembly="integrated-parallel / simulation-assembly";
  one(assembly,/^resuming: 109 of 109 jobs already done by this exact source$/);
  const proof=require("./distributed-proof.json"),simulation=require("./simulation.json");
  const assembled=JSON.parse(one(assembly,/^DISTRIBUTED_EVIDENCE /).slice("DISTRIBUTED_EVIDENCE ".length));
  assert.equal(proof.commit,r.testCommit);assert.equal(proof.tree,r.tree);
  assert.equal(proof.run,String(required.qa));assert.equal(proof.attempt,"1");
  assert.equal(proof.count,4);assert.equal(proof.cases,109);assert.equal(assembled.cases,109);
  assert.equal(Object.keys(proof.durations).length,109);
  assert.equal(proof.caseDigest,assembled.caseDigest);assert.equal(proof.seed,20261204);
  assert.equal(proof.caseDigest,"195dc8a2f62164c95edd58475a572310f5ed9e47b191a9663db8d960410c5af8");
  assert.deepEqual(assembled.summary,simulation.summary);
  assert.equal(assembled.summary.new,0);assert.equal(assembled.summary.known,3);
  assert.equal(simulation.findings.length,3);
  assert.ok(simulation.findings.every(f=>f.known.id==="BL-019"&&f.sev==="low"));
  return {head,pass,skip,jobs:jobs.size};
}
if(require.main===module){
  const data=JSON.parse(fs.readFileSync(path.join(__dirname,"hosted.json")));
  console.log(verify(data));
  const controls=[
    (x,j)=>j("integrated-parallel / simulation-assembly").lines=[],
    (x,j)=>j("integrated-parallel / simulation-assembly").lines=j("integrated-parallel / simulation-assembly").lines.map(l=>l.replace('"cases":109','"cases":108')),
    x=>x.head="0".repeat(40),x=>x.tree="0".repeat(40),x=>x.zip="0".repeat(64),
    x=>x.runs=x.runs.filter(w=>w.name!=="qa"),
    x=>x.runs.find(w=>w.name==="tests").jobs.pop(),
    (x,j)=>j("quick").lines=[],
    (x,j)=>j("real-interface").lines=j("real-interface").lines.map(l=>l.replace('"seed":12','"seed":10')),
    (x,j)=>(j("desktop-package").lines=[]),
    (x,j)=>j("real-interface").lines=j("real-interface").lines.filter(l=>!l.includes("accepted")),
    (x,j)=>j("integrated-simulation").conclusion="skipped",
    (x,j)=>j("analyze (python) "+head).lines.push("CODEQL SUMMARY runs=1 results=1 rules=1"),
    (x,j)=>j("scan ("+head+")").lines=[],
  ];
  for(const mutate of controls){
    const x=structuredClone(data);
    mutate(x,name=>x.runs.flatMap(w=>w.jobs).find(j=>j.name===name));
    assert.throws(()=>verify(x));
  }
  console.log("Rejected",controls.length,"altered or incomplete receipts");
}
module.exports={verify};
