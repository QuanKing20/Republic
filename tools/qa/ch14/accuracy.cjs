"use strict";
// Decimal reference is external to JS. Exercise both CH12 cases and a fixed grid.
const {power,hash}=require("./rules.cjs"),{execFileSync}=require("node:child_process");
const pairs=[[.5,1.25],[.6101364522417153,.35],[1.07,3]];
for(let i=1;i<=128;i++)for(const y of [-.3,-.12,.1,.25,.35,.4,.55,.6,.9,1.25,1.5,3,1/.35]){
 pairs.push([i/32,y]);
}
const rows=pairs.map(([x,y])=>[x,y,power(x,y),Math.pow(x,y)]);
const stats=JSON.parse(execFileSync(process.env.PYTHON||"python3",["-I","-c",`
import sys,json,math,decimal
D=decimal.Decimal
decimal.getcontext().prec=80
rows=json.load(sys.stdin)
out=[]
for j in (2,3):
 errors=[]
 for row in rows:
  x,y=row[:2]
  ref=D(x)**D(y)
  errors.append(float(abs(D(row[j])-ref)/D(math.ulp(float(ref)))))
 k=errors.index(max(errors))
 out.append(dict(max=max(errors),p95=sorted(errors)[math.ceil(.95*len(errors))-1],worst=rows[k][:2],withinHalf=sum(x<=.5 for x in errors)))
print(json.dumps(out))
`],{input:JSON.stringify(rows)}));
console.log(JSON.stringify({node:process.version,n:rows.length,digest:hash(JSON.stringify(rows.map(r=>r.slice(0,3)))),portable:stats[0],native:stats[1]},null,1));
