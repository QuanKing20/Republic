const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{ch106:"1"},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}


const g=runtime(process.argv[2]||"desktop-preview");
let count=0,fail=0;
const check=(n,f)=>{try{f();count++;console.log("PASS",n)}catch(e){count++;fail++;console.log("FAIL",n,e.message)}};
for(const st of ["TX","OH","ND","SD"]){
 const setup=()=>g("render=()=>{};startFresh();newGame({st:'"+st+"',pt:'D',sd:42,nm:'Seat QA',start:'office',age:40});G.intro=0;MN.on=0;"+(st==="SD"?"G.cal=1;":"")+"G.cal=G.cal||2");
 const ch=st==="ND"?"SH":"SS";
 check(st+" entry preserves destination class and calendar",()=>{setup();
  g("globalThis.ch='"+ch+"';globalThis.target=members(ch).find(m=>!m.P&&calCls(m,G.home)!==calCls(G.me,G.home));globalThis.oldClass=calCls(target,G.home);target.calClass=oldClass;globalThis.years=[2028,2030,2032,2034].filter(y=>seatUpC(G.home,ch,y,target)).join(',');if(ch==='SS'){seatPlayer(ch,target);G.off=3;syncSeat()}else{G.off=-1;syncSeat();G.off=0;G.me.dl=target.dl;seatSH()}");
  assert(g("members(ch).some(m=>m.P&&calCls(m,G.home)===oldClass)"));assert(g("[2028,2030,2032,2034].filter(y=>seatUpC(G.home,ch,y,G.me)).join(',')===years"));
 });
 check(st+" vacancy preserves staggered class",()=>{setup();g("globalThis.ch='"+ch+"';if(ch==='SS'){seatPlayer(ch,G.sen.find(m=>!m.P));G.off=3;syncSeat()}globalThis.i=members(ch).findIndex(m=>m.P);members(ch)[i].calClass=1;globalThis.yrs=[2028,2030,2032,2034].filter(y=>seatUpC(G.home,ch,y,members(ch)[i])).join(',');G.off=-1;syncSeat()");
  assert(g("!members(ch)[i].P&&members(ch)[i].calClass===1&&[2028,2030,2032,2034].filter(y=>seatUpC(G.home,ch,y,members(ch)[i])).join(',')===yrs"));
 });
 check(st+" saved seat retains election years and pure calendar reads",()=>{setup();g("globalThis.ch='"+ch+"';if(ch==='SS'){seatPlayer(ch,G.sen.find(m=>!m.P));G.off=3;syncSeat()}members(ch).find(m=>m.P).calClass=1;globalThis.yrs2=[2028,2030,2032,2034].filter(y=>seatUpC(G.home,ch,y,G.me)).join(',');globalThis.saved=saveText();loadText(saved);globalThis.before=saveText();globalThis.r0=R");
  assert(g("[2028,2030,2032,2034].filter(y=>seatUpC(G.home,ch,y,G.me)).join(',')===yrs2&&saveText()===before&&R===r0"));
 });
}
check("ND citizen start preserves the district's prior class",()=>{g("render=()=>{};startFresh();newGame({st:'ND',pt:'D',sd:42,nm:'Seat QA',start:'office',age:40});G.cal=2;globalThis.i=G.leg.indexOf(G.me);G.me.calClass=1;citizenStart('organizer')");assert(g("!G.leg[i].P&&G.leg[i].calClass===1&&G.me.calClass===undefined"))});
console.log((count-fail)+"/"+count+" passed");if(fail)process.exitCode=1;
