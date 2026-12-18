"use strict";
// Function inventory for every distinct JS source blob at every fetched branch tip.
// Parsing and structural complexity are evidence, not semantic approval.
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process"),crypto=require("node:crypto"),acorn=require("acorn");
const root=path.resolve(__dirname,"../.."),dir=path.join(root,"qa-report","exhaustive-audit");
const git=(...a)=>cp.execFileSync("git",a,{cwd:root,encoding:"utf8",maxBuffer:128*1024*1024,windowsHide:true});
const hash=s=>crypto.createHash("sha256").update(s).digest("hex");
const refs=git("for-each-ref","--format=%(refname) %(objectname)","refs/remotes/origin").trim().split("\n").filter(Boolean).map(l=>{const i=l.lastIndexOf(" ");return {ref:l.slice(0,i),sha:l.slice(i+1)} }).filter(x=>!x.ref.endsWith("/HEAD"));
const rev=git("rev-parse","HEAD").trim(),base="refs/remotes/origin/chatgpt/integrated-alpha";
if(!refs.some(x=>x.ref===base))throw Error("Fetch all remote branch refs before auditing");
const tips=[...refs,{ref:"audit-candidate",sha:rev}],objects=new Map(),branches=[];
const tree=sha=>git("ls-tree","-r","-z",sha).split("\0").filter(Boolean).map(l=>{const [m,p]=l.split("\t"),[mode,type,oid]=m.split(" ");return {mode,type,oid,path:p}});
const baseTree=new Map(tree(base).map(x=>[x.path,x.oid]));
for(const b of tips){
 const rows=tree(b.sha),map=new Map(rows.map(x=>[x.path,x.oid])),changes=[];
 for(const x of rows){if(baseTree.get(x.path)!==x.oid)changes.push({path:x.path,state:baseTree.has(x.path)?"modified":"branch-only",oid:x.oid});
  if(x.type==="blob"&&/\.(?:js|cjs|mjs|py)$/.test(x.path)){const e=objects.get(x.oid)||{oid:x.oid,paths:new Set(),refs:new Set()};e.paths.add(x.path);e.refs.add(b.ref);objects.set(x.oid,e)}}
 for(const [p,oid] of baseTree)if(!map.has(p))changes.push({path:p,state:"absent",oid});
 const [behind,ahead]=git("rev-list","--left-right","--count",base+"..."+b.sha).trim().split(/\s+/).map(Number);
 const ancestor=cp.spawnSync("git",["merge-base","--is-ancestor",b.sha,base],{cwd:root}).status;
 let branchEdits=[],mergeBase=null;try{mergeBase=git("merge-base",base,b.sha).trim();const origin=new Map(tree(mergeBase).map(x=>[x.path,x.oid]));for(const p of new Set([...origin.keys(),...map.keys()]))if(origin.get(p)!==map.get(p))branchEdits.push({path:p,branchOid:map.get(p)||null,integratedOid:baseTree.get(p)||null,alreadyPresent:map.get(p)===baseTree.get(p)});}catch(_){/* disconnected report history */}
 branches.push({...b,files:rows.length,behind,ahead,ancestorOfIntegrated:ancestor===0,changes,mergeBase,branchEdits,unreconciledEdits:branchEdits.filter(x=>!x.alreadyPresent).length,classification:/\/qa-(?:agent|artwork|graphics|infrastructure|local|results)/.test(b.ref)?"report-or-job-data":ancestor===0?"ancestral":"requires-reconciliation"});
}
function label(n,p){if(n.id?.name)return n.id.name;if(p?.type==="VariableDeclarator")return p.id.name||"(destructured)";if(p?.key)return p.key.name||String(p.key.value??"(computed)");if(p?.type==="AssignmentExpression")return p.left.name||p.left.property?.name||"(assignment)";return "(anonymous)"}
function inspect(code,commonJS){
 let ast;try{ast=acorn.parse(code,{ecmaVersion:"latest",sourceType:"script",locations:true,allowHashBang:true,allowReturnOutsideFunction:commonJS})}catch(_){ast=acorn.parse(code,{ecmaVersion:"latest",sourceType:"module",locations:true,allowHashBang:true})}
 const result=[],stack=[];
 function visit(n,p){if(!n||typeof n!=="object"||typeof n.type!=="string")return;
  const fn=/^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
  if(fn){const a={name:label(n,p),line:n.loc.start.line,endLine:n.loc.end.line,start:n.start,end:n.end,parameters:n.params.length,async:!!n.async,complexityEstimate:1,sha256:hash(code.slice(n.start,n.end)),semanticReview:"unreviewed"};result.push(a);stack.push(a)}
  const top=stack.at(-1);if(top&&(/^(?:IfStatement|ConditionalExpression|ForStatement|ForInStatement|ForOfStatement|WhileStatement|DoWhileStatement|CatchClause)$/.test(n.type)||n.type==="SwitchCase"&&n.test||n.type==="LogicalExpression"))top.complexityEstimate++;
  for(const [k,v] of Object.entries(n)){if(k==="loc")continue;if(Array.isArray(v))for(const x of v)visit(x,n);else visit(v,n)}
  if(fn)stack.pop();
 }
 visit(ast,null);return result;
}
const rows=[],python=[],failures=[];
for(const e of objects.values()){
 const paths=[...e.paths].sort(),rec={oid:e.oid,paths,refs:[...e.refs].sort()};if(paths.some(x=>x.endsWith(".py")))python.push(rec);
 if(!paths.some(x=>/\.(?:js|cjs|mjs)$/.test(x)))continue;
 try{const s=git("cat-file","blob",e.oid);rows.push({...rec,functions:inspect(s,paths.every(p=>/^(?:tools|tests)\//.test(p)||p.endsWith(".cjs")))})}catch(err){failures.push({...rec,reason:String(err.name||"Error"),line:err.loc?.line??null,column:err.loc?.column??null})}
}
fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,"branches.json"),JSON.stringify({revision:rev,base:git("rev-parse",base).trim(),branches},null,2));fs.writeFileSync(path.join(dir,"javascript-functions.json"),JSON.stringify({revision:rev,blobs:rows,failures},null,2));fs.writeFileSync(path.join(dir,"python-source-blobs.json"),JSON.stringify(python));const summary={revision:rev,remoteBranches:refs.length,jsBlobs:rows.length,jsFunctions:rows.reduce((n,x)=>n+x.functions.length,0),distinctFunctionBodies:new Set(rows.flatMap(x=>x.functions.map(f=>f.sha256))).size,pythonBlobs:python.length,parseFailures:failures.length,ancestralBranches:branches.filter(x=>x.ancestorOfIntegrated).length,branchesRequiringReconciliation:branches.filter(x=>x.ref!=="audit-candidate"&&x.classification==="requires-reconciliation").length};fs.writeFileSync(path.join(dir,"function-summary.json"),JSON.stringify(summary,null,2));console.log(JSON.stringify(summary));if(failures.length)process.exitCode=1;
