'use strict';
const fs=require('node:fs'), path=require('node:path'), cp=require('node:child_process'), os=require('node:os');
const node=process.execPath, mode=process.argv[2], check=process.argv[3]==='--check';
const root=path.resolve(__dirname,'../..');
function run(file,args,show=false,cwd=root){
  const r=cp.spawnSync(file,args,{encoding:'utf8',cwd,stdio:show?'inherit':['ignore','pipe','pipe'],timeout:240000,windowsHide:true});
  if(r.error)throw r.error;
  if(r.status!==0)throw Error(path.basename(file)+' failed. '+(r.stderr||r.stdout||'See output above.').trim());
  return (r.stdout||'').trim();
}
function xml(s){return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function definition(dest,sid){
  const start=new Date(Date.now()+900000).toISOString().replace(/\.\d+Z$/,'Z');
  return '<?xml version="1.0" encoding="UTF-16"?>\n'+
    '<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">'+
    '<Triggers><TimeTrigger><Repetition><Interval>PT15M</Interval><StopAtDurationEnd>false</StopAtDurationEnd></Repetition><StartBoundary>'+start+'</StartBoundary><Enabled>true</Enabled></TimeTrigger>'+
    '<LogonTrigger><Enabled>true</Enabled><UserId>'+sid+'</UserId></LogonTrigger></Triggers>'+
    '<Principals><Principal id="Owner"><UserId>'+sid+'</UserId><LogonType>InteractiveToken</LogonType><RunLevel>LeastPrivilege</RunLevel></Principal></Principals>'+
    '<Settings><MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy><DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries><StopIfGoingOnBatteries>false</StopIfGoingOnBatteries><StartWhenAvailable>true</StartWhenAvailable><ExecutionTimeLimit>PT30M</ExecutionTimeLimit></Settings>'+
    '<Actions Context="Owner"><Exec><Command>'+xml(node)+'</Command><Arguments>&quot;'+xml(path.join(dest,'tools/local-workers/run.cjs'))+'&quot;</Arguments><WorkingDirectory>'+xml(dest)+'</WorkingDirectory></Exec></Actions></Task>';
}
function main(){
  if(process.platform!=='win32')throw Error('Windows required.');
  const system=path.join(process.env.SystemRoot,'System32');
  const name=check?'Republic Worker Test '+process.pid:'Republic Desktop Workers';
  const dest=check?fs.mkdtempSync(path.join(os.tmpdir(),'Republic Test ')):path.join(process.env.LOCALAPPDATA,'RepublicWorkers');
  const state=path.join(dest,'worker-data'),pause=path.join(state,'paused');
  const sch=(op,...rest)=>run(path.join(system,'schtasks.exe'),['/'+op,'/TN',name,...rest]);
  if(mode==='Status'){
    console.log('Reports:',state,'Paused:',fs.existsSync(pause));
    for(const name of ['vision-test','localdev-vision','localqa-vision']){
      const file=path.join(state,name+'.json');if(fs.existsSync(file))console.log(name,JSON.parse(fs.readFileSync(file,'utf8')));
    }
    const file=path.join(state,'activity.log');
    if(fs.existsSync(file))console.log(fs.readFileSync(file,'utf8').trim().split(/\r?\n/).slice(-10).join('\n'));
    console.log(sch('Query','/FO','LIST','/V'));
    for(const role of ['localdev','localqa']){
      const f=path.join(state,role+'-reviews.json');
      if(fs.existsSync(f))for(const t of JSON.parse(fs.readFileSync(f)).slice(-4))console.log(role,t.to,t.key,t.status);
    }
    return;
  }
  if(mode==='Pause'){fs.writeFileSync(pause,'paused');console.log('Paused after current worker.');return}
  if(mode==='Resume'){fs.rmSync(pause,{force:true});console.log(sch('Run'));return}
  if(mode==='Remove'){
    sch('Query');
    try{sch('End')}catch{}
    console.log(sch('Delete','/F'),'Reports retained at',state);return;
  }
  if(mode!=='Install'||parseInt(process.versions.node)<22)throw Error('Use Install.cmd with Node 22 or newer.');
  const sid=run(path.join(system,'whoami.exe'),['/user','/fo','csv','/nh']).match(/S-1-[0-9-]+/)?.[0];
  if(!sid)throw Error('Cannot identify current Windows account.');
  run('git.exe',['--version']);
  run('gh.exe',['--version']);
  if(!check){
    if(run('gh.exe',['api','user','--jq','.login']).toLowerCase()!=='quanking20')throw Error('GitHub CLI must be signed into the Republic owner account.');
    run('gh.exe',['api','repos/QuanKing20/Republic/issues/856','--silent']);
    fs.mkdirSync(state,{recursive:true});
    const lock=path.join(state,'running.lock'),start=Date.now();
    let announced=false;
    for(;;){
      try{fs.writeFileSync(lock,'install-'+process.pid,{flag:'wx'});break}
      catch(e){
        if(e.code!=='EEXIST')throw e;
        if(!announced){console.log('Waiting for the current worker cycle to finish...');announced=true}
        if(Date.now()-start>36*60000)throw Error('Worker is still locked. Check Status.cmd.');
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,3000);
      }
    }
    process.on('exit',()=>{try{if(fs.readFileSync(lock,'utf8')==='install-'+process.pid)fs.unlinkSync(lock)}catch{}});

  }
  fs.mkdirSync(state,{recursive:true});
  for(const f of ['candidate-qa/vision-resume.cjs','tools/local-workers/vision.cjs','tools/local-workers/quality.cjs','tools/local-workers/quality-model.json','candidate-qa/vision.cjs','tools/local-workers/preferences.cjs','tools/local-workers/photo.cjs','tools/local-workers/inspect.cjs','tools/local-workers/critique.cjs','tools/local-workers/inspector.cjs','candidate-qa/inspector.cjs','tools/republic-inbox.cjs','tools/local-workers/run.cjs','tools/local-workers/core.cjs','tools/local-workers/studio.cjs','tools/local-workers/sweep.cjs','tools/republic-review.cjs','candidate-qa/republic-review.cjs','candidate-qa/layout-sweep.cjs','candidate-qa/sweep-cycle.cjs','tools/local-workers/worker.cjs','tools/local-workers/manage.cjs','candidate-qa/local-workers.cjs','candidate-qa/studio.cjs']){
    const out=path.join(dest,f);
    fs.mkdirSync(path.dirname(out),{recursive:true});
    if(path.join(root,f)!==out)fs.copyFileSync(path.join(root,f),out);
  }
  const votes=path.join(root,'owner-votes.json'),stored=path.join(state,'owner-votes.json');
  if(fs.existsSync(votes)&&!fs.existsSync(stored))fs.copyFileSync(votes,stored);
  console.log('Checking browser and worker prerequisites...');
  run(path.join(system,'cmd.exe'),['/d','/c','npm.cmd','install','--ignore-scripts','--no-audit','--no-fund','--no-save','playwright-core@1.57.0'],true,dest);
  run(node,[path.join(dest,'candidate-qa/local-workers.cjs'),'--browser',...(check?['--preview']:[])],true,check?root:dest);
  run(node,[path.join(dest,'candidate-qa/republic-review.cjs')],true,dest);
  run(node,[path.join(dest,'candidate-qa/layout-sweep.cjs')],true,dest);
  run(node,[path.join(dest,'candidate-qa/inspector.cjs')],true,dest);
  run(node,[path.join(dest,'candidate-qa/vision.cjs')],true,dest);
  run(node,[path.join(dest,'candidate-qa/vision-resume.cjs')],true,dest);
  if(!check)run(node,[path.join(dest,'tools/local-workers/vision.cjs')],true,dest);
  if(check)run(node,[path.join(dest,'candidate-qa/studio.cjs')],true,root);
  const file=path.join(dest,'schedule.xml');
  fs.writeFileSync(file,'\ufeff'+definition(dest,sid),'utf16le');
  if(check)fs.writeFileSync(pause,'isolated CI smoke');
  console.log(sch('Create','/XML',file,...(check?[]:['/F'])));
  try{
    const registered=sch('Query','/XML').replace(/\0/g,'');
    if(!registered.includes('PT15M')||!registered.includes('LogonTrigger')||!registered.includes('run.cjs'))throw Error('Check scheduled task triggers.');
    if(check){console.log('PASS isolated task registration and readback');return}
    fs.rmSync(pause,{force:true});
    fs.unlinkSync(path.join(state,'running.lock'));
    console.log(sch('Run'));
    console.log('Registered for sign-in and every 15 minutes. First cycle requested. Open Status.cmd to check results.');
  }finally{
    if(check){sch('Delete','/F');fs.rmSync(dest,{recursive:true,force:true,maxRetries:3})}
  }
}
try{main()}catch(e){console.error('Republic:',e.message);process.exitCode=1}
