"use strict";
const test=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"../src",p),"utf8");
const hash=read("politics.js").split("\n").find(l=>l.startsWith("const hn="));
assert.ok(hash);
const sources=[read("util.js"),hash,read("courts.js")].join("\n");
const run=new Function("seed","lv","mode","reopen",sources+`
const events=[], hooks=[];
const who=id=>G.people[id],dt=()=>String(G.n.q),news=(...a)=>events.push(a),pub=()=>{},alCourt=()=>{},digest=()=>{};
const PROV={tax:{on:(s,it)=>hooks.push(["on",it.p.i]),off:(s,it)=>hooks.push(["off",it.p.i])}};
R=seed;
const count=lv==="F"?8:6, people={};
for(let i=0;i<count;i++)people[i+1]={id:i+1,nm:"Justice "+i,ph:i<count/2?-.8:.8,rs:.42,me:"def"};
const bench=Object.keys(people).map(Number), c={id:77,lv,src:"law",st:"sc",inv:[1,3],hist:[],provs:[],claim:"commerce",arg:"text",sub:"Test act",refs:[["OH",1]],sp:8};
G={home:"OH",n:{q:16},people,ct:{sc:{F:lv==="F"?bench.concat(null):[],S:lv==="S"?bench.concat(null):[]},pr:[],cs:[c]},sto:[],S:{OH:{laws:[{id:1,st:"active",items:[]}]}}};
const pv=(i,m)=>({i,m,ln:.7,cl:"commerce",desc:"Provision "+i});
for(let i=0;i<4;i++){
 let p=pv(i,i===2?.95:i===3?.03:.4);
 if(i<2||mode==="alltie"){let found=false;for(let j=3;j<=95;j++){p.m=j/100;const votes=bench.map(id=>score(people[id],c,p,c.arg).s>0).filter(Boolean).length;if(votes===count/2){found=true;break}}if(!found)throw Error("fixture cannot produce tie");}
 if(mode==="majority"&&i<2)p.m=i===0?.95:.03;
 c.provs.push(p);
}
const items=G.S.OH.laws[0].items;
for(let i=0;i<4;i++){const blocked=c.inv.includes(i);items.push({p:{t:"tax",i},st:blocked?"void":"active",blk:blocked?[{c:c.id,m:"void"}]:[],was:blocked?"active":null});}
if(mode==="otherblock")items[3].blk.push({c:999,m:"enj"});
if(mode==="expired")items[3].end=G.n.q;
if(reopen)G=JSON.parse(JSON.stringify(G));
const actual=G.ct.cs[0],before=R, votes=ctRule(actual,2,0).vt.map(v=>[v.y,v.n]);
ctAdv(actual);
return {votes, inv:actual.inv, hist:actual.hist[0].inv, result:actual.res, states:G.S.OH.laws[0].items.map(i=>i.st),blocks:G.S.OH.laws[0].items.map(i=>i.blk), hooks, events, rng:[before,R], state:JSON.stringify(G)};
`);
const expectMixed=(x,n)=>{assert.deepEqual(x.votes,[[n/2,n/2],[n/2,n/2],[n,0],[0,n]]);assert.deepEqual(x.inv,[1,2]);assert.deepEqual(x.hist,[1,2]);assert.equal(x.result,"partial");assert.deepEqual(x.states,["active","void","void","active"]);assert.deepEqual(x.hooks,[["on",3],["off",2]]);assert.equal(x.rng[0],x.rng[1]);};
test("federal split does not override other provisions' unanimous votes",()=>expectMixed(run(1,"F","mixed",false),8));
test("state split preserves only tied provisions' earlier decisions",()=>expectMixed(run(2,"S","mixed",false),6));
test("all ties retain the lower verdict",()=>{const x=run(3,"F","alltie",false);assert.deepEqual(x.inv,[1,3]);assert.deepEqual(x.states,["active","void","active","void"]);assert.deepEqual(x.hooks,[]);});
test("all majority decisions remain unchanged",()=>{const x=run(4,"S","majority",false);assert.deepEqual(x.inv,[0,2]);assert.deepEqual(x.states,["void","active","void","active"]);});
test("another case's injunction remains when this court restores a provision",()=>{const x=run(5,"F","otherblock",false);assert.deepEqual(x.inv,[1,2]);assert.equal(x.states[3],"enj");assert.deepEqual(x.blocks[3],[{c:999,m:"enj"}]);});
test("expired provisions are not reactivated by a new ruling",()=>{const x=run(6,"F","expired",false);assert.deepEqual(x.inv,[1,2]);assert.equal(x.states[3],"ended");assert.ok(!x.hooks.some(h=>h[0]==="on"&&h[1]===3));});
test("four serialized next-ruling replays match state, vote receipts and RNG",()=>{for(const seed of [7,19,42,177]){const a=run(seed,"F","mixed",false),b=run(seed,"F","mixed",true);assert.deepEqual(a,b);expectMixed(b,8);}});
