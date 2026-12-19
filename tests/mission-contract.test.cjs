const test=require("node:test"),assert=require("node:assert/strict");
const {manifest,prompt,receipt,score,WEIGHTS}=require("../tools/dev/mission-contract.cjs");
const src=require("../docs/ch82/dispatch.json"), clone=x=>JSON.parse(JSON.stringify(x)), h="a".repeat(40), hex="b".repeat(64);
const link="https://github.com/QuanKing20/Republic/issues/65#issuecomment-123";
function rec(){const m=src.missions[0];return{schema:1,snapshot:src.snapshot,mission:m.id,owner:m.owner,base:m.base,branch:m.branch,head:h,ack:link,pr:"https://github.com/QuanKing20/Republic/pull/999",changedPaths:["docs/a.md"],environment:"test fixture, no production",limitations:"fixture",gates:m.required.map(id=>({id,head:h,status:"pass",command:"fixture",detail:"fixture",url:id==="hosted-regression"?"https://github.com/QuanKing20/Republic/actions/runs/123":link,reviewer:"other",archiveSha256:hex}))};}
function scores(){return{rubric:"311-v1.0",head:h,artifactSha256:hex,panel:"fixed",criteria:Object.entries(WEIGHTS).map(([id,weight])=>({id,weight,grade:"U"}))};}
test("manifest and both prompts, no action execution",()=>{assert.equal(manifest(src).missions.length,2);assert.match(prompt(src,"CH80"),/RECEIVED/);assert.match(prompt(src,"CH81"),/higher-office/);});
for(const [name,mut] of Object.entries({
 "duplicate ID":d=>d.missions[1].id=d.missions[0].id,
 "branch collision":d=>d.missions[1].branch=d.missions[0].branch,
 "scope collision":d=>d.missions[1].scope.push(d.missions[0].scope[0]),
 "short base":d=>d.missions[0].base="deadbeef",
 "missing required gate":d=>d.missions[0].required=d.missions[0].required.filter(x=>x!=="hosted-regression"),
 "wrong rubric":d=>d.rubric="custom",
 "wrong owner":d=>d.missions[0].owner="freebuff1",
 "bad dispatch":d=>d.missions[0].dispatch="https://github.com/elsewhere/issues/65"}))
 test("reject "+name,()=>{let d=clone(src);mut(d);assert.throws(()=>manifest(d));});
test("valid reported result remains REVIEW_REQUIRED",()=>assert.equal(receipt(src,rec(),h).disposition,"REVIEW_REQUIRED"));
for(const [name,mut] of Object.entries({
 "stale head":r=>r.head="c".repeat(40),
 "wrong base":r=>r.base=h,
 "missing acknowledgment":r=>delete r.ack,
 "wrong snapshot":r=>r.snapshot="old",
 "duplicate result":r=>r.gates.push(r.gates[0]),
 "stale result":r=>r.gates[0].head="c".repeat(40),
 "self independent approval":r=>r.gates.find(g=>g.id==="independent-review").reviewer=r.owner,
 "fake hosted evidence":r=>r.gates.find(g=>g.id==="hosted-regression").url=link,
 "no package hash":r=>delete r.gates.find(g=>g.id==="package").archiveSha256,
 "escape path":r=>r.changedPaths=["../foo"]}))
 test("reject receipt "+name,()=>{let r=rec();mut(r);assert.throws(()=>receipt(src,r,h));});
test("missing, failed, pending and skipped required gates hold",()=>{for(const status of ["fail","pending","blocked","not-run","skipped"]){let r=rec();r.gates[0].status=status;assert.equal(receipt(src,r,h).disposition,"HOLD");}let r=rec();r.gates.pop();assert.equal(receipt(src,r,h).disposition,"HOLD");});
test("unknown coverage is null, interval 0–100",()=>{let x=score(scores());assert.equal(x.rated,0);assert.equal(x.fullIndex,null);assert.deepEqual(x.possibleInterval,[0,100]);});
test("partial and author-only not a full score",()=>{let s=scores();Object.assign(s.criteria[0],{grade:2,head:h,evidence:link,rationale:"fixture",review:"author"});let x=score(s);assert.equal(x.earned,4);assert.equal(x.rated,8);assert.equal(x.observedSubsetPct,50);assert.deepEqual(x.possibleInterval,[4,96]);assert.equal(x.fullIndex,null);assert.equal(x.independent.rated,0);});
test("reject changed weight, omitted criterion, stale or self-reviewed grade",()=>{for(const mut of [s=>s.criteria[0].weight=9,s=>s.criteria.pop(),s=>Object.assign(s.criteria[0],{grade:3,head:"d".repeat(40),evidence:link,rationale:"x",review:"author",limitingDefect:false}),s=>Object.assign(s.criteria[0],{grade:3,head:h,evidence:link,rationale:"x",review:"independent",reviewer:"same",author:"same",limitingDefect:false}),s=>Object.assign(s.criteria[0],{grade:4,head:h,evidence:link,rationale:"x",review:"author",limitingDefect:true})]){let s=scores();mut(s);assert.throws(()=>score(s));}});
test("weights total exactly 100; all independent grade 3 returns 75",()=>{assert.equal(Object.values(WEIGHTS).reduce((a,b)=>a+b),100);let s=scores();for(const c of s.criteria)Object.assign(c,{grade:3,head:h,evidence:link,rationale:"fixture",review:"independent",reviewer:"B",author:"A",limitingDefect:false});assert.equal(score(s).fullIndex,75);});
