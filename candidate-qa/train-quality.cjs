'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {features,classify}=require('../tools/local-workers/quality.cjs');
const routes=require('../tools/local-workers/sweep.cjs').routes;
const folder=process.argv[2],target=path.resolve(__dirname,'../tools/local-workers/quality-model.json');
async function run(){
 const browser=await require('../tools/local-workers/worker.cjs').browser().launch();
 try{
 const page=await browser.newPage(),examples=[],holdout=[],labels=['reference','blur','blur','low-contrast','low-contrast','overbright','overbright','blur','low-contrast','overbright'];
 for(const route of routes)for(const width of [1440,1280]){
  const png=fs.readFileSync(path.join(folder,route+'-'+width+'.png')).toString('base64');
  const vectors=await page.evaluate(features,{png,variants:true});
  vectors.forEach((v,i)=>{
   if(!v)return;
   const pair=[labels[i],v.map(x=>+x.toFixed(6))];
   if(['News','People','Draft','Energy','Elections'].includes(route)){
    if(!i||i>=7)holdout.push(pair);
   }else if(i<7)examples.push(pair);
  });
 }
 const scale=examples[0][1].map((_,i)=>{
  const vals=examples.map(x=>x[1][i]),mean=vals.reduce((a,b)=>a+b)/vals.length;
  return +Math.sqrt(vals.reduce((a,b)=>a+(b-mean)**2,0)/vals.length).toFixed(6)||1;
 });
 const model={scale,examples},score={};
 for(const [label,v] of holdout){
  const guess=classify(v,model),key=label+' -> '+guess;score[key]=(score[key]||0)+1;
 }
 console.log({training:examples.length,holdout:holdout.length,score});
 assert.equal(holdout.length,40);
 assert.ok(holdout.filter(([label,v])=>label!=="reference"&&classify(v,model)===label).length>=28);
 assert.ok(holdout.every(([label,v])=>label!=='reference'||['reference','uncertain'].includes(classify(v,model))));
 if(process.argv.includes('--write'))fs.writeFileSync(target,JSON.stringify(model)+'\n');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
