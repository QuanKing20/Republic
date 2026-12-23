const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]),patched=process.argv[3]==='patched';
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
const run=s=>vm.runInContext(s,ctx);
const results=[];function check(name,fn){try{fn();results.push({name,pass:true});console.log('PASS',name)}catch(e){results.push({name,pass:false,error:e.message});console.error('FAIL',name,e.stack)}}
const state=(seed=45123)=>run('render=()=>{};newGame({st:"OH",pt:"D",nm:"Integration QA",sd:'+seed+',se:"safe"});G.intro=0;MN.on=0');
state();
run(`STY.qa={title:()=>"Stage fixture",ask:s=>({t:"Choose",body:"Body",why:"Reason",dl:s.stg===0?0:2,opts:[{id:"advance",l:"Advance"},{id:"record",l:"Record"},{id:"ign",l:"Wait"}]}),act(s,o){if(o==="advance")sxStage(s,s.stg+1);else if(o==="record")s.d.records=(s.d.records||0)+1;return o},auto(s){s.d.auto=(s.d.auto||0)+1;return "Auto"},step(){}};
var qa=sxMake("qa",G.home,{},{},"");qa.t="Stage fixture";sxAsk(qa,1);var old=G.inbox.find(i=>i.id===qa.askId)`);
check("zero-quarter deadline",()=>assert.equal(run('old.due===G.n.q&&qa.due===G.n.q&&sxReceiptMatches(qa,old)'),true));
check("live decision briefing",()=>assert.match(run('sxDecH(qa)'),/Available choices/));
check("stage action records outcome",()=>assert.equal(run('sxDo(qa.id,"advance",0,qa.due,qa.askId)==="advance"&&qa.stg===1&&old.st==="done"&&old.res==="advance"&&!qa.pend'),true));
check("stale receipt cannot expire successor",()=>assert.equal(run('sxAsk(qa,1);var next=G.inbox.find(i=>i.id===qa.askId);sxExpire(old);qa.pend===1&&!qa.d.auto&&next.st==="open"'),true));
check("stale action button rejected",()=>assert.equal(run('sxDo(qa.id,"record",0,old.due,old.id)===""&&!qa.d.records'),true));
check("multi-action remains current and disallows duplicate",()=>assert.equal(run('sxDo(qa.id,"record",1,qa.due,qa.askId)==="record"&&qa.pend&&sxDo(qa.id,"record",1,qa.due,qa.askId)===""&&qa.d.records===1'),true));
check("acted on decision does not auto-penalize",()=>assert.equal(run('next.st="expired";sxExpire(next);!qa.pend&&!qa.d.auto&&/You acted/.test(next.res)'),true));
check("passive stage retires inbox",()=>assert.equal(run('sxAsk(qa,0);var passive=G.inbox.find(i=>i.id===qa.askId);sxStage(qa,2);passive.st==="done"&&!qa.pend'),true));
check("legacy receipt recognizes stage and logical deadline",()=>assert.equal(run('qa.stg=0;sxAsk(qa,0);var legacy=G.inbox.find(i=>i.id===qa.askId);delete legacy.stage;delete qa.askId;legacy.due=legacy.q+2;sxReceiptMatches(qa,legacy)'),true));
check("legacy exact expiry",()=>assert.equal(run('legacy.st="expired";sxExpire(legacy);qa.d.auto===1&&!qa.pend'),true));
check("missing governor does not consume slot",()=>assert.equal(run('var foreign=sxMake("qa","TX",{},{},"");var gov=G.sx.gv.TX;delete G.sx.gv.TX;G.off=0;var cap0=G.cap;sxOther(foreign.id,"call");G.sx.gv.TX=gov;G.cap===cap0&&!foreign.oth'),true));
check("invalid out-of-state action rejected",()=>assert.equal(run('sxOther(foreign.id,"bogus");!foreign.oth&&G.cap===cap0'),true));
delete ctx.qa;
run('delete STY.qa');state();
const parsing=(s,fed)=>JSON.parse(run('JSON.stringify(parse('+JSON.stringify(s)+',h0(),'+fed+'))'));
check("federal solar permit rejected",()=>assert.match(parsing("Streamline permitting for solar projects by 35 percent",true).bad[0].why,/only nuclear/));
check("mixed federal permit rejected",()=>assert.match(parsing("Streamline permitting for nuclear and wind projects by 35 percent",true).bad[0].why,/only nuclear/));
check("federal nuclear permit accepted",()=>assert.deepEqual(parsing("Streamline permitting for nuclear projects by 35 percent",true).P[0].srcs,["nuc"]));
check("generic federal permit nuclear only",()=>assert.deepEqual(parsing("Streamline power plant permitting by 35 percent",true).P[0].srcs,["nuc"]));
check("state mixed permits still accepted",()=>assert.deepEqual(parsing("Streamline permitting for solar and wind projects by 35 percent",false).P[0].srcs.sort(),["sol","win"]));
check("actual precinct team spending and repeat guard",()=>assert.equal(run(`G.cap=4;G.cash=120;setRun("seat");var C=inC(),s=cs(C,G.me),cost=precinctPlan(C,s,"u").cost,prior=s.pr.u;precinctTeam("u");var once=G.cash;precinctTeam("u");once===120-cost&&G.cash===once&&G.cap===3&&s.pr.u>prior`),true));
check("precinct retention expires",()=>assert.equal(run('var until=s.precinctUntil.u,initial=s.pr.u;precinctDecay(s,until);Math.abs(s.pr.u-initial*.85)<1e-9&&(!s.precinctUntil||s.precinctUntil.u==null)'),true));
const views={Office:'vOf',Stories:'vSt',People:'vP',Elections:'vE',Legislature:'vL',Draft:'vD',Laws:'vLaws',Executive:'vX',Courts:'vCt',Justice:'vJust',State:'vO',Economy:'vEc',Energy:'vEnergy',News:'vN',History:'vHist'};
for(const seed of [45123,1219,77]){state(seed);check('seed '+seed+' eight real quarters and save reload',()=>assert.equal(run('for(let i=0;i<8;i++)tick(1);var q=G.n.q,raw=saveText();loadText(raw)&&G.n.q===q&&q===8'),true));for(const [tab,fn] of Object.entries(views))check('seed '+seed+' tab '+tab+' HTML generation',()=>{const h=run(fn+'()');assert.ok(typeof h==='string'&&h.length>100);assert.ok(!/\bNaN(?:%|k|B|M|¢)|\$NaN/.test(h),'NaN display')})}
fs.writeFileSync(process.argv[4]||'integration/results.json',JSON.stringify(results,null,2));console.log(results.filter(x=>x.pass).length+'/'+results.length+' PASS');if(results.some(x=>!x.pass))process.exitCode=1
