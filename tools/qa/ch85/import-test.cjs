const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),crypto=require('crypto');
const [entry,out,expected='safe']=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const digest=s=>s==null?null:crypto.createHash('sha256').update(s).digest('hex');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/tmp/chromium',headless:true,args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1440,height:900}});p.setDefaultTimeout(6000);const errors=[];p.on('pageerror',e=>errors.push(String(e)));const results=[];
const keys=['rpsA','rpmA','federalis.compare11.rpsA','federalis.compare11.rpmA',...['A','1','2','3'].flatMap(k=>['federalis.compare12.rps'+k,'federalis.compare12.rpm'+k])];
const snapshot=async()=>Object.fromEntries(Object.entries(await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),keys)).map(([k,v])=>[k,digest(v)]));
const state=()=>p.evaluate(()=>JSON.stringify([G,R])).then(digest);
async function setup(kind){
 await p.goto(pathToFileURL(path.resolve(entry)).href);await p.evaluate(({keys,kind})=>{
  for(const k of keys)localStorage.removeItem(k);
  newGame({st:'OH',pt:'D',sd:85,ix:-40,se:'comp',nm:'Historical Career',start:'office',pri:['edu','hlt']});
  const old=saveText(),meta=JSON.stringify(metaOf());
  localStorage.setItem('federalis.compare11.rpsA',kind==='corrupt'?'not a career':kind==='packed'?packText(old):old);localStorage.setItem('federalis.compare11.rpmA',meta);
  localStorage.setItem('rpsA','production-career-sentinel');localStorage.setItem('rpmA','production-meta-sentinel');
  newGame({st:'CA',pt:'R',sd:86,ix:40,se:'comp',nm:'Current Career',start:'office',pri:['edu','hlt']});G.intro=0;MN.on=0;PRO=null;tab='Office';render();
  localStorage.setItem('federalis.compare12.rpsA',saveText());localStorage.setItem('federalis.compare12.rpmA',JSON.stringify(metaOf()));
  if(kind==='full')for(const k of ['1','2','3']){localStorage.setItem('federalis.compare12.rps'+k,saveText());localStorage.setItem('federalis.compare12.rpm'+k,JSON.stringify(metaOf()))}
  if(kind==='orphan')localStorage.setItem('federalis.compare12.rpm1','orphan-metadata-sentinel');
  if(kind==='duplicate')localStorage.setItem('federalis.compare12.rps1',old);
  if(kind==='quota'){const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='federalis.compare12.rps1')throw new DOMException('Test quota failure','QuotaExceededError');return original.call(this,k,v)};}
 },{keys,kind});
}
for(const kind of ['collision','full','corrupt','orphan','packed','duplicate','quota']){
 await setup(kind);const before=await snapshot(),beforeState=await state();
 await p.keyboard.press('Alt+g');await p.locator('#prev-import-btn').click();await p.locator('.prev-slot').first().click();await p.waitForTimeout(150);
 const after=await snapshot(),afterState=await state(),note=await p.locator('.prev-import-note').textContent(),dialogOpen=await p.locator('#designs').evaluate(e=>e.open);
 const changed=keys.filter(k=>before[k]!==after[k]);const target=kind==='orphan'?'2':'1';
 const protectedKeys=keys.filter(k=>k!=='federalis.compare12.rps'+target);
 const protection=protectedKeys.every(k=>before[k]===after[k]);const imported=after['federalis.compare12.rps'+target]===before['federalis.compare11.rpsA'];const blocked=changed.length===0;
 const pass=beforeState===afterState&&protection&&dialogOpen&&((['full','corrupt','quota','duplicate'].includes(kind))?blocked:imported&&changed.length===1);
 let archive=null;if(expected==='safe'&&['collision','orphan','packed','duplicate'].includes(kind)){await p.getByRole('button',{name:'Open career archive'}).click();const visible=(await p.locator('body').innerText()).includes('Historical Career');await p.locator('button[onclick="mnLoad(\''+target+'\')"]').click();await p.waitForTimeout(100);const cancel=p.getByRole('button',{name:/Cancel/}).last();await cancel.click();archive={visible,cancelStateUnchanged:await state()===beforeState,unchangedAfterCancel:JSON.stringify(await snapshot())===JSON.stringify(after)};await p.locator('button[onclick="mnLoad(\''+target+'\')"]').click();await p.getByRole('button',{name:/Load that save without saving/}).click();archive.loadedHistorical=(await p.evaluate(()=>G.me.nm))==='Historical Career';archive.noWriteOnLoad=JSON.stringify(await snapshot())===JSON.stringify(after);}
 await p.screenshot({path:path.join(out,kind+'.png')});results.push({kind,changed,protection,imported,blocked,dialogOpen,note,stateUnchanged:beforeState===afterState,archive,pass:pass&&(!archive||Object.values(archive).every(Boolean))});
}
await b.close();let receipt={expected,browser:'Chromium',fixture:'disposable genuine seeded careers, real modal/import/load/cancel clicks; no actual owner data',errors,results,pass:results.every(r=>r.pass)&&!errors.length};fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt,null,2));if(expected==='safe'&&!receipt.pass)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
