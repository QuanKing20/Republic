"""Exact CH106 opt-in rendering and simulation performance overlay."""
import hashlib,json,pathlib,zipfile,stat,sys
P=pathlib.Path;PIN='ca05065c58cec1db0526449dab59cc6a15c1e45f7320e89418479c1080661af3'
sha=lambda b:hashlib.sha256(b).hexdigest()
def req(x,m):
 if not x:raise ValueError(m)
def once(s,a,b):
 req(s.count(a)==1,'anchor '+a[:80]);return s.replace(a,b,1)
def main(archive,out):
 archive,out=P(archive),P(out);req(not out.exists(),'existing output');req(sha(archive.read_bytes())==PIN,'wrong archive')
 with zipfile.ZipFile(archive) as z:
  ns=z.namelist();req(len(ns)==len(set(k.casefold() for k in ns))==892,'inventory')
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and '..' not in P(i.filename).parts and '\\' not in i.filename for i in z.infolist()),'unsafe archive')
  root=ns[0].split('/',1)[0]+'/';req(all(k.startswith(root) for k in ns),'root');data={k[len(root):]:z.read(k) for k in ns}
 m=json.loads(data['CH106-MANIFEST.json']);req(set(data)==set(m['files'])|{'CH106-MANIFEST.json'},'manifest inventory')
 for k,h in m['files'].items():req(sha(data[k])==h,k)
 orig={k:sha(v) for k,v in data.items()}
 k='Game/src/util.js';s=data[k].decode()
 s=once(s,'function rPower(x, y) { return RULE_RAW_POWER(x, y); }','''// TECH-FIVE: bounded exact-input cache of the original deterministic function.
// Do not cache zeros (signed-zero semantics), nonfinite/invalid arguments or exceptions.
const TF_POWER_ON=typeof location!=="undefined"&&new URLSearchParams(location.search).get("tfpower")==="1";
const TF_POWER_LIMIT=8192,TF_POWER_CACHE=new Map(),TF_POWER_STATS={hit:0,miss:0,entries:0,clears:0};
function rPower(x,y){
 if(!TF_POWER_ON||typeof x!=="number"||typeof y!=="number"||!Number.isFinite(x)||!Number.isFinite(y)||x===0||y===0)return RULE_RAW_POWER(x,y);
 let ys=TF_POWER_CACHE.get(y);
 if(ys&&ys.has(x)){TF_POWER_STATS.hit++;return ys.get(x)}
 const v=RULE_RAW_POWER(x,y);TF_POWER_STATS.miss++;
 if(TF_POWER_STATS.entries>=TF_POWER_LIMIT){TF_POWER_CACHE.clear();TF_POWER_STATS.entries=0;TF_POWER_STATS.clears++;ys=null}
 if(!ys){ys=new Map();TF_POWER_CACHE.set(y,ys)}
 ys.set(x,v);TF_POWER_STATS.entries++;return v;
}''')
 data[k]=s.encode()
 k='Game/src/ui.js';s=data[k].decode()
 s=once(s,'function render0(){const a=$("app"),b=$("bar");','''// TECH-FIVE: keep only unchanged shell regions; always regenerate view and dialogs.
// Fallback on unexpected shell structure, menu/transition or disabled flag.
const TF_UI_ON=typeof location!=="undefined"&&new URLSearchParams(location.search).get("tfui")==="1";
let TF_UI_PREV=null,TF_UI_BAR=null;
const TF_UI_STATS={full:0,patch:0,railKept:0,headerKept:0,barKept:0};
function tfShellReset(){TF_UI_PREV=TF_UI_BAR=null}
function tfShell(a,rail,head,view,overlay){
 const prefix='<a class="skip-link" href="#main-content" onclick="return skipToMain()">Skip to main content</a><div class="shell">';
 const full=()=>{a.innerHTML=prefix+rail+'\\n <div class="main">'+head+'\\n '+view+'</div></div>'+overlay;TF_UI_STATS.full++};
 if(!TF_UI_ON){full();return}
 const shell=a.querySelector(":scope > .shell"),oldRail=shell?.querySelector(":scope > aside.rail"),main=shell?.querySelector(":scope > .main"),oldHead=main?.querySelector(":scope > header.top"),oldView=main?.querySelector(":scope > main.view");
 // Reuse only original connected elements, with exact structural counts. Never reuse the interactive view or modal.
 if(!TF_UI_PREV||TF_UI_PREV.shell!==shell||!oldRail||!oldHead||!oldView||shell.children.length!==2||main.children.length!==2){full()}
 else{
   if(TF_UI_PREV.rail===rail&&TF_UI_PREV.railNode===oldRail&&TF_UI_PREV.railSnapshot===oldRail.outerHTML)TF_UI_STATS.railKept++;else oldRail.outerHTML=rail;
   if(TF_UI_PREV.head===head&&TF_UI_PREV.headNode===oldHead&&TF_UI_PREV.headSnapshot===oldHead.outerHTML)TF_UI_STATS.headerKept++;else oldHead.outerHTML=head;
   oldView.outerHTML=view;
   while(shell.nextSibling)shell.nextSibling.remove();
   if(overlay)shell.insertAdjacentHTML("afterend",overlay);
   TF_UI_STATS.patch++;
 }
 const next=a.querySelector(":scope > .shell");
 TF_UI_PREV={shell:next,rail,head,railNode:next?.querySelector(":scope > aside.rail"),headNode:next?.querySelector(":scope > .main > header.top")};
 // Snapshot after the synchronous theme/accessibility decorators have run. Unknown DOM edits force replacement.
 const mark=TF_UI_PREV,capture=()=>{if(TF_UI_PREV===mark){mark.railSnapshot=mark.railNode?.outerHTML;mark.headSnapshot=mark.headNode?.outerHTML}};queueMicrotask(capture);requestAnimationFrame(()=>requestAnimationFrame(capture));
}
function tfBar(b,html){
 if(TF_UI_ON&&TF_UI_BAR?.el===b&&TF_UI_BAR.html===html&&b.firstElementChild===TF_UI_BAR.first&&b.innerHTML===TF_UI_BAR.snapshot){TF_UI_STATS.barKept++;return}
 b.innerHTML=html;TF_UI_BAR={el:b,html,first:b.firstElementChild};const mark=TF_UI_BAR,capture=()=>{if(TF_UI_BAR===mark)mark.snapshot=b.innerHTML};queueMicrotask(capture);requestAnimationFrame(()=>requestAnimationFrame(capture));
}
function render0(){const a=$("app"),b=$("bar");''')
 s=once(s,'if(typeof SB!=="undefined"&&SB.enabled&&SB.busy){a.innerHTML=','if(typeof SB!=="undefined"&&SB.enabled&&SB.busy){tfShellReset();a.innerHTML=')
 s=once(s,'if(!G||MN.on){a.innerHTML=','if(!G||MN.on){tfShellReset();a.innerHTML=')
 s=once(s,'a.innerHTML=`<a class="skip-link" href="#main-content" onclick="return skipToMain()">Skip to main content</a><div class="shell"><aside class="rail">','const tfRail=`<aside class="rail">')
 s=once(s,'</div></aside>\n <div class="main">${dossierRibbonH(ap)}\n <main class="view','</div></aside>`,tfHead=dossierRibbonH(ap),tfView=`<main class="view')
 s=once(s,'</main></div></div>${drawerH()}','</main>`,tfOverlay=`${drawerH()}')
 s=once(s,'</div>`;msg="";LT=tab;LD=dKey();','</div>`;tfShell(a,tfRail,tfHead,tfView,tfOverlay);msg="";LT=tab;LD=dKey();')
 s=once(s,'b.className="cmd";b.innerHTML=`<span class="when">','b.className="cmd";tfBar(b,`<span class="when">')
 s=once(s,'"+1 year":"Advance a year"}</button>`}','"+1 year":"Advance a year"}</button>`)}')
 data[k]=s.encode()
 changed={k:{'before':orig[k],'after':sha(v)} for k,v in data.items() if sha(v)!=orig[k]};req(set(changed)=={'Game/src/ui.js','Game/src/util.js'},'change set')
 out.mkdir(parents=True)
 for k,v in data.items():p=out/k;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(v)
 receipt={'schema':1,'archiveSha256':PIN,'inputEntries':892,'changed':changed,'unchanged':890,'flags':['tfui=1','tfpower=1'],'scope':'isolated opt-in exact CH106 overlay, no save or asset edits'}
 (out/'TECH-FIVE-BUILD.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt))
if __name__=='__main__':main(*sys.argv[1:])
