"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = ["util","story","stories","grassroots"].map(f =>
  fs.readFileSync(path.join(__dirname,"..","src",f+".js"),"utf8")).join("\n");
// Real story actions, stage changes, support accounting and RNG. The fixture supplies
// the surrounding world, memory/history sinks and renderer; it is not a full career.
const fixture = `
const CHALL=["SH"];
const members=()=>G.people;
const who=id=>G.people.find(x=>x.id===id);
const render=()=>{};
const dt=()=>G.n.q;
const remember=(m,k,v)=>{m.rel+=v};
const pchron=t=>G.history.push(t);
function setup(seed=1){
  R=123;
  G={off:-1,home:"OH",n:{q:3},cap:3,
    me:{p:"D",cit:1,nm:"Candidate",oo:{org:30,end:0,roles:[]},gr:{sig:0,acc:[],ev:{}}},
    people:[{id:1,p:"D",nm:"Chair",rel:80},{id:2,p:"D",nm:"Ally",rel:20}],
    inbox:[],history:[],sx:{r:seed,st:[{id:1,k:"grb",sc:"OH",open:1,pend:1,
      stg:0,t0:3,d:{cid:1},act:[],log:[]}]}};
}
const story=()=>G.sx.st[0];
const lock=()=>sxAskOf(story()).opts.find(o=>o.id==="end").lock;
const next=()=>{G.n.q++;STY.grb.step(story())};
const snapshot=()=>JSON.stringify({G,R});
const won=()=>G.history.filter(t=>t==="Won the county committee’s endorsement").length;
const request=()=>sxDo(1,"end");
`;
const run = body => vm.runInNewContext(source+"\n"+fixture+"\n"+body,{assert});
test("successful endorsement cannot be collected again next quarter",()=>run(`
setup();assert.match(request(),/voted to endorse/);assert.equal(G.me.oo.end,.8);next();
assert.match(lock()||"",/already endorsed/);const before=snapshot();
assert.equal(request(),"");assert.equal(snapshot(),before);assert.equal(won(),1);
`));
test("legacy story action receipt prevents duplicate award after JSON reload",()=>run(`
setup();request();delete story().d.endorsed;G=JSON.parse(JSON.stringify(G));next();
const before=snapshot();assert.match(lock()||"",/already endorsed/);
assert.equal(request(),"");assert.equal(snapshot(),before);assert.equal(won(),1);
`));
test("a failed attempt may be reconsidered next quarter",()=>run(`
setup(4);assert.match(request(),/declined/);assert.equal(G.me.oo.end,0);
assert.ok(lock());next();assert.equal(lock(),null);assert.match(request(),/voted to endorse/);
assert.equal(G.me.oo.end,.8);assert.equal(won(),1);
`));
test("direct action cannot bypass a completed endorsement",()=>run(`
setup();request();next();const before=snapshot();
assert.equal(STY.grb.act(story(),"end"),false);assert.equal(snapshot(),before);
`));
test("eligibility still requires organization and two supportive colleagues",()=>run(`
setup();G.me.oo.org=9;assert.match(lock(),/organization of 10/);assert.equal(request(),"");
G.me.oo.org=10;G.people[1].rel=0;assert.match(lock(),/two party colleagues/);
assert.equal(request(),"");assert.equal(won(),0);
`));
test("other county party decisions remain available after endorsement",()=>run(`
setup();request();assert.match(sxDo(1,"cap"),/took a precinct/);
assert.equal(G.cap,2);assert.equal(G.me.oo.roles[0],"captain");assert.equal(won(),1);
`));
test("seeded next-quarter outcomes are deterministic through serialization",()=>run(`
for(const seed of [1,4,41,67]){
  setup(seed);request();next();const prior=JSON.stringify(G),rng=R;
  request();const a=snapshot();G=JSON.parse(prior);R=rng;request();
  assert.equal(snapshot(),a);assert.ok(won()<=1);assert.ok(G.me.oo.end<=.8);
}
`));
test("other existing political support is not mistaken for this endorsement",()=>run(`
setup();G.me.oo.end=2;assert.equal(lock(),null);assert.match(request(),/voted to endorse/);
assert.equal(G.me.oo.end,2.8);assert.equal(won(),1);
`));
