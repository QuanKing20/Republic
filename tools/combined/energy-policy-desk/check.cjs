const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]),patched=process.argv[3]==='patched';
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
const run=s=>vm.runInContext(s,ctx);
// Run only after written safety clearance on a disposable new career.
run('render=()=>{};newGame({st:"AL",pt:"D",nm:"Energy QA",sd:45123,se:"safe"});G.intro=0;MN.on=0;var state=G.S[G.home]');
assert.equal(run('enPolicyProgress({yr:2040,fromQ:32},32)'),0);
assert.equal(run('enPolicyProgress({yr:2040,fromQ:32},42)'),.5);
assert.equal(run('enPolicyProgress({yr:2040,fromQ:32},52)'),1);
assert.equal(run('enPolicyProgress({yr:2030,fromQ:32},32)'),1);
const pure=run('(()=>{delete state.en;delete G.nrg;const before=JSON.stringify(G);const preview=enPreviewGrid(state);return !!preview.en&&before===JSON.stringify(G)})()');assert.equal(pure,true);
assert.equal(run('enTemplateBlock(3,"USH")'),"State authority only");
assert.equal(run('enTemplateBlock(7,"USS")'),"State authority only");
assert.equal(run('enTemplateBlock(3,"SH")'),"");
const late=run('G.n.q=(2045-2027)*4;enTpl(state)[0][2]');assert.match(late,/2060/);
assert.equal(run('G.n.q=(2060-2027)*4;enTemplateBlock(0,"SH")'),"No future target year in the supported range");
run('G.n.q=0;G.off=0;ICH="SH";TTL="Existing work";TXT="Existing text";window.confirm=()=>false;eDraft(0)');
assert.equal(run('TXT'),"Existing text");
run('window.confirm=()=>true;eDraft(0)');assert.match(run('TTL'),/Clean Energy Standard Act/);assert.equal(run('DR'),null);
const view=run('enLawH(state)');assert.match(view,/energy-policy-grid/);assert.match(view,/State drafting jurisdiction/);
console.log("Energy policy acceptance assertions passed");
