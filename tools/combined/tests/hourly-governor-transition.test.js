"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const source=["util","calendar","story"].map(n=>fs.readFileSync(path.join(__dirname,"..","src",n+".js"),"utf8")).join("\n");
const make=new Function(source+"\nlet events=[];\nfunction who(id){return G.pool[id]}\nfunction nmem(){return {nm:\"Replacement\",p:\"D\",int:1}}\nfunction chron(m,t){events.push([m.id,t])}\nfunction news(t){events.push([\"news\",t])}\nfunction alog(k,t){events.push([\"log\",t])}\nfunction sn(st){return st}\nfunction govCap(){return 99}\nfunction govLife(){return false}\nfunction trial(seed,{vac=true,q=12,cal=2,extra={}}={}){\n events=[];R=seed;G={cal,home:\"OH\",pid:99,n:{q,pp:\"R\",u:4,h:4,mood:0,tf:9},F:{def:8},\n sx:{gv:{VA:50000},pid:50001},pool:{50000:{id:50000,nm:\"Old\",p:\"D\",now:\"Governor of VA\",ap:50,int:1,gq:50,...(vac?{gz:1}:{}),...extra}},\n S:{VA:{u:4,h:4,mood:0,lean:0,ec:{ind:[]}}}};\n govTick();return {state:G,rng:R,events};\n}\nfunction next(snapshot){events=[];G=snapshot.state;R=snapshot.rng;G.n.q++;govTick();return {state:G,rng:R,events}}\nreturn {trial,next};\n")();
const old=x=>x.state.pool[50000],inc=x=>x.state.pool[x.state.sx.gv.VA];
const has=(x,re)=>x.events.some(e=>re.test(e[1]));
test("resigned governor cannot initiate a new attack in the replacement quarter",()=>{
 const x=make.trial(3);assert.equal(old(x).fs,undefined);assert.equal(has(x,/breaks with the White House/),false);assert.equal(inc(x).id,50001);assert.equal(old(x).out.how,"resigned");
});
test("resigned governor cannot acquire a fresh gubernatorial ethics investigation",()=>{
 const x=make.trial(177);assert.equal(old(x).sc,undefined);assert.equal(has(x,/Ethics investigation opened|Investigation opened/),false);assert.equal(inc(x).now,"Governor of VA");
});
test("a governor moving to a higher office retains it without a new governor scandal",()=>{
 const x=make.trial(175,{vac:false,q:11,extra:{now:"U.S. Senator"}});assert.equal(old(x).now,"U.S. Senator");assert.equal(old(x).sc,undefined);assert.equal(inc(x).id,50001);
});
test("legacy calendar resignation obeys the same officeholder gate",()=>{
 const x=make.trial(177,{cal:0});assert.equal(old(x).sc,undefined);assert.equal(inc(x).id,50001);
});
test("a sitting governor may still criticize the White House",()=>{
 const x=make.trial(4,{vac:false});assert.equal(old(x).fs,12);assert.equal(has(x,/breaks with the White House/),true);assert.equal(inc(x).id,50000);
});
test("a sitting governor may still face an ethics investigation",()=>{
 const x=make.trial(175,{vac:false});assert.equal(old(x).sc,1);assert.equal(has(x,/Ethics investigation opened/),true);assert.equal(inc(x).id,50000);
});
test("replacement preserves historic random draw counts and preexisting records",()=>{
 assert.equal(make.trial(3).rng,-695776864);assert.equal(make.trial(177).rng,-695776690);assert.equal(make.trial(4,{vac:false}).rng,1767624620);
 const x=make.trial(177,{extra:{sc:1,fs:4}});assert.equal(old(x).sc,1);assert.equal(old(x).fs,4);
});
test("four seeded next-quarter JSON replays match uninterrupted fixture state",()=>{
 for(const seed of [3,4,175,177]){
  const a=make.trial(seed),b=make.trial(seed);assert.deepEqual(a,b);
  assert.deepEqual(make.next(a),make.next(JSON.parse(JSON.stringify(b))));
 }
});
