// In a race for a legislature the candidate meets voters in person, which counts most in small districts (docs/research/small-races.md). The cards say what a move adds up to over a campaign.
const test=require("node:test"),assert=require("node:assert/strict");const {runtime,ROOT}=require("./lib/desktop-runtime.js");
const go=(st,q=4)=>{const g=runtime(ROOT);g(`render=()=>{};startFresh();newGame({st:"${st}",pt:"D",sd:311,nm:"A B",age:42,start:"office",se:"comp"});for(let i=0;i<${q};i++){G.inbox=[];tick(1)}G.inbox=[]`);assert.equal(g("G.camp&&G.camp.k"),"seat");return g};
const share="(()=>{const x=shareOf(G.camp,{poll:1}).sh;return G.me.p==='D'?x:100-x})()";
const term=(g,name)=>g(`(shareOf(G.camp,{poll:1}).P.find(([label])=>label===${JSON.stringify(name)})||[null,0])[1]`);
test("knocking on doors moves the race by 10 points for each voter met, over the voters in the district",()=>{
 const g=go("OH"),V=g("doorVoters(G.camp)");assert.ok(V>50000&&V<58000,"Ohio: 11.8 million people, 99 districts, 45% voting: "+V);
 const a=g(share),loyalty=term(g,"Party loyalty and crossover"),b0=g("cs(G.camp,G.me).gnd");g("volunteerDrive()");const met=g("cs(G.camp,G.me).met");assert.equal(met,600);
 const field=(g("cs(G.camp,G.me).gnd")-b0)/100;
 assert.ok(Math.abs(field-.06)<1e-9);
 const reach=3.6*(1-Math.exp(-.46*6/14))+1.3*field;
 assert.ok(Math.abs(term(g,"Voters you met")-10*600/V)<1e-6);
 const crossover=term(g,"Party loyalty and crossover")-loyalty;
 assert.ok(Math.abs(g(share)-a-crossover-1.8*field-reach-10*600/V)<1e-6);
 const said=g("msg");assert.match(said,/about 600 voters at their doors, out of about 5\d,\d00/)});
test("the smaller the district, the more it is worth, up to a quarter of the voters",()=>{
 // Isolate the direct effect by removing only the voters met, leaving field and reach unchanged.
 const gain=st=>{const g=go(st);g("volunteerDrive()");const after=g(share),direct=term(g,"Voters you met");g("cs(G.camp,G.me).met=0");assert.ok(after>g(share));return direct};const oh=gain("OH"),nh=gain("NH");assert.ok(Math.abs(nh-2.5)<1e-6);assert.ok(oh>0&&nh>oh*5,`NH ${nh}, OH ${oh}`);
 const g=go("NH");for(let i=0;i<9;i++)g("cs(G.camp,G.me).met=1e6");assert.equal(g("doorShare(G.camp,cs(G.camp,G.me))"),.25)});
test("half of it fades each quarter, in the race and in the forecast",()=>{const g=go("OH");g("volunteerDrive();G.inbox=[];tick(1)");assert.equal(g("cs(G.camp,G.me).met"),300)});
test("a race for Congress has no door-knocking by the candidate",()=>{const g=go("OH",1);g("G.camp={...G.camp,k:'ush'}");assert.equal(g("doorRace(G.camp)"),false);g("G.camp.cs[0].met=600");assert.equal(g("doorShare(G.camp,G.camp.cs[0])"),0)});
test("what a card says a kept-up move adds is what doing it every quarter really adds",()=>{
 const plan=go("OH"),f="(id=>X=>driveOn(X,X.cs[id]))(G.me.id)",said=plan(`campKeep(G.camp,${f})`);
 const L=plan("quartersToElection(G.camp)");assert.ok(L>=2);
 // the same stocks run forward by the game's own fading, with a weekend in every quarter
 const real=plan(`(()=>{const X={...G.camp,cs:structuredClone(G.camp.cs)},s=X.cs[G.me.id],Y={...G.camp,cs:structuredClone(G.camp.cs)},sh=Z=>{const v=shareOf(Z,{poll:1}).sh;return G.me.p==='D'?v:100-v};for(let i=0;i<=${L};i++){driveOn(X,s);if(i<${L})for(const Z of[X,Y]){decayStock(Z);for(const id in Z.cs){const c=Z.cs[id];c.ad*=.5;c.gnd*=gndKeep(G.camp);c.fav*=.85;if(c.met)c.met*=.5}}}return sh(X)-sh(Y)})()`);
 assert.ok(said>.3,String(said));assert.ok(Math.abs(said-real)<.02,`card ${said}, race ${real}`)});
test("plans come first; the single moves wait in a fold that says what is left, and stay open once used",()=>{const g=go("OH");
 const h=()=>g("rkA(rkData())");let x=h();assert.ok(x.indexOf('data-plan="org"')<x.indexOf("rk-fold"));assert.equal(x.split('data-plan="org"').length,2,"the plans are drawn once");assert.match(x,/<details class="rk-fold"\s*>/);assert.match(x,/4 of 4 schedule slots/);
 g("volunteerDrive()");assert.match(h(),/<details class="rk-fold" open/);
 const page=g("rkRoot(1)");assert.equal(page.split('data-plan="org"').length,2,"nor again in the campaign file below")});
test("an ad size already used this quarter says so instead of an empty figure",()=>{const g=go("OH");g("G.cash=500;adBuy('rec',3)");assert.equal(g("cs(G.camp,G.me).sf===G.n.q"),true);const h=g("campaignAdButton(G.camp,'rec',3,mainOpp(G.camp),'nat','')");assert.doesNotMatch(h,/· points/);assert.equal(g("adTail(null)")," · used this quarter")});
test("drawing changes nothing",()=>{const g=go("OH"),b=g("saveText()");g("rkRoot(1)");assert.equal(g("saveText()"),b)});
test("a plan's gain is also given in votes, from the voters in the district, and only where a few hundred people decide",()=>{const g=go("OH"),V=g("doorVoters(G.camp)");
 g("G.camp.ph='gen'");for(const p of[.1,.6,1.2,4]){const n=+g(`inVotes(G.camp,${p})`).replace(/,/g,"");assert.ok(Math.abs(n-V*p/100)<=Math.max(1,V*p/100*.05),`${p} points: ${n} of ${V}`)}
 assert.equal(g("inVotes(G.camp,.01)"),"","too small to measure is not called a vote");assert.equal(g("inVotes({...G.camp,k:'pres'},1)"),"");
 const h=g("rkA(rkData())");assert.match(h,/points<\/i><\/dd><dd class="cp-l">about [\d,]+ votes? (by|if)/);assert.doesNotMatch(h,/about  votes|about 1 votes/)});
