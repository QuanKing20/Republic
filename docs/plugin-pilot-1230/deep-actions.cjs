"use strict";
// node docs/plugin-pilot-1230/deep-actions.cjs [evidence dir] [desktop-preview dir]
// A new temporary Chromium profile. Only the seed setup and the later Stories fixture use engine calls.
const path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict");
const {chromium}=require("playwright");
const root=path.resolve(process.argv[3]||path.join(__dirname,"../../desktop-preview"));
const output=path.resolve(process.argv[2]||path.join(__dirname,"../../../Federalis-Deep-QA"));
fs.mkdirSync(output,{recursive:true});
const dir=fs.mkdtempSync(path.join(output,"actions-"));
const report={root,seed:5,storySeed:9,state:"OH",party:"D",viewport:{width:1440,height:900},actions:[],errors:[],passed:false};
const save=()=>fs.writeFileSync(path.join(dir,"report.json"),JSON.stringify(report,null,2)+"\n");
async function run(p,game){
  p.setDefaultTimeout(5000);
  let screen="setup";
  const err=(type,text)=>report.errors.push({screen,type,text:text.slice(0,800)});
  p.on("pageerror",e=>err("page",e.message));
  p.on("console",m=>{if(m.type()==="error")err("console",m.text())});
  p.on("response",r=>{if(r.status()>=400)err("http",r.status()+" "+r.url())});
  await p.goto(game.origin,{timeout:30000});
  await p.waitForFunction(()=>typeof newGame==="function"&&typeof MN!=="undefined",null,{timeout:20000});
  const setup=async quarters=>p.evaluate(q=>{
    MN.on=0;startFresh();newGame({st:"OH",pt:"D",sd:q?9:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
    G.intro=0;
    for(let n=0;n<q;n++){if(G.en)enClose();G.inbox=[];tick(1)}
    G.mm=[];tab="Office";render();
  },quarters);
  await setup(0);
  await p.waitForTimeout(500);
  const main=p.locator("#main-content");
  const button=name=>main.getByRole("button",{name,exact:typeof name==="string"}).first();
  const click=name=>button(name).click();
  const keyboard=async locator=>{await locator.scrollIntoViewIfNeeded();await locator.focus();assert.ok(await locator.evaluate(el=>el===document.activeElement));await p.keyboard.press("Enter")};
  const read=fn=>p.evaluate(fn);
  const visible=()=>p.evaluate(()=>{
    const region=document.querySelector('[role=dialog]')||document.querySelector("#main-content");
    return region?.innerText.replace(/\s+/g," ").trim()||"";
  });
  const visit=async name=>{
    await p.locator(".rail").getByRole("button",{name,exact:true}).click();
    await p.locator(".rail [aria-current=page]").filter({hasNotText:/^$/}).waitFor({state:"attached"});
    assert.equal(await p.locator(".rail [aria-current=page]").getAttribute("aria-label"),name);
    await p.waitForTimeout(240);
  };
  async function action(label,perform,measure,verify){
    const row={screen,label,passed:false};report.actions.push(row);
    try{
      row.before=await read(measure);
      const before=await visible();
      await perform();
      await p.waitForTimeout(280);
      row.after=await read(measure);
      const after=await visible();
      row.visibleTextChanged=before!==after;
      row.screenAfter=await main.getAttribute("data-screen");
      row.excerpt=after.slice(0,100);
      verify(row.before,row.after);
      row.passed=true;
    }catch(e){row.failure=e.message.slice(0,750);console.error(screen,label,row.failure);throw e}
    finally{
      row.shot=String(report.actions.length).padStart(2,"0")+"-"+screen.toLowerCase()+".png";
      await p.screenshot({path:path.join(dir,row.shot),timeout:10000});save();
    }
  }
  const change=(name,measure,expected)=>action(name,()=>click(name),measure,(before,after)=>{
    assert.notEqual(before,after);assert.equal(after,expected);
  });
  const profile=async name=>{
    await action("Open dossier",()=>button(name).click(),()=>({id:PRO,dialog:!!document.querySelector('[role=dialog][aria-label=Profile]')}),
      (a,b)=>{assert.equal(a.dialog,false);assert.ok(b.dialog&&Number.isInteger(b.id))});
    await action("Close dossier with Escape",()=>p.keyboard.press("Escape"),()=>!!document.querySelector('[role=dialog][aria-label=Profile]'),
      (a,b)=>{assert.ok(a&&!b)});
  };
  async function on(name,body){
    screen=name;
    try{await visit(name);await body()}
    catch(e){
      err("scenario",e.message);
      if(await p.locator('[role=dialog]').count())await p.keyboard.press("Escape");
    }
  }
  await on("Office",async()=>{
    await action("Hire a staffer",()=>click(/^Hire a staffer/),()=>G.stf,(a,b)=>assert.equal(b,a+1));
    await action("Expand platform",()=>keyboard(main.locator("summary").filter({hasText:"Your platform"}).first()),
      ()=>[...document.querySelectorAll("#main-content details[open]")].length,(a,b)=>assert.equal(b,a+1));
  });
  await on("Stories",()=>profile(/^Meet /));
  await on("People",async()=>{
    await change("State Senate",()=>PCH,"SS");
    await change("State House",()=>PCH,"SH");
    const search=main.getByLabel("Search people");
    await action("Filter by surname",()=>search.fill("Murphy"),()=>[PQ,document.querySelector("#main-content").innerText.length],
      (a,b)=>{assert.equal(b[0],"Murphy");assert.ok(b[1]<a[1])});
    await action("Clear surname filter",()=>search.fill(""),()=>[PQ,document.querySelector("#main-content").innerText.length],
      (a,b)=>{assert.equal(b[0],"");assert.ok(b[1]>a[1])});
  });
  await on("Elections",async()=>{
    await action("Raise money",()=>click(/^Raise money/),()=>[G.cap,G.cash],(a,b)=>{assert.equal(b[0],a[0]-1);assert.ok(b[1]>a[1])});
    await action("Inspect governor candidacy",()=>click(/^Governor/),()=>CD.sel,(a,b)=>{assert.notEqual(a,b);assert.equal(b,"gov")});
  });
  await on("Chamber",async()=>{
    await change("State Senate",()=>CHV,"SS");
    await change("State House · your chamber",()=>CHV,"SH");
    await action("Inspect vote forecast",()=>click(/^Show the likely votes/),()=>HM,(a,b)=>{assert.notEqual(a,b);assert.match(b,/^b\d+/)});
    await action("Co-sponsor a bill",()=>click(/^Co-sponsor /),()=>[G.cap,G.bills.filter(b=>b.cos?.includes(0)).length],
      (a,b)=>{assert.equal(b[0],a[0]-1);assert.equal(b[1],a[1]+1)});
  });
  await on("Drafting",async()=>{
    await action("Use starter bill",()=>click("Use this bill"),()=>TXT,(a,b)=>assert.ok(b&&a!==b));
    await action("Analyze",()=>click("Analyze bill"),()=>DR?.P?.length||0,(a,b)=>assert.ok(b>a));
    await action("Save draft",()=>click("Save draft"),()=>[G.drafts?.length||0,G.drafts?.some(d=>d.x===TXT)||false],
      (a,b)=>{assert.equal(b[0],a[0]+1);assert.ok(b[1])});
    await action("New draft preserves saved bill",()=>click("New draft"),()=>[TXT,G.drafts.length],(a,b)=>{assert.ok(a[0]);assert.deepEqual(b,["",a[1]])});
  });
  await on("Laws",async()=>{
    await action("Open pending bill",()=>click(/^Open .+Act$/),()=>[tab,G.foc],(a,b)=>assert.ok(b[0]==="Legislature"&&b[1]>0));
  });
  await on("Executive",()=>profile(/dossier/i));
  await on("Courts",async()=>{await change("Federal courts",()=>CTV,"F");await change("Ohio courts",()=>CTV,"S")});
  await on("Justice",async()=>{
    await change("Compare states",()=>JSUB,"cmp");await change("Your state",()=>JSUB,"st");
    await action("Transfer justice proposal",()=>click("Use this bill"),()=>[tab,TXT,TTL],(a,b)=>assert.ok(b[0]==="Draft"&&b[1]&&b[2]&&b[1]!==a[1]));
  });
  await on("Nation",async()=>{
    const select=main.getByLabel("National map metric");
    await action("Change map metric",async()=>select.selectOption(await select.evaluate(e=>[...e.options].find(o=>!o.disabled&&o.value&&o.value!==e.value).value)),()=>MET,(a,b)=>assert.notEqual(a,b));
    await action("Average pay trend",()=>click(/^Average pay/),()=>kp,(a,b)=>{assert.notEqual(a,b);assert.equal(b,"w")});
  });
  await on("Economy",async()=>{await change("Federal budget",()=>ESUB,"fed");await change("Your state",()=>ESUB,"st")});
  await on("Energy",async()=>{await change("The nation",()=>ENSUB,"map");await change("Energy bills",()=>ENSUB,"law")});
  await on("Press",async()=>{await change("Commonwealth Herald",()=>NWS,"her");await change("Poll Watch",()=>PWV,1)});
  await on("History",async()=>{await change("The world",()=>HSUB,"world");await change("Your career",()=>HSUB,"me")});
  await setup(3);
  await on("Stories",async()=>{
    const answer=main.locator("button[onclick^='sxDo']:not([disabled]):visible").first();
    await action("Choose a live story answer by keyboard",()=>keyboard(answer),
      ()=>[G.n.q,G.sx.st.reduce((n,s)=>n+s.act.length,0)],
      (a,b)=>{assert.equal(a[0],3);assert.equal(b[1],a[1]+1)});
  });
  report.screensPassed=[...new Set(report.actions.filter(a=>a.passed).map(a=>a.screen))];
  report.passed=report.screensPassed.length===15&&!report.errors.length&&report.actions.every(a=>a.passed);
}
(async()=>{
  console.log(dir);
  const game=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:30664});
  report.receipt=game.receipt;
  await game.listen();
  try{
    const browser=await chromium.launch();
    try{report.chromium=browser.version();await run(await browser.newPage({viewport:report.viewport}),game)}
    finally{await browser.close()}
  }finally{game.server.close()}
})().catch(e=>{report.failure=e.message;report.passed=false;console.error(e)}).finally(()=>{
  save();console.log(JSON.stringify({dir,actions:report.actions.length,passes:report.actions.filter(a=>a.passed).length,screens:report.screensPassed,errors:report.errors.length}));
  if(!report.passed)process.exitCode=1;
});
