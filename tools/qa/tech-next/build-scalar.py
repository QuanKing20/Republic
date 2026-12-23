"""Create an exact-arithmetic optimization with fewer intermediate array allocations."""
import sys,pathlib,hashlib,json,importlib.util
P=pathlib.Path
def sha(b):return hashlib.sha256(b).hexdigest()
def main(archive,out):
 out=P(out);spec=importlib.util.spec_from_file_location("five",P(__file__).resolve().parent.parent/"tech-five"/"build.py")
 five=importlib.util.module_from_spec(spec);spec.loader.exec_module(five);five.main(archive,out)
 f=out/"Game/src/util.js";raw=f.read_bytes();assert sha(raw)=="496fa27612c6cdb755f707d464f82e8db15415b02efef76db4abb76b1d354473"
 s=raw.decode();a=s.index("const RULE_RAW_POWER = ");b=s.index("// TECH-FIVE: bounded exact-input cache");orig=s[a:b];fast=orig.replace("RULE_RAW_POWER","TN_SCALAR_POWER",1)
 start=fast.index("  function ddAdd(");end=fast.index("  function ddDivInt(",start)
 fast=fast[:start]+'''  // Exact same scalar operation order as twoSum/twoProd; no reassociation.
  function ddAdd(a,b) {
    const sh=a[0]+b[0], sb=sh-a[0], sl=(a[0]-(sh-sb))+(b[0]-sb);
    const th=a[1]+b[1], tb=th-a[1], tl=(a[1]-(th-tb))+(b[1]-tb);
    const uh=sh+th, ub=uh-sh, ul=(sh-(uh-ub))+(th-ub);
    const v=sl+tl+ul;
    return twoSum(uh,v);
  }
  function ddMul(a,b) {
    const x=a[0], y=b[0], p=x*y;
    if (!Number.isFinite(p)) throw RangeError("power intermediate overflow");
    const c=SPLIT*x, ah=c-(c-x), al=x-ah;
    const d=SPLIT*y, bh=d-(d-y), bl=y-bh;
    const pe=((ah*bh-p)+ah*bl+al*bh)+al*bl;
    const e=pe+x*b[1]+a[1]*y;
    return twoSum(p,e);
  }
  function ddScale(a,y) {
    const x=a[0], p=x*y;
    if (!Number.isFinite(p)) throw RangeError("power intermediate overflow");
    const c=SPLIT*x, ah=c-(c-x), al=x-ah;
    const d=SPLIT*y, bh=d-(d-y), bl=y-bh;
    const pe=((ah*bh-p)+ah*bl+al*bh)+al*bl;
    return twoSum(p,pe+a[1]*y);
  }
'''+fast[end:]
 stop=s.index("// CH69: deterministic keyed selection",b)
 s=s[:b]+fast+'''// Experimental scalar double-double path only, no memoization or approximation.
const TF_POWER_ON=typeof location!=="undefined"&&new URLSearchParams(location.search).get("tfpower")==="1";
function rPower(x,y){return TF_POWER_ON?TN_SCALAR_POWER(x,y):RULE_RAW_POWER(x,y)}
'''+s[stop:]
 f.write_bytes(s.encode())
 m=out/"TECH-FIVE-BUILD.json";r=json.loads(m.read_bytes());r["changed"]["Game/src/util.js"]["after"]=sha(f.read_bytes());r["scope"]="isolated exact scalar arithmetic candidate, no result cache";r["parentUtil"]=sha(raw);m.write_text(json.dumps(r,indent=2)+"\n");print(json.dumps(r))
if __name__=="__main__":main(*sys.argv[1:])
