"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const ctx=vm.createContext({document:{documentElement:{dataset:{ch106:"1"}}},esc:String});
vm.runInContext(fs.readFileSync(__dirname+"/../desktop-preview/src/polling.js","utf8"),ctx);
const sample=(you,opp,other,und=5)=>({you,opp,und,f:[["Me","D",you,1],["Main","R",opp],["Other","I",other]]});
test("A balanced total alone cannot qualify impossible ballot values",()=>{
 for(const x of [sample(70,30,-5),sample(50,40,15,-5),{...sample(30,20,45),you:91}, {...sample(30,20,45),opp:33}]){
  assert.equal(ctx.pw106Chartable(x,"you"),false);
  assert.equal(ctx.pw106Chartable(x,"opp"),false);
 }
 const bad={you:60,opp:45,und:-5,f:[["Me","D",60,1],["Other","R",45]]};
 assert.equal(ctx.pwRating([bad]),null);
});
test("Latest poll compares the player with the strongest rival without sorting history",()=>{
 const row=sample(30,20,45),before=JSON.stringify(row);
 assert.match(ctx.pwStanding(row),/15 points behind/);
 assert.match(ctx.pwStanding(sample(42,41,12)),/1 point ahead/);
 assert.match(ctx.pwStanding(sample(40,15,40)),/Tied for first/);
 assert.match(ctx.pwStanding(sample(15,40,40)),/25 points behind/);
 assert.equal(JSON.stringify(row),before);
 assert.equal(ctx.pwStanding(null),"");
 assert.equal(ctx.pwStanding(sample(30,20,99)),"");
 row.f[2][3]=1;
 assert.equal(ctx.pwStanding(row),"");
 assert.equal(ctx.pw106Chartable(row,"you"),false);
});
