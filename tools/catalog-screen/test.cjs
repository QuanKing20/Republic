const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']});
try{
const p=await b.newPage({viewport:{width:1360,height:900}}),errors=[];
p.on('pageerror',e=>errors.push(e.message));
await p.goto(pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'review.html'))).href);
assert.equal(await p.locator('#pick option').count(),268);
assert.equal(await p.evaluate(()=>catalog.filter(e=>Array.isArray(e.sk)&&e.sk.length&&new Set(e.order).size===7).length),268);
for(let i=0;i<34;i++){await p.evaluate(i=>gallery(false,i),i);await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));assert.equal(await p.locator("article img").count(),i===33?28:56)}
await p.click('#changes');await p.selectOption('#pick','72');
await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
await p.click('#compact');await p.click('#start');
for(let n=0;n<24;n++){
 await p.waitForSelector('main button:enabled');
 const answer=await p.evaluate(()=>[...document.querySelectorAll('button img')].findIndex(img=>img.getAttribute('src')===src(deck[turn].id,deck[turn].order[turn%2?6:ages.findIndex(age=>document.querySelector("h2").textContent.endsWith(age+"?"))])));
 if(answer<0)console.log(await p.evaluate(()=>[turn,deck[turn].id,document.querySelector("h2").textContent,[...document.images].map(i=>i.src.length),[...deck[turn].order].map(c=>src(deck[turn].id,c).length)]));assert(answer>=0);await p.locator('main button').nth((answer+(n<4?1:0))%4).click()
}
assert.deepEqual(await p.evaluate(()=>[answers.length,answers.filter(a=>a.correct).length,answers.every(a=>new Set(a.options).size===4&&a.compact)]),[24,20,true]);assert.deepEqual(errors,[]);console.log('PASS gallery, blind choices and scoring. Synthetic inputs only.')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
