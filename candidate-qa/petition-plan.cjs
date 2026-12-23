"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.argv[2]||"desktop-preview";
const modules=["util","data","helpers","calendar","congress","office","story","stories","candidacy","grassroots","campaign","contest"];
const src=modules.map(m=>fs.readFileSync(path.join(root,"src",m+".js"),"utf8")).join("\n");
const test=new Function("assert",src+"\n("+function(){
 function fixture(home,org,slots,cash,q=4){
  R=42;G={home,cal:1,off:-1,n:{q},cap:slots,cash,run:"none",leg:[{id:2,nm:"Incumbent",p:"R",dl:0}],me:{id:0,cit:1,p:"D",nid:15,fav:0,oo:{org,gnd:0,end:0,roles:[]},gr:{sig:0,acc:[],ev:{}}}};
 }
 // Exhaustively follow affordable button clicks using the actual action handler.
 function oracle(){
  let best=null;
  const visit=(slots,cash)=>{
   if(petHave("seat")>=grSigNeed()){
    if(!best||cash<best.cash||cash===best.cash&&slots<best.slots)best={slots,cash};
    return
   }
   if(best&&cash>best.cash)return;
   const before=JSON.stringify(G);
   for(const m of grFieldMoves().filter(m=>!m.lock)){
    grPetition(m.id);
    assert(JSON.stringify(G)!==before,"unavailable action offered");
    visit(slots+m.slots,cash+m.cash);
    G=JSON.parse(before)
   }
  };
  visit(0,0);return best;
 }
 let cases=0;
 for(const home of ["OH","TX"]){
  fixture(home,5,4,10,5);
  const closed=grPetitionH();
  assert(!closed.includes("data-drive")||closed.split("<button").slice(1).every(b=>b.split(">")[0].includes("disabled")),"closed petition buttons enabled");
  for(const org of [0,3.6,8,22,40])for(const slots of [0,1,2,3])for(const cash of [0,1,6,12])for(const target of [20,57,101,160]){
   fixture(home,org,slots,cash);
   const gap=Math.min(grSigNeed(),target);
   G.me.gr.sig=grSigNeed()-gap;
   const before=JSON.stringify(G),rng=R,plan=grFieldRoute(gap);
   assert.equal(JSON.stringify(G),before);assert.equal(R,rng);
   const best=oracle();
   assert.deepEqual(plan?{slots:plan.ids.length,cash:plan.cash}:null,best,JSON.stringify({home,org,slots,cash,gap,plan,best}));
   if(plan){
    for(const id of plan.ids)grPetition(id);
    for(let i=0;i<plan.firms;i++)grPetition("firm");
    assert(petHave("seat")>=grSigNeed()&&G.cap===slots-plan.ids.length&&G.cash===cash-plan.cash);
   }
   cases++;
  }
 }
 console.log("PASS",cases,"petition budgets, actual button replay and closed windows")
}.toString()+")();\nfunction render(){} function sn(id){return id} function fame(){return 10}");
test(assert);
