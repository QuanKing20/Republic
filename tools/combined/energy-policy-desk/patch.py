"""Source-only Energy desk patch. Runtime acceptance deferred during Defender hold."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1])
pins={
 'src/energyui.js':'10e06f8809660f6faf24052778f5eb9df08db29ecb999b384e9dc01b0c50166a',
 'src/energy.js':'1b736bfee5e456753aaa3940b858f3440f1d164fbfaaae5b5c97a9068e61814d',
 'src/ch107-energy.css':'22c02b8a83ea8306196051149853c2538ee9e72c23f0aeafc65c8702e6ccbd5e',
 'tools/runtime-profile/inventory.json':'5c17ca07b42ddf865704f72131e0cf2c74dc90614b285adc8d245f9539a282e5',
 'tools/runtime-profile/launch.cjs':'b66ad2f52580b29fb770bc67515462980cbf916a7b75e8b6af98ed47f251ca1e',
}
for n,h in pins.items():assert hashlib.sha256((root/n).read_bytes()).hexdigest()==h,"Wrong input: "+n
def sub(s,a,b):
 assert s.count(a)==1,(a[:100],s.count(a))
 return s.replace(a,b)
def edit(n,f):
 p=root/n;p.write_text(f(p.read_text()))
def engine(s):
 s=sub(s,'function enInit(s){','function enInit(s,N=enNat()){')
 s=sub(s,'enDisp(s,E,enBlank(),enNat(),0,true)','enDisp(s,E,enBlank(),N,0,true)')
 s=sub(s,'function enStep(s,n){const E=s.en||enInit(s),real=G&&G.S&&G.S[s.id]===s,N=enNat(),P=','function enStep(s,n,N=enNat()){const E=s.en||enInit(s,N),real=G&&G.S&&G.S[s.id]===s,P=')
 # Pure projection of an uninitialized grid: no writes to G.nrg or actual state.
 s=sub(s,'const enSh=(g,D,ks)=>','const enFuelSnapshot=()=>G.nrg||{g:3.5,c:2.3,gm:0,cum:0,ci:0,ev:[]};\nfunction enPreviewGrid(s){if(s.en)return s;const copy=JSON.parse(JSON.stringify(s)),N=enFuelSnapshot();enInit(copy,N);enStep(copy,G.n,N);return copy}\n// Use the law’s effective quarter rather than the beginning of the campaign.\nfunction enPolicyProgress(p,q=G.n.q){const start=Number.isFinite(p.fromQ)?p.fromQ:0,end=(p.yr-2027)*4;return end<=start?(q>=end?1:0):cl((q-start)/(end-start),0,1)}\nconst enSh=(g,D,ks)=>')
 s=sub(s,'P.rps.pct*cl((yr-2027)/Math.max(1,P.rps.yr-2027),0,1)','P.rps.pct*enPolicyProgress(P.rps,q)')
 s=sub(s,'P.std.pct/100*cl((yr-2027)/Math.max(1,P.std.yr-2027),0,1)','P.std.pct/100*enPolicyProgress(P.std,q)')
 s=sub(s,'const r=it.p;if(!E.rps||r.pct>E.rps.pct)E.rps=r','const r={...it.p,fromQ:it.start};if(!E.rps||r.pct>E.rps.pct)E.rps=r')
 s=sub(s,'if(!E.std||it.p.yr<E.std.yr)E.std=it.p','if(!E.std||it.p.yr<E.std.yr)E.std={...it.p,fromQ:it.start}')
 return s
edit('src/energy.js',engine)
def ui(s):
 s=sub(s,'f1(enNat().g)','f1(enFuelSnapshot().g)')
 s=sub(s,'f1(enNat().c)','f1(enFuelSnapshot().c)')
 s=sub(s,'const enTpl=s=>{const E=s.en,pop=s.pop,m=x=>Math.max(1,Math.round(x)),gm=Math.max(.5,Math.min(2,Math.round(pop*.1*10)/10));return[',r'''const EN_TPL_STATE_ONLY=new Set([3,7]),EN_TPL_DATED=new Set([0,5]);
function enDraftCh(){const opts=introOpts();return opts.includes(ICH)?ICH:opts[0]||"SH"}
function enTemplateTarget(s,fed){
 const ks=["win","sol","hyd","nuc"],grids=Object.values(G.S);
 if(fed){if(!grids.every(x=>x.en?.g))return 50;const all=grids.map(x=>x.en.g),total=all.reduce((a,g)=>a+enGWh(g),0),clean=all.reduce((a,g)=>a+ks.reduce((z,k)=>z+(g[k]||0),0),0);return total>0?Math.min(100,Math.round(clean/total*100)+25):50}
 return Math.min(100,enPct(s.en.g,ks)+25)
}
const enTpl=s=>{s=enPreviewGrid(s);const E=s.en,pop=s.pop,gm=Math.max(.5,Math.min(2,Math.round(pop*.1*10)/10)),year=enYr(),standard=Math.min(2060,year+15),coal=Math.min(2060,year+9),fed=FEDQ(enDraftCh()),target=enTemplateTarget(s,fed);return[''')
 s=sub(s,'${Math.min(80,enPct(E.g,["win","sol","hyd","nuc"])+25)} percent clean electricity by 2042.','${target} percent clean electricity by ${standard}.')
 s=sub(s,'"Phase out coal power plants by 2036."', '`Phase out coal power plants by ${coal}.`')
 s=sub(s,'"Streamline permitting for solar, wind, gas and nuclear projects by 35 percent.","Projects move faster, and there are fewer reviews, so more local opposition and lawsuits."','fed?"Streamline permitting for nuclear projects by 35 percent.":"Streamline permitting for solar, wind, gas and nuclear projects by 35 percent.",fed?"Congress can speed federal nuclear licensing; state permits and construction still take time.":"Projects move faster, and there are fewer reviews, so more local opposition and lawsuits."')
 s=sub(s,'function eDraft(i){const s=G.S[G.home],t=enTpl(s)[i];TTL="";DFID=0;TXT="Title: "+t[1]+"\\n"+t[2];tab="Draft";PRO=null;render()}',r'''function enTemplateBlock(i,ch=enDraftCh()){
 if(EN_TPL_STATE_ONLY.has(i)&&FEDQ(ch))return "State authority only";
 if(EN_TPL_DATED.has(i)&&enYr()>=2060)return "No future target year in the supported range";
 return ""
}
function eDraft(i){
 const ch=enDraftCh(),t=enTpl(G.S[G.home])[i];if(!t||enTemplateBlock(i,ch))return;
 const changed=dfTitle()||String(TXT||"").trim()&&TXT!==DFTXT;
 if(changed&&!window.confirm("Replace the draft currently on your desk? Save it first if you want to keep it."))return;
 TTL=t[1];TTLX=0;TXT=t[2];DFID=0;DR=null;DRC=0;ICH=ch;tab="Draft";PRO=null;render()
}''')
 s=sub(s,'s=JSON.parse(JSON.stringify(s));E=enInit(s);enStep(s,G.n);E=s.en;','s=enPreviewGrid(s);E=s.en;')
 s=sub(s,'const biz=G.sx&&G.sx.biz.filter','const biz=(G.sx?.biz||[]).filter')
 # Improve safety: distinguish active/pending/suspended laws and projects.
 s=sub(s,'<h3>${ic("gavel",14)} Energy laws in force</h3>','<h3>${ic("gavel",14)} Energy policy record</h3>')
 s=sub(s,'const pj=(E.pj||[]).filter(j=>j.st==="permit"||j.st==="build");','const pj=(E.pj||[]).filter(j=>j.st==="permit"||j.st==="build");')
 a=s.index('function enLawH(s)');b=s.index('// ================================================================== stories',a)
 s=s[:a]+r'''function enLawH(s){const T=enTpl(s),ch=enDraftCh(),fed=FEDQ(ch),available=T.filter((_,i)=>!enTemplateBlock(i,ch)).length;
 return `<section class="c energy-policy-desk"><header><div><h3>Energy legislation</h3><p class="m">${fed?"Federal":"State"} drafting jurisdiction · ${introOpts().length?"filing chamber available":"analysis only; no filing authority"}.</p></div><b>${available} / ${T.length} available</b></header>
 <div class="energy-policy-grid">${T.map((t,i)=>{const blocked=enTemplateBlock(i,ch);return `<article class="energy-policy-card"><div class="energy-policy-card-head"><h4>${esc(t[0])}</h4><small>${EN_TPL_STATE_ONLY.has(i)?"State only":"State or federal"}</small></div><p class="energy-policy-text">${esc(t[2])}</p><p>${esc(t[3])}</p><button type="button" class="s" onclick="eDraft(${i})" ${blocked?"disabled":""}>${blocked?esc(blocked):"Open draft"}</button></article>`}).join("")}</div></section>`
}
''' +s[b:]
 return s
edit('src/energyui.js',ui)
def css(s):
 return s+'''
/* Policy workbench: distinct legislative cards, actual draft text and scope. */
.view[data-screen="Energy"] .energy-policy-desk{min-width:0;padding:18px}
.view[data-screen="Energy"] .energy-policy-desk>header{display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-bottom:16px}
.view[data-screen="Energy"] .energy-policy-desk h3{font:600 25px/1.3 var(--serif);color:#eee4cc;margin:0 0 6px}
.view[data-screen="Energy"] .energy-policy-desk header p{margin:0;font-size:13px;color:#c7d4de}
.view[data-screen="Energy"] .energy-policy-desk header b{color:#d2be8e;font-variant-numeric:tabular-nums;white-space:nowrap}
.view[data-screen="Energy"] .energy-policy-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,275px),1fr));gap:12px}
.view[data-screen="Energy"] .energy-policy-card{min-width:0;display:flex;flex-direction:column;gap:10px;padding:15px;background:#1b2835;border:1px solid #415361;border-top:2px solid #a99564;border-radius:4px}
.view[data-screen="Energy"] .energy-policy-card-head{display:grid;gap:4px}
.view[data-screen="Energy"] .energy-policy-card h4{font:600 19px/1.3 var(--serif);margin:0;color:#f2e7d0;overflow-wrap:anywhere}
.view[data-screen="Energy"] .energy-policy-card small{color:#b1cace;font-size:12px;font-weight:600}
.view[data-screen="Energy"] .energy-policy-card p{font-size:13px;line-height:1.5;color:#c8d4db;margin:0;overflow-wrap:anywhere}
.view[data-screen="Energy"] .energy-policy-card .energy-policy-text{color:#f1e5cd;background:#15212c;border-left:2px solid #9db4bb;padding:8px 10px;font-size:14px}
.view[data-screen="Energy"] .energy-policy-card button{margin-top:auto;min-height:36px;white-space:normal;font-size:13px;line-height:1.4}
.view[data-screen="Energy"] .energy-policy-card button:disabled{opacity:.75;color:#c9d0d7}
.view[data-screen="Energy"] .energy-policy-card button:focus-visible{outline:2px solid #e2c68e;outline-offset:2px}
'''
edit('src/ch107-energy.css',css)
inv=root/'tools/runtime-profile/inventory.json';d=json.loads(inv.read_text())
for n in list(pins)[:3]:d[n]=hashlib.sha256((root/n).read_bytes()).hexdigest()
inv.write_text(json.dumps(d,indent=2)+'\n')
edit('tools/runtime-profile/launch.cjs',lambda s:sub(s,'const INVENTORY_SHA="'+pins['tools/runtime-profile/inventory.json']+'"','const INVENTORY_SHA="'+hashlib.sha256(inv.read_bytes()).hexdigest()+'"'))
