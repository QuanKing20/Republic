'use strict';
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const BASE='http://127.0.0.1:8188', REMOTE='https://github.com/QuanKing20/Republic.git', BRANCH='qa-artwork-reports';
const ROOT=process.env.REPUBLIC_ARTWORK_REPORT_HOME||'D:\\RepublicTools\\artwork-report-store';
const sig=Buffer.from([137,80,78,71,13,10,26,10]), MAX=8*1024*1024;
function safeOutput(o){return o&&o.type==='output'&&typeof o.subfolder==='string'&&/^Republic(?:[\\/][A-Za-z0-9_-]+)*$/.test(o.subfolder)&&typeof o.filename==='string'&&/^[A-Za-z0-9_-]+\.png$/i.test(o.filename)}
function cleanPng(b){
 if(b.length>MAX||b.length<45||!b.subarray(0,8).equals(sig))throw Error('Unsupported PNG');
 const parts=[sig];let i=8,width=0,height=0,idat=false,ended=false;
 while(i+12<=b.length){const n=b.readUInt32BE(i),end=i+12+n,t=b.toString('ascii',i+4,i+8);
 if(end>b.length)throw Error('Truncated PNG');
 if(i===8&&(t!=='IHDR'||n!==13))throw Error('Invalid PNG header');
 if(t==='IHDR'){width=b.readUInt32BE(i+8);height=b.readUInt32BE(i+12);if(!width||!height||width>8192||height>8192)throw Error('Invalid dimensions')}
 if(['IHDR','PLTE','tRNS','IDAT','IEND'].includes(t))parts.push(b.subarray(i,end));
 if(t==='IDAT')idat=true;i=end;if(t==='IEND'){ended=true;break}
 }
 if(!ended||!idat||!width)throw Error('Incomplete PNG');
 return {bytes:Buffer.concat(parts),width,height};
}
function git(args){const r=spawnSync('git',['-C',ROOT,...args],{encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:1024*1024});if(r.error||r.status!==0)throw Error('Git '+args[0]+' failed: '+String(r.stderr||r.error||'').slice(0,300));return String(r.stdout||'').trim()}
function ensureRepo(){
 fs.mkdirSync(ROOT,{recursive:true});
 if(!fs.existsSync(path.join(ROOT,'.git'))){
 if(fs.readdirSync(ROOT).length)throw Error('Reporter directory is not empty');
 git(['init','--initial-branch='+BRANCH]);git(['remote','add','origin',REMOTE]);git(['config','user.name','Republic Artwork Reporter']);git(['config','user.email','republic-artwork-reporter@users.noreply.github.com']);
 if(git(['ls-remote','--heads','origin','refs/heads/'+BRANCH])){git(['fetch','origin','refs/heads/'+BRANCH]);git(['checkout','-B',BRANCH,'FETCH_HEAD'])}
 }
 if(git(['remote','get-url','origin'])!==REMOTE||git(['branch','--show-current'])!==BRANCH)throw Error('Report checkout mismatch');
}
async function get(u){return fetch(u,{signal:AbortSignal.timeout(15000)})}
async function cycle(){
 const h=await get(BASE+'/history?max_items=100');if(!h.ok)throw Error('ComfyUI history unavailable');
 const history=await h.json(),found=[];
 for(const j of Object.values(history)){if(j?.status?.status_str!=='success'||j?.status?.completed!==true)continue;for(const n of Object.values(j.outputs||{}))for(const o of n.images||[])if(safeOutput(o))found.push(o)}
 if(!found.length)return;
 ensureRepo();
 const mp=path.join(ROOT,'latest.json'), prior=fs.existsSync(mp)?JSON.parse(fs.readFileSync(mp,'utf8')):{schema:1,images:[]}, known=new Set(prior.images.map(x=>x.sha256)),fresh=[];
 for(const o of found){
 const q=new URLSearchParams({filename:o.filename,subfolder:o.subfolder,type:'output'});const r=await get(BASE+'/view?'+q);if(!r.ok)continue;
 const {bytes,width,height}=cleanPng(Buffer.from(await r.arrayBuffer())),hash=crypto.createHash('sha256').update(bytes).digest('hex');
 if(known.has(hash))continue;known.add(hash);
 const rel='previews/'+hash+'.png';fs.mkdirSync(path.join(ROOT,'previews'),{recursive:true});fs.writeFileSync(path.join(ROOT,rel),bytes);fresh.push({name:o.filename,sha256:hash,path:rel,width,height});
 }
 if(fresh.length){fs.writeFileSync(mp,JSON.stringify({schema:1,updatedAt:new Date().toISOString(),images:[...prior.images,...fresh]},null,2)+'\n')}
 if(fs.existsSync(mp)){
 git(['add','--','latest.json','previews']);if(git(['diff','--cached','--name-only']))git(['commit','-m','Publish Republic generated artwork previews']);
 const local=git(['rev-parse','HEAD']),remote=git(['ls-remote','--heads','origin','refs/heads/'+BRANCH]).split(/\s+/)[0];if(local!==remote){git(['push','origin','HEAD:refs/heads/'+BRANCH]);console.log('Republic artwork reports published.')}
 }
}
async function main(){
 if(!process.argv.includes('--publish-public-previews'))throw Error('Public preview opt-in required.');
 const watch=process.argv.includes('--watch');let lastError='';
 console.log('Republic artwork reporter started. Only Republic-generated PNG previews are published.');
 do{try{await cycle();lastError=''}catch(e){if(e.message!==lastError)console.error(e.message);lastError=e.message;if(!watch){process.exitCode=1;return}}if(watch)await new Promise(r=>setTimeout(r,60000))}while(watch);
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={safeOutput,cleanPng};
