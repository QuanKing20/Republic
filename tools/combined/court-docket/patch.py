from pathlib import Path
import hashlib,json,re,sys
root=Path(sys.argv[1])
PINS={'src/courts.js': '49afe167d98a4eee473265f05c9ccdfa8c7cdaca1de2aad63ba61e1f2753fda4', 'src/exec.js': 'b3e5dfe75fe5f137f0da680782ef02f910dbb61245b7f10915f32314dd75b7ec', 'src/govui.js': '071610924f1d7044661a0688b87783c17249183b09ef7cad6711cbc8db250cbf', 'src/ch109-justice.css': '791965f3a410bdaa7f6952c609ff6b6bcd284fa3349888082e2a0f01d5830a9b', 'tools/runtime-profile/inventory.json': '0277e96b6a2f6423c3d07b583f75b89875f691ff8973d18e14929b37e0d90422', 'tools/runtime-profile/launch.cjs': '98164b96cdc8d8fbc326b36d3d420f1907ea1ecee57327e7c36f39e5efa1f1ad'}
for n,pin in PINS.items():
 assert hashlib.sha256((root/n).read_bytes()).hexdigest()==pin, "Wrong input: "+n
def edit(name,fn):
 p=root/name;s=p.read_text();p.write_text(fn(s))
def sub(s,a,b):
 assert s.count(a)==1,(a,s.count(a));return s.replace(a,b)
def courts(s):
 s=sub(s,'function ctAdv(c){','''// Resolve the actual pending argument before the hearing, never after its ruling.
function ctPromptStage(it,c){return it.stage||((it.key||"").endsWith("a")?"inj":(c.st==="sc"&&it.q<c.due-3?"appeal":c.st))}
function ctSettlePrompt(c){for(const it of G.inbox){if(it.sub!=="ctarg"||it.cid!==c.id||it.st!=="open")continue;
 if(ctPromptStage(it,c)===c.st)ctAct(it,"auto",true);
 else {it.st="expired";it.end=G.n.q;it.res="That hearing had already ended."}}}
function ctAdv(c){ctSettlePrompt(c);''')
 s=sub(s,'function ctDefence(c,later){const l=exLv(),mine=c.own||c.sp===0||(l&&(c.src=="order"?(G.ex.ord.find(o=>o.id==c.ord)||{}).l==l:c.lv==l));if(!mine)return;','function ctPlayerCase(c){const l=exLv();return c.own||c.sp===0||(l&&(c.src=="order"?(G.ex.ord.find(o=>o.id==c.ord)||{}).l==l:c.lv==l))}\nfunction ctDefence(c,later){const l=exLv();if(!ctPlayerCase(c))return;')
 s=sub(s,'if(oid=="a_none"){','if(!ctPlayerCase(c))return done("You no longer have authority over this case.");\n if(oid=="a_none"){')
 s=sub(s,'key:"ct"+c.id+(later?"b":"a"),sub:"ctarg",cid:c.id','key:"ct"+c.id+":"+c.st,sub:"ctarg",cid:c.id,stage:c.st')
 s=sub(s,'opts,dl:2,pri:5,mid:null})}', 'opts,dl:Math.max(1,c.due-G.n.q),pri:5,mid:null})}')
 s=sub(s,'if(!c||c.st=="closed")return done("The case had already ended.");','if(!c||c.st=="closed")return done("The case had already ended.");if(ctPromptStage(it,c)!==c.st){it.st="expired";it.end=G.n.q;it.res="That hearing had already ended.";return}')
 return s
edit('src/courts.js',courts)
def execjs(s):
 s=sub(s,'function exAct(it,oid,exp){if(!exLv()', 'function exAct(it,oid,exp){if(it.sub==="ctarg")return ctAct(it,oid,exp);if(!exLv()')
 return s
edit('src/exec.js',execjs)
def gov(s):
 s=sub(s,'function caseH(c){const ix=stIx(c),','''const courtHistoryStages=["Preliminary injunction","Trial ruling","Appeals ruling","Supreme Court ruling"];
function courtStageH(c){const done=new Set((c.hist||[]).map(h=>h.k)),ix=stIx(c);
 return CSTG.map((label,i)=>{const status=done.has(courtHistoryStages[i])?"Heard":i===ix?"Next":c.st==="closed"?"Not reached":"Pending";return `<span class="court-step ${status==="Heard"?"heard":status==="Next"?"current":""}"><strong>${label}</strong><small>${status}</small></span>`}).join("")}
function courtVoteH(h,v,i){const struck=(h.inv||[]).includes(i),pre=h.k==="Preliminary injunction",tie=h.tier===2&&v.y===v.n;
 const outcome=pre?(struck?"Suspended pending trial":"No injunction"):(struck?"Struck":"Upheld");
 const total=v.y+v.n;return `<div class="court-vote"><span>${esc(v.d)}</span><strong>${tie?"Tie · prior ruling stands · ":""}${outcome}</strong>${h.tier>0&&total?`<div class="court-vote-meter" role="img" aria-label="${v.y} to strike, ${v.n} to uphold"><i style="width:${v.y/total*100}%"></i></div><small>${v.y} to strike · ${v.n} to uphold</small>`:"<small>One judge</small>"}</div>`}
function caseH(c){const ix=stIx(c),''')
 s=sub(s,'<div class="stg">${CSTG.map((s,i)=>`<span class="${i<ix?"dn":i==ix?"on":""}">${s}</span>`).join("")}</div>','<div class="court-steps" aria-label="Case progress">${courtStageH(c)}</div>')
 s=sub(s,'${vote&&last.tier>0?` by','${c.res==="moot"?" · no final merits ruling":vote&&last.tier>0?` · lead vote')
 s=sub(s,'${(c.inv||[]).includes(p.i)?\'<span class="pill bad">struck</span>\':c.st=="closed"?\'<span class="pill good">stands</span>\':\'<span class="pill">at issue</span>\'}','${c.res==="moot"?\'<span class="pill">moot</span>\':(c.inv||[]).includes(p.i)?(c.st==="trial"?\'<span class="pill">suspended</span>\':\'<span class="pill bad">struck</span>\'):c.st=="closed"?\'<span class="pill good">stands</span>\':c.hist.length?\'<span class="pill">in force</span>\':\'<span class="pill">at issue</span>\'}')
 s=sub(s,'<div class="vt">${h.vt.map(v=>`<span>${esc(v.d.slice(0,70))}</span><b>${h.tier>0?`${v.y}–${v.n} `:""}${v.y>v.n?"invalid":"valid"}${h.tier>0?"":" (one judge)"}</b>`).join("")}</div>','<div class="court-votes">${h.vt.map((v,i)=>courtVoteH(h,v,i)).join("")}</div>')
 return s
edit('src/govui.js',gov)
css=root/'src/ch109-justice.css'
css.write_text(css.read_text()+'''
/* Docket: distinguish the actual procedural record from unvisited stages. */
.view[data-screen="Courts"] .court-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin:12px 0}
.view[data-screen="Courts"] .court-step{display:flex;flex-direction:column;gap:4px;align-items:flex-start;padding:8px 7px;background:#182431;border:1px solid #40505d;border-radius:4px;min-width:0;color:#c7d1d9}
.view[data-screen="Courts"] .court-step strong{font-size:12px;line-height:1.25;overflow-wrap:anywhere}
.view[data-screen="Courts"] .court-step small{font-size:11px;color:inherit}
.view[data-screen="Courts"] .court-step.heard{border-color:#638b7b;color:#b9e3cd}
.view[data-screen="Courts"] .court-step.current{border-color:#d6b67b;background:#332d21;color:#f5dfac}
.view[data-screen="Courts"] .court-votes{display:grid;gap:8px;margin:8px 0}
.view[data-screen="Courts"] .court-vote{display:grid;gap:4px;padding:8px 10px;background:#182431;border-left:2px solid #a99164;overflow-wrap:anywhere;color:#dce4eb;font-size:13px;line-height:1.4}
.view[data-screen="Courts"] .court-vote strong{color:#f1d9a4;font-size:13px}
.view[data-screen="Courts"] .court-vote small{color:#c1d3dd;font-size:12px}
.view[data-screen="Courts"] .court-vote-meter{height:7px;border-radius:3px;overflow:hidden;background:#729d88}
.view[data-screen="Courts"] .court-vote-meter i{display:block;height:100%;background:#ca8d81}
''')
inv=root/'tools/runtime-profile/inventory.json';d=json.loads(inv.read_text())
for n in ['src/courts.js','src/exec.js','src/govui.js','src/ch109-justice.css']:
 d[n]=hashlib.sha256((root/n).read_bytes()).hexdigest()
inv.write_text(json.dumps(d,indent=2)+'\n')
launch=root/'tools/runtime-profile/launch.cjs';s=launch.read_text();launch.write_text(re.sub(r'const INVENTORY_SHA="[a-f0-9]{64}"',f'const INVENTORY_SHA="{hashlib.sha256(inv.read_bytes()).hexdigest()}"',s))
