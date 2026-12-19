'use strict';
const {chromium}=require('playwright'), fs=require('fs'), path=require('path'), {pathToFileURL}=require('url'), crypto=require('crypto');
const [entry,out,mode='safe']=process.argv.slice(2); fs.mkdirSync(out,{recursive:true});
const hash=v=>v==null?null:crypto.createHash('sha256').update(v).digest('hex');
const base='republic.compare12.', keys=['rpsA','rpmA','republic.compare11.rpsA','republic.compare11.rpmA',...['A','1','2','3'].flatMap(k=>[base+'rps'+k,base+'rpm'+k])];
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/tmp/chromium',headless:true,args:['--no-sandbox']});const c=await b.newContext({viewport:{width:1440,height:900}});const a=await c.newPage(),other=await c.newPage(); const url=pathToFileURL(path.resolve(entry)).href+(process.env.REPUBLIC_QUERY||''); const errors=[];for(const p of [a,other]){p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(String(e)));}
const dump=async p=>Object.fromEntries(Object.entries(await p.evaluate(ks=>Object.fromEntries(ks.map(k=>[k,localStorage.getItem(k)])),keys)).map(([k,v])=>[k,hash(v)]));
const state=()=>a.evaluate(()=>JSON.stringify([G,R])).then(hash);
const live=()=>a.evaluate(()=>G?.me?.nm);
const btn=(p,k)=>p.locator('button[onclick="mnLoad(\''+k+'\')"]');
const archive=async p=>{await p.getByRole('button',{name:'Main menu',exact:true}).click();await p.getByRole('button',{name:/Save & load/}).click();await btn(p,"2").waitFor();};
async function init(kind){
 await other.goto(url); await other.evaluate(()=>{newGame({st:'TX',pt:'R',sd:883,ix:40,se:'comp',nm:'Another Tab',start:'office',pri:['edu','hlt']});G.intro=0;MN.on=0;PRO=null;tab='Office';render()});
 await a.goto(url); await a.evaluate(({kind,keys,base})=>{
 for(const k of keys)localStorage.removeItem(k);
 const newCareer=(nm,sd)=>{newGame({st:'OH',pt:'D',sd,ix:-40,se:'comp',nm,start:'office',pri:['edu','hlt']});G.intro=0;MN.on=0;PRO=null;tab='Office';render()};
 const write=k=>{localStorage.setItem(base+'rps'+k,saveText());localStorage.setItem(base+'rpm'+k,JSON.stringify(metaOf()))};
 newCareer('Target Career',880);write('2');
 newCareer('Protected Career',881);write('3');
 if(kind==='full'||kind==='target') {newCareer('Third Archive',884);write('1')}
 if(kind==='orphan')localStorage.setItem(base+'rpm1','orphan-meta');
 newCareer('Current Career',882);write('A');
 localStorage.setItem('rpsA','production-payload-sentinel'); localStorage.setItem('rpmA','production-meta-sentinel'); localStorage.setItem('republic.compare11.rpsA','older-payload-sentinel');localStorage.setItem('republic.compare11.rpmA','older-meta-sentinel');
 },{kind,keys,base});
}
const rows=[];
for(const kind of ['stale','full','target','orphan','empty']){
 await init(kind); await archive(a); await btn(a,kind==='target'?'3':'2').click();
 const label=await a.getByRole('button',{name:/Save this career to Slot/}).allTextContents();
 const fullText=(await a.locator('body').innerText()).slice(-1800);
 if(kind==='stale'){
  await archive(other); await other.locator('button[onclick="sv(\'1\')"]').click();
  await other.waitForTimeout(80);
 }
 const prior=await dump(a),before=await state();let clicked=false;
 if(label.length){await a.getByRole('button',{name:/Save this career to Slot/}).click();clicked=true}
 await a.waitForTimeout(100); const after=await dump(a),next=await state(),name=await live();const changes=keys.filter(k=>prior[k]!==after[k]);const prompt=(await a.getByRole('heading',{name:'Replace your current career?'}).count())>0;const notice=(await a.locator('body').innerText()).slice(-1400);
 let pass=kind==='empty'?name==='Target Career'&&changes.every(k=>[base+'rps1',base+'rpm1'].includes(k))&&changes.includes(base+'rps1'):prompt&&before===next&&changes.length===0;
 await a.screenshot({path:path.join(out,kind+'.png')});
 let recovery=null;
 if(mode==='safe'&&['full','target'].includes(kind)){
  const dl=a.waitForEvent('download');await a.getByRole('button',{name:'Export this career to file'}).click();const downloaded=await dl;
  const contents=JSON.parse(fs.readFileSync(await downloaded.path(),'utf8'));
  const exportOk=contents.G.me.nm==='Current Career'&&JSON.stringify(await dump(a))===JSON.stringify(prior)&&await state()===before;
  await a.getByRole('button',{name:'Cancel: keep my career'}).click();
  const cancelOk=await state()===before&&JSON.stringify(await dump(a))===JSON.stringify(prior);
  await btn(a,kind==='target'?'3':'2').click();await a.getByRole('button',{name:'Load that save without saving'}).click();
  const loadOk=await live()===(kind==='target'?'Protected Career':'Target Career')&&JSON.stringify(await dump(a))===JSON.stringify(prior);
  recovery={exportOk,cancelOk,loadOk};pass=pass&&Object.values(recovery).every(Boolean);
 }
 rows.push({kind,label:label[0]||null,clicked,changes,prompt,name,stateUnchanged:before===next,pass,recovery,notice:notice.slice(0,600),fullText:fullText.slice(0,600)});
}
const receipt={mode,query:process.env.REPUBLIC_QUERY||'',browser:b.version(),fixture:'seeded disposable careers; actual archive, load confirmation and second-tab Save here controls; no real owner data',rows,errors,pass:rows.every(r=>r.pass)&&!errors.length};fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt,null,2));await b.close();if(mode==='safe'&&!receipt.pass)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
