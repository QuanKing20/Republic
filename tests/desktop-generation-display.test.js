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
test("national comparison keeps fractional differences and excludes grids without output",()=>{
 const run=code=>vm.runInNewContext(code,context);
 const read=values=>{context.input=values;return run('en107Rows.slice(2,4).map(row=>row[3]({g:input}))');};
 const [home,coal]=read({nuc:494,coal:506});
 const [away,other]=read({nuc:496,coal:504});
 assert.equal(run("en107Delta")(away-home,1),"+0.2");
 assert.equal(run("en107Delta")(other-coal,1),"-0.2");
 assert.ok(read({}).every(Number.isNaN));
 assert.ok(read({coal:0,nuc:0}).every(Number.isNaN));
 assert.equal(read({coal:500})[0],0);
 assert.equal(run('enMapValue(enCleanShare({g:{}}),"%")'),"—");
});
