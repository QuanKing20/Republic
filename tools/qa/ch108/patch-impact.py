"""Exact #409 impact CLI overlay; coordinate heavy test runs with #410's existing tests lock."""
import hashlib,pathlib,sys
P=pathlib.Path
def gitsha(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
src,out=map(P,sys.argv[1:]);raw=src.read_bytes()
if gitsha(raw)!='df8b9527cd596674ebd237f2a0970573f3ee4141':raise ValueError('wrong impact source')
s=raw.decode();a=s.index('function main(){');b=s.index('if(require.main===module)',a)
s=s[:a]+'''// Share the established run.js lock for every CLI that executes a test suite.
function main(){
 const [cmd,graphPath,...opts]=process.argv.slice(2);
 assert.ok(["collect","plan","run"].includes(cmd)&&graphPath,"usage: node tools/dev/impact.cjs collect|plan|run /path/graph.json [test paths|--first|--workers=N|--wait=N]");
 const waits=opts.filter(x=>x.startsWith("--wait="));
 assert.ok(waits.length<=1&&(!waits.length||/^--wait=\\d+$/.test(waits[0])),"invalid --wait seconds");
 const waitSec=waits.length?Number(waits[0].slice(7)):0;
 assert.ok(Number.isSafeInteger(waitSec)&&waitSec>=0&&waitSec<=3600,"--wait must be 0–3600 seconds");
 const args=opts.filter(x=>!x.startsWith("--wait=")),root=process.cwd();
 let graph;try{graph=JSON.parse(fs.readFileSync(graphPath))}catch(_){graph={}}
 if(cmd==="plan"){console.log(JSON.stringify(plan(root,graph),null,2));return}
 const guard=require("./guard"),got=guard.acquire("tests",{cmd:"impact:"+cmd,waitMs:waitSec*1000});
 if(!got.ok){console.error("Shared test lock unavailable ("+got.reason+"); no tests launched. Use --wait=120 to queue.");process.exitCode=3;return}
 try{
  if(cmd==="collect"){
   const dst=path.resolve(graphPath);assert.ok(!dst.startsWith(root+path.sep),"write graph outside checkout");
   fs.writeFileSync(dst,JSON.stringify(collect(root,args.length?args:undefined),null,2)+"\\n");return
  }
  process.exitCode=run(root,graph,{firstOnly:args.includes("--first"),workers:Number(args.find(x=>x.startsWith("--workers="))?.split("=")[1]||1)})
 }finally{guard.release("tests")}
}
'''+s[b:]
if out.exists():raise ValueError('output exists')
out.write_text(s)
print(gitsha(out.read_bytes()))
