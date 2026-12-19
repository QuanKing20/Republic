"""Build bounded queue successor to exact CH106 TECH-RUNTIME lab; never edit input."""
import json,hashlib,pathlib,sys
P=pathlib.Path
sha=lambda b:hashlib.sha256(b).hexdigest()
def require(ok,m):
 if not ok:raise ValueError(m)
def patch(s,a,b):
 require(s.count(a)==1,'anchor mismatch '+a[:70]);return s.replace(a,b,1)
def main(source,out):
 source,out=P(source),P(out);require(not out.exists(),'output exists')
 b=json.loads((source/'TECH-RUNTIME-BUILD.json').read_text());m=json.loads((source/'CH106-MANIFEST.json').read_text());require(b['archiveSha256']=='ca05065c58cec1db0526449dab59cc6a15c1e45f7320e89418479c1080661af3' and len(m['files'])==891,'pin')
 data={p.relative_to(source).as_posix():p.read_bytes() for p in source.rglob('*') if p.is_file()}
 require(set(data)==set(m['files'])|{'CH106-MANIFEST.json','TECH-RUNTIME-BUILD.json'},'inventory')
 for k,h in m['files'].items():require(sha(data[k])==b['changed'].get(k,{}).get('after',h),'hash '+k)
 require(b['changed']['Game/src/save-browser.js']['after']=='d9b9ccc854f9d59fa849849a8dbda25f9d7b6091e332c80e7d1824c06bae59fc','save browser pin')
 k='Game/src/save-browser.js';s=data[k].decode()
 s=patch(s,'async function saveBrowserWrite(k,q){','''// Bound per-tab snapshot/transaction backlog. Do not silently drop an autosave.
const TECH_RUNTIME_PENDING_LIMIT = 3;
function saveBrowserQueueFull(){return SB.enabled&&SB.pending>=TECH_RUNTIME_PENDING_LIMIT}
function saveBrowserQueueNotice(){msg="Three saves are still pending. Wait for storage to finish, then try again.";render()}
async function saveBrowserWrite(k,q){
 if(saveBrowserQueueFull()){saveBrowserQueueNotice();return false}''')
 data[k]=s.encode()
 k='Game/src/sim.js';s=data[k].decode()
 s=patch(s,'function nq(k){G.intro=0;','function nq(k){if(typeof saveBrowserQueueFull==="function"&&saveBrowserQueueFull()){saveBrowserQueueNotice();return}G.intro=0;')
 data[k]=s.encode()
 # On disabled mode, function returns false, original simulation and storage behavior identical.
 for k in ['Game/src/save-browser.js','Game/src/sim.js']:
  b['changed'][k]={'before':m['files'][k],'after':sha(data[k])}
 b['unchanged']=len(m['files'])+1-len(b['changed']);b['source']='bounded per-tab three-snapshot isolated lab successor; no production migration'
 data['TECH-RUNTIME-BUILD.json']=(json.dumps(b,indent=2)+'\n').encode()
 out.mkdir(parents=True)
 for k,v in data.items():p=out/k;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(v)
 print(json.dumps(b))
if __name__=='__main__':main(*sys.argv[1:])
