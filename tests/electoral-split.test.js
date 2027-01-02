"use strict";
// Maine and Nebraska split their electoral votes by congressional district; every other state is winner-take-all; the total stays 538.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function game(sd) {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:${sd},nm:"QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}`);
  return g;
}
test("with the 2024 leans, the district rule gives Maine 3 to 1 and Nebraska 4 to 1 for the Republican, as in 2024", () => {
  const g = game(3);
  const r = JSON.parse(g.run(`JSON.stringify({me:stEV("ME",G.S.ME.lean,"D",dl=>dl>0?"D":"R"),ne:stEV("NE",G.S.NE.lean,"R",dl=>dl>0?"D":"R")})`));
  assert.deepEqual(r.me, { D: 3, R: 1, I: 0 }, "Harris carried Maine statewide and ME-1, Trump ME-2");
  assert.deepEqual(r.ne, { D: 1, R: 4, I: 0 }, "Trump carried Nebraska statewide, NE-1 and NE-3; Harris NE-2");
});
test("a whole election counts 538 electoral votes, and a sweep of every state still gives the two split states their district splits", () => {
  const g = game(4);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const C=buildContest("pres",2028,{npc:1});primStage(C);
    stRes=function(C,id,dl){return {V:{D:dl>0?60:40,R:dl>0?40:60,I:0},sh:dl>0?60:40,w:dl>0?"D":"R",P:null}};
    const res=resolve(C);return {tot:res.ev.D+res.ev.R+res.ev.I,me:res.st.ME.ev,ne:res.st.NE.ev,oh:res.st.OH.ev||null,w:res.ev}})())`));
  assert.equal(r.tot, 538);
  assert.deepEqual(r.me, { D: 3, R: 1, I: 0 });
  assert.deepEqual(r.ne, { D: 1, R: 4, I: 0 });
  assert.equal(r.oh, null, "Ohio is winner-take-all");
});

test("projection splits districts before counting a majority and tossups",()=>{
  const {run}=require("./desktop-hourly-harness.js").newGame("OH","D",311);
  const r=JSON.parse(run(`JSON.stringify((()=>{
    const C=buildContest("pres",2028,{npc:1});primStage(C);C.ind=null;
    G.S.NE.lean=-21; // NE-2 at +4.05, the rest outside the tossup range
    const original=pollOf;
    try{
      pollOf=(race,{st,dl})=>{
        const sh=st==="ME"||st==="NE"?50+dl/2:st==="DC"?80:35;
        return {sh,V:{D:sh/100,R:1-sh/100,I:0}};
      };
      return presPoll(C);
    }finally{pollOf=original}
  })())`));
  assert.deepEqual(r.states.ME.split,{D:3,R:1,I:0});
  assert.deepEqual(r.states.NE.split,{D:1,R:4,I:0});
  assert.deepEqual(r.evByParty,{D:7,R:531,I:0});
  assert.equal(r.ev,7);
  assert.equal(r.majority,270);
  assert.equal(r.tossups,1,"only Nebraska's second district is inside five");
});

test("ranked ballot metadata cannot spoil three-way margins or gift electoral votes to another rival",()=>{
  const {run}=require("./desktop-hourly-harness.js").newGame("OH","D",311);
  const r=JSON.parse(run(`JSON.stringify((()=>{
    const C=buildContest("pres",2028,{npc:1});primStage(C);
    C.nom.D=G.me;C.ind={...G.leg[3],p:"I",nm:"Indigo Example"};
    const original=shareOf;
    try{
      shareOf=(race,{st})=>({sh:50,V:st==="ME"||st==="AK"?{D:.42,R:.41,I:.17,w:"R",ro:{w:"R"}}:
       st==="DC"?{D:.51,R:.29,I:.2}:{D:.29,R:.21,I:.5}});
      const gp=presPoll(C),html=precinctMatch({me:G.me,C,pres:true,primary:false,gp,riv:[C.nom.R,C.ind]});
      return {ev:gp.evByParty,mg:gp.states.ME.mg,html};
    }finally{shareOf=original}
  })())`));
  assert.deepEqual(r.ev,{D:3,R:7,I:528});
  assert.equal(r.mg,1);
  assert.match(r.html,/Indigo Example/);
  assert.match(r.html,/You trail by 525 electoral votes/);
  assert.match(r.html,/<strong>528<\/strong>/);
});
