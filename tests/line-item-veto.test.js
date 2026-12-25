"use strict";
// Line-item veto (Ballotpedia: 44 states; not IN NV NH NC RI VT; not the President, Clinton v. City of New York 1998): a governor who would veto a spending bill
// strikes the items they oppose and signs the rest.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const world = () => { const g = load(); g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Item QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}'); for (let i = 0; i < 2; i++) g.run("tick()"); return g; };
const J = (g, c) => JSON.parse(g.run(`JSON.stringify(${c})`));
const FIND = `(()=>{const all=[];for(const b of [...G.bills,...(G.done||[])])for(const p of (b.p||[]))all.push(p);
  const src=G.bills.find(x=>x.p&&x.p.length);const mk=P=>({...src,id:99001,p:P,fin:P,ver:{},sp:{id:1,p:"D"},lvl:"S"});
  const fs=all.filter(p=>APPR.includes(p.t)&&bi([p])<0),os=all.filter(p=>!APPR.includes(p.t)&&bi([p])>0);
  for(const f of fs)for(const f2 of fs)for(const o of os)for(let k=-10;k<=10;k++){const x={ideo:k/10,p:"R",nm:"Gov"},V=P=>vetoes(x,mk(P),bv(mk(P),P));
   if(f!==f2&&V([f])&&V([f2])&&!V([o])&&V([f,f2,o]))return {f,f2,o,x}}
  return null})()`;
test("the six states without a line-item veto are exactly the ones in the source", () => {
  const g = world();
  assert.deepEqual(J(g, "[...NOILV].sort()"), ["IN", "NC", "NH", "NV", "RI", "VT"]);
  assert.equal(J(g, "hasILV('OH')&&hasILV('TX')&&!hasILV('NC')"), true);
});
test("a governor with a line-item veto strikes the spending item and keeps the rest; a state without one cannot", () => {
  const g = world();
  const r = J(g, `(()=>{const hit=${FIND};if(!hit)return {none:1};const {f,f2,o,x}=hit;const src=G.bills.find(z=>z.p&&z.p.length);
    const b={...src,id:99001,p:[f,f2,o],fin:[f,f2,o],ver:{},sp:{id:1,p:"D"},lvl:"S"};G.home="OH";const a=itemVeto(b,x,b.fin);G.home="NC";const c=itemVeto(b,x,b.fin);
    const fed=itemVeto({...b,lvl:"F"},x,b.fin);G.home="OH";const only=itemVeto({...b,p:[f,f2],fin:[f,f2]},x,[f,f2]);
    return {struck:a&&a.struck.map(p=>p.t),kept:a&&a.R.map(p=>p.t),ft:f.t,ft2:f2.t,ot:o.t,nc:c,fed,only}})()`);
  assert.equal(r.none, undefined, "the fixture found a spending item and an acceptable item the governor treats differently");
  assert.deepEqual(r.struck, [r.ft, r.ft2]);
  assert.deepEqual(r.kept, [r.ot]);
  assert.equal(r.nc, null, "North Carolina has no line-item veto");
  assert.equal(r.fed, null, "the President has no line-item veto");
  assert.equal(r.only, null, "nothing to sign if every item is struck");
});

test("end to end: the governor's desk signs the bill with the struck items removed from the law", () => {
  const g = world();
  const r = J(g, `(()=>{const hit=${FIND};if(!hit)return {none:1};const {f,f2,o,x}=hit,ch=pch(),src=G.bills.find(z=>z.p&&z.p.length&&z.lvl=="S");
    for(const z of G.bills)z.st="dead";
    const b=mkB("Budget Act",JSON.parse(JSON.stringify(src.p)),{id:members(ch).find(m=>!m.P&&m.id).id,p:"D"},h0(),G.bid++);fileBill(b,ch,false);
    G.home="OH";G.gov=Object.assign(G.gov,{P:0,ideo:x.ideo,p:"R"});b.p=[f,f2,o];b.fin=[f,f2,o];b.ver={};b.ver[ch]=[f,f2,o];b.st="exec";b.pass={};b.pass[ch]=1;b.rc=[];
    execStep(b);return {st:b.st,fin:(b.fin||[]).map(p=>p.t),ilv:b.ilv||0,restored:!!b.ilvo,ft:f.t,ft2:f2.t,ot:o.t,log:(b.hist||[]).map(e=>e.t).join(" ").slice(0,200)}})()`);
  assert.equal(r.none, undefined);
  assert.equal(r.ilv, 2);
  assert.equal(r.st, "law");
  assert.deepEqual(r.fin, r.restored ? [r.ft, r.ft2, r.ot] : [r.ot], "the struck items are gone unless the legislature voted them back");
  assert.match(r.log, /line-item veto/);
});

const DESK = (picks, extra = "") => `(()=>{const hit=${FIND};if(!hit)return {none:1};const {f,f2,o,x}=hit,ch=pch(),src=G.bills.find(z=>z.p&&z.p.length&&z.lvl=="S");
  for(const z of G.bills)z.st="dead";
  const b=mkB("Budget Act",JSON.parse(JSON.stringify(src.p)),{id:members(ch).find(m=>!m.P&&m.id).id,p:"D"},h0(),G.bid++);fileBill(b,ch,false);
  G.home="OH";G.off=1;${extra}b.p=[f,f2,o];b.fin=[f,f2,o];b.ver={};b.ver[ch]=[f,f2,o];b.st="exec";b.pass={};b.pass[ch]=1;b.rc=[];
  const items=ilvItems(b);G.act["x"+b.id]=1;${picks?`G.act["i"+b.id]=${picks};`:""}execStep(b);
  return {items,st:b.st,fin:(b.fin||[]).map(p=>p.t),ilv:b.ilv||0,restored:!!b.ilvo,ft:f.t,ft2:f2.t,ot:o.t}})()`;
test("a player governor sees the spending items as strikable and signing with none marked changes nothing", () => {
  const g = world();
  const r = J(g, DESK(""));
  assert.equal(r.none, undefined);
  assert.deepEqual(r.items, [0, 1], "the two spending items, not the other one");
  assert.equal(r.st, "law");
  assert.equal(r.ilv, 0);
  assert.equal(r.fin.length, 3);
});
test("a player governor who marks spending items signs the rest, and the legislature votes on putting them back", () => {
  const g = world();
  const r = J(g, DESK("[0,1]"));
  assert.equal(r.ilv, 2);
  assert.equal(r.st, "law");
  assert.equal(r.fin.length, r.restored ? 3 : 1);
});
test("a player governor cannot strike the non-spending item, and a state without the veto offers nothing", () => {
  const g = world();
  const r = J(g, DESK("[2]"));
  assert.equal(r.ilv, 0, "index 2 is not a spending item");
  const none = J(world(), `(()=>{const b={lvl:"S",fin:[{t:"tax"},{t:"sp"}]};G.home="NC";const a=ilvItems(b);G.home="OH";const c=ilvItems(b);return {a,c}})()`);
  assert.deepEqual(none, { a: [], c: [1] }, "a tax provision is never offered, even where the veto exists");
});
test("a governor who would sign anyway still strikes one item they cannot accept (computer governors use the veto now and then)", () => {
  const g = world();
  const r = J(g, `(()=>{const hit=${FIND};if(!hit)return {none:1};const {f,f2,o,x}=hit,src=G.bills.find(z=>z.p&&z.p.length);const b={...src,id:99002,sp:{id:1,p:"D"},lvl:"S"};
    G.home="OH";const x2={ideo:x.ideo,p:"R",nm:"Gov"};return {signing:!!itemVeto(b,x2,[f,f2,o],true),notSigning:!!itemVeto(b,x2,[f,f2,o],false),single:itemVeto(b,x2,[f],true)}})()`);
  assert.equal(r.none, undefined);
  assert.equal(r.signing, true);
  assert.equal(r.single, null);
});

test("large spending items read in billions and the log names what was struck", () => {
  const g = world();
  const t = g.run(`Dleg({t:"sp",k:"edu",d:200},G.S.OH)`), u = g.run(`Dleg({t:"sp",k:"edu",d:2},G.S.OH)`);
  assert.match(t, /about \$\d+(\.\d)? billion a year/);
  assert.match(u, /about \$\d{2,3}(\.\d)? million a year/);
});

test("only appropriations can be struck: a tax, credit or exemption provision is never an item-veto target", () => {
  const g = world();
  const r = J(g, `(()=>{const src=G.bills.find(z=>z.p&&z.p.length);const sp=src.p.find(p=>p.t=="sp")||{t:"sp",k:"edu",d:20};const tax={t:"tax",k:"inc",d:1},cr={t:"credit",k:"inc",d:1},ex={t:"exempt",k:"sal",d:1};
    const x={ideo:-1,p:"R",nm:"Gov"};G.home="OH";const b={...src,id:99002,p:[sp,tax,cr,ex],fin:[sp,tax,cr,ex],ver:{},sp:{id:1,p:"D"},lvl:"S"};
    const it=itemVeto(b,x,b.fin);return {items:ilvItems(b),struck:it?it.struck.map(p=>p.t):[],appr:APPR}})()`);
  assert.deepEqual(r.items, [0], "only the spending item is offered to the player");
  assert.ok(r.struck.every(t => r.appr.includes(t)), "computer governors strike only appropriations: " + r.struck);
});
