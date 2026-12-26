'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const vm=require('node:vm'), http=require('node:http'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const inventory='tools/runtime-profile/inventory.json', launcher='tools/runtime-profile/launch.cjs';
function safe(k) {
  if (!/^[A-Za-z0-9_. /-]+$/.test(k) || k.split('/').some(x=>!x||x.startsWith('.')||/[. ]$/.test(x))) throw Error('Invalid package path');
  return k;
}
function read(root,k){
  let p=root;
  for(const part of safe(k).split('/')){
    p=path.join(p,part);
    if(fs.lstatSync(p).isSymbolicLink())throw Error('Symlink in preview');
  }
  return fs.readFileSync(p);
}
function audit(root,overlay={}) {
  const get=k=>overlay[k]??read(root,k);
  const raw=get(inventory), source=get(launcher).toString(), manifest=JSON.parse(raw);
  const missing=new Set(), stale=[], omitted=[], syntax=[], refs=new Set();
  const pin=source.match(/const INVENTORY_SHA\s*=\s*"([a-f0-9]{64})"/)?.[1];
  function add(base,v){
    if(!v||/^(?:#|data:|blob:|https?:|\/\/)/i.test(v))return;
    const url=new URL(v,'http://localhost/'+base);
    if(url.origin!=='http://localhost')return;
    refs.add(safe(decodeURIComponent(url.pathname.slice(1))));
  }
  const page=get('index.html').toString().replace(/<!--[\s\S]*?-->/g,'');
  for(const [t] of page.matchAll(/<(?:script|link|img|source)\b[^>]*>/gi)){
    const m=t.match(/\s(?:src|href)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
    if(m)add('index.html',m[1]||m[2]||m[3]);
  }
  const hashes={...manifest};
  for(const k of new Set([...Object.keys(manifest),...refs])){
    let b;
    try{b=get(k)}catch(e){if(e.code!=='ENOENT')throw e;missing.add(k);continue}
    const hash=sha(b);
    if(Object.hasOwn(manifest,k)&&manifest[k]!==hash)stale.push(k);
    if(k.endsWith('.css')){
      for(const m of b.toString().replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi))add(k,m[1].trim());
    }
    if(k==='src/scenes.js'){
      const list=b.toString().match(/const OPTIONAL_SCENE_KEYS\s*=\s*(\[[^\]]*\])/);
      if(list)for(const name of JSON.parse(list[1])){
        if(!/^[a-z0-9-]+$/.test(name))throw Error('Invalid scene key');
        refs.add('assets/scenes/'+name+'.webp');
      }
    }
    if(k.endsWith('.js')){try{new vm.Script(b.toString(),{filename:k})}catch{syntax.push(k)}}
    hashes[k]=hash;
  }
  for(const k of refs)if(!Object.hasOwn(manifest,k)){
    try {hashes[k]=sha(get(k));omitted.push(k)}catch(e){if(e.code!=='ENOENT')throw e;missing.add(k)}
  }
  const result={files:Object.keys(manifest).length,refs:refs.size,stale,omitted,missing:[...missing],syntax,pinOK:pin===sha(raw)};
  result.ok=result.pinOK&&![stale,omitted,syntax,result.missing].some(a=>a.length);
  return {result,hashes,source,pin,refs};
}
function prepare(root,out){
  const {result,hashes,source,pin}=audit(root);
  fs.mkdirSync(out,{recursive:true});
  if(!result.ok&&pin&&!result.missing.length&&!result.syntax.length){
    const data=JSON.stringify(Object.fromEntries(Object.entries(hashes).sort(([a],[b])=>a<b?-1:a>b?1:0)),null,2)+'\n';
    fs.writeFileSync(path.join(out,'inventory.json'),data);
    fs.writeFileSync(path.join(out,'launch.cjs'),source.replace(pin,sha(data)));
  }
  return result;
}
function candidate(out){
  if(!fs.existsSync(path.join(out,'inventory.json')))return {};
  return Object.fromEntries([inventory,launcher].map(k=>[k,fs.readFileSync(path.join(out,path.basename(k)))]));
}
async function verify(root,out,browser,changes,exercise){
  const before=audit(root).result;
  const overlay=changes??candidate(out);
  const {result,refs,hashes}=audit(root,overlay);
  const rec={before,after:result,proposal:!!overlay[inventory],http:0,browser:'unavailable'};
  if(!result.ok)return rec;
  // Independent local server. Do not execute downloaded launcher or PR tests on the host.
  const types={'.css':'text/css','.js':'application/javascript','.html':'text/html','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.json':'application/json'};
  const server=http.createServer((req,res)=>{
    try{
      const k=decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1));
      if(!Object.hasOwn(hashes,k))throw Error();
      const bytes=Object.hasOwn(overlay,k)?Buffer.from(overlay[k]):read(root,k);
      if(sha(bytes)!==hashes[k])throw Error();
      res.writeHead(200,{'Content-Type':types[path.extname(k)]||'application/octet-stream',
        'Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"});
      res.end(bytes);
    }catch{res.writeHead(404);res.end()}
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port;
  try{
    for(const k of refs){
      const r=await fetch(url+'/'+k,{redirect:'error'});
      assert.ok(r.ok&&sha(Buffer.from(await r.arrayBuffer()))===hashes[k],k);
      rec.http++;
    }
    if(browser){
      let b;
      try{
        b=await browser.launch();
        const context=await b.newContext({viewport:{width:1440,height:900},serviceWorkers:'block',acceptDownloads:false});
        await context.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
        const page=await context.newPage();
        let errors=0;
        page.on('pageerror',()=>errors++);
        page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors++});
        const times=[];
        for(const width of [1440,1280]){
          await page.setViewportSize({width,height:width===1440?900:720});
          const start=performance.now();
          await page.goto(url+'/index.html?storage=idb&saveworker=1&tfui=1&pid75=1&ch80=1&ch79=on&ch76=on&ch70c=B&ch70h=A&ch67l=A&ch67s=B&ch59=on&ch59v=A&elx=1&ofx=1&ch89=1&ch57cat=1&ch92=1&ch94=1&ch95=1&ch96=1&ch97=1&ch98=1&ch100=1&ch101=1&ch102=1&ch103=1&ch104=1&ch105=1&ch106=1&ch107=1&ch109=1&techsave=1',{timeout:25000});
          await page.getByRole('button',{name:/new career/i}).first().waitFor({timeout:10000});
          await page.evaluate(()=>document.fonts.ready.then(()=>true));
          times.push(Math.round(performance.now()-start));
          await page.screenshot({path:path.join(out,'menu-'+width+'.png'),timeout:12000});
          if(exercise)await exercise(page,out,width);
          if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))errors++;
        }
        rec.menuMs=times;rec.errors=errors;rec.browser=errors?'failed':'passed';
      }catch(e){rec.browser='failed';fs.writeFileSync(path.join(out,'browser.log'),String(e).slice(0,1500))}
      finally{if(b)await b.close()}
    }
    return rec;
  }finally{server.close();server.closeAllConnections()}
}
module.exports={audit,prepare,verify,read,safe,sha,inventory,launcher};
