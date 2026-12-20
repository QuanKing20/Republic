"""Apply only to a separate extracted copy after the security hold is lifted.
This source-only patch never starts the game or touches user saves.
"""
from pathlib import Path
import hashlib,json,re,sys
root=Path(sys.argv[1])
PINS={
 'src/policy.js':'23f0d10b4bad0d7e28db36d894210570b77964dc367aaf5c55ff74b9577b500f',
 'src/ui.js':'409fc643d8513e4b72caaa32dde923ea30575a6b660932f5b6653fa47c413914',
 'src/ui4.css':'94d7482873eb666377c89adec5b0005a7b1c648ec6a883cb8c3d10d4664b5c3b',
 'src/chamber-ch52.js':'1e68c4938e78a4bc64301fa5f51d8712154c2f2f8eb6df5b6756d33fe5d0abaf',
 'tools/runtime-profile/inventory.json':'8e3907d761e3be2ddb98e5d51ab7b315a3b0713f191c9cf25c9c4cc980e6a831',
 'tools/runtime-profile/launch.cjs':'0af9975a799566fcb29680ece7f35f57d7f7d79fc3547ef2388e8d4bc5f3483e',
}
for name,pin in PINS.items():
 assert hashlib.sha256((root/name).read_bytes()).hexdigest()==pin, "Wrong input: "+name
def replace(s,a,b):
 assert s.count(a)==1,(a[:100],s.count(a))
 return s.replace(a,b)
def edit(n,fn):
 p=root/n;p.write_text(fn(p.read_text()))
def policy(s):
 s=replace(s,'let hit=tm;',r'''let hit=tm;
  // A numbered reference resolves the exact local register entry; federal enactment still carries fid.
  const refs=[...c.matchAll(/\blaw\s*#\s*(\d+)\b/g)],ref=refs[0];
  if(refs.length>1)return{why:"specify one law number per clause"};
  if(ref){const L=(cur.laws||[]).find(l=>l.id===Number(ref[1]));
   if(!L)return{why:"no enacted law has register number #"+ref[1]};
   if(!!L.fed!==fd)return{why:"law #"+ref[1]+" belongs to the other jurisdiction"};
   if(L.ord)return{why:"law #"+ref[1]+" is an executive order; use the executive order process"};
   if(L.st!=="active")return{why:"law #"+ref[1]+" is no longer active"};
   hit=[L];
  }else if(tm.length>1){return{why:"more than one enacted law matches that title; specify "+tm.map(l=>"law #"+l.id).join(" or ")}}
''')
 s=replace(s,'if(!tm.length){const o=all.find','if(!ref&&!tm.length){const o=all.find')
 s=replace(s,'const ti=tm.includes(L)?c.indexOf(nm(L))+nm(L).length:0','const ti=ref?ref.index+ref[0].length:tm.includes(L)?c.indexOf(nm(L))+nm(L).length:0')
 return s
edit('src/policy.js',policy)
def ui(s):
 start=s.index('function vLaws(){');end=s.index('// ---- drafting desk',start)
 return s[:start]+r'''// Native desktop law register. Derive status from provisions, not the aggregate engine flag.
const LR_LABEL={inforce:"In force",sched:"Scheduled",susp:"Suspended",struck:"Struck down",repealed:"Repealed / withdrawn",ended:"Expired / ended",carried:"Carried out",unres:"Unresolved"};
function lawRecordCause(L){
 const order=(G.ex?.ord||[]).find(o=>(o.refs||[]).some(r=>r[0]===G.home&&r[1]===L.id));
 const other=(G.al?.lb?.[G.home]||[]).find(e=>e.lid===L.id);
 return {order,other};
}
function lawRecordInfo(L,it){
 const cause=lawRecordCause(L),blocks=Array.isArray(it.blk)?it.blk:[],ids=blocks.map(b=>"#"+b.c).join(", ");
 if(it.st==="active")return ["inforce",""];
 if(it.st==="pending")return ["sched","Starts "+qlab(it.start)];
 if(it.st==="done")return ["carried","Completed action"];
 if(it.st==="enj")return ["susp","Court suspension"+(ids?" · case "+ids:"")];
 if(it.st==="void"&&blocks.some(b=>b.m==="void"))return ["struck","Court ruling"+(ids?" · case "+ids:"")];
 if(it.st==="ended"&&it.out?.superseded)return ["ended","Replaced by a later provision"];
 if(L.st==="repealed"||it.rep){
  if(cause.other?.st==="struck")return ["struck","Court decision recorded in state history"];
  if(cause.order)return ["repealed",cause.order.st==="revoked"?"Order revoked":cause.order.st==="lapsed"?"Emergency order lapsed":"Order provision withdrawn"];
  return ["repealed","Law record marked repealed"+(it.st==="void"?" · provision canceled":"")];
 }
 if(it.st==="ended")return ["ended",it.end!=null&&it.end<=G.n.q?"Scheduled end "+qlab(it.end):"End cause not recorded"];
 return ["unres","No recorded cause for this status"];
}
function lawRecordCounts(L){const counts={};for(const it of L.items){const k=lawRecordInfo(L,it)[0];counts[k]=(counts[k]||0)+1}return counts}
let LR_SEARCH="",LR_STATUS="all",LR_HOME=null;
function lawRecordMatch(L,query,status,h){return (status==="all"||Object.hasOwn(lawRecordCounts(L),status))&&(!query||((L.title+" #"+L.id+" "+L.items.map(it=>D(it.p,h,it.fed)).join(" ")).toLowerCase().includes(query.toLowerCase())))}
function lawRecordFilter(query,status){
 if(query!==null)LR_SEARCH=String(query);if(status!==null)LR_STATUS=status;
 const laws=(G.S[G.home].laws||[]),byId=new Map(laws.map(l=>[String(l.id),l]));let count=0;
 const view=document.querySelector('.view[data-screen="Laws"]');if(!view)return;
 for(const card of view.querySelectorAll(".law-record[data-law-id]")){const law=byId.get(card.dataset.lawId);card.hidden=!law||!lawRecordMatch(law,LR_SEARCH,LR_STATUS,G.S[G.home]);if(!card.hidden)count++}
 const result=view.querySelector(".law-record-result");if(result)result.textContent="Showing "+count+" of "+laws.length+" records";
 const empty=view.querySelector(".law-record-no-match");if(empty)empty.hidden=count!==0||laws.length===0;
}
function lawRecordHead(L,h,overlay){
 if(LR_HOME!==G.home){LR_HOME=G.home;LR_SEARCH="";LR_STATUS="all"}
 const provisions=L.flatMap(l=>l.items.map(it=>lawRecordInfo(l,it)[0])),n=k=>provisions.filter(x=>x===k).length,shown=L.filter(l=>lawRecordMatch(l,LR_SEARCH,LR_STATUS,h)).length;
 if(overlay)return '<div class="c"><h3>Enacted laws in '+esc(sn(G.home))+'</h3><p class="m">● fully supported · ◐ partially supported. Specify a register number when amending or repealing a law.</p></div>';
 return `<div class="c law-register"><h3>Enacted laws in ${esc(sn(G.home))}</h3><div class="law-register-summary"><div><b>${L.length}</b><small>Records</small></div><div><b>${n("inforce")}</b><small>Provisions in force</small></div><div><b>${n("sched")}</b><small>Scheduled</small></div><div><b>${n("susp")+n("struck")}</b><small>Suspended or struck</small></div></div>
 ${L.length?`<div class="law-register-controls"><label>Search title, number or provision<input type="search" value="${esc(LR_SEARCH)}" oninput="lawRecordFilter(this.value,null)" placeholder="Search the lawbook"></label><label>Provision status<select onchange="lawRecordFilter(null,this.value)"><option value="all">All statuses</option>${Object.entries(LR_LABEL).map(([k,label])=>`<option value="${k}" ${LR_STATUS===k?"selected":""}>${label} (${n(k)})</option>`).join("")}</select></label></div><p class="law-record-result m" role="status">Showing ${shown} of ${L.length} records</p>`:""}
 <p class="m">For an active statute, draft “Repeal law #123” or “Amend law #123 to …” using the actual number shown below. ● fully supported · ◐ partially supported.</p></div>${L.length?`<div class="c law-record-no-match" ${shown?"hidden":""}>No records match the selected filters.</div>`:""}`;
}
function vLaws(){const h=G.S[G.home],qn=q=>qlab(q),big=n=>n>=1e6?(n/1e6).toFixed(1)+"M":n>=1e3?Math.round(n/1e3)+"k":String(Math.round(n*100)/100);
 const L=[...(h.laws||[])].reverse(),overlay=typeof CH52!=="undefined"&&CH52.on(),head=lawRecordHead(L,h,overlay);
 const docs=L.map(l=>{const counts=lawRecordCounts(l),total=l.items.length;
 return `<div class="doc law-record" data-law-id="${l.id}" ${!overlay&&!lawRecordMatch(l,LR_SEARCH,LR_STATUS,h)?"hidden":""}><h3>${esc(l.title)} <small class="m">#${l.id} · ${l.ord?"Executive order":l.fed?"Federal law":"State law"} · ${qn(l.q)}</small></h3>
 ${total?`<div class="law-record-distribution" role="img" aria-label="${esc(Object.entries(counts).map(([k,n])=>n+" "+LR_LABEL[k]).join(", "))}">${Object.entries(counts).map(([k,n])=>`<i data-law-cat="${k}" style="flex:${n}"></i>`).join("")}</div><div class="law-record-legend">${Object.entries(counts).map(([k,n])=>`<span><i data-law-cat="${k}"></i>${n} ${LR_LABEL[k]}</span>`).join("")}</div>`:""}
 ${l.items.map(it=>{const [k,why]=lawRecordInfo(l,it);const outputs=Object.entries(it.out||{}).filter(([key,n])=>key!=="superseded"&&Number.isFinite(n));return `<div class="n law-record-provision" data-law-cat="${k}"><small>${badge(it.p)} ${LR_LABEL[k]}${why?" · "+esc(why):""}${it.st==="active"&&it.end!=null?" · scheduled end "+qn(it.end):""}</small><p>${esc(D(it.p,h,it.fed))}</p><small class="m">${outputs.map(([key,n])=>esc((OUTL[key]||key)+" "+big(n))).join(" · ")||"No measurable outcomes recorded"}</small></div>`}).join("")}</div>`}).join("");
 const empty='<div class="c"><p class="m">No laws enacted yet. Draft a bill and carry it through the legislature.</p></div>',reports=policyPortfolioH()+npcLawsH();
 return overlay?reports+head+(L.length?docs:empty):head+(L.length?docs:empty)+reports;
}
''' +s[end:]
edit('src/ui.js',ui)
def overlay(s):
 # Legacy optional comparison receives full list, uses same provenance; original filter routing remains.
 a=s.index('    const rep = L.st === "repealed" || it.rep;');b=s.index('  function lawCats(L)',a)
 s=s[:a]+'''    return lawRecordInfo(L,it)[0];
  }
  function itemWhy(L,it) { return lawRecordInfo(L,it)[1]; }
'''+s[b:]
 s=replace(s,'if (title) title.insertAdjacentHTML','if (title && !l.el.classList.contains("law-record")) title.insertAdjacentHTML')
 s=replace(s,'if (why && sm) sm.insertAdjacentHTML','if (why && sm && !l.el.classList.contains("law-record")) sm.insertAdjacentHTML')
 return replace(s,'    if (L.st === "repealed") set.add("repealed");','    // No aggregate flag may override a recorded provision outcome.')
edit('src/chamber-ch52.js',overlay)
def css(s):
 return s+'''
/* Native law register: desktop institutional typography and truthful status proportions. */
.view[data-screen="Laws"] .law-register{padding:18px;min-width:0}
.view[data-screen="Laws"] .law-register h3{font:600 24px/1.25 var(--serif);color:#eee3ca;margin:0 0 14px}
.view[data-screen="Laws"] .law-register-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:14px}
.view[data-screen="Laws"] .law-register-summary>div{display:grid;gap:5px;padding:12px;border-top:2px solid #aa9360;background:#1b2835;min-width:0}
.view[data-screen="Laws"] .law-register-summary b{font:600 26px/1.2 var(--serif);color:#f5e8cd;font-variant-numeric:tabular-nums}
.view[data-screen="Laws"] .law-register-summary small{font-size:12px;line-height:1.4;color:#c4d1db;overflow-wrap:anywhere}
.view[data-screen="Laws"] .law-register-controls{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:12px}
.view[data-screen="Laws"] .law-register-controls label{display:grid;gap:6px;font-size:13px;min-width:0;color:#d7e0e9}
.view[data-screen="Laws"] .law-register-controls input,.view[data-screen="Laws"] .law-register-controls select{min-width:0;width:100%;font-size:14px;box-sizing:border-box;padding:8px}
.view[data-screen="Laws"] .law-register-controls :focus-visible{outline:2px solid #eed39a;outline-offset:2px}
.view[data-screen="Laws"] .law-record[hidden],.view[data-screen="Laws"] .law-record-no-match[hidden]{display:none!important}
.view[data-screen="Laws"] .law-record h3 small{display:block;margin-top:5px;font:400 13px/1.4 var(--sans, sans-serif);color:#becbd6;overflow-wrap:anywhere}
.view[data-screen="Laws"] .law-record-distribution{display:flex;height:8px;gap:2px;overflow:hidden;border-radius:3px;margin:12px 0 7px}
.view[data-screen="Laws"] .law-record-legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:#c9d4de;margin-bottom:10px}
.view[data-screen="Laws"] .law-record-legend span{display:inline-flex;align-items:center;gap:5px}
.view[data-screen="Laws"] .law-record-legend i{width:9px;height:9px;border-radius:2px}
.view[data-screen="Laws"] .law-record [data-law-cat="inforce"]{--law-status:#84bca0}
.view[data-screen="Laws"] .law-record [data-law-cat="sched"]{--law-status:#82adc9}
.view[data-screen="Laws"] .law-record [data-law-cat="susp"]{--law-status:#deb77a}
.view[data-screen="Laws"] .law-record [data-law-cat="struck"]{--law-status:#d79285}
.view[data-screen="Laws"] .law-record [data-law-cat="repealed"]{--law-status:#b0a4ce}
.view[data-screen="Laws"] .law-record [data-law-cat="ended"],.view[data-screen="Laws"] .law-record [data-law-cat="carried"]{--law-status:#9aabba}
.view[data-screen="Laws"] .law-record [data-law-cat="unres"]{--law-status:#c7a38e}
.view[data-screen="Laws"] .law-record i[data-law-cat]{background:var(--law-status)}
.view[data-screen="Laws"] .law-record-provision{border-left:3px solid var(--law-status);padding:8px 12px;margin-top:8px}
.view[data-screen="Laws"] .law-record-provision>small:first-child{font-size:12px;color:var(--law-status);line-height:1.4}
.view[data-screen="Laws"] .law-record-provision p{font-size:15px;line-height:1.5;color:#e2e8ee;margin:6px 0;overflow-wrap:anywhere}
@media(max-width:1350px){.view[data-screen="Laws"] .law-register-summary{grid-template-columns:repeat(2,minmax(0,1fr))}}
'''
edit('src/ui4.css',css)
# Runtime inventory can only be repinned in a disposable integration checkout; historical manifest pins remain unchanged.
inv=root/'tools/runtime-profile/inventory.json';d=json.loads(inv.read_text())
for n in list(PINS)[:4]: d[n]=hashlib.sha256((root/n).read_bytes()).hexdigest()
inv.write_text(json.dumps(d,indent=2)+'\n')
launch=root/'tools/runtime-profile/launch.cjs';s=launch.read_text()
s=replace(s,'const INVENTORY_SHA="'+PINS['tools/runtime-profile/inventory.json']+'"','const INVENTORY_SHA="'+hashlib.sha256(inv.read_bytes()).hexdigest()+'"')
launch.write_text(s)
