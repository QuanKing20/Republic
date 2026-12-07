const path=require("path"),fs=require("fs");const wt=path.resolve(process.argv[2]),dir=path.resolve(process.argv[3]);
const {load}=require(path.join(wt,"tests/harness.js"));
for(const f of fs.readdirSync(dir).sort()){
  const text=fs.readFileSync(path.join(dir,f),"utf8"),from=JSON.parse(text).v;
  const g=load(); let ok=false,err="";
  try{ok=g.run("loadText(__qaData.t)",{t:text})}catch(e){err=e.message}
  if(!ok){console.log(f,"LOAD FAILED",err||g.run("msg"));continue}
  const q0=g.run("G.n.q"),me0=g.run("G.me.nm");
  let tickErr="";try{g.run("render=function(){}");for(let i=0;i<40;i++)g.run("tick(1)")}catch(e){tickErr=e.message}
  const saved=g.run("saveText()"),v=JSON.parse(saved).v;
  const g2=load();const ok2=g2.run("loadText(__qaData.t)",{t:saved});const again=g2.run("saveText()");
  const finite=g.run("Object.values(G.S).every(s=>['u','w','pop','pov','h','res','inv'].every(k=>isFinite(s[k])))");
  console.log(f.padEnd(14),"v"+from,"->","v"+v,"loaded q",q0,me0,"| +40q",tickErr?("ERR "+tickErr):"ok","| finite",finite,"| resave loads",ok2,"| resave identical",again===saved);
}
