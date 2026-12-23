const {chromium}=require('playwright'),path=require('path'),assert=require('assert/strict'),{cases}=require('../../../docs/tech-next/natural-walk.json');
const root=path.resolve(process.argv[2]),game=require(root+'/tools/runtime-profile/launch.cjs').start(root,{desktop:true,testPort:48148});
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});try{
await game.listen();const p=await b.newPage({viewport:{width:1440,height:900}});let errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(game.url);await p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
for(const [a,k,v] of cases.find(c=>c.wizard.config.home==="OH").wizard.actions){const l=p.locator(k);if(a==="click")await l.click();else if(a==="fill")await l.fill(v);else await l.selectOption(v)}
await p.waitForFunction(()=>G&&!MN.on);
await p.locator('button[onclick="nq(1)"]').click();await p.waitForFunction(()=>G.n.q===1&&!SB.pending&&!SB.busy);
await p.locator('button.nv[onclick*="Elections"]').first().click();
const saved=await p.evaluate(()=>saveText());
for(const [off,name] of [[3,'State Senate'],[4,'U.S. House'],[5,'U.S. Senate']]){
const r=await p.evaluate(([off,saved])=>{
if(!loadText(saved))throw Error('load');
G.off=off;syncSeat();G.run="seat";G.camp=null;
if(off===5)members("USS").find(m=>m.P).cls=clsOf(2028);
ensureCamp();tab='Elections';CD.open=false;render();const C=G.camp;
const before=saveText(),pending=elFilingH({},2028),old=filedH(2028),name=rkRaceName(C),pure=before===saveText(),body=document.querySelector("main.view").innerText.slice(0,550);
if(!balFile(C))throw Error('file failed');
const paid=elFilingH({},2028),after=filedH(2028),cash=G.cash;
const duplicate=balFile(C);return {body,name,pure,pending:pending.includes('Filing pending'),old:old.includes('Re-election campaign open'),paid:paid.includes('data-filing="filed"'),after:after.includes('On the ballot'),once:!duplicate&&G.cash===cash};
},[off,saved]);console.log(name,r);assert.ok(r.name.includes(name)&&r.pure&&r.pending&&r.old&&r.paid&&r.after&&r.once&&r.body.toLowerCase().includes(name.toLowerCase()))}
assert.deepEqual(errors,[]);
}finally{await b.close();game.server.close()}})().catch(e=>{console.error(e);process.exitCode=1})
