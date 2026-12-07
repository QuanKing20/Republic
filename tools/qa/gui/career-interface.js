"use strict";
const {chromium}=require("playwright"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{pathToFileURL}=require("node:url");
const root=path.resolve(__dirname,"../../.."),out=path.join(root,"qa-report","career-interface"),url=pathToFileURL(path.join(root,"index.html")).href;
const PRI=["speak","pet","coal","press","walk","vol","cap","pledge","story","plan","disc","expl","g1","g2","ed","door","meet","fund","party","adv","paper","proj","inc","end","hit","pos"];
const report={schema:1,scope:"fresh fictional seed 8 initialized by fixture; all subsequent gameplay through real UI controls; scripted policy, not human or autonomous model",actions:[],quarters:[],screens:[],errors:[],milestones:{},status:"running"};
fs.mkdirSync(out,{recursive:true});const save=()=>fs.writeFileSync(path.join(out,"report.json"),JSON.stringify(report,null,2));
(async()=>{const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});const context=await browser.newContext({viewport:{width:1440,height:900}});await context.tracing.start({screenshots:true,snapshots:true,sources:false});const page=await context.newPage();page.setDefaultTimeout(5000);page.on("pageerror",e=>report.errors.push(e.message));
const read=()=>page.evaluate(()=>({q:G.n.q,office:G.off,officeName:OFFN(),slots:G.cap,cash:G.cash,run:G.run,campaign:!!(G.camp&&!G.camp.dead&&inRace(G.camp)),file:filingOpen(),available:!!avail("seat",NEXTY()).ok,legal:!!legal("seat").ok,pet:petHave("seat"),needed:balRoute("seat").b.sig,phase:G.camp?.ph||null,storyActions:G.sx.st.reduce((n,s)=>n+s.act.length,0),bills:[...G.bills,...G.done,...G.arch].filter(b=>b.sp.id===0&&!b.req).map(b=>({id:b.id,title:b.t,status:b.st,ch:b.ch})),deals:G.dl.length}));
async function click(loc,label,optional=false){const el=loc.first();if(!(await el.count())||!(await el.isVisible())||!(await el.isEnabled())){if(optional)return false;throw Error("Unavailable control: "+label)}await el.click();report.actions.push(label);return true}
const handler=(h,label=h,optional=true,scope=page)=>click(scope.locator('button[onclick="'+h+'"]'),label,optional);
async function overlays(){for(let i=0;i<12;i++){const night=page.locator(".night"),moment=page.locator(".mm");if(await night.count()){await click(night.getByRole("button",{name:"Skip to results"}),"election result",true);await click(night.getByRole("button",{name:"Continue",exact:true}),"continue election");continue}if(await moment.count()){await click(moment.locator("button"),"career milestone");continue}return}throw Error("Overlay did not clear")}
async function nav(name){await overlays();await click(page.locator(".rail nav").getByRole("button",{name,exact:true}),"navigate "+name)}
async function shot(name){await page.screenshot({path:path.join(out,name+".png")});report.screens.push(name+".png")}
async function stories(){await nav("Stories");const active=(await read()).campaign;for(let i=0;i<(active?2:4);i++){if(active&&(await read()).slots<=2)break;const opts=await page.locator('.case .dec button[onclick^="sxDo("]:not([disabled])').evaluateAll(es=>es.map(e=>({handler:e.getAttribute("onclick"),name:e.textContent})));let chosen=null;for(const k of PRI){chosen=opts.find(o=>o.handler.endsWith(",'"+k+"')"));if(chosen)break}if(!chosen)break;await handler(chosen.handler,"story: "+chosen.name,false);await overlays()}}
async function advance(){const before=await read();await handler("nq(1)","advance quarter",false);await overlays();const after=await read();assert.ok(after.q>before.q,"quarter did not advance");report.quarters.push(after);save()}
try{await page.goto(url);await page.evaluate(()=>{newGame({st:"OH",pt:"D",sd:8,nm:"Jordan Ellis",ix:-40,start:"citizen",pri:["edu","hlt"],se:"comp"});render()});await overlays();await shot("01-citizen");
for(let i=0;i<40&&(await read()).office<0;i++){
 await stories();await nav("Elections");let st=await read();
 if(!st.campaign&&st.available&&st.file){await handler("cdSel('seat')");for(let j=0;j<3;j++){st=await read();if(st.legal||st.slots<1)break;if(!await handler("balDrive('seat')","collect signatures"))break}
 st=await read();if(st.legal){if(await handler("cdAsk('seat')","review candidacy"))await handler("cdFile('seat')","file candidacy",false);await overlays()}}
 if((await read()).campaign){if(!report.milestones.filed){report.milestones.filed=await read();await shot("02-candidate")}
 for(const h of ["fund()","adBuy('rec',0)","fieldBuy(0)","outreach()","prepDebate()"]) {const before=await read();if((h==="fund()"||h==="outreach()"||h==="prepDebate()")&&before.slots<1)continue;await handler(h,"campaign "+h)}await overlays()}
 await advance();
}
if((await read()).office>=0){
 report.milestones.office=await read();await nav("Office");await shot("03-office");
 await nav("Drafting");await page.locator("#ttl").fill("Community Education Act");await page.locator("#tx").fill("Spend $100 million on education.");await click(page.getByRole("button",{name:"Analyze bill",exact:true}),"analyze custom legislation");await click(page.getByRole("button",{name:"Review for introduction",exact:true}),"review custom legislation");await click(page.getByRole("button",{name:"File this bill",exact:true}),"file custom legislation");await overlays();
 const bill=(await read()).bills.find(b=>b.title==="Community Education Act");assert.ok(bill,"Filed title missing from actual simulation");report.milestones.bill=bill;await shot("04-drafted-bill");
 for(let i=0;i<12;i++){const st=await read(),b=st.bills.find(x=>x.id===bill.id);if(!b||["law","dead"].includes(b.status)){report.milestones.billOutcome=b||null;break}
 await nav("Chamber");const card=page.locator(".bc").filter({hasText:bill.title}).first();await click(card.getByRole("button",{name:"Run the campaign",exact:true}),"open legislative campaign",true);
 if(st.slots>0&&await click(card.locator('button[onclick^="talk("]'),"negotiate",true)){const meeting=page.locator(".meeting-room");if(await meeting.count()){if(!report.milestones.negotiation){report.milestones.negotiation=await read();await shot("05-negotiation")}await click(meeting.locator('.cho button:not([onclick*="leave"])'),"negotiation response",true);await click(meeting.getByRole("button",{name:"End meeting",exact:true}),"end meeting",true)}}
 await advance();
 }
 await nav("Economy");await shot("06-economy");
 await nav("Elections");await handler("cdOpen()","explore higher office");if(await handler("cdSel('ush')","inspect US House pathway"))report.milestones.higherOfficeExplored=true;await shot("07-higher-office");
}
report.final=await read();report.status=report.milestones.office&&report.milestones.bill&&report.milestones.negotiation&&report.milestones.billOutcome?.status==="law"?"legislative-slice-reached":"coverage-gap";assert.deepEqual(report.errors,[],"browser exceptions");
}catch(e){report.status="interaction-failure";report.failure=String(e.stack||e).slice(0,8000);await shot("failure").catch(()=>{});process.exitCode=1}finally{save();await context.tracing.stop({path:path.join(out,"trace.zip")});await browser.close();console.log(JSON.stringify({status:report.status,milestones:Object.keys(report.milestones),actions:report.actions.length,final:report.final,failure:report.failure}))}})().catch(e=>{console.error(e);process.exitCode=1});
