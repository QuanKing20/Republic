const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]),patched=process.argv[3]==='patched';
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
const run=s=>vm.runInContext(s,ctx);
const initial=process.argv[3]==='base', evidence=path.resolve(process.argv[4]||'pinned483');fs.mkdirSync(evidence,{recursive:true});
run(`render=()=>{};newGame({st:'OH',sd:1219,pt:'D',nm:'Jordan Reed',start:'citizen'});G.intro=0;MN.on=0;tab='Elections';grPetition('rally');for(let i=0;i<3;i++)grPetition('walk');setRun('seat');G.cap=4;G.cash=120;var roster=[...G.camp.hop.D,...G.camp.hop.R];var marcus=roster.find(x=>x.nm==='Marcus Dietrich')`);
let m=run('rkFace(marcus,34)');assert.match(m,/<img class="pt pf/);let f=m.match(/src="([^"]+)"/)[1];assert.ok(fs.existsSync(root+'/'+f));
console.log('Marcus',f,'stats',run('JSON.stringify(pid75Stats())'));
if(initial){fs.writeFileSync(path.join(evidence,'old-save.txt'),run('saveText()'));fs.writeFileSync(path.join(evidence,'old-map.json'),run('JSON.stringify(G.pf75.m)'));process.exit(0)}
const ids=['studio0001','studio0002','studio2001','studio2002','studio2003','studio2004','studio2005','studio2006','studio2007','studio2008','studio2009','studio2010','studio2011','studio2012','studio2013','studio2014','studio2015','studio2016'];
for (const id of ids) {
 const e=JSON.parse(run('JSON.stringify(PFL.find(e=>e.i==='+JSON.stringify(id)+'))'));
 assert.equal(e.n,3)
 run('newGame('+JSON.stringify({st:'OH',sd:1219,pt:'D',nm:'Studio Candidate',start:'citizen',app:{pid:id,g:e.g,sk:e.sk[0]},age:34})+');G.intro=0;MN.on=0');
 assert.equal(run('pfPick(G.me).i'),id);
 const expected=['studio2005','studio2010','studio2014'].includes(id)?'deafbcg':'deabfcg';
 for(const [age,band] of [20,29,39,49,59,69,79].map((a,i)=>[a,expected[i]])){assert.equal(run('pfFile({...G.me,agx:'+age+'})'),id+band);assert.ok(fs.existsSync(root+'/assets/portraits/'+id+band+'.webp'))}
 assert.equal(run('loadText(saveText())&&pfPick(G.me).i==='+JSON.stringify(id)),true);
 console.log('PASS',id,'7 age stages + player save round-trip');
}
ctx.oldSave=fs.readFileSync(path.join(evidence,'old-save.txt'),'utf8');assert.equal(run('loadText(oldSave)'),true);
const old=JSON.parse(fs.readFileSync(path.join(evidence,'old-map.json'))),post=JSON.parse(run('JSON.stringify(G.pf75.m)'));let n=0;
for(const [id,face] of Object.entries(old))if(face!=='-'){assert.equal(post[id],face,'lost prior owner '+id);n++}
console.log('PASS preserved',n,'existing saved portrait owners');
