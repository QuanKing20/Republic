const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),crypto=require('crypto');
const [base,candidate,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const cases=[],errors=[],checks=[];const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const routes=[['Economy','The nation'],['Economy','Your state'],['Economy','Federal budget'],['Energy','Your grid']];
async function open(b,file,query,w,h){const c=await b.newContext({viewport:{width:w,height:h},offline:true});const p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));p.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText));await p.goto(pathToFileURL(path.resolve(file)).href+query);await p.evaluate(()=>{newGame({st:"OH",pt:"D",sd:7,ix:-40,se:"comp",nm:"Dana Whitfield",start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;PRO=null;tab="Office";render()});return{p,c}}
async function inspect(p){const r=await p.evaluate(()=>{const m=document.querySelector('main.view'), sec=m.querySelector('.economic-report'), panel=m.querySelector('.ch76-workspace'),bar=document.querySelector('.cmd'),kpi=sec?.querySelector(':scope>.kpis'), pr=panel?.getBoundingClientRect();return {q:G.n.q,model:JSON.stringify([G,R]),actions:[...m.querySelectorAll('[onclick]')].map(x=>x.getAttribute('onclick')).sort(),panel:!!panel,fragments:panel?.getClientRects().length,panelBounds:pr?[pr.x,pr.top,pr.width,pr.bottom]:null,secWidth:sec?.getBoundingClientRect().width,fold:bar?.getBoundingClientRect().top,overflow:m.scrollWidth-m.clientWidth,kpiVisible:!!kpi,clipped:panel?[...panel.querySelectorAll('.ch76-trend,.ch76-bars')].filter(e=>{const r=e.getBoundingClientRect();return r.right>pr.right+2||r.left<pr.left-2||r.bottom>pr.bottom+2}).length:0};});r.modelHash=hash(r.model);delete r.model;return r;}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/tmp/chromium',headless:true,args:['--no-sandbox']});for(const [w,h] of [[1280,720],[1440,900]])for(const v of ['off','A','B']){
 const query='?ch76=on'+(v==='off'?'':'&ch59=on&ch59v='+v);
 const x=await open(b,base,query,w,h),y=await open(b,candidate,query+'&ch79=on',w,h);
 for(const q of [0,4]){
 if(q===4)for(const {p} of [x,y]){await p.locator('nav button.nv').filter({hasText:'Office'}).first().click();for(let i=0;i<4;i++){await p.getByRole('button',{name:/Advance a quarter/}).click();await p.waitForTimeout(100);}}
 for(const [nav,sub] of routes){
 const rows=[];for(const [mode,{p}] of [['base',x],['candidate',y]]){await p.locator('nav button.nv').filter({hasText:nav}).first().click();await p.locator('main .subnav').first().getByRole('button',{name:sub,exact:true}).click();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(140);const a=await inspect(p);rows.push(a);cases.push({w,h,v,q,nav,sub,mode,...a});if(mode==='candidate'&&w===1280&&v==='A')await p.screenshot({path:path.join(out,q+'-'+nav+'-'+sub.replaceAll(' ','-')+'.png')});}
 const [a,c]=rows;checks.push({w,h,v,q,nav,sub,model:a.modelHash===c.modelHash,actions:JSON.stringify(a.actions)===JSON.stringify(c.actions),overflow:c.overflow<=a.overflow,fullPanel:c.panel&&c.fragments===1&&Math.abs(c.panelBounds[2]-c.secWidth)<3&&c.clipped===0,fold:c.panelBounds[3]<=c.fold+2,kpi:c.kpiVisible});
 }}
 await x.c.close();await y.c.close();console.log('compat',w,v);
 fs.writeFileSync(path.join(out,'partial.json'),JSON.stringify({cases,checks,errors},null,2));
 }
 await b.close();const pass=checks.every(r=>r.model&&r.actions&&r.overflow&&r.fullPanel&&r.fold&&r.kpi)&&!errors.length;fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify({pass,cases,checks,errors},null,2));console.log('pass',pass,checks.length,errors.length);
 if(!pass)process.exit(1)
})().catch(e=>{console.error(e);process.exit(1)})
