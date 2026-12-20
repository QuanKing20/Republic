const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]),patched=process.argv[3]==='patched';
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
const run=s=>vm.runInContext(s,ctx);
// Executable acceptance for an isolated verified checkout AFTER the security hold.
run('render=()=>{};newGame({st:"AL",pt:"D",nm:"Budget QA",sd:45123,se:"safe"});G.intro=0;MN.on=0');
const j=s=>JSON.parse(run('JSON.stringify('+s+')'));
const values=j('({pop:natPop(),cost:fedNet({p:[{t:"program",budget:1000000000}]}),state:h0().pop,def:fedNet({p:[{t:"defense",d:8}]}),tax:fedNet({p:[{t:"tax",k:"inc",d:1}]})})');
assert.ok(values.pop>values.state);assert.ok(Math.abs(values.cost-1000/values.pop)<1e-9);assert.ok(values.def>0);assert.ok(values.tax<0);
const cap=j('(()=>{const old=G.F.dfx;G.F.dfx=1.9;const c=fedNet({p:[{t:"defense",d:8}]});G.F.dfx=old;return c})()');assert.equal(cap,0);
const unchanged=run('(()=>{const before=JSON.stringify(G);fedNet({p:[{t:"defense",d:8},{t:"program",budget:1000000000}]});return before===JSON.stringify(G)})()');assert.equal(unchanged,true);
const rows=j('fiscalRows({inc:120,pol:-20,tot:100},[["inc","Taxes"],["pol","New laws"]])');assert.equal(rows.length,2);assert.equal(rows[1].value,-20);
const gap=j('fiscalRows({bp:2,tot:3},[["bp","One-off"]])');assert.equal(gap.at(-1).key,'unreconciled');assert.equal(gap.at(-1).value,1);
const html=run('fiscalLedgerH("Fixture",fiscalRows({inc:120,pol:-20,tot:100},[["inc","Taxes"],["pol","New laws"]]),100,1000,120,"Test")');assert.match(html,/negative/);assert.match(html,/right:50%/);assert.match(html,/−\$20\.0B/);
assert.match(run('fiscalBalanceH(120,100,1000)'),/Surplus/);
const budget=run('(()=>{G.F.out.bp=10;G.F.out.tot+=10;return ecFed()})()');assert.match(budget,/One-off costs and back pay/);assert.match(budget,/\$10\.0B/);
console.log("Federal budget acceptance assertions passed");
