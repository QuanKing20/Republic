import copy,json,sys
from gate import gate
r=json.load(open(sys.argv[1]));shots=sys.argv[2]
def targ(x):return next(z for z in x['rows'] if z['kind']=='on')
tests=[('authentic',lambda x:None,True),('missing context',lambda x:x['rows'].pop(),False),('state drift',lambda x:targ(x).update(end='wrong'),False),('wrong archive count',lambda x:targ(x)['steps']['all'].update(count='999 reports'),False),('wrong result order',lambda x:targ(x)['steps']['old']['rows'].reverse(),False),('wrong law label',lambda x:targ(x)['steps']['law']['rows'][0].update(cat='News'),False),('wrong source',lambda x:targ(x)['steps']['dis'].update(body='fake'),False),('no outlet contrast',lambda x:targ(x)['steps']['her'].update(headline=targ(x)['steps']['dis']['headline']),False),('incorrect focus',lambda x:targ(x)['steps']['more'].update(focus='body'),False),('bad screenshot',lambda x:targ(x).update(front='0'*64),False),('overflow',lambda x:targ(x)['steps']['all'].update(formOverflow=3),False),('runtime error',lambda x:x.update(errors=['fake']),False)]
out=[]
for name,mut,expected in tests:
 t=copy.deepcopy(r);mut(t)
 try:got=gate(t,shots)['pass'];msg=''
 except Exception as e:got=False;msg=str(e)
 out.append({'name':name,'pass':got==expected,'error':msg})
print(json.dumps(out,indent=2));sys.exit(not all(x['pass'] for x in out))
