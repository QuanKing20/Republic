const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]);
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
const run=s=>vm.runInContext(s,ctx);
// Exercise the packaged classic scripts in their actual load order.
run("render=()=>{}; newGame({st:'AL',pt:'D',sd:95,start:'office',age:18,nm:'Taylor Gray',bg:'teacher',app:{pid:'unique05',g:0,sk:2}});G.intro=0;MN.on=0");
require("../tools/portrait-pilot/combined.cjs")(JSON.parse(run("JSON.stringify(PFL.filter(e=>e.i!==\"civic4301\").map(e=>({...e,order:pfStages(e)})))")));
function check(name,expr){
 const value=run(expr);
 assert.ok(value,name);
 console.log("PASS",name);
}
check('18 starts outside the legislature', 'plAge()===18 && G.off===-1 && G.me.cit && G.me.birthYear===2009 && G.me.job==="school tutor"');
check('Office and candidacy both gated', '!!eligP("seat") && !legal("seat").ok && !!setRun("seat") && !G.camp');
check('Special election rejects an underage run without spending a slot', '(()=>{const s={d:{mid:G.leg[1].id,run:0,bk:0},stg:0,why:"Vacancy"},cap=G.cap;return !!STY.spe.ask(s).opts[0].lock&&STY.spe.act(s,"run")===false&&G.cap===cap&&!s.d.run})()');
check('Fresh presidential outsiders and state governors meet minimum ages','Object.values(G.sx.gv).every(id=>ageOf(who(id))>=MINAGE.gov)&&ageOf(freshFor("PRES",0,"R"))>=MINAGE.pres');
check('All six age thresholds', 'Object.entries(MINAGE).every(([k,min])=>{const q=G.n.q;G.n.q=(min-18)*4-1;const blocked=!!eligP(k);G.n.q++;const ok=!eligP(k);G.n.q=q;return blocked&&ok})');
check('Calendar age independent of terms', '(()=>{const m=G.leg[1],age=ageOf(m),yrs=m.yrs;m.yrs+=9;const unchanged=ageOf(m)===age;m.yrs=yrs;G.n.q+=4;const aged=ageOf(m)===age+1;G.n.q-=4;return unchanged&&aged})()');
check('Ages fit initial offices','CHALL.every(ch=>members(ch).every(m=>Number.isInteger(m.birthYear)&&ageOf(m)>=MINAGE[MDCH[ch]])) && ageOf(G.gov)>=30 && ageOf(G.prs)>=35');
check('Cohorts include new entrants and older officials','CHALL.flatMap(members).some(m=>ageOf(m)<30)&&CHALL.flatMap(members).some(m=>ageOf(m)>60)');
check('Young organizers and veteran volunteers', '(()=>{const a=crewMk("ris","coal"),b=crewMk("vet","door");return ageOf(a.m)>=18&&ageOf(a.m)<30&&ageOf(b.m)>=54})()');
check('Hire ages and payroll separation','Object.keys(HQN).every(k=>{const m=hqRecruit(k);return m.nm&&ageOf(m)>=18&&ageOf(m)<50})');
check('Seven frames for every catalog identity','PFL.length===269&&PFL.every(e=>new Set([18,25,35,45,55,65,75].map(a=>pfBand(a,e))).size===7)');
check('Same portrait on every boundary and same band until next birthday','PFL.every(e=>[24,34,44,54,64,74].every((a,i)=>pfBand(a,e)===pfStages(e)[i]&&pfBand(a+1,e)===pfStages(e)[i+1]))');
check('Career survives serialization','(()=>{const y=G.leg[1].birthYear,p=pfFile(G.me),r=R;return loadText(saveText())&&G.leg[1].birthYear===y&&pfFile(G.me)===p&&R===r})()');
check('Birth year follows the player across quarters','(()=>{for(let i=0;i<12;i++)nq(1);return G.n.q===12&&plAge()===21&&!eligP("seat")&&G.me.birthYear===2009})()');
check('Legacy migration anchors current age and survives reload','(()=>{const old=JSON.parse(saveText());delete old.G.generations;delete old.G.leg[1].birthYear;const a=legacyAge(old.G.leg[1]);return loadText(JSON.stringify(old))&&ageOf(G.leg[1])===a&&loadText(saveText())&&ageOf(G.leg[1])===a})()');
check('New generation takes vacant seats at a legal age','CHALL.every(ch=>{const w=heir(members(ch)[0],ch);return ageOf(w)>=MINAGE[MDCH[ch]]&&Number.isInteger(w.birthYear)})');
check('Retirement and death freeze','(()=>{const m={id:101,yrs:15,amb:.1,p:"D",birthYear:careerYear()-91};const retired=retirePr(m)===1;m.out={q:G.n.q-8,how:"died"};return retired&&ageOf(m)===89})()');
check('An eligible player can start in office without losing the selected portrait','(()=>{newGame({st:"OH",pt:"D",sd:7,age:21,start:"office",nm:"Avery",app:{pid:"unique05",g:0,sk:2}});return G.off===0&&!eligP("seat")&&pfFile(G.me)==="unique05f"})()');
check('Campaign staff retain names and birthdays on save, then leave payroll', '(()=>{ensureCamp(true);G.cash=1000;hqHire("fld",true);const m=G.hqStaff.fld;const saved=saveText();if(!m||ageOf(m)<18||!loadText(saved)||G.hqStaff.fld.nm!==m.nm||G.hqStaff.fld.birthYear!==m.birthYear)return false;hqHire("fld",false);return !G.hqStaff.fld&&!HQ().fld})()');
check("New seven-stage catalog validates and selects age-appropriate studio files",'PFL.filter(e=>/^studio(?:201[789]|202[0123456789]|203[0123456789]|204[01234])$/.test(e.i)).length===28 && PFL.filter(e=>/^studio(?:201[789]|202[0123456789]|203[0123456789]|204[01234])$/.test(e.i)).every(e=>P75ENT(e)===null&&P75ENT({...e,b:[0,1,2,3,4,5,7]})!==null&&pfBand(18,e)==="a"&&pfBand(79,e)==="g")');
for(const id of ["studio2020","studio2021","studio2022","studio2023","studio2024","studio2025","studio2026","studio2027","studio2028","studio2029","studio2030","studio2031","studio2032","studio2033","studio2034","studio2035","studio2036","studio2037","studio2038","studio2039","studio2040","studio2041","studio0017","studio0028","studio2042","studio2043","studio2044","studio2142","studio4101","pilot3001","pilot3002","pilot3003","pilot3004","pilot3005","pilot3006","pilot3007","pilot3008","pilot3009","pilot3010","pilot3011","pilot3012","pilot3013","pilot3014","pilot3015","pilot3016","pilot3017","pilot3018","pilot3019","pilot3020","civic4201","civic4202","studio0015","studio0018","studio0019","studio0020","studio0022","studio0023","studio0024","studio2061","studio2062","studio2063","studio2064","civic4203","civic4301"]){
 check(id+" is selectable, ages through seven unique paintings, survives reload",`(()=>{startFresh();NG.pgp=Math.floor(PFL.findIndex(e=>e.i==="${id}")/PF_PAGE);if(!pfGridH().includes("${id}"))return false;NG.nm="Studio QA";NG.st="OH";NG.sd="71";NG.age=18;NG.start="citizen";ngPid("${id}");newGame(cfgOf());const initial=pfFile(G.me),seq=[18,25,35,45,55,65,75].map(a=>{G.n.q=(a-18)*4;return pfFile(G.me)});G.n.q=0;return initial==="${id}a"&&seq.length===7&&new Set(seq).size===7&&seq.every(f=>f.startsWith("${id}"))&&loadText(saveText())&&pfFile(G.me)===initial})()`);
}
const frames=JSON.parse(run('JSON.stringify(PFL.flatMap(e=>[...pfStages(e)].map(s=>e.i+s+".webp")))'));
assert.equal(new Set(frames).size,1883);
const missing=frames.filter(f=>!fs.existsSync(path.join(root,"assets","portraits",f)));
assert.equal(missing.length,0,"Missing age stages: "+missing.length);
console.log("PASS 1883 distinct portrait paths present");
