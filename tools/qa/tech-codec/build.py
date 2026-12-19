"""Isolated CH102 codec pilot. Exact archive verified, no existing output replacement."""
import hashlib,json,pathlib,stat,sys,zipfile
P=pathlib.Path; PIN='07b510b3917944d7958f41faba60e0e1b19d5384abae9e5e0d454bb6aa60fe5d'
def sha(x):return hashlib.sha256(x).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def build(src,out):
 src,out=P(src),P(out);req(not out.exists(),'output exists');req(sha(src.read_bytes())==PIN,'wrong CH102 archive')
 with zipfile.ZipFile(src) as z:
  names=z.namelist();req(len(names)==len({n.casefold() for n in names}),'path collision');req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts and not i.filename.lower().endswith('.zip') for i in z.infolist()),'unsafe member')
  roots={P(n).parts[0] for n in names};req(len(roots)==1,'single root');root=roots.pop();old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith('/')}
 m=json.loads(old['CH102-MANIFEST.json']);req(set(m['files'])|{'CH102-MANIFEST.json'}==set(old),'inventory mismatch');req(all(sha(old[k])==v for k,v in m['files'].items()),'hash mismatch');req(len(m['files'])==883,'unexpected manifest size')
 f='Game/src/pack.js';s=old[f].decode();replacements=[('const PK_PREFIX = "RPP1:"','// TECH-CODEC is explicit and defaults to the original codec. Old RPP1 streams stay readable.\nconst PK_ACCEL = typeof location!=="undefined" && new URLSearchParams(location.search).get("techcodec")==="1";\nconst PK_PREFIX = "RPP1:"'),('PK_CHAIN = 12','PK_CHAIN = PK_ACCEL?6:12'),('function pkStr(b) {\n','function pkStr(b) {\n  // Native decoding is used only for well-formed UTF-8. Preserve leading BOM and the exact legacy fallback for malformed bytes.\n  if(PK_ACCEL&&typeof TextDecoder==="function"){try{return new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(b)}catch(e){/* legacy compatibility */}}\n'),('const h3 = p => (((src[p] << 8) ^ (src[p + 1] << 4) ^ src[p + 2]) & (PK_HASH - 1));','const h3 = PK_ACCEL ? p => (Math.imul((src[p]<<24)|(src[p+1]<<16)|(src[p+2]<<8)|(src[p+3]||0),0x9e3779b1)>>>16) : p => (((src[p] << 8) ^ (src[p + 1] << 4) ^ src[p + 2]) & (PK_HASH - 1));')]
 for a,b in replacements:req(s.count(a)==1,'anchor mismatch');s=s.replace(a,b,1)
 changed=s.encode(); manifest={'schema':1,'inputSha256':PIN,'inputMembers':len(old),'changed':{f:{'before':sha(old[f]),'after':sha(changed)}},'unchanged':len(old)-1,'entrySha256':sha(old['Game/index.html']),'mode':'techcodec=1','scope':'disposable exact-CH102 overlay; no storage changes, release promotion or save migration'}
 out.mkdir(parents=True);old[f]=changed
 for k,v in old.items():p=out/k;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(v)
 (out/'TECH-CODEC-BUILD.json').write_text(json.dumps(manifest,indent=2)+'\n');print(json.dumps(manifest))
if __name__=='__main__':build(*sys.argv[1:])
