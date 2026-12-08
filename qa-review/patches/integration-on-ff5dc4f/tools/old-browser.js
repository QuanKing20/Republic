// Import genuine old-version saves into the packaged build in a real browser (file://, offline) through the game's own load path, play on, and check the interface renders.
const { chromium, firefox, webkit } = require("/home/user/Republic/node_modules/playwright");
const path=require("path"),fs=require("fs");const dir=path.resolve(process.argv[2]),saves=path.resolve(process.argv[3]);
(async()=>{for(const [name,type] of [["chromium",chromium],["firefox",firefox],["webkit",webkit]]){
  const b=await type.launch(),ctx=await b.newContext({viewport:{width:1440,height:900},offline:true});
  for(const f of fs.readdirSync(saves).filter(x=>/OHD4|TXR9/.test(x)).sort()){
    const p=await ctx.newPage(),errs=[];p.on("pageerror",e=>errs.push(e.message.slice(0,120)));
    await p.goto("file://"+path.join(dir,"index.html"));await p.waitForTimeout(200);
    const text=fs.readFileSync(path.join(saves,f),"utf8");
    const r=await p.evaluate(t=>{const ok=loadText(t);if(!ok)return{ok:false,msg:String(window.msg)};render();for(let i=0;i<8;i++)tick(1);render();return{ok:true,q:G.n.q,v:JSON.parse(saveText()).v,body:document.body.innerText.length}},text);
    console.log(name.padEnd(8),f.padEnd(14),JSON.stringify(r),"pageerrors",errs.length);await p.close();}
  await b.close();}})();
