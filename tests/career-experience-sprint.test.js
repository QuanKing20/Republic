const test=require("node:test"),assert=require("node:assert/strict"),{load}=require("./harness");
function begin(start="citizen"){const g=load();g.run('newGame({st:"OH",pt:"D",sd:8,nm:"Career Test",ix:-40,start:'+JSON.stringify(start)+',pri:["edu","hlt"],se:"comp"})');g.run("render=function(){}");return g}
test("promise news is bounded, does not mark strangers as personally betrayed, and direct betrayal remains consequential",()=>{const g=begin("office");g.run('globalThis.target=members("SH").find(x=>!x.P);globalThis.deal=mkDeal({by:"me",mid:target.id,t:"support local schools"});globalThis.audience=promiseAudience(deal,target)');assert.ok(g.run("audience.length<=12"));assert.ok(g.run('audience.every(({x})=>!x.P&&x!==target)'));assert.ok(g.run('audience.every(({x})=>x.st===G.home||chOf(x)==="SH"||chOf(x)==="SS")'));const before=g.run("target.bt||0");g.run("closeDeal(deal,false)");assert.equal(g.run("target.bt"),before+1);assert.ok(g.run('target.mem.some(e=>e.k==="betray"&&e.w===-14)'));assert.ok(g.run('audience.every(({x})=>x.mem.some(e=>e.k==="slight"&&e.t.includes("heard that")))'));assert.ok(g.run('audience.every(({x})=>!x.mem.some(e=>e.k==="betray"&&e.t.includes("heard that")))'));});
test("citizen briefing uses real eligibility and does not change saved state",()=>{
 const g=begin();
 assert.ok(g.run("filingOpen()"));
 assert.equal(Boolean(g.run('legal("seat").ok')),false);
 const before=g.run("saveText()"), briefing=g.run("citizenBriefH()");
 assert.match(briefing,/Your path to the ballot/);
 assert.match(briefing,/Collect ballot signatures/);
 assert.match(briefing,/Build local relationships/);
 assert.doesNotMatch(briefing,/Review your candidacy/);
 assert.equal(g.run("saveText()"),before);
 g.run('G.me.gr.sig=balRoute("seat").b.sig');
 assert.ok(g.run('legal("seat").ok'));
 const qualified=g.run("saveText()"), review=g.run("citizenBriefH()");
 assert.match(review,/Review your candidacy/);
 assert.doesNotMatch(review,/Collect ballot signatures/);
 assert.equal(g.run("saveText()"),qualified);
});
test("active campaign briefing provides existing campaign actions",()=>{const g=begin();g.run('G.me.gr.sig=10000;G.cash=100;setRun("seat")');assert.ok(g.run("inRace(G.camp)"));const h=g.run("campaignBriefH(G.camp,whyPrimary(G.camp,G.me.p))");assert.match(h,/Campaign strategy/);assert.match(h,/Win the nomination/);assert.ok(h.includes('onclick="outreach()"')||h.includes('onclick="jumpCamp()"')||h.includes('onclick="fieldBuy(0)"'));});
test("press edition collapses identical reports without deleting history",()=>{const g=begin();g.run('G.news=[{q:"Q1",h:"A local report",b:"Original report"},{q:"Q2",h:"A local report",b:"Original report"},{q:"Q3",h:"A local report",b:"New outcome"}]');assert.equal(g.run('pressOf("led").rest.length'),1);assert.equal(g.run("G.news.length"),3);assert.doesNotMatch(g.run('opinion("led")'),/approval is high|approval has soured/);});
test("independent candidate has real three-way estimates and no party primary briefing",()=>{const g=load();g.run('newGame({st:"OH",pt:"D",aff:"I",sd:8,nm:"Ind",ix:-40,start:"citizen",pri:["edu"],se:"comp"});render=function(){};G.me.gr.sig=10000;G.cash=100;setRun("seat")');assert.ok(g.run("G.camp.ind===G.me"));const share=g.run("f1(100*pollOf(G.camp).V.I)");const h=g.run("vE()");assert.ok(h.includes(share+"%"));assert.match(h,/Three-way decided-voter model estimate/);assert.doesNotMatch(h,/Win the nomination/);assert.match(h,/Your opponents/);});
test("historical comparison uses exact year-ago quarter and separates causality",()=>{const g=begin();const h=g.run('nationalYearH([[0,1,2,3,4,5],[4,1,3,2,5,4]])');assert.match(h,/One year of change/);assert.match(h,/not proof/);assert.match(g.run('nationalYearH([[0,1,2,3,4,5],[3,1,3,2,5,4]])'),/full year/);});
test("legislative desk belongs only to a sitting member and exposes existing drafting control",()=>{const c=begin();assert.equal(c.run('legislativeDeskH("SH",[])'),"");const g=begin("office");assert.match(g.run('legislativeDeskH("SH",[])'),/Draft a bill/);assert.match(g.run('legislativeDeskH("SH",[])'),/schedule slots/);});
test("outlets discuss actual headlines from different editorial perspectives",()=>{const g=begin();const a=g.run('opinion("her",{h:"State law: Schools Act",b:""})'),b=g.run('opinion("dis",{h:"State law: Schools Act",b:""})');assert.match(a,/Schools Act/);assert.match(b,/Schools Act/);assert.ok(a!==b);assert.ok(a!==g.run('opinion("her",{h:"Ethics investigation",b:""})'));});
