import copy,json,sys
from gate import gate
r=json.load(open(sys.argv[1]));u=json.load(open(sys.argv[3]));e=json.load(open(sys.argv[4]))
def on(x):return x['rows'][0]['data']['on']
tests=[('authentic',lambda r,u,e:None,True),('missing panel',lambda r,u,e:r['rows'].pop(),False),('nonpoll drift',lambda r,u,e:on(r)['obs'][0].update(state='changed'),False),('bad sample total',lambda r,u,e:on(r)['obs'][-1]['polls'][-1].update(und=0),False),('fictional opponent',lambda r,u,e:on(r)['obs'][-1]['polls'][-1].update(opp=99),False),('wrong candidate',lambda r,u,e:on(r)['obs'][-1]['polls'][-1]['f'][0].__setitem__(0,'wrong'),False),('lost save',lambda r,u,e:r['rows'][0]['reload'][0].update(stateSame=False),False),('mutated browser state',lambda r,u,e:on(r).update(stateAfter='wrong'),False),('wrong screenshot',lambda r,u,e:on(r).update(front='0'*64),False),('runtime error',lambda r,u,e:r.update(errors=['bad']),False),('wrong allocation source',lambda r,u,e:u.update(sourceSha256='wrong'),False),('missing unit cases',lambda r,u,e:u.update(cases=42),False),('missing edge case',lambda r,u,e:e['rows'].pop(),False),('false edge rating',lambda r,u,e:e['rows'][0]['snap'].update(rating=True),False),('bad rendered bar',lambda r,u,e:on(r)['overview']['field'][0].update(width='100%'),False)]
out=[]
for n,mut,expected in tests:
 a,b,c=copy.deepcopy((r,u,e));mut(a,b,c)
 try:got=gate(a,sys.argv[2],b,c)['pass'];err=''
 except Exception as ex:got=False;err=str(ex)
 out.append({'name':n,'pass':got==expected,'error':err})
print(json.dumps(out,indent=2));sys.exit(not all(x['pass'] for x in out))
