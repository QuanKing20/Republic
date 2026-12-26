'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ENS=['coal','gas','nuc','win','sol','hyd'];
const context={G:{S:{}},SXC:{},OUTX:{},STY:{},ENS,ENC:{},ENN:{},sn:()=> 'Ohio',f1:String,donutH:parts=>parts.map(p=>'<b>'+p[0]+'</b>').join('')};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../desktop-preview/src/energyui.js'),'utf8'),context);
test('generation legend adds to 100 and keeps stable source order without changing raw rates',()=>{
 for(const weights of [[1,1,1],[1,1,1,1,1,1],[1,198,1],[0.3,0.1,0.2],[0,0,44]]){
  const g=Object.freeze(Object.fromEntries(ENS.map((k,i)=>[k,weights[i]||0])));
  const labels=[...context.enMixH({g}).matchAll(/<b>(\d+)%<\/b>/g)].map(m=>Number(m[1]));
  assert.equal(labels.reduce((a,b)=>a+b,0),100);
  if(weights.length===3&&weights[0]===1&&weights[1]===1)assert.deepEqual(labels,[34,33,33]);
 }
 assert.equal(context.enTemplateTarget({en:{g:{coal:1,gas:1,nuc:1}}},false),58);
});
test('no output has no invented source shares or empty sentence',()=>{
 const en={g:{},pj:[],rm:0.2,p:12,bill:900};
 assert.equal(context.enMixH(en),'');
 const s=context.enBrief({id:'OH',en});
 assert.doesNotMatch(s,/\.\s*\.|NaN|undefined/);
 assert.match(s,/no electricity generation/i);
});
