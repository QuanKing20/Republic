"use strict";
const {path,root,git,exact,check,clean,hash,read,folder,id,cp}=require("./core");
const {data,brief,skill,atlas}=require("./knowledge");
const ev=require("./evidence");
const demos={
 visual:["b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa","f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f","C"],
 defect:["e496023aa9db06eb41ad70542201b7758d649736","e86f128eecce4b332b80a79f1ab75038f88b9dc3","lg-federal-overcount"]
};
function scope(base,head,other){
 exact(base);exact(head);
 git("merge-base","--is-ancestor",base,head);
 function paths(rev){return git("diff","--no-renames","--name-only",base,rev).split("\n").filter(Boolean)}
 const changed=paths(head),result={base,head,changed,tree:git("rev-parse",head+"^{tree}"),decision:"human review required"};
 if(other){
  exact(other);git("merge-base","--is-ancestor",base,other);
  const files=new Set(paths(other));result.other=other;result.overlap=changed.filter(p=>files.has(p));
 }
 return result;
}
function preflight(base,branch,owner){
 const head=clean();
 check(git("branch","--show-current")===branch,"Wrong lane");
 const status=scope(base,head);
 const verified=cp.execFileSync(process.execPath,["tools/checkpoint.js","--owner="+id(owner),"--verify"],{cwd:root,encoding:"utf8"});
 check(verified.startsWith("owner "+owner+" "+branch+" "),"Ownership failed");
 return {...status,verified:verified.trim()};
}
const help=`Republic Foundry · node tools/foundry COMMAND
  doctor | brief "task" | skills | skill NAME | atlas ID
  preflight BASE BRANCH OWNER | scope BASE HEAD [OTHER]
  demo visual|defect ID
  run visual|defect ID BASE HEAD VARIANT
  verify visual|defect ID BASE HEAD VARIANT TRUSTED_RECEIPT [--offline]
  check-demo visual|defect ID TRUSTED_RECEIPT
  pack ID HEAD | benchmark
  register PLAN | score PLAN PLAN_HASH SCORES SCORES_HASH
Use full commit IDs. Read docs/foundry/README.md before executing trusted code.`;
function input(file,receipt){
 const buf=read(path.dirname(file),path.basename(file),8<<20);
 if(receipt!==undefined)check(hash(buf)===receipt,"Registration or scoring file changed");
 return {digest:hash(buf),value:JSON.parse(buf)};
}
async function command(cmd,...args){
 const [a,b,c,d]=args;
 switch(cmd){
 case undefined:case "help":return help;
 case "brief":return brief(args.join(" ")).text;
 case "skill":check(data.skills.some(s=>s.id===a),"Unknown skill. Run node tools/foundry skills");return skill(a);
 case "doctor":return require("./doctor").doctor();
 case "skills":return data.skills.map(s=>s.id+" — "+s.trigger).join("\n");
 case "atlas":return atlas(a);
 case "scope":return scope(a,b,c);
 case "preflight":return preflight(a,b,c);
 case "demo":case "check-demo":
  check(Object.hasOwn(demos,a),"Unknown demo: use visual or defect");
  return command(cmd==="demo"?"run":"verify",a,b,...demos[a],...args.slice(2));
 case "run":check(args.length===5,"run needs: KIND ID BASE HEAD VARIANT");return ev.run(ev.planFor(...args));
 case "verify":{
  const verifier=clean();
  const offline=args[args.length-1]==="--offline",rest=offline?args.slice(0,-1):args;
  check(rest.length===6,"verify needs: KIND ID BASE HEAD VARIANT TRUSTED_RECEIPT [--offline]");
  const plan=ev.planFor(...rest.slice(0,5)),dir=folder(b),result=ev.inspect(dir,plan,rest[5]);
  // Default: run the workflow again and compare. --offline checks internal consistency only and says so.
  const proof=offline?{mode:"consistency-only",warning:"Not reproduced. Evidence could have been invented."}:await ev.reproduce(dir,plan);
  check(clean()===verifier,"Verifier moved");
  return {verification:proof,receipt:rest[5],verifier,plan,...result};
 }
 case "pack":return require("./package").pack(a,b);
 case "benchmark":clean();return require("./bench").compare();
 case "register":{
  const p=input(a);return {digest:p.digest,trials:require("./study").schedule(p.value)};
 }
 case "score":{
  check(args.length===4,"score needs: PLAN PLAN_HASH SCORES SCORES_HASH (both external hashes required)");
  return require("./study").score(input(a,b).value,input(c,d).value,(trial,receipt)=>
   input(path.join(path.dirname(c),trial+".json"),receipt).value);
 }
 default:throw Error("Unknown command. Run node tools/foundry help");
 }
}
if(require.main===module)command(...process.argv.slice(2)).then(v=>console.log(typeof v==="string"?v:JSON.stringify(v,null,2))).catch(e=>{
 console.error(/^Republic Foundry/.test(e.message)?e.message:String(e.message).split("\n")[0].slice(0,300));process.exitCode=1;
});
module.exports={command,demos,scope};
