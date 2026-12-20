const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]),patched=process.argv[3]==='patched';
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
const run=s=>vm.runInContext(s,ctx);
// Run only after the security hold is lifted. Never use the owner's save.
run('render=()=>{};newGame({st:"AL",pt:"D",nm:"Law QA",sd:45123,se:"safe"});G.intro=0;MN.on=0;var h=G.S[G.home];h.laws=[mkLaw(101,"Housing Support Act",[{t:"housing",units:100,cost:200000,len:16}],G.n.q,0),mkLaw(102,"Housing Support Act",[{t:"housing",units:100,cost:200000,len:16}],G.n.q,0),mkLaw(103,"[Federal] Housing Support Act",[{t:"housing",units:100,cost:200000,len:16}],G.n.q,0)];h.laws[2].fed=1;h.laws[2].fid=99;h.laws[2].items[0].fed=1');
const parse=s=>JSON.parse(run('JSON.stringify(parse('+JSON.stringify(s)+',h,false))'));
let r=parse('Repeal the Housing Support Act'); assert.ok(r.bad.length);assert.match(r.bad[0].why,/law #101 or law #102/);
r=parse('Repeal law #101');assert.equal(r.bad.length,0);assert.equal(r.P[0].law,101);
r=parse('Repeal law #102');assert.equal(r.bad.length,0);assert.equal(r.P[0].law,102);
r=parse('Repeal law #103');assert.ok(r.bad.length);assert.match(r.bad[0].why,/other jurisdiction/);
r=parse('Repeal law #999');assert.ok(r.bad.length);assert.match(r.bad[0].why,/no enacted law/);
r=parse('Amend law #101 to build 100 homes at $200000 each');assert.equal(r.bad.length,0);assert.equal(r.P[0].law,101);assert.equal(r.P[1].am,101);
r=JSON.parse(run('JSON.stringify(parse("Repeal law #103",h,true))'));assert.equal(r.bad.length,0);assert.equal(r.P[0].fid,99);
const s=run('h.laws[0].items[0].st="active";h.laws[1].items[0].st="void";h.laws[1].items[0].blk=[{c:4,m:"void"}];h.laws[2].items[0].st="void";JSON.stringify([lawRecordInfo(h.laws[0],h.laws[0].items[0])[0],lawRecordInfo(h.laws[1],h.laws[1].items[0])[0],lawRecordInfo(h.laws[2],h.laws[2].items[0])[0]])');assert.deepEqual(JSON.parse(s),['inforce','struck','unres']);
assert.equal(run('lawRecordMatch(h.laws[1],"#102","struck",h)'),true);assert.equal(run('lawRecordMatch(h.laws[1],"#102","inforce",h)'),false);
const html=run('vLaws()');assert.match(html,/Search title, number or provision/);assert.match(html,/law-record-distribution/);assert.match(html,/Court ruling · case #4/);assert.match(html,/No recorded cause/);
console.log('Law register source acceptance assertions passed');
