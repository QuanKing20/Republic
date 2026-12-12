const pw=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {newGame}=require(path.resolve('tests/harness'));
const incoming=newGame('CA','R',123).run('saveText()');
(async()=>{
for(const name of ['webkit','firefox','chromium']){
 const root=fs.mkdtempSync('/tmp/profile-'),net=[],errors=[];
 const open=async()=>{
 const ctx=await pw[name].launchPersistentContext(root,{offline:name!=='webkit',viewport:{width:1440,height:900}});
 if(name==='webkit') await ctx.route(/^https?:/i,r=>{net.push(r.request().resourceType());return r.abort()});
 ctx.on('request',r=>{if(/^https?:/i.test(r.url()))net.push('http')});
 const p=ctx.pages()[0]||await ctx.newPage();
 p.on('pageerror',e=>errors.push(e.message));
 p.on('websocket',()=>net.push('ws'));
 p.setDefaultTimeout(6000);
 await p.goto(pathToFileURL(path.resolve('dist/Republic/index.html')).href);
 return {ctx,p};
 };
 let {ctx,p}=await open();
 try{
 const version=ctx.browser().version();
 const before=await p.evaluate(()=>{newGame({st:'OH',pt:'D',sd:21,se:'comp',nm:'Dana Whitfield',age:36,bg:'teacher',pri:['edu','hlt'],start:'office'});G.intro=0;MNU=1;render();return saveText()});
 const pick=async text=>p.locator('#imp').setInputFiles({name:'A & B.json',mimeType:'application/json',buffer:Buffer.from(text)});
 await pick(incoming);
 await p.getByText('Replace your current career?').waitFor();
 await p.waitForFunction(()=>document.images.length&&[...document.images].every(i=>i.complete&&i.naturalWidth));
 const portraits=await p.evaluate(async()=>{await Promise.all([...document.images].map(img=>img.decode()));return document.images.length});
 const images=fs.readdirSync('dist/Republic/assets',{recursive:true}).filter(f=>f.endsWith('.webp'));
 assert.equal(images.length,514);
 await p.evaluate(async paths=>{for(let i=0;i<paths.length;i+=12)await Promise.all(paths.slice(i,i+12).map(src=>{const img=new Image();img.src='assets/'+src;return img.decode().catch(()=>{throw Error(src)})}))},images);
 await p.screenshot({path:name+'-confirm.png'});
 await p.getByText('Cancel: keep my career').click();
 assert.ok(before===await p.evaluate(()=>saveText()));
 await pick('{');
 await p.getByText('Import this file without saving').click();
 await p.getByText(/could not be read/).first().waitFor();
 assert.ok(before===await p.evaluate(()=>saveText()));
 await pick(incoming);
 await p.getByText('Import this file without saving').click();
 await p.waitForFunction(()=>G.home==='CA'&&!MN.on);
 const saved=await p.evaluate(()=>{for(let i=0;i<8;i++)tick(1);sv('1',1);return saveText()});
 await ctx.close();({ctx,p}=await open());
 assert.ok(saved===await p.evaluate(()=>{ld('1');return saveText()}));
 assert.deepEqual(net,[]);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({name,version,portraits,webp:images.length,offline:name!=='webkit',httpBlocked:true,net,errors,cancel:true,malformed:true,retry:true,restartEqual:true,length:saved.length}));
 }catch(e){console.error(name,e.message.slice(0,350),errors.slice(0,1));process.exitCode=1}finally{await ctx.close();fs.rmSync(root,{recursive:true,force:true})}
}
})().catch(e=>{console.error(e.message.slice(0,400));process.exitCode=1});
