"""Reproduce #409 first; replace only its opt-in power cache with a profiled bounded cache."""
import sys,pathlib,hashlib,json,importlib.util
P=pathlib.Path
def sha(b):return hashlib.sha256(b).hexdigest()
def main(archive,out):
 out=P(out);spec=importlib.util.spec_from_file_location("five",P(__file__).resolve().parent.parent/"tech-five"/"build.py")
 five=importlib.util.module_from_spec(spec);spec.loader.exec_module(five);five.main(archive,out)
 f=out/"Game/src/util.js";raw=f.read_bytes();assert sha(raw)=="496fa27612c6cdb755f707d464f82e8db15415b02efef76db4abb76b1d354473"
 s=raw.decode();start=s.index("// TECH-FIVE: bounded exact-input cache");end=s.index("// CH69: deterministic keyed selection",start)
 s=s[:start]+'''// TECH-NEXT: profile-guided exact memoization; keep old algorithm for every miss.
const TF_POWER_ON=typeof location!=="undefined"&&new URLSearchParams(location.search).get("tfpower")==="1";
const TF_POWER_LIMIT=8192,TF_POWER_CACHE=new Map(),TF_POWER_STATS={hit:0,miss:0,entries:0,clears:0,fast:0,evictions:0};
// Restrict cache to common gameplay exponent families, avoid allocation for one-off operands.
// Partition per exponent so high-cardinality evolving economics cannot evict all stable decay terms.
const TN_POWER_CAPS=new Map([[.6,1024],[.35,1024],[1.25,1024],[.5,384],[.3,384],[.1,384],[.55,384],[.9,384],[.8,384],[-.12,384],[.4,384],[.45,384],[-.25,384],[1.5,384],[3,384],[.25,256],[.2,256]]);
function rPower(x,y){
 if(!TF_POWER_ON||typeof x!=="number"||typeof y!=="number"||!Number.isFinite(x)||!Number.isFinite(y)||x<=0||x===1||y===0||y===1)return RULE_RAW_POWER(x,y);
 const cap=TN_POWER_CAPS.get(y);
 // A bounded exact cache is not useful for every exponent. No result approximations.
 if(!cap)return RULE_RAW_POWER(x,y);
 let xs=TF_POWER_CACHE.get(y);
 if(!xs){xs=new Map();TF_POWER_CACHE.set(y,xs)}
 const old=xs.get(x);
 if(old!==undefined){TF_POWER_STATS.hit++;return old}
 const val=RULE_RAW_POWER(x,y);TF_POWER_STATS.miss++;
 if(xs.size===cap){xs.delete(xs.keys().next().value);TF_POWER_STATS.evictions++}
 else TF_POWER_STATS.entries++;
 xs.set(x,val);return val;
}
'''+s[end:]
 f.write_bytes(s.encode())
 m=out/"TECH-FIVE-BUILD.json";r=json.loads(m.read_bytes());r["changed"]["Game/src/util.js"]["after"]=sha(f.read_bytes());r["scope"]="isolated profile-guided cache successor; shell unchanged from #409";r["parentUtil"]=sha(raw);m.write_text(json.dumps(r,indent=2)+"\n")
 print(json.dumps(r))
if __name__=="__main__":main(*sys.argv[1:])
