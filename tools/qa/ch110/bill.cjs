"use strict";
const {chromium}=require("playwright"),path=require("path"),assert=require("assert/strict"),crypto=require("crypto"),fs=require("fs");
const root=path.resolve(process.argv[2]),{start}=require(path.join(root,"START-REPUBLIC.cjs")),sha=s=>crypto.createHash("sha256").update(s).digest("hex");
(async()=>{const lab=start(root,{testPort:47731});await lab.listen();const b=await chromium.launch({executablePath:"/tmp/chromium",args:["--no-sandbox"]});const rows=[];try{for(const cfg of [{st:"OH",pt:"D",sd:7},{st:"TX",pt:"R",sd:19}])for(const mode of ["default","rollback"]){
 const c=await b.newContext({viewport:{width:1440,height:900}}),p=await c.newPage();await c.route("**/*",r=>r.request().url().startsWith(new URL(lab.url).origin+"/")?r.continue():r.abort());
 await p.goto(mode==="default"?lab.url:lab.url.replace("&tfui=1","").replace("&ch109=1","").replace("&saveworker=1",""));await p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
 await p.evaluate(x=>{newGame({...x,ix:-40,se:"comp",nm:"Justice policy fixture",start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;tab="Office";render()},cfg);await p.getByRole("button",{name:/Advance a quarter/}).click();await p.waitForFunction(()=>!SB.pending&&!SB.busy);
 await p.locator("nav button.nv").filter({hasText:"Justice"}).first().click();
 const card=p.locator(".just-draft .n").filter({hasText:"Court capacity"});await card.getByRole("button",{name:"Draft",exact:true}).click();
 const draft=await p.locator("#tx").inputValue();assert.match(draft,/Increase court funding/);assert.equal(await p.locator("#ttl").inputValue(),"Speedy Justice Act");
 const hash=()=>p.evaluate(()=>saveText()).then(sha);const before=await hash();await p.getByRole("button",{name:"Analyze bill",exact:true}).click();const analysis=await p.evaluate(()=>({bad:DR.bad.length,provisions:DR.P}));assert.equal(analysis.bad,0);assert.equal(analysis.provisions.length,1);assert.equal(analysis.provisions[0].t,"jus");assert.equal(await hash(),before);
 await p.getByRole("button",{name:"Review for introduction",exact:true}).click();assert.equal(await hash(),before);const bills=await p.evaluate(()=>G.bills.length);await p.getByRole("button",{name:"File this bill",exact:true}).click();await p.waitForFunction(()=>!SB.pending&&!SB.busy);
 const filed=await p.evaluate(n=>({count:G.bills.length,title:G.bills.at(-1)?.t,exact:G.bills.length===n+1}),bills);assert.ok(filed.exact);const final=await hash();rows.push({cfg,mode,draft,analysis,filed,final});await c.close();
 }for(const st of ["OH","TX"]){const [a,b]=rows.filter(r=>r.cfg.st===st);assert.equal(a.final,b.final)}console.log(JSON.stringify({pass:true,rows},null,2));
 }finally{await b.close();await new Promise(r=>lab.server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
