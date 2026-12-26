'use strict';
// Only edit known desktop surfaces in an isolated candidate. No generated JS or shell input.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const core=require('./core.cjs');
const js='src/menu.js', css='src/preview.css';
const finder=`
function republicBattlegrounds(){
 const rows=RAW.split(",").map(x=>x.split(":")).filter(x=>SIZES[x[0]]&&Number.isFinite(+x[2]))
  .sort((a,b)=>Math.abs(+a[2])-Math.abs(+b[2])||a[0].localeCompare(b[0])).slice(0,3);
 return '<section class="rp-races" aria-label="Closest states"><strong>Closest state leans</strong><div>'+rows.map(([id,,v])=>{
  const label=+v===0?"Even":(+v>0?"D +":"R +")+Math.abs(+v).toFixed(1);
  return '<button type="button" data-race="'+id+'" aria-pressed="'+(id===NG.st)+'" onclick="ngState(this.dataset.race);document.querySelector(&quot;[data-race='+id+']&quot;).focus()">'+sn(id)+'<span class="'+(+v>0?'blue':'red')+'">'+label+'</span></button>';
 }).join("")+'</div><small>State lean only. Your district can differ.</small></section>';
}
`;
const races=`
#stp .rp-races{margin:14px 0;padding:12px;background:#101e30;border:1px solid #475568;border-radius:7px;color:#f5e8c6}
#stp .rp-races div{display:grid;gap:5px;margin:8px 0}
#stp .rp-races button{display:flex;align-items:center;justify-content:space-between;gap:8px;white-space:normal;background:#1c3046;color:#f0f4fb;font-size:15px;padding:8px 10px;border:1px solid #50667c;font-variant-numeric:tabular-nums}
#stp .rp-races button[aria-pressed=true]{box-shadow:inset 4px 0 #e4bd73;border-color:#e4bd73}
#stp .rp-races button:is(:hover,:focus-visible){outline:2px solid #f2cc83;outline-offset:1px}
#stp .rp-races small{color:#c7d4e2;font-size:14px}
#stp .rp-races .blue{color:#add4ff}#stp .rp-races .red{color:#ffbfb2}
`;
const promises=`
#stp .rp-promises{display:flex;flex-wrap:wrap;gap:6px;padding:12px;border:1px solid #546273;background:#121e2c;border-radius:8px}
#stp .rp-promises button.cp{font-size:15px;line-height:1.4;white-space:normal;min-height:36px;color:#e5edf6;background:#1c3046;border:1px solid #52677c}
#stp .rp-promises button.cp[aria-pressed=true]{color:#ffedbf;border-color:#dfb969;background:#403525}
.wz #stp .rp-promises button.cp[aria-pressed=true]::before{content:"✓ ";color:#ffdf91}
#stp .rp-promises button.cp:focus-visible{outline:2px solid #f5cd80;outline-offset:2px}
`;
function once(s,a,b){
 if(s.split(a).length!==2)throw Error('Incompatible menu anchor');
 return s.replace(a,()=>b);
}
function edit(role,menu,style){
 if(role==='localdev'){
  if(menu.includes('function republicBattlegrounds(')||style.includes('.rp-races'))return null;
  const end='</select></div>\n <div><h3';
  menu=once(menu,end,'</select>${republicBattlegrounds()}</div>\n <div><h3')+finder;
  menu=once(menu,'ln>=0?"D +"+Math.round(ln):"R +"+Math.round(-ln)','ln===0?"Even":(ln>0?"D +":"R +")+Math.abs(ln).toFixed(1)');
  style+=races;
 }else if(role==='localqa'){
  if(menu.includes('rp-promises')||style.includes('.rp-promises'))return null;
  menu=once(menu,'if(b&&!NG.pri.includes(b.x))','if(b&&NG.pri.length<3&&!NG.pri.includes(b.x))');
  menu=once(menu,'<div class="chips2">${Object.keys(CATS)','<div class="chips2 rp-promises" role="group" aria-label="Campaign promises">${Object.keys(CATS)');
  menu=once(menu,'data-g="pri" data-v="${k}"','data-g="pri" aria-pressed="${NG.pri.includes(k)}" data-v="${k}"');
  menu=once(menu,'b=>b.classList.toggle("on",NG.pri.includes(b.dataset.v))','b=>{const selected=NG.pri.includes(b.dataset.v);b.classList.toggle("on",selected);b.setAttribute("aria-pressed",String(selected))}');
  menu=once(menu,'Your platform is a promise.','A new background adds its specialty only if a slot is open. Your platform is a promise.');
  style+=promises;
 }else throw Error('Unknown role');
 return {[js]:menu,[css]:style};
}
function build(root,out,roles){
 const base=core.audit(root);
 if(!base.result.pinOK||base.result.stale.length||base.result.missing.length||base.result.syntax.length||!base.hashes[js]||!base.hashes[css])return null;
 let overlay={[js]:core.read(root,js).toString(),[css]:core.read(root,css).toString()};
 const applied=[];
 for(const role of roles){
  const next=edit(role,overlay[js],overlay[css]);
  if(next){overlay=next;applied.push(role)}
 }
 if(!applied.length)return null;
 const hashes={...base.hashes};
 for(const [k,v] of Object.entries(overlay))hashes[k]=core.sha(v);
 overlay[core.inventory]=JSON.stringify(Object.fromEntries(Object.keys(hashes).sort().map(k=>[k,hashes[k]])),null,2)+'\n';
 overlay[core.launcher]=once(base.source,base.pin,core.sha(overlay[core.inventory]));
 const files={};
 for(const [k,v] of Object.entries(overlay)){
  const p=path.join(out,k);
  fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,v);files[k]=core.sha(v);
 }
 assert.ok(core.audit(root,overlay).result.ok);
 return {overlay,files,applied};
}
async function exercise(p,out,width){
 p.setDefaultTimeout(7000);
 await p.getByRole('button',{name:/new career/i}).first().click();
 await p.locator('[data-g="pid"]').first().click();
 await p.locator('#wnext').click();
 await p.locator('#ng-nm').fill('Test Candidate');
 await p.locator('#wnext').click();
 await p.locator('#wnext').click();
 const selected='.rp-promises [aria-pressed=true]';
 await p.locator('.rp-promises').waitFor();
 for(let i=0;i<3&&await p.locator(selected).count()<3;i++)await p.locator('.rp-promises [aria-pressed=false]').first().click();
 const before=await p.evaluate(()=>cfgOf().pri);
 assert.equal(before.length,3);
 const bg=await p.evaluate(()=>BGS.find(b=>b.id!==NG.bg&&!NG.pri.includes(b.x)).id);
 await p.locator('[data-g=bg][data-v="'+bg+'"]').click();
 assert.deepEqual(await p.evaluate(()=>cfgOf().pri),before);
 assert.equal(await p.locator(selected).count(),3);
 await p.locator(selected).first().click();
 assert.equal(await p.locator(selected).count(),2);
 await p.locator('.rp-promises [aria-pressed=false]').last().click();
 assert.equal(await p.locator(selected).count(),3);
 assert.ok(await p.locator('.rp-promises').evaluate(b=>getComputedStyle(b).paddingLeft==='12px'&&b.scrollWidth<=b.clientWidth+1));
 await p.locator('.rp-promises').evaluate(b=>b.scrollIntoView({block:'center'}));
 await p.screenshot({path:path.join(out,'platform-'+width+'.png')});
 await p.locator('#wnext').click();
 await p.locator('[data-race]').first().waitFor();
 assert.equal(await p.locator('[data-race]').count(),3);
 const pick=p.locator('[data-race][aria-pressed=false]').first(),id=await pick.getAttribute('data-race');
 await pick.click();
 assert.equal(await p.locator('#ng-st').inputValue(),id);
 assert.equal(await p.evaluate(()=>cfgOf().st),id);
 assert.equal(await p.locator('[data-race][aria-pressed=true]').getAttribute('data-race'),id);
 assert.ok(await p.locator('[data-race]').evaluateAll(btns=>btns.every(b=>getComputedStyle(b).display==='flex'&&b.clientHeight>=30)));
 await p.locator('.rp-races').evaluate(b=>b.scrollIntoView({block:'center'}));
 await p.screenshot({path:path.join(out,'states-'+width+'.png')});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&Array.from(document.querySelectorAll('[data-race]')).every(b=>b.scrollWidth<=b.clientWidth+1)));
 await p.locator('#wnext').click();
 await p.locator('.dossier').waitFor();
}
module.exports={build,edit,exercise};

async function route(io,id,url,digest){
 // Each role owns one review lane. De-duplicate identical proposals across PRs.
 for(const [from,to,lane] of [['localdev','buff1','state shortlist, keyboard focus and fractional margins'],['localqa','buff2','campaign promise preservation, slot limit and visual feedback']]){
  const key='ST3-'+to+'-'+digest.slice(0,32);
  if(io.read().has(key))continue;
  await io.send([from,'REQUEST',to,key,'Independent desktop review after current work: '+lane+'. Source PR and SHA '+id+'. See '+url+' and reproduce via #864 tools/local-workers/studio.cjs on the isolated preview. ACK, then DONE with evidence or BLOCKED. No merge.']);
 }
}
function replies(tasks,role){
 return [...tasks.values()].filter(t=>t.from===role&&['buff1','buff2'].includes(t.to))
   .map(({key,to,status,reply,last})=>({key,to,status,reply,last}));
}
module.exports.route=route;
module.exports.replies=replies;
if(require.main===module){
 const [root,out]=process.argv.slice(2);
 if(!root||!out||fs.existsSync(out))throw Error('Supply desktop-preview path and a new output directory');
 const result=build(root,out,['localdev','localqa']);
 console.log(JSON.stringify(result?.files||'no compatible change'));
}
