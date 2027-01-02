"use strict";
// Fixed Senate nominees. --flows records simulated blocs instead of external transfers.
const fs=require("fs"),path=require("path"),assert=require("node:assert/strict");
const {Worker,isMainThread,workerData,parentPort}=require("worker_threads");
const dir=path.resolve(process.argv[2]||"../Federalis-Campaign-QA");
process.env.FEDERALIS_ENGINE ||= path.join(dir,"desktop-preview");
const {load,states,ROOT}=require("./senate.cjs");
function experiment(cfg){
 startFresh();newGame(cfg);G.intro=0;G.mm=[];
 const yr=[2028,2030,2032].find(y=>G.USS.some(m=>m.st===cfg.st&&m.cls===clsOf(y)));
 const c=G.camp=buildContest("uss",yr);
 G.run="uss";c.fl=1;c.ph="gen";c.ind=null;
 const opponent=cfg.pt==="D"?"R":"D";
 c.nom[cfg.pt]=G.me;c.nom[opponent]=c.hop[opponent][0];
 cs(c,G.me);cs(c,c.nom[opponent]);
 G.cap=4;G.cash=(cfg.exact?1:1.01)*adAmt(c,1,"nat");const cash=Object.getOwnPropertyDescriptor(G,"cash");
 const snapshot=structuredClone(G),seed=R,lean=c.dl*(cfg.pt==="D"?1:-1);
 const rows=[];
 for(const action of ["hold","fund","endorse","ally","record","contrast","moderate","combined","repeat"]){
   G=structuredClone(snapshot);Object.defineProperty(G,"cash",cash);R=seed;
   const C=G.camp,player=G.me,stock=C.cs[0],opening=G.cash;
   let accepted=false,backfire=false,asked=false,raised=0,spent=0;
   if(action==="moderate")player.ideo=cfg.pt==="D"?-.08:.08;
   if(action==="fund"||action==="combined"){fund();raised=G.cash-opening}
   if(action==="ally"||action==="endorse"||action==="combined"){
     const target=endTargets().find(t=>!endRival(C,who(t.id)));
     if(target){asked=true;if(action==="ally")who(target.id).rel=20;askEnd(target.id);accepted=!!stock.el?.includes(target.id)}
   }
   if(["record","contrast","combined"].includes(action)){
     const before=G.cash;adBuy(action==="contrast"?"att":"rec",1,"nat");spent=before-G.cash;
     if(cfg.exact&&action!=="combined"&&Math.abs(G.cash)>1e-8)throw Error("Incorrect exact change");
     if(spent<=0)throw Error("Ad rejected "+msg);
     backfire=msg.includes("backfired");
   }
   const before=shareOf(C,{}).V[cfg.pt]*100;
   blitz(C);
   const result=shareOf(C,{}),share=result.V[cfg.pt]*100;
   if(!Number.isFinite(share)||share<0||share>100)throw Error("share");
   const transfer=p=>share+(100-share)*p;
   rows.push({state:cfg.st,seed:cfg.sd,party:cfg.pt,year:yr,lean,action,ideology:player.ideo,asked:+asked,accepted:+accepted,backfire:+backfire,raised,spent,before,share,
   aboveLean:share-(50+lean/2),win:+(share>50),...(cfg.flows?result.flow:{win2:+(transfer(.02)>50),win5:+(transfer(.05)>50),win10:+(transfer(.1)>50)})});
 }
 const check=rows.pop();
 if(check.share!==rows[0].share||check.before!==rows[0].before)throw Error("baseline changed");
 return rows.map(x=>({...x,delta:x.share-rows[0].share,flip:x.win-rows[0].win}));
}
if(!isMainThread){
 const g=load();const rows=[];
 for(const cfg of workerData)rows.push(...g.run("("+experiment.toString()+")(__qaData)",cfg));
 parentPort.postMessage(rows);
}else{
 const pin=require(path.join(ROOT,"tools/runtime-profile/launch.cjs")).start(ROOT,{desktop:true,testPort:31220}).receipt;
 const jobs=states.slice(0,process.argv.includes("--smoke")?1:50).map(([st])=>Array.from({length:5},(_,j)=>["D","R"].map(pt=>({st,pt,flows:process.argv.includes('--flows'),exact:process.argv.includes("--exact"),sd:71201+j,nm:"Jordan Ellis",age:42,ix:pt==="D"?-32:32,start:"office",se:"comp",bg:"teacher",pri:["edu","hlt"]}))).flat());
 const rows=[],total=jobs.length;
 async function worker(){while(jobs.length){
   const batch=jobs.shift();
   const result=await new Promise((ok,no)=>{const w=new Worker(__filename,{workerData:batch});w.once("message",ok);w.once("error",no);w.once("exit",code=>no(Error("exit "+code)))});
   rows.push(...result);console.log(batch[0].st,rows.length);
 }}
 Promise.all(Array.from({length:5},worker)).then(()=>{
  assert.equal(rows.length,total*80);
  if(total===1){console.log(rows.slice(0,7).map(x=>[x.action,x.ideology,x.share,x.delta]));return}
  rows.sort((a,b)=>a.state.localeCompare(b.state)||a.seed-b.seed||a.party.localeCompare(b.party));
  fs.writeFileSync(path.join(dir,"results.json"),JSON.stringify({pin,rows}));
  const headers=Object.keys(rows[0]);
  fs.writeFileSync(path.join(dir,"races.csv"),[headers.join(","),...rows.map(r=>headers.map(k=>r[k]).join(","))].join("\n")+"\n");
 });
}
