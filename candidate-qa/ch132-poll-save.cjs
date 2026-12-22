const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{ch106:"1"},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}


// Full runtime, seeded controlled incumbencies; no claim of an entire natural career.
const root=process.argv[2]||"desktop-preview";
const run=runtime(root),j=s=>JSON.parse(run("JSON.stringify("+s+")"));
let n=0;
for(const cfg of [["OH","D",42,0,"SH","seat",400],["OH","D",42,3,"SS","ss",400],["TX","R",43,4,"USH","ush",400],["TX","R",43,5,"USS","uss",800]]){
 const [st,pt,sd,off,ch,k,sample]=cfg;
 run("render=()=>{};startFresh();newGame("+JSON.stringify({st,pt,sd,nm:"Avery Reed",start:"office",age:42})+")");
 run(`(()=>{G.off=${off};G.yrs=8;G.me.yrs=8;syncSeat();G.camp=buildContest("seat",seatYr());G.run="seat";G.camp.ph="gen";G.camp.nom[G.me.p]=G.me;const opp=G.me.p==="D"?"R":"D";G.camp.nom[opp]=G.camp.hop[opp][0];G.n.q++;G.pw=[]})()`);
 assert.equal(run("G.camp.ch"),ch);assert.equal(run("G.camp.k"),"seat");assert(run("inRace(G.camp)"));
 // Make an old district poll in the same year/phase, with an actual archived payload.
 run("pwRecord();G.pw[0].k='seat';G.pw[0].rk='seat|'+G.camp.yr+'|'+pwScopeOf('seat')+'|'+G.camp.ph;G.pw[0].n=400;G.n.q++");
 const archived=j("G.pw[0]");
 const before=run("saveText()"),rng=run("R");
 const b=j("pwBallot()");assert.equal(b.k,k);assert.equal(b.scope,run("pwScopeOf("+JSON.stringify(k)+")"));assert.equal(run("pwSample().n"),sample);
 assert.equal(run("saveText()"),before,"read-only polling must preserve save bytes");assert.equal(run("R"),rng);
 run("pwRecord()");assert.deepEqual(j("G.pw[0]"),archived);
 assert.equal(run("G.pw.at(-1).n"),sample);assert.equal(run("G.pw.at(-1).k"),k);
 assert.equal(run("pwHere(pwRace()).length"),k==="seat"?2:1);
 assert(run("pw106Contest(G.pw.at(-1))"));assert.equal(run("R"),rng);
 const saved=run("saveText()");assert(run("loadText("+JSON.stringify(saved)+")"));
 assert.equal(run("G.camp.k"),"seat");assert.equal(run("pwRace().k"),k);assert.equal(run("G.pw.at(-1).n"),sample);
 assert.deepEqual(j("G.pw[0]"),archived);assert.equal(run("R"),rng);
 const markup=run("pollWatchH()");assert(markup.includes(run("pwRaceName(pwRace())")),"Poll Watch actual race title");
 assert(markup.includes(sample+" likely voters"),"Poll Watch actual sample");
 if(k!=="seat")assert(markup.includes("Earlier polls of other races"));
 console.log("PASS full-runtime seeded incumbency / save / Poll Watch markup",cfg, b.rk);n++;
}
console.log("TOTAL",n,4);
