"""Independent 100/160 decimal digit reference. Binary64 inputs, nearest spacing."""
import json, math, random, subprocess, sys, pathlib, hashlib
import mpmath as mp
here=pathlib.Path(__file__).resolve().parent
rnd=random.Random(3201701)
pairs=[]
for fn in ['exp','log','log10','sin','cos','tanh','sqrt']:
    v=[0.,1.,2.,2**-29,2**-28,3.856861479263923,5.81269609000476,5.213031775666988]
    if fn in ('log','log10','sqrt'):
        v=v[1:]+[5e-324,2**-1022,sys.float_info.max,math.nextafter(1.,0.),math.nextafter(1.,2.)]
        v.extend(math.ldexp(1+rnd.random(),rnd.randint(-1074,1022)) for _ in range(512))
    if fn in ('sin','cos'):
        v.extend([float(2**60),-float(2**60),-2**-30])
        for i in [1,2,3,32,4096,2**24,2**37,2**54]:
            x=i*math.pi/2
            v.extend([math.nextafter(x,0.),x,math.nextafter(x,math.inf)])
        v.extend(rnd.uniform(-2**k,2**k) for k in range(0,61,4) for _ in range(32))
    if fn=='exp':
        v.extend([-745.,-744.,-710.,-709.,709.,709.78])
        v.extend(rnd.uniform(-745,709) for _ in range(512))
    if fn=='tanh':
        v.extend([-20.,20.,19.,-2**-28])
        v.extend(rnd.uniform(-20,20) for _ in range(512))
    pairs.extend((fn,float(x)) for x in v)
# JS returns strings to keep integer-valued doubles unambiguous when parsed in Python.
code='''const m=require("./math.cjs"), a=JSON.parse(require("fs").readFileSync(0,"utf8")); console.log(JSON.stringify(a.map(([k,x])=>String(m[k](x)))))'''
data=json.dumps(pairs).encode()
values=json.loads(subprocess.check_output(['node','-e',code],input=data,cwd=here))
assert len(values)==len(pairs)
summary={}
for digits in [100,160]:
    mp.mp.dps=digits
    rows={}
    for (name,x),y in zip(pairs,values):
        z=getattr(mp,name)(mp.mpf(x))
        error=float(abs(z-mp.mpf(float(y)))/math.ulp(float(z)))
        rows.setdefault(name,[]).append((error,x,float(y)))
    summary[digits]={f:dict(n=len(a),aboveHalf=sum(e>.5 for e,_,_ in a),aboveOne=sum(e>1 for e,_,_ in a),worst=max(a)) for f,a in rows.items()}
assert summary[100]==summary[160], 'precision cross-check failed'
print(json.dumps(dict(mpmath=mp.__version__,digits=[100,160],pairs=len(pairs),inputs=hashlib.sha256(data).hexdigest(),stats=summary[160]),indent=2))
if any(s['aboveHalf'] for s in summary[160].values()):sys.exit(1)
