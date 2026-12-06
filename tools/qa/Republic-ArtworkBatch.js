'use strict';
// Republic local environment batch. No dependencies, no model downloads, no game file edits.
const fs=require('node:fs'), path=require('node:path'), {execFileSync}=require('node:child_process');
const root=__dirname, statePath=path.join(root,'Republic-ArtworkBatch-v1.json'), lockPath=path.join(root,'Republic-ArtworkBatch.lock');
const base='http://127.0.0.1:8188';
const models={unet:'flux-2-klein-4b.safetensors',clip:'qwen_3_4b_fp4_flux2.safetensors',vae:'flux2-vae.safetensors'};
const scenes=[
 ['CampaignHQ','working campaign headquarters, modest rented office, folding tables, volunteers absent, pinboards with abstract electoral districts and photographs, stacked leaflets, laptops and canvassing materials, purposeful organized bustle suggested by objects'],
 ['ElectionNewsroom','election night television newsroom, broadcast desks and large screens showing abstract election graphics without legible lettering, deep blue studio lighting, glass partitions, anticipation'],
 ['Congress','American congressional chamber viewed from the gallery, curved desks, rich wood, institutional architecture, empty chamber, dignified daylight'],
 ['PresidentialOffice','formal presidential executive office, oval room proportions, elegant desk, tall windows and restrained flags, warm late afternoon light, understated authority'],
 ['SupremeCourt','American high court courtroom, long judicial bench, marble columns, dark wood, empty gallery, solemn balanced light'],
 ['PressBriefing','government press briefing room, podium, rows of chairs and broadcast cameras, blue backdrop without lettering, restrained press atmosphere'],
 ['EconomicPolicy','government economic policy analysis office, long working table, charts with abstract markings, files and computers, neutral daylight, professional research atmosphere'],
 ['EnergyInfrastructure','American power generation and transmission infrastructure, industrial facilities and electrical grid across a broad landscape, morning haze, credible engineering details'],
 ['PoliticalConvention','large political convention arena, stage with abstract red white and blue lighting, banners without letters, rows of seats and broad aisles, energetic but restrained'],
 ['DiplomaticSummit','international diplomatic summit conference room, long round table, microphones, understated varied flags, elegant modern architecture and soft daylight'],
 ['GrassrootsCenter','small neighborhood community center meeting room, ordinary folding chairs, coffee urn, noticeboard with abstract papers, modest welcoming atmosphere, late afternoon']
];
const style='Hand-painted digital environment illustration for a premium political strategy game, mature editorial concept art, visible subtle painterly brushwork, believable architectural perspective, cohesive restrained navy, amber and neutral color palette, natural cinematic lighting, strong visual hierarchy, 16:9 widescreen, quiet lower foreground suitable for UI overlay, no readable text, no logos, no watermarks, no UI, no exaggerated cartoon, not a photograph, not a 3D render.';
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function request(endpoint,opts={}){const r=await fetch(base+endpoint,{...opts,signal:AbortSignal.timeout(30000)});const body=await r.json();if(!r.ok)throw Error('ComfyUI '+r.status+': '+JSON.stringify(body).slice(0,700));return body;}
function save(s){const tmp=statePath+'.tmp';fs.writeFileSync(tmp,JSON.stringify(s,null,2)+'\n');fs.renameSync(tmp,statePath)}
function graph(name,description,seed){const n=(class_type,inputs)=>({class_type,inputs});return {
 '1':n('UNETLoader',{unet_name:models.unet,weight_dtype:'default'}),
 '2':n('CLIPLoader',{clip_name:models.clip,type:'flux2',device:'default'}),
 '3':n('VAELoader',{vae_name:models.vae}),
 '4':n('CLIPTextEncode',{clip:['2',0],text:style+' Scene: '+description+'.'}),
 '5':n('ConditioningZeroOut',{conditioning:['4',0]}),
 '6':n('EmptyFlux2LatentImage',{width:1024,height:576,batch_size:1}),
 '7':n('RandomNoise',{noise_seed:seed}),
 '8':n('CFGGuider',{model:['1',0],positive:['4',0],negative:['5',0],cfg:1}),
 '9':n('KSamplerSelect',{sampler_name:'euler'}),
 '10':n('Flux2Scheduler',{steps:4,width:1024,height:576}),
 '11':n('SamplerCustomAdvanced',{noise:['7',0],guider:['8',0],sampler:['9',0],sigmas:['10',0],latent_image:['6',0]}),
 '12':n('VAEDecode',{samples:['11',0],vae:['3',0]}),
 '13':n('SaveImage',{images:['12',0],filename_prefix:'Republic/Batch01/'+name})};}
function busy(q){return [...(q.queue_running||[]),...(q.queue_pending||[])]}
async function finish(id){
 let missing=0, start=Date.now();
 for(;;){const h=await request('/history/'+encodeURIComponent(id));const j=h[id];
 if(j){if(j.status?.status_str==='error')throw Error('Generation failed for '+id+': '+JSON.stringify(j.status?.messages?.filter(m=>m[0]==='execution_error').map(m=>m[1]?.exception_message)||[]).slice(0,500));
 if(j.status?.completed){const imgs=Object.values(j.outputs||{}).flatMap(n=>n.images||[]).filter(o=>o.type==='output'&&String(o.subfolder).replace(/\\/g,'/').startsWith('Republic/Batch01'));if(!imgs.length)throw Error('Completed without expected output: '+id);return imgs.map(o=>({filename:o.filename,subfolder:o.subfolder}));}}
 const q=await request('/queue');if(!busy(q).some(x=>x[1]===id)){if(++missing>=4)throw Error('Job not found in queue/history; inspect ComfyUI before retrying: '+id)}else missing=0;
 if(Date.now()-start>45*60000)throw Error('Job still pending after 45 minutes; restart launcher to resume, do not duplicate.');
 await pause(5000);}
}
async function main(){
 let lock;try{lock=fs.openSync(lockPath,'wx')}catch(e){throw Error('Batch lock exists. If no previous batch process is running, remove Republic-ArtworkBatch.lock manually.')}
 try{
 let active;try{active=execFileSync('ollama',['ps'],{encoding:'utf8',windowsHide:true,timeout:10000}).trim().split(/\r?\n/).slice(1).some(s=>s.trim())}catch{active=false}
 if(active)throw Error('Ollama has a loaded model. Finish its jobs and unload it before artwork generation.');
 const info=await request('/object_info');
 for(const [node,field,value] of [['UNETLoader','unet_name',models.unet],['CLIPLoader','clip_name',models.clip],['VAELoader','vae_name',models.vae]])if(!info[node]?.input?.required?.[field]?.[0]?.includes(value))throw Error('Missing '+value);
 for(const n of Object.values(graph(...scenes[0],43001)))if(!info[n.class_type])throw Error('Missing node '+n.class_type);
 const s=fs.existsSync(statePath)?JSON.parse(fs.readFileSync(statePath,'utf8')):{schema:1,jobs:{}};
 for(let i=0;i<scenes.length;i++){const [name,description]=scenes[i];let j=s.jobs[name];
 if(j?.status==='complete'){console.log('Already completed: '+name);continue;}
 if(j?.status==='submitting')throw Error('Previous submission uncertain for '+name+'; inspect queue before clearing its state.');
 if(!j?.id){const q=await request('/queue');if(busy(q).length)throw Error('ComfyUI already has queued work; finish it first.');
 s.jobs[name]={status:'submitting',seed:43001+i};save(s);
 const res=await request('/prompt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:graph(name,description,43001+i),client_id:'republic-batch-01'})});
 if(!res.prompt_id)throw Error('No prompt ID returned');
 j=s.jobs[name]={id:res.prompt_id,status:'queued',seed:43001+i};save(s);}
 console.log('Generating '+(i+1)+'/'+scenes.length+': '+name);
 const images=await finish(j.id);s.jobs[name]={...j,status:'complete',images};save(s);console.log('Completed: '+name);
 }
 console.log('Artwork batch complete. Keep the artwork reporter running for GitHub publication.');
 }finally{fs.closeSync(lock);fs.unlinkSync(lockPath);}
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={graph,scenes};
