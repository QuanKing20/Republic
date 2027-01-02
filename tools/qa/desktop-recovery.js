"use strict";
// Disposable profile only. Run against two distinct extracted game folders.
const {chromium}=require("playwright");
const {pathToFileURL}=require("node:url");
const path=require("node:path"),fs=require("node:fs"),os=require("node:os");
const assert=require("node:assert/strict");
const cfg={st:"OH",pt:"D",sd:42,nm:"Profile Tester",ix:-40,start:"office",se:"comp",pri:["edu","hlt"]};
function expectedUpgrade(txt){
  const prior=JSON.parse(txt);
  assert.equal(prior.v,11);
  assert.equal(prior.app,"republic");
  // Only the application marker changes on import. Compare every other
  // byte, including the saved career and random stream, again on restart.
  const expected=txt.replace(/^\{"app":"republic",/,'{"app":"federalis",');
  assert.equal(JSON.parse(expected).app,"federalis");
  return expected;
}
async function verify(oldDir,newDir,channel){
  assert.ok(oldDir&&newDir&&["chromium","msedge"].includes(channel));
  const [oldURL,url]=[oldDir,newDir].map(d=>pathToFileURL(path.resolve(d,"index.html")).href);
  assert.notEqual(url,oldURL);
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-transfer-"));
  const profile=path.join(tmp,"profile"),errors=[],report={channel};
  let ctx,p;
  const open=async target=>{
    ctx=await chromium.launchPersistentContext(profile,{
      ...(channel==="msedge"?{channel}:{executablePath:process.env.CHROMIUM_PATH||undefined}),
      offline:true,acceptDownloads:true,viewport:{width:1440,height:900},reducedMotion:"no-preference",args:["--disable-gpu"]});
    p=ctx.pages()[0]||await ctx.newPage(); p.setDefaultTimeout(12000);
    p.on("pageerror",e=>errors.push(e.message));
    p.on("request",r=>{if(/^https?:/i.test(r.url()))errors.push("external request")});
    await p.goto(target);
    report.browser=await p.evaluate(()=>navigator.userAgent.match(/(?:Edg|Chrome)\/[\d.]+/g));
  };
  const button=name=>p.getByRole("button",{name,exact:true});
  const exportFile=async name=>{
    const file=path.join(tmp,name);
    const [download]=await Promise.all([p.waitForEvent("download"),button("Export file").click()]);
    await download.saveAs(file);
    assert.equal(fs.readFileSync(file,"utf8"),await p.evaluate(()=>saveText()));
    return file;
  };
  const start=()=>p.evaluate(c=>{newGame(c);G.intro=0;tab="Office";render()},cfg);
  try{
    await open(oldURL);await start();
    await p.evaluate(()=>{for(let i=0;i<3;i++)tick(1);render()});
    await button("Save and load").click();
    const file=await exportFile("prior.json"),txt=fs.readFileSync(file,"utf8");
    const expected=expectedUpgrade(txt);
    await ctx.close();await open(url);
    await p.getByRole("button",{name:/^Load career/i}).click();
    await p.locator("#imp").setInputFiles(file);
    await button("Save and load").waitFor();
    assert.equal(await p.evaluate(t=>saveText()===t,expected),true);
    report.upgrade={quarter:3,characters:txt.length,appRenamed:true,careerIdentical:true};
    await button("Save and load").focus();await p.keyboard.press("Enter");
    await p.locator("#sl").selectOption("1");await button("Save").click();
    assert.ok(await p.evaluate(()=>slotText("1")===saveText()));
    await p.keyboard.press("Escape");
    assert.equal(await p.evaluate(()=>document.activeElement.getAttribute("aria-label")),"Save and load");
    await ctx.close();await open(url);await p.getByRole("button",{name:/^Load career/i}).click();
    await p.locator('button[onclick="mnLoad(\'1\')"]').click();
    await button("Save and load").waitFor();
    assert.equal(await p.evaluate(t=>saveText()===t,expected),true);
    report.restart=true;
    // Compare the next tick with a second load on the same revision.
    assert.ok(await p.evaluate(t=>{tick(1);const after=saveText();if(!loadText(t))return false;tick(1);render();return saveText()===after},txt));
    const live=await p.evaluate(()=>saveText());
    await button("Save and load").click();
    await p.locator("#imp").setInputFiles({name:"damaged.json",mimeType:"application/json",buffer:Buffer.from("{")});
    await button("Import this file without saving").click();
    await p.locator('#imp').waitFor({state:"attached"});
    assert.ok(await p.evaluate(t=>!!MN.importError&&saveText()===t,live));
    await p.keyboard.press("Escape");
    report.damagedImportRetained=true;
    const quota=await p.evaluate(()=>{
      if(!sv("A",1))throw Error("baseline autosave failed");
      const prior=slotRaw("A");tick(1);const current=saveText();
      let n=0;
      // Consume the real quota in this disposable profile, down to a single code unit.
      for(let size=262144;size>=1;size>>=1){
        while(n<200){
          try{localStorage.setItem("fill"+n,"x".repeat(size));n++}
          catch(e){if(e.name!=="QuotaExceededError")throw e;break}
        }
      }
      if(n>=200)throw Error("no bounded quota detected");
      const ok=sv("A",1);render();
      return {rejected:!ok,prior:slotRaw("A")===prior,live:saveText()===current,
        alert:!!document.querySelector('[role=alert]')&&!!SVFAIL};
    });
    assert.deepEqual(quota,{rejected:true,prior:true,live:true,alert:true});
    await button("Save and load").click();await exportFile("rescue.json");
    await p.keyboard.press("Escape");
    assert.ok(await p.evaluate(()=>{
      for(const k of Object.keys(localStorage))if(/^fill\d+$/.test(k))localStorage.removeItem(k);
      return sv("A",1)&&!SVFAIL&&slotText("A")===saveText();
    }));
    report.quota={...quota,exported:true,recovered:true};
    await ctx.close();await open(url);
    async function election(manual){
      await p.emulateMedia({reducedMotion:manual?"reduce":"no-preference"});
      await start();
      return p.evaluate(()=>{
        for(let i=0;i<12&&!G.en?.fr?.length;i++)tick(1);
        G.mm=[];render();
        return {q:G.n.q,total:G.en.fr.length,active:!!ENT,manual:enManual(),winner:G.en.w};
      });
    }
    const night=await election(false);
    assert.ok(night.active&&!night.manual&&night.total>1);
    await p.keyboard.press("n");
    assert.equal(await p.evaluate(()=>G.n.q),night.q);
    const frames=[];
    for(let i=1;i<=night.total;i++){
      await p.waitForFunction(n=>G.en.t>=n,i,{timeout:8000});
      const state=await p.evaluate(()=>({step:G.en.t,pct:+document.querySelector(".night [role=progressbar]").ariaValueNow,
        focused:document.querySelector(".night").contains(document.activeElement)}));
      assert.equal(state.step,i);assert.ok(state.focused&&state.pct>=(frames.at(-1)?.pct||0));frames.push(state);
    }
    assert.equal(frames.at(-1).pct,100);
    const result=await p.locator(".broadcast-result h3").innerText();
    assert.equal(result,night.winner+" wins");
    await p.waitForFunction(()=>!ENT);await p.keyboard.press("Enter");await p.locator(".night").waitFor({state:"detached"});
    await p.reload();
    const manual=await election(true);
    assert.ok(manual.manual&&!manual.active);
    await button("Next report").click();assert.equal(await p.evaluate(()=>G.en.t),1);
    await button("Skip to results").click();
    assert.equal(await p.locator(".broadcast-result h3").innerText(),result);
    report.broadcast={q:night.q,frames,manualMatches:true,focus:true};
    // Exercise long saves through file transfer and the normal slot picker.
    // Keep the recovered autosave alongside all three manual slots.
    const auto=await p.evaluate(()=>slotRaw("A"));
    assert.ok(auto);
    await ctx.close();await open(oldURL);await start();
    const careers=[];
    for(const q of [120,160,200]){
      await p.evaluate(end=>{
        while(G.n.q<end){
          const before=G.n.q;tick(1);
          if(G.n.q!==before+1)throw Error("stalled career");
          if(G.en)G.en.seen=1;G.mm=[];
        }
        render();
      },q);
      await button("Save and load").click();
      const file=await exportFile("career-"+q+".json");
      await p.keyboard.press("Escape");
      careers.push({file,q,k:String(careers.length+1),text:expectedUpgrade(fs.readFileSync(file,"utf8"))});
    }
    report.packed=[];
    for(const {file,q,k,text} of careers){
      await ctx.close();await open(url);
      await p.getByRole("button",{name:/^Load career/i}).click();
      await p.locator("#imp").setInputFiles(file);
      await button("Save and load").waitFor();
      assert.equal(await p.evaluate(t=>saveText()===t,text),true,"import changed Q"+q);
      await button("Save and load").click();
      await p.locator("#sl").selectOption(k);await button("Save").click();
      const size=await p.evaluate(k=>{
        if(!isPacked(slotRaw(k))||slotText(k)!==saveText())throw Error("slot mismatch "+k);
        return slotRaw(k).length;
      },k);
      report.packed.push({k,q,stored:size,characters:text.length});
    }
    for(const {q,k,text} of careers){
      await ctx.close();await open(url);
      assert.ok(await p.evaluate(a=>slotRaw("A")===a,auto));
      await p.getByRole("button",{name:/^Load career/i}).click();
      await p.locator('button[onclick="mnLoad(\''+k+'\')"]').click();
      await button("Save and load").waitFor();
      assert.ok(await p.evaluate(({k,q,text})=>G.n.q===q&&isPacked(slotRaw(k))&&
        slotText(k)===text&&saveText()===text,{k,q,text}),"restart changed slot "+k);
    }
    report.packedRestart=true;
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify(report));
  }finally{if(ctx)await ctx.close();fs.rmSync(tmp,{recursive:true,force:true})}
}
verify(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
