"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../desktop-preview/src");
function runtime(){
 const ctx=vm.createContext({document:{documentElement:{dataset:{ch106:"1"}}},esc:x=>String(x),CATS:{edu:"education",hlt:"health",inf:"infrastructure"},G:{con:[{iss:"edu"},{iss:"edu"},{iss:"inf"},{iss:"other"}],me:{acc:[{iss:["edu","edu","inf"]},{iss:["hlt"]},{iss:"edu"},{}]},plat:["hlt"],sal:{edu:2,hlt:1}}});
 for(const f of ["polling.js","pollwatch.js"])vm.runInContext(fs.readFileSync(path.join(root,f),"utf8"),ctx,{filename:f});
 return s=>vm.runInContext(s,ctx);
}
test("three-way fields cannot be rated safe by discarding the strongest rival",()=>{
 const r=runtime();assert.equal(r('pwRating([{f:[["You","D",30,1],["Main","R",20],["Leader","I",45]],you:30,opp:20,und:5}])'),null);
 assert.equal(r('pwMultiField([{f:[["You"],["Main"],["Leader"]]}])'),true)
});
test("valid two-way polls retain their two-party rating and multi- or single-candidate history is rejected",()=>{
 const r=runtime();assert.equal(r('pwRating([{f:[["You","D",55,1],["Other","R",35]],you:55,opp:35,und:10}]).w'),"Safe");
 assert.equal(r('pwRating([{f:[["You","D",90,1]],you:90,opp:0,und:10}])'),null);
 assert.equal(r('pwRating([{f:[["You","D",60,1],["Other","R",35,1]],you:60,opp:35,und:5}])'),null);
 assert.equal(r('pwRating([{f:[["You","D",55,1],["Other","R",35]],you:55,opp:35,und:10},{f:[["You","D",30,1],["Main","R",20],["Leader","I",45]],you:30,opp:20,und:5}])'),null);
});
test("legacy compatibility remains read-only and invalid sample data cannot enter accounted trends",()=>{
 const r=runtime();assert.equal(r('pwRating([{you:60,opp:20,und:20}])'),null);assert.equal(r('document.documentElement.dataset.ch106="0";pwRating([{you:60,opp:20,und:20}]).w'),"Likely");
 assert.equal(r('pw106Chartable({f:[["You","D",99,1],["Other","R",20]],you:99,opp:20,und:5},"you")'),false);
 assert.equal(r('pw106Chartable({f:[["You","D",29,1],["Other","R",20],["Leader","I",45]],you:29,opp:20,und:6},"you")'),true)
});
test("opinion chart labels total 100 and original proportion widths stay intact",()=>{
 const r=runtime();const h=r('pwStack([[33.4,"red","A"],[33.3,"blue","B"],[33.3,"gray","C"]])');assert.match(h,/A 34%, B 33%, C 33%/);assert.match(h,/width:33.4%/);
 assert.match(r('pwStack([[33.6,"red","A"],[33.6,"blue","B"],[32.8,"gray","C"]])'),/A 34%, B 33%, C 33%/);
});
test("issue counts match original scans including duplicate law tags and legacy strings",()=>{
 const r=runtime();assert.equal(r('const prev=JSON.stringify(G);const old=Object.keys(CATS).map(k=>{const mail=(G.con||[]).filter(c=>c.iss==k).length,sal=(G.sal||{})[k]||0,laws=(G.me.acc||[]).filter(x=>x.iss&&x.iss.includes(k)).length;return{k,v:mail+sal*2+(G.plat||[]).includes(k)*.5,mail,laws,plat:(G.plat||[]).includes(k)}}).sort((x,y)=>y.v-x.v);const norm=a=>JSON.stringify(a.map(x=>[x.k,x.v,x.mail,x.laws,x.plat]));norm(pwIssueRows())===norm(old)&&JSON.stringify(G)===prev'),true);
});
