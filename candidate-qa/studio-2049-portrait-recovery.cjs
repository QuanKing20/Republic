const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]),patched=process.argv[3]==='patched';
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
const run=s=>vm.runInContext(s,ctx);
run('render=()=>{};newGame({st:"OH",sd:1219,pt:"D",nm:"Jordan Reed",start:"citizen"});G.intro=0;MN.on=0;tab="Elections";grPetition("rally");for(let i=0;i<3;i++)grPetition("walk");setRun("seat");G.cap=4;G.cash=120;var marcus=[...G.camp.hop.D,...G.camp.hop.R].find(x=>x.nm==="Marcus Dietrich")');
const file=run('pfFile(marcus)'),id=file.slice(0,-1),before=run('saveText()');
const im={parentNode:{},dataset:{},src:'assets/portraits/'+file+'.webp',alt:'Marcus Dietrich',getAttribute(k){return k==='src'?this.src:k==='width'?'34':null},removeAttribute(k){this.removed=k},outerHTML:''};ctx.errImg=im;
const n=run('pfStages(pfPick(marcus)).length'),seen=new Set([im.src]);
for(let i=1;i<n;i++){run('pfRecover(errImg)');assert.equal(im.src.slice(17,-6),id);assert.ok(!seen.has(im.src));seen.add(im.src);assert.ok(fs.existsSync(root+'/'+im.src));}
run('pfRecover(errImg)');assert.equal(im.removed,'onerror');assert.match(im.outerHTML,/portrait-error/);assert.doesNotMatch(im.outerHTML,/monogram|initials/);assert.equal(run('saveText()'),before);assert.equal(run('pfFile(marcus)'),file);
console.log('PASS same-identity retry, stage exhaustion explicit error, no save changes',id,seen.size);

// A second failure must still select the closest stage to the original age.
// Exercise every starting frame, including the nonalphabetic studio orders.
const sequences=JSON.parse(run('JSON.stringify(PFL.map(e=>[e.i,pfStages(e)]))'));
assert.equal(sequences.length,269);
assert.equal(run("pfChronology.size===PFL.length && PFL.every(e=>pfChronology.has(e.i))"),true);
assert.deepEqual(sequences.sort(),require("../tools/catalog-screen/review.json").map(e=>[e.id,e.order]).concat([["civic4301","abcdefg"]]).sort());
for(const [identity,sequence] of sequences){
  assert.equal([...sequence].sort().join(""),"abcdefg");
  for(let age=0;age<7;age++){
    const stages=Array.from({length:7},(_,i)=>i).sort((x,y)=>Math.abs(x-age)-Math.abs(y-age));
    const urls=stages.map(i=>"assets/portraits/"+identity+sequence[i]+".webp");
    const image={...im,dataset:{},src:urls[0],outerHTML:""};
    ctx.errImg=image;
    for(const url of urls){
      assert.equal(image.src,url);
      run("pfRecover(errImg)");
    }
    assert.match(image.outerHTML,/portrait-error/);
  }
}
assert.equal(run("saveText()"),before);
console.log("PASS all 1883 recovery chains stay nearest to the original requested age");
