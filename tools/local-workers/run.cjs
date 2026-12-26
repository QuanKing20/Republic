'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const dir=path.resolve(__dirname,'../../worker-data');
fs.mkdirSync(dir,{recursive:true});
const lock=path.join(dir,'running.lock');
const logfile=path.join(dir,'activity.log');
if(fs.existsSync(logfile)&&fs.statSync(logfile).size>1024*1024)fs.renameSync(logfile,logfile+'.old');
function log(msg){
  const line=new Date().toISOString()+' '+msg;
  fs.appendFileSync(logfile,line+'\n');console.log(line);
}
if(fs.existsSync(lock)&&Date.now()-fs.statSync(lock).mtimeMs>35*60*1000)fs.unlinkSync(lock);
try{fs.writeFileSync(lock,String(process.pid),{flag:'wx'})}
catch(e){if(e.code==='EEXIST')process.exit(0);throw e}
try{
  if(!fs.existsSync(path.join(dir,'paused'))){
    for(const role of ['localdev','localqa','vision']){
      if(fs.existsSync(path.join(dir,'paused')))break;
      const p=spawnSync(process.execPath,[path.join(__dirname,role==='vision'?'critique.cjs':'worker.cjs'),role],{
        timeout:(role==='vision'?5:12)*60*1000,windowsHide:true,encoding:'utf8',cwd:dir,
        env:{...process.env,GH_PROMPT_DISABLED:'1',GH_HOST:'github.com'}});
      log(role+' '+(p.status===0?p.stdout.trim().slice(0,140):
        'retry next cycle: '+(p.stderr||p.error?.message||'no result').slice(0,250)));
      if(p.status!==0)process.exitCode=1;
    }
  }
}finally{fs.rmSync(lock,{force:true})}
