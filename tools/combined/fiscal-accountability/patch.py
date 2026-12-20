"""Source-only V12 federal budget candidate. Do not launch until security hold cleared."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1])
pins={
 'src/econui.js':'24e1e95f2908714d8e3e01664707b5b82ad85ce962f93369f53740705537c3fb',
 'src/fiscal.js':'212ccd7297b87832d928d2ff97127c107308542d64922fa6abce0f1e2cb6dfaa',
 'src/ui4.css':'ee0ac6dd1ad2d6474eabcfe36b389169f0c952033a77f9b4e1c2e6d064a79847',
 'tools/runtime-profile/inventory.json':'8bb391cb376c17de664b3c486fb49fc56714b30ae2fc518a50c0a4cea540e9f7',
 'tools/runtime-profile/launch.cjs':'17efba594619e3fe5be60a70a7e79c73e7a7f6c9c841b91337861bdc77fc4f52'
}
for n,h in pins.items():assert hashlib.sha256((root/n).read_bytes()).hexdigest()==h, "Wrong input: "+n
def sub(s,a,b):
 assert s.count(a)==1,(a[:70],s.count(a))
 return s.replace(a,b)
def edit(n,fn):
 p=root/n;p.write_text(fn(p.read_text()))
def fiscal(s):
 return sub(s,'function fedNet(b){const h=h0();let t=0;for(const p of b.p){try{t+=PROV[p.t].stat?PROV[p.t].stat(h,p):0}catch(e){}}return t}',r'''// Approximate national direct annual cost per resident, not a home-state estimate.
 // The estimate is a voting/agenda heuristic, not a behavioral revenue forecast.
function fedNet(b){
 const h=natView(h0()),pop=h.pop,F=G.F,states=Object.values(G.S);
 let t=0,df=F?.dfx||1;
 if(!(pop>0))return 0;
 for(const p of b.p){
  if(p.t==="defense"){
   const next=cl(df*(1+p.d/100),.6,1.9);
   if(F&&Number.isFinite(F.gdp))t+=FSH.def*F.gdp*(next-df)*(1-.6*(F.cons||0))*1000/pop;
   df=next;continue;
  }
  if(p.t==="tax"){
   const k=FTK[p.k];
   // fedRev collects inc, pay, corp and exc; no separate property-tax receipt.
   if(["inc","corp","exc"].includes(k)){
    for(const s of states){
     const rate=s.ftx?.[k],v=Number.isFinite(rate)?cl(rate+p.d,0,60)-rate:0;
     t-=s.pop/pop*v/100*y(s)*FB[k]*(k==="corp"?s.inv:1);
    }
   }
   continue;
  }
  try{const cost=PROV[p.t]?.stat?.(h,p);if(Number.isFinite(cost))t+=cost}catch(e){}
 }
 return t
}''')
edit('src/fiscal.js',fiscal)
def econ(s):
 a=s.index('function ecFed(){');b=s.index('// ---- bill analysis',a)
 old=s[a:b]
 first=old.index(' const pres=')
 tail=old[first:]
 tail=sub(tail,'${kpi("Deficit",bn(o.tot-r.tot),f1(F.def)+"% of GDP",F.def>7?"bad":"")}','${kpi(balance>=0?"Deficit":"Surplus",fiscalMoney(Math.abs(balance)),fiscalPercent(Math.abs(balance),P)+" of GDP",balance/P>.07?"bad":"")}')
 tail=sub(tail,'${kpi("Revenue",bn(r.tot),f1(r.tot/P*100)+"% of GDP")}${kpi("Outlays",bn(o.tot),f1(o.tot/P*100)+"% of GDP")}','${kpi("Revenue",fiscalMoney(r.tot),fiscalPercent(r.tot,P)+" of GDP")}${kpi("Outlays",fiscalMoney(o.tot),fiscalPercent(o.tot,P)+" of GDP")}')
 tail=sub(tail,'${sd?`<div class="c"','${sd?.l==="F"?`<div class="c"')
 tail=sub(tail,'<div class="cols"><div><div class="c"><h3>${ic("coin",14)} Where the money comes from</h3>${rv.map((x,i)=>bar(x[0],x[1],EC[i%6])).join("")}<p class="m">Taxes shown are what households and firms actually paid in the economy model, so tax changes move the budget and the economy together. Federal tax laws change federal rates; they no longer touch state budgets.</p></div>\n <div class="c"><h3>${ic("laws",14)} Where it goes</h3>${ou.map((x,i)=>bar(x[0],x[1],EC[(i+2)%6])).join("")}<p class="m">Mandatory programs follow demographics and wages; discretionary levels follow the budget cycle. Interest follows the debt and market yields (${f1(n.r+n.tp)}%).</p></div></div>', '''${fiscalBalanceH(r.tot,o.tot,P)}
 <div class="cols"><div>${fiscalLedgerH("Revenue sources",rv,r.tot,P,scale,"Receipts from the modeled tax bases. Negative revenue denotes a net reduction in receipts.")}
 ${fiscalLedgerH("Spending and obligations",ou,o.tot,P,scale,"Including recorded one-off costs at their quarterly annualized rate. Debt interest follows borrowing and market yields.")}</div>''')
 helpers=r'''// Signed ledger rows reconcile to the actual engine totals, including small and one-off entries.
const fiscalMoney=v=>!Number.isFinite(v)?"Not recorded":(v<0?"−":"")+(Math.abs(v)>=1000?"$"+(Math.abs(v)/1000).toFixed(2)+"T":"$"+(Math.abs(v)<10?Math.abs(v).toFixed(2):Math.abs(v).toFixed(1))+"B");
const fiscalPercent=(v,P)=>Number.isFinite(v)&&Number.isFinite(P)&&P>0?(v/P*100).toFixed(2)+"%":"—";
const fiscalRows=(x,fields)=>{
 const rows=fields.map(([key,label])=>({key,label,value:Number.isFinite(x[key])?x[key]:null}));
 const sum=rows.reduce((a,r)=>a+(r.value??0),0),gap=x.tot-sum;
 if(Number.isFinite(gap)&&Math.abs(gap)>1e-6)rows.push({key:"unreconciled",label:"Unreconciled difference",value:gap});
 return rows
};
function fiscalScale(rows){return Math.max(1,...rows.map(r=>Math.abs(r.value??0)))}
function fiscalLedgerH(title,rows,total,P,scale,note){
 return `<section class="c fiscal-ledger"><header><h3>${esc(title)}</h3><b>${fiscalMoney(total)}</b></header>
 <div class="fiscal-scale" aria-hidden="true"><span>−${fiscalMoney(scale)}</span><span>0</span><span>+${fiscalMoney(scale)}</span></div>
 ${rows.map(r=>{const width=r.value===null?0:Math.min(50,Math.abs(r.value)/scale*50),neg=r.value<0;return `<div class="fiscal-row" data-fiscal-key="${r.key}"><span>${esc(r.label)}</span><strong>${fiscalMoney(r.value)}<small>${fiscalPercent(r.value,P)} of GDP</small></strong><div class="fiscal-track" aria-hidden="true"><i class="${neg?"negative":"positive"}" style="width:${width}%;${neg?"right":"left"}:50%"></i></div></div>`}).join("")}
 <p class="m">${esc(note)} All line items share the same signed scale. Amounts are annualized, not accumulated fiscal-year expenditures.</p></section>`
}
function fiscalBalanceH(revenue,outlays,P){
 const mx=Math.max(1,Math.abs(revenue),Math.abs(outlays)),gap=outlays-revenue;
 return `<section class="c fiscal-balance"><h3>Budget balance</h3><div class="fiscal-balance-body"><div><span>Revenue</span><b>${fiscalMoney(revenue)}</b><div class="fiscal-total-track" aria-hidden="true"><i style="width:${Math.max(0,revenue)/mx*100}%"></i></div></div><div><span>Outlays</span><b>${fiscalMoney(outlays)}</b><div class="fiscal-total-track costs" aria-hidden="true"><i style="width:${Math.max(0,outlays)/mx*100}%"></i></div></div><div class="fiscal-balance-result"><span>${gap>0?"Borrowing gap":gap<0?"Surplus":"Balanced"}</span><b>${fiscalMoney(Math.abs(gap))}</b><small>${fiscalPercent(Math.abs(gap),P)} of GDP · annualized</small></div></div></section>`
}
function ecFed(){const F=G.F,r=F.rev,o=F.out,P=F.gdp,n=G.n;
 const rv=fiscalRows(r,[["inc","Individual income taxes"],["pay","Payroll taxes"],["corp","Corporate taxes"],["exc","Excise and consumption taxes"],["tar","Tariffs (customs)"],["pol","New laws’ net revenue"]]),
 ou=fiscalRows(o,[["ss","Social Security"],["mc","Medicare"],["gr","Grants to states"],["def","Defense"],["om","Other mandatory"],["nd","Nondefense discretionary"],["int","Net interest on debt"],["pol","New laws’ programs"],["bp","One-off costs and back pay"]]),
 H=(n.hist||[]).slice(-60),qs=H.map(x=>qlab(x[0])),sd=G.ex&&G.ex.sd,scale=fiscalScale([...rv,...ou]),balance=o.tot-r.tot;
'''
 return s[:a]+helpers+tail+s[b:]
edit('src/econui.js',econ)
def css(s):
 return s+'''
/* Signed federal accounts; one chart scale, readable monetary labels and visible zero line. */
.view[data-screen="Economy"] .fiscal-balance,.view[data-screen="Economy"] .fiscal-ledger{padding:16px;min-width:0}
.view[data-screen="Economy"] .fiscal-balance h3,.view[data-screen="Economy"] .fiscal-ledger h3{font:600 21px/1.3 var(--serif);color:#f0e2c5;margin:0 0 10px}
.view[data-screen="Economy"] .fiscal-balance-body{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.view[data-screen="Economy"] .fiscal-balance-body>div{display:grid;gap:7px;min-width:0;padding:12px;background:#192633;border-top:2px solid #ad986f}
.view[data-screen="Economy"] .fiscal-balance-body span,.view[data-screen="Economy"] .fiscal-balance-body small{font-size:13px;color:#c7d3dd;overflow-wrap:anywhere}
.view[data-screen="Economy"] .fiscal-balance-body b{font:600 25px/1.2 var(--serif);color:#f2e8d4;font-variant-numeric:tabular-nums}
.view[data-screen="Economy"] .fiscal-total-track{height:8px;background:#334252;border-radius:3px;overflow:hidden}
.view[data-screen="Economy"] .fiscal-total-track i{height:100%;display:block;background:#83bea4}
.view[data-screen="Economy"] .fiscal-total-track.costs i{background:#d4ab72}
.view[data-screen="Economy"] .fiscal-ledger header{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:8px}
.view[data-screen="Economy"] .fiscal-ledger header b{color:#f0e2c5;font:600 20px/1.2 var(--serif);font-variant-numeric:tabular-nums}
.view[data-screen="Economy"] .fiscal-scale{display:flex;justify-content:space-between;color:#c7d3dd;font-size:11px;font-variant-numeric:tabular-nums}
.view[data-screen="Economy"] .fiscal-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 8px;padding:9px 0;border-bottom:1px solid #354554;color:#dce5eb;font-size:13px;line-height:1.4}
.view[data-screen="Economy"] .fiscal-row span{overflow-wrap:anywhere}
.view[data-screen="Economy"] .fiscal-row strong,.view[data-screen="Economy"] .fiscal-row small{text-align:right;font-variant-numeric:tabular-nums}
.view[data-screen="Economy"] .fiscal-row small{display:block;font-weight:400;font-size:11px;color:#c5d2dc}
.view[data-screen="Economy"] .fiscal-track{grid-column:1/-1;position:relative;height:9px;background:#293746;border-radius:2px;margin-top:3px}
.view[data-screen="Economy"] .fiscal-track:after{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:1px solid #a9b7c3;pointer-events:none}
.view[data-screen="Economy"] .fiscal-track i{position:absolute;top:1px;bottom:1px;border-radius:2px;background:#8ebca0}
.view[data-screen="Economy"] .fiscal-track i.negative{background:#d39185}
.view[data-screen="Economy"] .fiscal-row[data-fiscal-key="unreconciled"]{color:#f1c58c;border-left:2px solid #d4ab72;padding-left:6px}
@media(max-width:1350px){.view[data-screen="Economy"] .fiscal-balance-body{grid-template-columns:repeat(2,minmax(0,1fr))}.view[data-screen="Economy"] .fiscal-balance-result{grid-column:1/-1}}
'''
edit('src/ui4.css',css)
inv=root/'tools/runtime-profile/inventory.json';d=json.loads(inv.read_text())
for n in list(pins)[:3]:d[n]=hashlib.sha256((root/n).read_bytes()).hexdigest()
inv.write_text(json.dumps(d,indent=2)+'\n')
edit('tools/runtime-profile/launch.cjs',lambda s:sub(s,'const INVENTORY_SHA="'+pins['tools/runtime-profile/inventory.json']+'"','const INVENTORY_SHA="'+hashlib.sha256(inv.read_bytes()).hexdigest()+'"'))
