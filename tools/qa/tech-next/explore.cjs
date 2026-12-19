"use strict";
// GUI-only natural start + breadth-directed coverage of nested controls, exact replay on base.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{verified,serve,page,launch}=require("./browser-common.cjs");
const [exact,candidate,archive]=process.argv.slice(2,5).map(x=>path.resolve(x)),mode=process.argv[5]||"both",replay=process.argv[6]?JSON.parse(fs.readFileSync(process.argv[6])):null,build=verified(exact,candidate,archive),errors=[],receipt={schema:2,build,mode,cases:[],errors,scope:"Actual six-step GUI wizard and all post-start actions by DOM controls; fixed Date for reproducible cosmetics; no G or RNG writes; no career victory claim."};
const cases=[{st:"OH",seed:"173",start:"office",name:"Explorer North",age:"40",portrait:0},{st:"CA",seed:"299",start:"organizer",name:"Explorer West",age:"38",portrait:2}];
const defs={
nav:/^tab='(?:Office|Stories|People|Elections|Legislature|Draft|Laws|Executive|Courts|Justice|State|Economy|Energy|News|History)';PRO=null;render\(\)$/,
view:/^(?:(?:PCH='(?:SH|SS|USH|USS|FORMER)'|CHV='(?:SH|SS|USH|USS)';HM='party'|HM='(?:party|b1)'|CTV='[FS]';CTC=null|JSUB='(?:st|cmp)'|kp='(?:u|w|pov|h|pop|b)'|ESUB='(?:ov|st|fed)'|ENSUB='(?:st|map|law)');render\(\)|hSet\('(?:me|world)'\)|stSet\('elx',[0-3]\)|xgSet\('[ab]?'\)|SXV=\d+;render\(\))$/,
choice:/^(?:fund\(\)|inboxAct\(\d+,'[\w-]+'\)|sxDo\(\d+,'[\w-]+'\)|talk\(\d+,\d+\)|grPetition\('walk'\))$/,
inspect:/^openPro\(\d+\)$/,
advance:/^nq\(1\)$/,
modal:/^(?:enSkip\(\)|enClose\(\)|electionReportStep\(\)|mmNext\(\)|closeDw\(\))$/
};
const family=h=>Object.keys(defs).find(k=>defs[k].test(h));
const semantic=(h,f)=>f==="choice"?h.replace(/\(\d+,/,"(*,"):f==="inspect"?"openPro(*)":h;
async function wizard(p,c){await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));const actions=[];const click=async sel=>{await p.locator(sel).click({timeout:5000});actions.push(["click",sel])};const fill=async(sel,v)=>{await p.locator(sel).fill(v);actions.push(["fill",sel,v])};
await click('button[onclick="mnNew()"]');for(let i=0;i<6;i++){if(i===0){const e=p.locator('button[data-g="pid"]').nth(c.portrait),id=await e.getAttribute("data-v");await click('button[data-g="pid"][data-v="'+id+'"]')}if(i===1){await fill("#ng-nm",c.name);await fill("#ng-age",c.age)}if(i===4){await click('button[data-g="start"][data-v="'+c.start+'"]');await p.locator("#ng-st").selectOption(c.st);actions.push(["select","#ng-st",c.st])}if(i===5)await fill("#ng-sd",c.seed);await click("#wnext")}
await p.waitForFunction(()=>G&&!MN.on);const config=await p.evaluate(()=>({home:G.home,off:G.off,name:G.me.nm,age:G.me.age0,pid:G.me.app.pid,q:G.n.q}));assert.equal(config.home,c.st);assert.equal(config.name,c.name);assert.equal(config.age,+c.age);assert.equal(config.off,c.start==="office"?0:-1);assert.equal(config.q,0);return {actions,config}}
async function observe(p){return p.evaluate(async()=>{if(!G||!saveOk(G)||!Number.isSafeInteger(G.n.q)||!Number.isFinite(R))throw Error("invalid career");const raw=saveText(),x=JSON.parse(raw);if(x.G.en)delete x.G.en.t;const dig=async t=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t))),b=>b.toString(16).padStart(2,"0")).join("");return {tab,q:G.n.q,off:G.off,cap:G.cap,hash:await dig(raw),norm:await dig(JSON.stringify(x))}})}
async function inventory(p){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));return p.evaluate(()=>{const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&r.width>0&&r.height>0&&s.display!=="none"&&s.visibility!=="hidden"&&!e.disabled&&!e.closest("[inert]")};const modal=[...document.querySelectorAll('#app > .night,#app > .mm,#app > .drawer,[role="dialog"][aria-modal="true"]')].find(visible);const all=[...document.querySelectorAll("button[onclick]")];return {modal:!!modal,rows:all.filter(e=>visible(e)&&(!modal||modal.contains(e))).map(e=>({h:e.getAttribute("onclick"),i:all.filter(x=>x.getAttribute("onclick")===e.getAttribute("onclick")).indexOf(e),label:(e.innerText||e.getAttribute("aria-label")||"").trim().slice(0,100)}))}})}
function choose(inv,ctx,st){const a=inv.rows.map(x=>({...x,f:family(x.h)})).filter(x=>x.f);if(inv.modal){const m=a.filter(x=>x.f==="modal");return m.find(x=>x.h==="enSkip()")||m.find(x=>x.h==="enClose()")||m[0]}
 if(ctx.moves>=8||st.q>=6)return a.find(x=>x.f==="advance");
 const ranked=xs=>xs.filter(x=>!ctx.used.has(x.h)).sort((a,b)=>(ctx.count[semantic(a.h,a.f)]||0)-(ctx.count[semantic(b.h,b.f)]||0)||a.h.localeCompare(b.h));
 const choices=ranked(a.filter(x=>x.f==="choice"));if(ctx.choices<2&&choices.length)return choices[0];
 const views=ranked(a.filter(x=>x.f==="view"));if(ctx.views<2&&views.length&&!(ctx.count[semantic(views[0].h,"view")]>=2))return views[0];
 const ins=ranked(a.filter(x=>x.f==="inspect"));if(ctx.inspects<1&&ctx.moves>=3&&ins.length)return ins[0];
 return ranked(a.filter(x=>x.f==="nav"&&!x.h.includes("tab='"+st.tab+"'")))[0]||a.find(x=>x.f==="advance")}
async function act(p,a){assert.equal(family(a.h),a.f);const target=p.locator("button[onclick="+JSON.stringify(a.h)+"]").nth(a.i);assert.equal(await target.count(),1);await target.click({timeout:5000})}
function reset(c){c.moves=c.choices=c.views=c.inspects=0;c.used.clear()}
function write(){fs.writeFileSync("natural-"+(replay?"replay":"walk")+".partial.json",JSON.stringify(receipt,null,2))}
(async()=>{const s=await serve(exact,candidate),b=await launch();try{for(let z=0;z<cases.length;z++){const conf=cases[z],x=await page(b,s,mode,errors),p=x.p,ctx={count:{},used:new Set()},row={conf,actions:[],counts:{},uncovered:{},quarters:0,completed:false};reset(ctx);receipt.cases.push(row);try{row.wizard=await wizard(p,conf);let st=await observe(p);row.initial=st;const expected=replay?.cases[z];if(expected){assert.deepEqual(row.wizard,expected.wizard);assert.equal(st.norm,expected.initial.norm,"initial state")}
for(let i=0;i<120;i++){const inv=await inventory(p);if(st.q>=6&&!inv.modal){row.completed=true;break}for(const a of inv.rows){if(!family(a.h)){const k=a.h.replace(/\d+/g,"#").slice(0,90);row.uncovered[k]=(row.uncovered[k]||0)+1}}
 const selected=expected?expected.actions[i]?.action:choose(inv,ctx,st);assert.ok(selected,"unknown modal/no supported action");assert.ok(inv.rows.some(a=>a.h===selected.h&&a.i===selected.i&&a.label===selected.label),"replay control absent");
 const before=st;row.pending=selected;await act(p,selected);delete row.pending;st=await observe(p);const f=selected.f;assert.ok(st.q===before.q||st.q===before.q+1,"quarter jump");if(["nav","view","inspect"].includes(f))assert.equal(st.norm,before.norm,"read-only UI control mutated state "+selected.h);
 if(f==="advance"){assert.equal(st.q,before.q+1);row.quarters++;reset(ctx)}else if(f!=="modal"){ctx.moves++;ctx.used.add(selected.h);if(f==="choice")ctx.choices++;if(f==="view")ctx.views++;if(f==="inspect")ctx.inspects++}
 const key=semantic(selected.h,f);ctx.count[key]=(ctx.count[key]||0)+1;row.counts[f]=(row.counts[f]||0)+1;row.actions.push({action:selected,before,after:st});if(expected)assert.equal(st.norm,expected.actions[i].after.norm,"replay action "+i);
 if(i%10===0)write()}
 assert.ok(row.completed&&row.quarters===6);if(expected)assert.equal(row.actions.length,expected.actions.length);row.final=st;row.semanticControls=Object.keys(ctx.count).length;console.log(conf.st,row.actions.length,row.counts,row.semanticControls);write()
}catch(e){row.failure=String(e);await p.screenshot({path:"natural-failure-"+conf.st+".png"}).catch(()=>{});write();throw e}finally{await x.c.close()}}
assert.deepEqual(errors,[]);fs.writeFileSync("natural-"+(replay?"replay":"walk")+".json",JSON.stringify(receipt,null,2))
}finally{await b.close();s.server.close()}})().catch(e=>{console.error(e.stack);process.exitCode=1});
