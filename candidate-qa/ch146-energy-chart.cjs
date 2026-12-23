const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}



const g=runtime(process.argv[2]||"desktop-preview");
const rows=JSON.parse(g(`JSON.stringify((()=>{
 G={n:{q:40}};
 const row=[0,12,0,5,0,3,12,20,4,8,0,0,0,0,0,0,0], E={h:[],P:enBlank(),c:{coal:1.25}};
 const probe=h=>{E.h=h;const svg=enStack(E),nv=nvMix(E);return {ticks:[...svg.matchAll(/<text[^>]+y="184"[^>]*>([^<]+)/g)].map(m=>m[1]),rects:(svg.match(/<rect /g)||[]).length,bad:/NaN|Infinity/.test(svg),polygons:(nv.match(/<polygon /g)||[]).length}};
 const short=probe([row,row]),long=probe(Array.from({length:40},()=>row)),zero=probe([row.map(()=>0),row.map(()=>0)]);
 E.P={...enBlank(),std:{kind:"coal",yr:2028}};const planned=enWhy({en:E});E.c.coal=0;const done=enWhy({en:E});return {short,long,zero,planned,done}
})())`));
console.log(JSON.stringify(rows));
assert.equal(rows.short.ticks.length,2);assert.equal(new Set(rows.short.ticks).size,2);assert.equal(rows.long.rects,120);assert.equal(rows.long.polygons,3);assert.equal(rows.zero.rects,0);assert.equal(rows.zero.polygons,0);assert(!rows.zero.bad);assert(rows.planned.includes("1.25 GW"));assert(rows.done.includes("phaseout is complete"));
console.log("PASS 9 energy chart/briefing markup assertions (actual packaged script order, VM)");
