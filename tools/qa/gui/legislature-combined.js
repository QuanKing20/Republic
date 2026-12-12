"use strict";
const {chromium} = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const out = "qa-report/legislature";
fs.mkdirSync(out, {recursive:true});
function fixture([st,off,seed]) {
  newGame({st,pt:"D",sd:seed,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,app:lkRand(seed,2),bg:"teacher",pri:["edu","hlt"],start:"office"});
  G.intro=0; G.off=off; syncSeat();
  if(off===1 || off===2) setExec(off===1?"gov":"pres",G.me);
  G.cap=4; G.inbox=[]; MN.on=0; PRO=null;
  const ch=pch() || (off===2?"USH":"SH");
  const other=members(ch).find(m=>!m.P);
  for(const id of pch()?[0,other.id]:[other.id]){
    const b=mkB(id?"Water Systems Bond Act":"Rural Broadband Act",[{t:"sp",k:"inf",d:60,o:1}],{id,p:id?other.p:G.me.p},h0(),G.bid++);
    fileBill(b,ch,false);
    b.st=id?"calendar":"committee";
    if(id) chamberVote(b,ch,b.ver[ch]||b.p,"passage");
    if(off===1 || off===2) {b.st="exec";b.fin=b.p;b.wait=1;}
  }
  tab="Legislature"; CHV=ch; HM="party"; render();
}
async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(m.type()==="warning") console.log(m.text().slice(0,210))});
    page.setDefaultTimeout(4000);
    await page.goto(pathToFileURL(path.resolve("index.html")).href);
    const evaluate=f=>page.evaluate(f);
    assert.equal(await evaluate(()=>ST.lg),0);
    for(const row of [["PA",0,417],["OH",3,42],["TX",4,712],["CA",5,90],["AL",-1,81],["OH",1,98],["TX",2,95]]){
      await page.evaluate(fixture,row);
      for(const dir of [0,1,2]){
        const result=await page.evaluate(d=>{
          const before=saveText(), seed=R;
          const start=performance.now();
          stSet("lg",d);
          const root=document.querySelector("main.view");
          return {ms:Math.round(performance.now()-start),same:before===saveText() && seed===R,
            mounted:!!root.querySelector(".lgs-M"+d),ch:CHV,size:members(CHV).length,seats:root.querySelectorAll(".seat").length,
            draft:!!root.querySelector('button[onclick*="Draft"]'),prefs:root.querySelectorAll('[onchange*="setPcm"]').length,
            overflow:root.scrollWidth-root.clientWidth};
        },dir);
        console.log(...row,dir,JSON.stringify(result));
        assert.equal(result.mounted,!!dir);
        assert.equal(result.seats,result.size);
        assert(result.same);
        if(dir){
          assert.equal(result.draft,[0,3,4,5].includes(row[1]));
          assert.equal(result.prefs,result.draft?2:0);
        }
        if(dir){
          assert.equal(result.overflow,0);
          const audit=await page.evaluate(require("../art-director/probe").a11y);
          assert.equal(audit.unnamed+audit.noAlt+audit.missingHandlers.length,0);
          if(row[1]===1||row[1]===2){
            const sign=page.locator("main button").filter({hasText:/^Sign$/}).first();
            await sign.click();
            assert(await evaluate(()=>G.bills.some(b=>b.st==="exec" && G.act["x"+b.id]===1)));
            await evaluate(()=>{for(const b of G.bills)delete G.act["x"+b.id]});
          }
        }
        if(row[0]==="PA"){
          await page.waitForTimeout(300);
          await page.screenshot({path:out+"/M"+dir+".jpg",quality:84});
        }
      }
    }
    for(const dir of [1,2]){
      await page.evaluate(fixture,["PA",0,417]);
      const click=s=>page.locator(s).first().click();
      await click('.rail [aria-label="Settings"]');
      await page.selectOption("#leg-layout",String(dir));
      await click(".mn .back");
      const save=await evaluate(()=>saveText());
      await page.reload();
      assert.equal(await evaluate(()=>ST.lg),dir);
      assert(await page.evaluate(s=>{
        if(!loadText(s))return false;
        tab="Legislature";render();
        return G.home==="PA"&&G.me.nm==="Dana Whitfield"&&G.off===0;
      },save));
      assert.equal(await page.locator(".lgs-M"+dir).count(),1);
      const details=page.locator('[id^="lg-open-"]').first();
      assert.equal(await details.innerText(),"Details");
      await details.click();
      assert.equal(await details.getAttribute("aria-expanded"),"true");
      await details.click();
      assert(await evaluate(()=>[...document.querySelectorAll('.lgs button[onclick^="openPro("]')].filter(e=>e.offsetWidth).every(e=>e.offsetHeight>=24&&e.offsetWidth>=24)));
      assert.equal(await page.getAttribute(".lg-star","aria-hidden"),"true");
      await click(".campaign");
      assert(await evaluate(()=>G.foc && document.querySelector(".lg-slip")!==null));
      await click(".campaign");
      await page.selectOption('[onchange*="setPcm(0"]',{index:1});
      assert(await evaluate(()=>!!G.pcm[0]));
      await click("#lg-tab-USH");
      assert.equal(await page.locator('[onchange*="setPcm"]').count(),0);
      assert.equal(await page.locator("#lg-member option").count(),436);
      await page.focus("#lg-member");
      await page.keyboard.press("End");
      const id=await page.inputValue("#lg-member");
      assert(id);
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      assert.equal(await evaluate(()=>PRO),Number(id));
      await page.keyboard.press("Escape");
      await click("#lg-tab-SH");
      const bill=await evaluate(()=>G.bills.find(b=>b.t==="Water Systems Bond Act").id);
      await page.selectOption(".lg-filter select","b"+bill);
      await click("details[class*='routine'] summary");
      const count=()=>evaluate(()=>Number([...document.querySelectorAll(".lg-figures dt")].find(e=>e.textContent==="Projected yea").nextElementSibling.querySelector("b").textContent));
      await click(`[onclick="setAct('v${bill}',1)"]`);
      const yea=await count();
      await click(`[onclick="setAct('v${bill}',0)"]`);
      assert.equal(await count(),yea-1);
      assert.match(await page.getAttribute(".seat.me","aria-label"),/Your vote: nay/);
      assert.equal(await page.evaluate(id=>G.act["v"+id],bill),0);
      await click(".rail [aria-label='Office']");
      assert.equal(await page.locator(".lgs").count(),0);
      await click(".rail [aria-label='Chamber']");
      assert.equal(await page.locator(".lgs").count(),1);
      assert(await evaluate(()=>{
        const original=document.createElement, before=saveText();
        let ok=true;
        try {
          for(const broken of [()=>{throw Error("QA injected failure")},()=>""]){
            let tries=0;
            document.createElement=function(tag,...args){
              if(tag==="template"){tries++;return broken()}
              return original.call(this,tag,...args);
            };
            render();render();render();
            ok=ok&&tries===1&&document.querySelectorAll(".lg-recovery").length===1;
            ok=ok&&!!document.querySelector("main .tabs")&&!document.querySelector(".lgs")&&before===saveText();
            document.createElement=original;
            document.querySelector(".lg-recovery button").click();
            ok=ok&&!!document.querySelector(".lgs");
          }
        } finally {document.createElement=original;render()}
        return ok&&!!document.querySelector(".lgs");
      }));
      await evaluate(()=>{
        const bill=G.bills.find(b=>b.sp.id===0 && !b.req);
        talk(members(CHV).find(m=>!m.P).id,bill.id);
      });
      assert(await evaluate(()=>!!G.cv));
      await click(".meeting-room button[onclick*=leave]");
      assert(await evaluate(()=>!G.cv));
      await click("main button[onclick*='Draft']");
      assert.equal(await evaluate(()=>tab),"Draft");
      console.log("M"+dir+" settings, reload, campaign, committees, keyboard, vote delta, navigation and recovery passed");
    }
    await evaluate(()=>{tab="Legislature";stSet("lg",0)});
    assert.equal(await page.locator("main .tabs").count(),1);
    await page.reload();
    assert.equal(await evaluate(()=>ST.lg),0);
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
}
module.exports={fixture};
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
