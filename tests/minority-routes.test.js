"use strict";
// When a chair declines a minority player's bill the player has real routes: majority-party co-sponsors ease the other-party penalty, and the part the chair would hear can be split off.
// Sources: Harbridge-Yong, Volden and Wiseman (Center for Effective Lawmaking) on bipartisan cosponsorship; single-subject rules in state constitutions (Wikipedia, Briffault).
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const J = (g, c) => JSON.parse(g.run(`JSON.stringify(${c})`));
const game = () => { const g = load(); g.run('newGame({st:"OH",pt:"D",sd:33,nm:"Route QA",start:"office",age:41,se:"comp"});G.intro=0;MN.on=0;render=function(){}'); g.run("G.cap=9"); return g; };
const TX = ["Spend $120 million on schools.", "Raise sales tax by 0.2 points.", "Increase the minimum wage by $1.", "Cut income tax by 0.5 points.", "Spend $80 million on roads.", "Cut sales tax by 0.3 points.", "Raise corporate tax by 1 point.", "Loosen business regulation by 1 point.", "Spend $40 million on housing.", "Spend $90 million on health care."];
// a declined bill with the given provision texts, filed as the player
const FILE = (texts) => `(()=>{const ch=pch();for(const z of G.bills)z.st="dead";const P=[];for(const t of ${JSON.stringify(texts)}){const r=parse(t,G.S[G.home],false);P.push(...r.P)}
 const b=mkB("Route Act",P,{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);b.hs=1;return b})()`;
test("co-sponsors from the chair's party ease the other-party penalty, at most twice", () => {
  const g = game();
  const r = J(g, `(()=>{const b=${FILE([TX[0]])};const C=cmte(b.ch,b.cm),chair=who(C.chair);const mj=members(b.ch).filter(m=>!m.P&&m.p==chair.p&&m.id!=chair.id).slice(0,3).map(m=>m.id),mn=members(b.ch).find(m=>!m.P&&m.p!=chair.p).id;
   const o={none:coRelief(b,chair)};b.cos=[mn];o.minority=coRelief(b,chair);b.cos=[mj[0]];o.one=coRelief(b,chair);b.cos=[mj[0],mj[1]];o.two=coRelief(b,chair);b.cos=mj;o.three=coRelief(b,chair);o.cp=chair.p!=G.me.p;return o})()`);
  assert.equal(r.cp, true, "fixture: the chair is of the other party");
  assert.equal(r.none, 0); assert.equal(r.minority, 0, "a signer from the sponsor's own party does not move a chair of the other party");
  assert.ok(Math.abs(r.one - .09) < 1e-9); assert.ok(Math.abs(r.two - .18) < 1e-9); assert.ok(Math.abs(r.three - .18) < 1e-9, "capped at two signers");
});
test("majority co-sponsors turn some hearings the chair would refuse into hearings the chair would grant", () => {
  const g = game();
  const r = J(g, `(()=>{let flip=0,tried=0;const T=${JSON.stringify(TX)};for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const b=${FILE(["__A__"]).replace('["__A__"]', "[T[i],T[j]]")};
    const C=cmte(b.ch,b.cm),chair=who(C.chair);if(chair.p==G.me.p)continue;tried++;const before=chairOK(chair,b,0);const mj=members(b.ch).filter(m=>!m.P&&m.p==chair.p&&m.id!=chair.id).slice(0,2).map(m=>m.id);b.cos=mj;const after=chairOK(chair,b,0);if(!before&&after)flip++;if(before&&!after)return {broke:1}}
   return {flip,tried}})()`);
  assert.equal(r.broke, undefined, "a co-sponsor never makes a chair less willing");
  assert.ok(r.tried >= 30);
  assert.ok(r.flip >= 1, "at least one refused bill is heard once two majority members sign: " + JSON.stringify(r));
});
test("splitting carries only what the chair would hear, costs a bill slot, and leaves cosponsors and commitments behind", () => {
  const g = game();
  const r = J(g, `(()=>{const T=${JSON.stringify(TX)};let hit=null;
   for(let i=0;i<T.length&&!hit;i++)for(let j=0;j<T.length&&!hit;j++){if(i==j)continue;const b=${FILE(["__A__"]).replace('["__A__"]', "[T[i],T[j]]")};const pl=splitPlan(b);if(pl&&!pl.no){hit={b,pl,i,j}}else b.st="dead"}
   if(!hit)return {none:1};const {b,pl}=hit;b.cos=[members(b.ch).find(m=>!m.P).id];b.cmt={7:1};const fl0=G.fl||0,n0=G.bills.length,keep=pl.R.length;
   billSplit(b.id);const nb=G.bills.find(x=>x.split==b.id);
   return {carry:pl.H.length,keep,fl:(G.fl||0)-fl0,made:!!nb,nbp:nb&&nb.p.length,nbcos:nb&&(nb.cos||[]).length,nbcmt:nb&&Object.keys(nb.cmt||{}).length,origp:b.p.length,origcos:(b.cos||[]).length,origcmt:Object.keys(b.cmt||{}).length,nbst:nb&&nb.st,nbhn:nb&&nb.hn,spnb:nb&&nb.sp.id}})()`);
  assert.equal(r.none, undefined, "fixture: a two-provision bill the chair would partly hear");
  assert.equal(r.made, true); assert.equal(r.fl, 1, "one bill slot spent");
  assert.equal(r.nbp, r.carry); assert.equal(r.origp, r.keep);
  assert.equal(r.nbcos, 0); assert.equal(r.nbcmt, 0); assert.equal(r.origcos, 1); assert.equal(r.origcmt, 1);
  assert.equal(r.nbst, "committee"); assert.equal(r.spnb, 0);
});
test("a split can come up empty: no part is offered when the chair would hear none, or when no slot is left", () => {
  const g = game();
  const r = J(g, `(()=>{const T=${JSON.stringify(TX)};let none=null,slot=null;
   for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const b=${FILE(["__A__"]).replace('["__A__"]', "[T[i],T[j]]")};const pl=splitPlan(b);if(pl&&pl.no&&!none)none=pl.no;if(pl&&!pl.no&&!slot){G.fl=fileMax();const n0=G.bills.length;billSplit(b.id);slot={made:G.bills.some(x=>x.split==b.id),n:G.bills.length-n0,msg};G.fl=0}if(none&&slot)break;if(!(pl&&!pl.no))b.st="dead"}
   return {none,slot}})()`);
  assert.ok(r.none, "some pairs have no hearable part: " + JSON.stringify(r));
  assert.ok(r.slot && r.slot.made === false, "no slot, no split");
  assert.match(r.slot.msg, /no bill slots left/);
});

test("the carried bill is one the chair really hears: the combination is tested under the id it gets", () => {
  const g = game();
  const r = J(g, `(()=>{const T=${JSON.stringify(TX)};let split=0,heard=0,bad=[];
   for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const b=${FILE(["__A__"]).replace('["__A__"]', "[T[i],T[j]]")};const pl=splitPlan(b);if(!pl||pl.no)continue;G.fl=0;billSplit(b.id);const nb=G.bills.find(x=>x.split==b.id);if(!nb){bad.push([i,j,"none"]);continue}split++;
    const C=cmte(nb.ch,nb.cm),chair=who(C.chair);if(chair.P||chairOK(chair,nb,0))heard++;else bad.push([i,j])}
   return {split,heard,bad}})()`);
  assert.ok(r.split >= 3, "fixture: several pairs can be split " + JSON.stringify(r));
  assert.equal(r.heard, r.split, "every carried bill is one its chair would hear at filing: " + JSON.stringify(r));
});
