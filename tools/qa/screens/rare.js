// Launch real screens with deterministic careers and staged rare-event fixtures.
// OUT=path node tools/qa/screens/rare.js [group ...] writes both review sizes.
// Never infer gameplay outcomes from these fixtures. Use grassroots.cjs for that.
const path=require('path'),fs=require('fs'),L=require('./lib'),OUT=process.env.OUT;
(async()=>{
const s=await L.boot(),p=s.p,ev=(fn,arg)=>p.evaluate(fn,arg),career=role=>L.career(p,role);
p.setDefaultTimeout(4000);
const go=name=>ev(name=>{if(G.en)enClose();G.mm=[];QREP=null;tab=name;render()},name);
const snap=async(id,sel)=>{
 const key=typeof id==="number"?"unseen-"+String(id).padStart(2,"0"):id;
 for(const width of [1440,1280]){
  await p.setViewportSize({width,height:width===1440?900:720});
  await L.settle(p,400);
  await p.waitForFunction(()=>![...document.querySelectorAll("[data-chx]:not([data-done])")].some(e=>e.offsetParent),null,{timeout:12000}).catch(()=>{});
  if(id===14){await p.locator(".chip[data-t],.dossier-metric").first().hover();await p.waitForTimeout(950)}
  // Resizing re-renders the chamber and resets native disclosure state.
  if(id===17)await p.locator("summary").filter({hasText:/^History \(\d+ events/}).first().evaluate(e=>{for(let n=e;n;n=n.parentElement)if(n.tagName==="DETAILS")n.open=true;(e.closest(".bc")||e).scrollIntoView({block:"start",behavior:"instant"})});
  if(sel&&id!==17)await p.locator(sel).first().evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"})).catch(e=>console.log("selector",key,sel));
  await p.waitForTimeout(150);
  const txt=await ev(()=>document.body.innerText);
  fs.writeFileSync(path.join(OUT,key+"-"+width+".txt"),txt);
  await p.screenshot({timeout:60000,path:path.join(OUT,key+"-"+width+".png")});
 }
 console.log(key, s.errs.splice(0));
};
const run=async(k,f)=>{if(!(process.argv.length===2||process.argv.includes(k)))return;try{await f()}catch(e){process.exitCode=1;console.log("FAIL",k,e.message.slice(0,280))}};
try{
await run("press",async()=>{
 await career("legislator");await L.adv(p,4);await go("News");
 console.log(await p.locator(".mp-filter").innerText(),await p.locator("main.view input").evaluateAll(es=>es.map(e=>[e.id,e.placeholder])));
 for(const name of ["Ohio","National","All stories"]){
  await p.locator(".mp-filter button").filter({hasText:name}).first().click();
  await snap("press-section-"+name.toLowerCase().replace(" ","-"),name==="All stories"?null:".mp-filter");
 }

});
await run("plant",async()=>{
 await ev(()=>{MN.on=0;startFresh();newGame({st:"TX",pt:"D",sd:2,ix:-40,se:"safe",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;for(let i=0;i<3;i++){if(G.en)enClose();G.inbox=[];tick(1)}});
 await go("Energy");await snap(29,".ch76-next");
});
await run("lost",async()=>{
 await ev(()=>{MN.on=0;startFresh();newGame({st:"PA",pt:"D",sd:3,ix:-60,se:"up",nm:"Dana Whitfield",age:44,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.mm=[];render()});
 await L.toNight(p,9);await ev(()=>{if(G.en)enSkip()});await go("News");
 const lead=p.locator(".mp-filter button").filter({hasText:"Front page"}).first();
 if(await lead.isVisible())await lead.click();
 await snap(30,'text=/Whitfield loses the state legislative race/i');
});
await run("exec",async()=>{
 await career("governor");await ev(()=>{G.inbox=[];tab="Executive";exDisaster(G.home,"Flood",3.6);render()});await snap(27,'[data-case="kit"]');
});
await run("roll",async()=>{
 await ev(()=>{MN.on=0;startFresh();newGame({st:"OH",pt:"D",sd:9,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;for(let n=0;n<6;n++){if(G.en)enClose();G.inbox=[];tick(1)}G.mm=[];tab="Office";render()});
 await ev(()=>{SB.keptShow="";render()});await snap(19);
 await p.locator(".dk-q").filter({hasText:"Property Tax"}).first().click();
 await p.locator(".dk-staged button[onclick^='inboxAct']").first().press("Enter");
 await snap(13);
});
await run("filing",async()=>{
 await career("citizen");await ev(()=>{tab="Elections";render();cdAsk("ush")});await snap(1,".cd-step");
 await ev(()=>{CD.ask=null;cdSel("ush");balDrive("ush");render()});await snap(2,'text="33 of 50 signatures collected."');
 await ev(()=>{G.n.q=5;G.sx.st=[];STY.spe.mk();tab="Stories";render()});await snap(3);
});
await run("moments",async()=>{
 await career("legislator");
 for(const [id,k,h,title,lines] of [
 [4,"primwin","Primary election","You won the nomination",[["Your vote","58%"],["Next","The general election is in November."]]],
 [6,"office","Sworn in","State Representative",[["Your seat","Ohio State House"],["Next","Meet your committee chair."]]],
 [7,"pass","Passed the House","Clean Rivers Act",[["Final vote","62 to 37"],["Next","The bill goes to the State Senate."]]],
 [8,"veto","Veto","Housing Access Act",[["Final vote","62 to 37"],["Next","The House can vote to override."]]],
 [9,"removed","Removed from office","Your term has ended",[["Senate","29 to convict, 4 to acquit"],["Next","The lieutenant governor takes office."]]],
 [10,"primlose","Lost the primary","A challenger won the nomination",[["Your vote","43%"],["Next","Serve out the rest of your term."]]],
 [12,"project","Project complete","The library opens",[["What it took","Three quarters of work"],["Who remembers","Families in your district"]]]
 ]){if(id===9)await career("governor");if(id===10)await career("legislator");await ev(([k,h,title,lines])=>{G.mm=[];moment(k+"42",h,title,lines);render()},[k,h,title,lines]);await snap(id)}
 await career("president");await ev(()=>{G.inbox=[];G.n.q=20;G.yrs=7;G.me.tm=2;ltLimitCard();tab="Office";render()});await p.locator(".dk-q").filter({hasText:/last term|term limit/i}).first().click().catch(()=>{});await snap(11);
});
await run("files",async()=>{
 await career("legislator");await ev(()=>openPro(G.ct.sc.S[0]));await snap(15);
 await ev(()=>{PRO=null;openPro(ags("S").map(a=>headOf(a)).find(Boolean).id)});await snap(16);
});
await run("kept",async()=>{
 await ev(()=>{G=null;SB.keptShow="";SB.metas={A:null,1:null,2:null,3:null};MN.on=1;MN.v="load";MN.del="R1";SB.metas.R1={nm:"Dana Whitfield",off:"State Representative",home:"OH",when:"Q3 2028"};render()});await snap(31,".slot-ask");
 await career("legislator");await ev(()=>{MN.on=1;MN.v="load";MN.del="";MN.importError="Storage is full. Your last save is still safe. Export a copy before closing the game.";render()});await snap(32);
});
await run("other",async()=>{
 await career("legislator");await L.adv(p,4);await go("News");
 await p.locator(".mp-filter button").filter({hasText:"All stories"}).first().click();
 await p.locator(".mp input").first().fill("zzzzzzq");await p.locator(".mp input").first().press("Enter");await p.waitForTimeout(600);
 await snap("press-search-empty",".mp input");

 await go("Elections");await ev(()=>cdAsk("none"));await snap("elections-withdraw",".cd-step");

});
await run("redo",async()=>{
 await career("president");await ev(()=>{G.inbox=[];tab="Executive";G.ex.imp={l:"F",st:"trial",q:G.n.q,tq:G.n.q+1,sev:3,d:0};
 post("exec",{key:"imp"+G.n.q,sub:"imp",l:"F",t:"The Senate tries your case next quarter",body:"The House adopted articles of impeachment. A conviction needs two thirds of the Senate.",why:"A public defense costs a schedule slot.",opts:[{id:"defend",l:"Mount a public defense (1 slot)"},{id:"quiet",l:"Say nothing"}],dl:1,pri:9});render()});
 await p.locator('[role="tab"]').filter({hasText:/trial|Senate tries/i}).first().click().catch(()=>{});
 await snap(28,'[data-case="trial"]');
 await career("governor");await ev(()=>{G.inbox=[];G.ex.bd={};G.ex.bud={};bOpen();tab="Executive";render()});await snap(26);
 await career("president");await go("Executive");await p.locator('.potus-rail [data-route="cabinet"]').first().click();
 await snap(25,'button:text-is("Nominate")');
 await career("legislator");await ev(()=>{G.inbox=[];G.cn={L:[]};const m=members("SH").find(m=>!m.P&&cnMatter(m));cnTell(m,cnMatter(m));tab="Office";render()});await snap(18);
});
await run("cases",async()=>{
 await career("governor");await ev(()=>{G.inbox=[];ctOpen({src:"law",lv:"S",t:"Clean Water Act",P:[{t:"sp",k:"inf",d:1}],refs:[],own:1,sp:0,par:"D"});tab="Courts";render()});await snap(23);
 await career("president");await ev(()=>{G.inbox=[];const v={lv:"F",i:0,q:G.n.q,f:0};G.ct.sc.F[0]=null;G.ct.vac=[v];ctNom("F",v);tab="Courts";render()});await snap(24,'button:has-text("Nominate")');
});
await run("bills",async()=>{
 await career("legislator");await L.adv(p,3);await go("Legislature");
 await ev(()=>{CHV="SH";const b=G.bills.find(x=>x.ch==="SH");HM="b"+b.id;G.foc=b.id;render()});

 await ev(()=>{G.inbox=[];const b=G.bills.find(x=>x.ch==="SH"&&x.cm);b.sp=G.me;b.hd=G.n.q+1;post("hear",{key:"h"+b.id,bill:b.id,t:"Hearing on your "+b.t,body:"The committee will hold its hearing next quarter. You can choose the witnesses.",why:"Testimony moves members. A witness backed by the state's own projections can win votes.",dl:1,opts:[{id:"go",l:"Choose witnesses"},{id:"staff",l:"Let staff choose"}],pri:2});tab="Office";render()});
 await snap(20);
 await ev(()=>{const b=G.bills.find(x=>x.ch==="SH"&&x.cm),C=cmte(b.ch,b.cm);G.inbox=[];holdHearing(b,b.ver.SH||b.p,C, members("SH").filter(m=>m.cm===b.cm||m.id===C.chair),who(C.chair),false);render()});
 await snap(21);
});
await run("early",async()=>{
 await career("legislator");await ev(()=>{tab="Elections";ensureCamp();render()});await snap("elections-primary");

});
await run("nights",async()=>{
 for(const role of ["legislator","president"]){
 await career(role);await ev(()=>{ST.rm=1;ST.fx=0});await L.toNight(p,9);
 const prefix=role==="president"?"night-president-":"night-";
 await ev(()=>{stopElectionPlayback();G.en.t=0;render()});await snap(prefix+"opening");
 await ev(()=>{G.en.t=Math.ceil(G.en.fr.length/2);render()});await snap(prefix+"midway");

 }
});

await run("history",async()=>{
 await career("legislator");
 for(let i=0;i<15;i++){
  await L.adv(p,1);
  if(await ev(()=>[...G.bills,...G.done].some(b=>b.rcl?.ch==="SH"))){
   await ev(()=>{if(G.en)enClose();G.mm=[];tab="Legislature";CHV="SH";render()});
   await snap(22,".lgx-division");break;
  }
 }
 await go("Office");await snap(14);await p.mouse.move(0,0);
});
await run("win",async()=>{
 for(let seed=8;seed<=8;seed++){
 await ev(seed=>{MN.on=0;startFresh();newGame({st:"OH",pt:"D",sd:seed,ix:-24,se:"safe",nm:"Dana Whitfield",age:52,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.mm=[];setExec("pres",G.me,"defeated");G.me.tm=1;G.off=2;syncSeat();exStale();officeStaffing();ST.rm=1;ST.fx=0;render()},seed);
 await L.toNight(p,9);
 const w=await ev(()=>{enSkip();return [G.en.w,G.me.nm,G.en.myShare,G.en.w===G.me.nm]});console.log(w);
 if(w[3]){await snap(5);break}
 }
});

await run("billfile",async()=>{
 await career("legislator");await L.adv(p,3);await go("Legislature");
 await ev(()=>{ST.lg=0;CHV="SH";render()});
 const h=p.locator("summary").filter({hasText:/^History \(\d+ events/}).first();await h.evaluate(e=>{while(e){if(e.tagName==="DETAILS")e.open=true;e=e.parentElement}});
 await snap(17,'details[open]:has(>summary:text-matches("^History"))');
});
await run("warning",async()=>{
 await career("legislator");for(let i=0;i<10;i++){
 if(await ev(()=>{if(G.en)enClose();tab="Office";G.mm=[];QREP=null;render();if(advBrief(4)){nq(4);return !!ADV}})){await snap("pop-advance-warning");return}
 await L.adv(p,1)
 }
});

await run("notice",async()=>{
 await career("legislator");await L.adv(p,3);await p.waitForTimeout(1500);await ev(()=>{SB.keptShow="";G.mm=[];QREP=null;tab="Office";msg="You met with Silas Jablonski. They will remember it.";render()});await snap("pop-notice");
});

await run("bench",async()=>{
 // BENCH_ROLE allows one career per launcher, avoiding cross-career save notices.
 const roles=["citizen","president","legislator","governor"];
 const only=process.env.BENCH_ROLE;
 if(only&&!roles.includes(only))throw Error("Unknown court role "+only);
 for(const role of only?[only]:roles){
  await career(role);await L.adv(p,3);await p.waitForFunction(()=>SB.ready&&!SB.busy,null,{timeout:30000});await ev(()=>{SB.keptShow=""});await go("Courts");await snap("courts-"+role);if(role==="legislator"){await ev(()=>{CTV="F";render()});await snap("courts-federal")}
 }
});}finally{await s.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
