const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]),patched=process.argv[3]==='patched';
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
const run=s=>vm.runInContext(s,ctx);
run(`render=()=>{};newGame({st:'OH',sd:1219,pt:'D',nm:'Jordan Reed',start:'citizen'});G.intro=0;MN.on=0;tab='Elections';grPetition('rally');for(let i=0;i<3;i++)grPetition('walk');setRun('seat');G.cap=4;G.cash=120;var roster=[...G.camp.hop.D,...G.camp.hop.R];var marcus=roster.find(x=>x.nm==='Marcus Dietrich')`);
console.log(run('JSON.stringify({names:roster.map(x=>x.nm),error:P75.err,stats:pid75Stats()})').slice(0,2500));
assert.equal(run('!!marcus'),true,'Marcus fixture not found');
const html=run('rkFace(marcus,34)');console.log('Marcus',html);assert.match(html,/<img class="pt pf/);
const f=html.match(/src="([^"]+)"/)[1];assert.ok(fs.statSync(path.join(root,f)).size>0);
assert.equal(run('P75.err'),null);assert.equal(run('pid75Stats().gaps'),0);
assert.ok(run('rkFace(marcus,82)').includes(f));assert.ok(run('portrait(marcus,104)').includes(f));
assert.ok(run('var raw=saveText();loadText(raw);var m2=[...G.camp.hop.D,...G.camp.hop.R].find(x=>x.nm==="Marcus Dietrich");rkFace(m2,34)').includes(f));
assert.match(run('portrait({id:-1,nm:"Marcus Dietrich"},34)'),/<img class="pt pf/);
console.log('PASS Marcus raw portrait path + same file at three sizes + save roundtrip + painted synthetic person (VM, no browser decode)');

for (const st of ['NH','TX','CA','AL']) {
 run('newGame('+JSON.stringify({st,sd:1219,pt:'D',nm:'Studio Candidate',start:'citizen',app:{pid:'studio0001',g:0,sk:6},age:34})+');G.intro=0;MN.on=0');
 assert.equal(run('pfPick(G.me).i'),'studio0001');
 assert.equal(run('P75.err'),null);assert.equal(run('pid75Stats().gaps'),0);
 let x=run('JSON.stringify(pid75Stats())');console.log(st,x);
 assert.equal(run('loadText(saveText())&&pfPick(G.me).i==="studio0001"'),true);
 assert.equal(run('pfFile({...G.me,agx:69})'),'studio0001c');
}
console.log('PASS four large state fixtures; player persisted and all roster records painted');

