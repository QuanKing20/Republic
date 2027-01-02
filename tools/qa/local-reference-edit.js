"use strict";
// Local-only Flux2 Klein reference edit, using the already-installed models.
// No partner/cloud nodes, model downloads, game edits or overwrites.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const HOME=process.env.FEDERALIS_HOME||"D:\\Documents\\Federalis";
const REPORT=process.env.FEDERALIS_ARTWORK_REPORT_HOME||path.join(HOME,"artwork-reports");
const BASE="http://127.0.0.1:8188",HASH="7b055c1a2eb13e7a790fc5475b7ccfb23db1744f2bbd903adf603e3946b871dc";
const MODELS={unet:"flux-2-klein-4b.safetensors",clip:"qwen_3_4b_fp4_flux2.safetensors",vae:"flux2-vae.safetensors"};
const EDIT="Retain the exact room perspective, warm daylight, modest campaign headquarters furniture and mature painterly illustrated style. Remove all invented lettering, geographic maps, and portrait posters from the walls; replace them with simple blank framed corkboards and abstract color swatches with no text or geographic outlines. Remove readable text from all laptops, papers, and brochures. Keep the scene professional and believable. Do not add an interface, people, logos, letters or watermarks. Preserve widescreen composition.";
function graph(input){
 const n=(class_type,inputs)=>({class_type,inputs});
 return {
  "1":n("UNETLoader",{unet_name:MODELS.unet,weight_dtype:"default"}),
  "2":n("CLIPLoader",{clip_name:MODELS.clip,type:"flux2",device:"default"}),
  "3":n("VAELoader",{vae_name:MODELS.vae}),
  "4":n("CLIPTextEncode",{clip:["2",0],text:EDIT}),
  "5":n("ConditioningZeroOut",{conditioning:["4",0]}),
  "6":n("EmptyFlux2LatentImage",{width:1024,height:576,batch_size:1}),
  "7":n("RandomNoise",{noise_seed:44001}),
  "8":n("CFGGuider",{model:["1",0],positive:["16",0],negative:["17",0],cfg:1}),
  "9":n("KSamplerSelect",{sampler_name:"euler"}),
  "10":n("Flux2Scheduler",{steps:4,width:1024,height:576}),
  "11":n("SamplerCustomAdvanced",{noise:["7",0],guider:["8",0],sampler:["9",0],sigmas:["10",0],latent_image:["6",0]}),
  "12":n("VAEDecode",{samples:["11",0],vae:["3",0]}),
  "13":n("SaveImage",{images:["12",0],filename_prefix:"Federalis/Refined01/CampaignHQ"}),
  "14":n("LoadImage",{image:input}),
  "15":n("VAEEncode",{pixels:["14",0],vae:["3",0]}),
  "16":n("ReferenceLatent",{conditioning:["4",0],latent:["15",0]}),
  "17":n("ReferenceLatent",{conditioning:["5",0],latent:["15",0]})
 };
}
function test(){const g=graph("reference.png");for(const n of Object.values(g))for(const v of Object.values(n.inputs))if(Array.isArray(v)){assert.ok(g[v[0]]);assert.equal(v[1],0)}assert.deepEqual(g["8"].inputs.positive,["16",0]);assert.deepEqual(g["8"].inputs.negative,["17",0]);assert.equal(g["10"].inputs.steps,4);assert.equal(g["13"].inputs.filename_prefix,"Federalis/Refined01/CampaignHQ");console.log("Reference edit graph self-test passed (no GPU execution).")}
async function request(url,opts={}){const r=await fetch(url,{...opts,signal:AbortSignal.timeout(30000)});const b=await r.json();if(!r.ok)throw Error("Local API "+r.status+": "+JSON.stringify(b).slice(0,400));return b}
function json(body){return {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}}
async function main(){
 if(process.argv.includes("--self-test"))return test();
 if(!process.argv.includes("--submit"))throw Error("Use --submit to queue the reference-edit candidate.");
 const manifest=JSON.parse(fs.readFileSync(path.join(REPORT,"latest.json"),"utf8"));
 const item=manifest.images.find(x=>x.sha256===HASH&&x.path==="previews/"+HASH+".png"&&x.width===1024&&x.height===576);
 if(!item)throw Error("Expected campaign reference not present in local reporter.");
 const bytes=fs.readFileSync(path.join(REPORT,item.path));
 if(crypto.createHash("sha256").update(bytes).digest("hex")!==HASH)throw Error("Reference hash mismatch");
 if(fs.existsSync(path.join(HOME,"Federalis-ArtworkBatch.lock")))throw Error("Artwork batch is active or its lock needs review.");
 const receipt=path.join(HOME,"reference-edit-campaign-v1.json");
 if(fs.existsSync(receipt)){console.log("Existing reference edit receipt:",receipt);return}
 const ollama=await request("http://127.0.0.1:11434/api/ps");if(ollama.models?.length)throw Error("Ollama has a loaded model.");
 const queue=await request(BASE+"/queue");if(queue.queue_running?.length||queue.queue_pending?.length)throw Error("ComfyUI has active jobs.");
 const info=await request(BASE+"/object_info");
 for(const [node,field,value] of [["UNETLoader","unet_name",MODELS.unet],["CLIPLoader","clip_name",MODELS.clip],["VAELoader","vae_name",MODELS.vae]])if(!info[node]?.input?.required?.[field]?.[0]?.includes(value))throw Error("Installed model not visible: "+value);
 for(const n of Object.values(graph("reference.png")))if(!info[n.class_type])throw Error("Missing node "+n.class_type);
 const form=new FormData();form.append("image",new Blob([bytes],{type:"image/png"}),"Federalis-"+HASH+".png");form.append("type","input");form.append("subfolder","FederalisReferences");form.append("overwrite","false");
 const up=await request(BASE+"/upload/image",{method:"POST",body:form});
 if(!/^[A-Za-z0-9_. ()-]+\.png$/.test(up.name)||up.subfolder!=="FederalisReferences"||up.type!=="input")throw Error("Unexpected reference upload response");
 const graphData=graph(up.subfolder+"/"+up.name);
 const claim={status:"submitting",sourceHash:HASH,seed:44001,createdAt:new Date().toISOString()};
 fs.writeFileSync(receipt,JSON.stringify(claim,null,2),{flag:"wx"});
 const res=await request(BASE+"/prompt",json({prompt:graphData,client_id:"federalis-reference-edit-01"}));
 if(!res.prompt_id)throw Error("Uncertain submission; inspect ComfyUI before clearing receipt.");
 fs.writeFileSync(receipt,JSON.stringify({...claim,status:"queued",promptId:res.prompt_id},null,2));
 console.log("Reference edit queued:",res.prompt_id,". Existing artwork reporter publishes completed output.");
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});module.exports={graph};
