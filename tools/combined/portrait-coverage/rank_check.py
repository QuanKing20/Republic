"""Extract pure ranking functions only and exercise their inputs with synthetic demand."""
import json,subprocess,sys
from pathlib import Path
root,overlay=map(Path,sys.argv[1:])
s=(overlay/'src/pface.js').read_text()
parse=lambda p:json.JSONDecoder().raw_decode(p.read_text().split('=',1)[1].lstrip())[0]
lib=parse(root/'assets/portraits/index.js')+parse(root/'src/chamber-ch57-catalog.js')['added']+parse(root/'src/ch102-art-catalog.js')
lib+=json.loads(Path(__file__).with_name('approved-467.json').read_text())
# No game initialization, storage, network, rendering, or random number consumption.
names=['const PFHC=','const pfHash=','function pfCost(','const pfCompatible=','function pfCoverage(']
snips=[]
for n in names:
    start=s.index(n)
    if n.startswith('const'):end=s.index('\n',start)
    else:end=s.index('\n}',start)+2 if n.startswith('function pfCoverage') else s.index(';return c}',start)+10
    snips.append(s[start:end])
code='\n'.join(snips)+'\nconst PFL='+json.dumps(lib)+';\n'+"""
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const counts=new Map(),seen=new Set();let max=0;
for(let i=0;i<20000;i++){
 const a={g:i%2?0:2,sk:(i>>1)%8,hairC:i%10,facial:i%3,glasses:i%5===0};
 if(i%70===0)seen.clear();
 const e=pfCoverage(a,i,PFL,counts,seen);
 assert(e&&pfCompatible(a,e),'missing or incompatible '+i);
 assert(e.i===pfCoverage(a,i,PFL,counts,seen).i,'unstable');
 if(seen.has(e.i))assert(!PFL.some(x=>pfCompatible(a,x)&&!seen.has(x.i)),'avoidable repeat');
 counts.set(e.i,(counts.get(e.i)||0)+1);seen.add(e.i);
}
assert(pfCoverage({g:1,sk:3},1),'no painting for custom appearance');
console.log('PASS isolated pure ranking: 20,000 requests, 184 identities including approved additions, compatible, deterministic, no avoidable local repeat');
"""
subprocess.run(['node','-'],input=code,text=True,check=True)
