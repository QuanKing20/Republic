'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const endpoint='http://127.0.0.1:11434/api/';
const local=m=>!m.remote_model&&!m.remote_host&&typeof m.name==='string'&&/^(qwen3-vl:(8b(-instruct)?|4b(-instruct)?|latest)|qwen3\.5:9b|gemma3:(4b|12b)|llava:(7b|latest))$/.test(m.name);
async function api(request,method,body,timeout){
 const opt={redirect:'error',signal:AbortSignal.timeout(Math.max(1,timeout))};
 if(body)Object.assign(opt,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 let res;
 try{res=await request(endpoint+method,opt)}
 catch(e){throw Error(e.name==='TimeoutError'||e.name==='AbortError'?'timeout':'offline')}
 if(res.ok===false)throw Error('http-'+Number(res.status));
 let data;try{data=await res.json()}catch{throw Error('invalid-response')}
 if(!data||data.error)throw Error('model-error');
 return data;
}
async function discover(request=fetch){
 const tags=await api(request,'tags',null,3500);
 if(!Array.isArray(tags.models))throw Error('invalid-tags');
 const candidates=tags.models.filter(local).sort((a,b)=>priority(a.name)-priority(b.name));
 function priority(n){return n==='qwen3-vl:8b-instruct'?0:n.startsWith('qwen3-vl:')?1:2}
 for(const m of candidates){
  if(m.name.startsWith('qwen3-vl:'))return m.name;
  try{
   const d=await api(request,'show',{model:m.name},3500);
   if(!d.remote_model&&!d.remote_host&&d.capabilities?.includes('vision'))return m.name;
  }catch{}
 }
 throw Error('no-local-vision-model');
}
async function generate(request,model,images,prompt,timeout,format){
 const body={model,images,prompt,stream:false,keep_alive:'3m',options:{temperature:0,num_ctx:6144,num_predict:format?220:420}};
 if(format)body.format=format;
 if(model.startsWith('qwen3.5'))body.think=false;
 const data=await api(request,'generate',body,timeout);
 if(data.done===false||data.done_reason==='length'||typeof data.response!=='string'||!data.response.trim())throw Error('empty-response');
 return data.response.trim();
}
function reason(e){
 const code=String(e.message);
 return /^(offline|timeout|http-\d{3}|invalid-response|empty-response|model-error|invalid-tags|no-local-vision-model|invalid-advice|probe-failed)$/.test(code)?code:'review-error';
}
// Only the installer starts an already installed Ollama binary. No downloads.
async function startLocal(){
 try{return await discover()}catch(e){
  if(process.platform!=='win32'||e.message!=='offline')throw e;
 }
 const bin=path.join(process.env.LOCALAPPDATA,'Programs','Ollama','ollama.exe');
 if(!fs.existsSync(bin))throw Error('offline');
 const child=spawn(bin,['serve'],{windowsHide:true,detached:true,stdio:'ignore',env:{...process.env,OLLAMA_HOST:'127.0.0.1:11434',OLLAMA_NO_CLOUD:'1'}});
 child.on('error',()=>{});child.unref();
 for(let i=0;i<12;i++){
  await new Promise(resolve=>setTimeout(resolve,750));
  try{return await discover()}catch(e){if(e.message!=='offline')throw e}
 }
 throw Error('offline');
}
async function diagnose(){
 const dir=path.resolve(__dirname,'../../worker-data');fs.mkdirSync(dir,{recursive:true});
 const status={at:new Date().toISOString(),state:'unavailable'};
 try{
  const model=status.model=await startLocal();
  const browser=await require('./worker.cjs').browser().launch();
  let png;
  const colors=['red','blue','green','yellow'].sort(()=>Math.random()-.5).slice(0,2);
  try{const p=await browser.newPage();png=await p.evaluate(colors=>{
    const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');
    colors.forEach((v,i)=>{g.fillStyle=v;g.fillRect(256*i,0,256,256)});
    return c.toDataURL().split(',')[1];
  },colors)}finally{await browser.close()}
  const reply=await generate(fetch,model,[png],'Name the left and right colors of this image. Return JSON {"left":"color","right":"color"} using only red, blue, green or yellow.',90000,'json');
  const a=JSON.parse(reply.toLowerCase());
  if(a.left!==colors[0]||a.right!==colors[1])throw Error('probe-failed');
  status.state='passed';
 }catch(e){status.reason=reason(e)}
 fs.writeFileSync(path.join(dir,'vision-test.json'),JSON.stringify(status,null,2));
 console.log('Ollama image probe:',status.state,status.model||'',status.reason||'');
 if(status.reason)console.log('The offline quality classifier is available. Check Ollama and the installed qwen3-vl:8b-instruct model, then run Test-Vision.cmd.');
}
module.exports={discover,generate,reason,diagnose};
if(require.main===module)diagnose().catch(e=>{console.error(e.message);process.exitCode=1});
