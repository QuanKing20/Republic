const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),crypto=require('crypto');
const [base,candidate,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const routes=[['Office','Office'],['Stories','Stories'],['People','People'],['Elections','Elections'],['Legislature','Chamber'],['Draft','Drafting'],['Laws','Laws'],['Executive','Executive'],['Courts','Courts'],['Justice','Justice'],['State','Nation'],['Economy','Economy'],['Energy','Energy'],['News','Press'],['History','History']];
const query='?ch76=on&ch70c=B&ch70h=A&ch67l=A&ch67s=B&ch59=on&ch59v=A&ch57=B&elx=1&ofx=1';
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const sizes=(process.env.SIZES||'1280x720,1440x900,1920x1080,2560x1600').split(',').map(s=>s.split('x').map(Number));
const receipt={query,cases:[],checks:[],errors:[]};
async function inspect(p){return p.evaluate(()=>{
 const m=document.querySelector('main.view'), bar=document.querySelector('.cmd'), stop=bar?.getBoundingClientRect().top||innerHeight, seen=[],fonts={},bad=[],clip=[],text=[];const root=document.querySelector('.shell');
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 for(let n=w.nextNode();n;n=w.nextNode()){let s=n.nodeValue.trim();const el=n.parentElement;if(s.length<2||!el||el.closest('script,style,svg,template,[aria-hidden=true],.sr,.sr-only,.visually-hidden'))continue;
  const c=getComputedStyle(el);if(c.display==='none'||c.visibility==='hidden'||+c.opacity===0)continue;const r=document.createRange();r.selectNodeContents(n);const rs=[...r.getClientRects()];if(!rs.some(x=>x.width>2&&x.height>2&&x.bottom>0&&x.top<stop&&x.right>0&&x.left<innerWidth))continue;
  const size=parseFloat(c.fontSize),family=c.fontFamily.split(',')[0].replaceAll('"','');fonts[family]=(fonts[family]||0)+1;seen.push(size);if(size<12)bad.push({s:s.slice(0,80),size,cls:el.className?.toString().slice(0,80)});
  for(let a=el;a&&a!==root;a=a.parentElement){const cs=getComputedStyle(a),b=a.getBoundingClientRect();if(['hidden','clip'].includes(cs.overflowX)&&rs.some(x=>x.right>b.right+2||x.left<b.left-2)){clip.push({text:s.slice(0,65),cls:a.className?.toString().slice(0,60),width:b.width});break;}}
 }
 const actions=[...m.querySelectorAll('[onclick]')].map(x=>x.getAttribute('onclick')).sort();
 const buttons=[...m.querySelectorAll('button')].filter(e=>e.getClientRects().length).map(e=>({name:e.innerText.trim(),label:e.getAttribute('aria-label'),width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height}));
 return {screen:m.dataset.screen,mainOverflow:m.scrollWidth-m.clientWidth,docOverflow:document.documentElement.scrollWidth-innerWidth,seen:seen.length,small:bad.length,smallExamples:bad.slice(0,12),minFont:Math.min(...seen),fonts,clipCount:clip.length,clip:clip.slice(0,12),controls:buttons.length,unnamed:buttons.filter(b=>!b.name&&!b.label).length,actions,plain:m.innerText,model:JSON.stringify([G,R]),fontsReady:[document.fonts.check('14px "Federalis Sans"'),document.fonts.check('20px "Federalis Serif"')],fontFaceCount:document.fonts.size,loadedFaces:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family+' '+f.weight)};
})}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});receipt.browser=b.version();
for(const [width,height] of sizes){for(const [mode,file,extra] of [['before',base,''],['after',candidate,'&ch79=on'],['off',candidate,'']]){
const c=await b.newContext({viewport:{width,height},offline:true});const p=await c.newPage();p.on('pageerror',e=>receipt.errors.push({mode,width,error:String(e)}));p.on('requestfailed',r=>receipt.errors.push({mode,width,error:r.url()+':'+r.failure()?.errorText}));
await p.goto(pathToFileURL(path.resolve(file)).href+query+extra);
await p.evaluate(()=>{newGame({st:"OH",pt:"D",sd:7,ix:-40,se:"comp",nm:"Dana Whitfield",start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;PRO=null;tab="Office";render()});
for(const [route,label] of routes){await p.locator('nav button.nv').filter({hasText:label}).first().click();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(450);const v=await inspect(p);v.modelHash=hash(v.model);v.textHash=hash(v.plain);delete v.model;delete v.plain;receipt.cases.push({width,height,mode,route,...v});if(mode!=="off"&&(width===1440||width===1280))await p.screenshot({path:path.join(out,mode+'-'+width+'-'+route+'.png'),animations:'disabled'});}
await c.close();}
console.log('completed',width,height);fs.writeFileSync(path.join(out,'partial.json'),JSON.stringify(receipt,null,2));}
for(const before of receipt.cases.filter(r=>r.mode==="before")){const after=receipt.cases.find(r=>r.width===before.width&&r.route===before.route&&r.mode==='after'),off=receipt.cases.find(r=>r.width===before.width&&r.route===before.route&&r.mode==='off');
const tag=before.width+' '+before.route;receipt.checks.push({tag,off:off.textHash===before.textHash&&off.modelHash===before.modelHash&&JSON.stringify(off.fonts)===JSON.stringify(before.fonts)&&off.mainOverflow===before.mainOverflow&&off.clipCount===before.clipCount,actions:after.modelHash===before.modelHash&&JSON.stringify(after.actions)===JSON.stringify(before.actions),overflow:after.mainOverflow<=before.mainOverflow&&after.docOverflow<=before.docOverflow,fonts:after.fontFaceCount>=4&&after.loadedFaces.some(f=>f.includes('Federalis Sans'))&&after.loadedFaces.some(f=>f.includes('Federalis Serif')),readable:after.small===0,clip:after.clipCount<=before.clipCount});}
receipt.pass=receipt.checks.every(x=>x.off&&x.actions&&x.overflow&&x.fonts&&x.readable&&x.clip)&&!receipt.errors.length;fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify(receipt,null,2));await b.close();console.log('PASS',receipt.pass,receipt.checks.length,receipt.errors.length);if(!receipt.pass)process.exit(1);})().catch(e=>{console.error(e);process.exit(1)})
