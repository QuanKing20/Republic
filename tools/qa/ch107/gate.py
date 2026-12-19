"""Strict receipt gate for the four-seed, 12-context Energy interaction panel."""
import hashlib,json,math,sys,copy
from pathlib import Path
def require(b,s):
 if not b:raise ValueError(s)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def check(r,shots):
 require(r['errors']==[],'browser errors')
 rows=r['rows'];require(len(rows)==12,'context count')
 expect={'OH':1280,'TX':1440,'NE':1920,'CA':2560};counts={'contexts':0,'quarter_pairs':0,'calculations':0,'keyboard':0,'selector':0,'mouse':0,'metric_focus':0,'projects':0,'screenshots':0,'off_identical':0}
 for st,w in expect.items():
  group={x['kind']:x for x in rows if x['cfg']['st']==st};require(set(group)=={'base','off','on'},'missing group')
  b,g,a=[group[k] for k in ('base','off','on')]
  for x in (b,g,a):
   require(x['cfg']['w']==w and len(x['q'])==6 and all(len(z)==64 for z in x['q']),'fixture')
   require(x['q']==b['q'] and x['before']==b['before']==x['after'],'simulation parity')
   counts['contexts']+=1
   for name,digest in x['shots'].items():
    require(sha(shots/f'{st}-{x["kind"]}-{name}.png')==digest,'screenshot digest')
    counts['screenshots']+=1
  counts['quarter_pairs']+=12
  counts['off_identical']+=sum(b['shots'][k]==g['shots'][k] for k in b['shots'])
  require(len(a['results'])==12,'on interaction count')
  require(a['results'][0]['active']==a['results'][0]['sel'],'map keyboard focus');counts['keyboard']+=1
  require([x['active'] for x in a['results'][1:6]]==['clean','coal','price','rm','co2'],'metric focus');counts['metric_focus']+=5
  require([x['sel'] for x in a['results'][6:11]]==['RI','AK','HI','CA',st] and all(x['active']=='en107-state' for x in a['results'][6:11]),'selector focus');counts['selector']+=5
  require(a['results'][-1]['sel']==a['results'][-1]['active']=='NY','mouse selection');counts['mouse']+=1
  for z in a['results']:
   require(z['options']==50 and z['selected']==z['sel'] and z['overflow']<=1 and z['tableOverflow']<=1,'state/geometry')
   require('Low' in z['legend'] and 'High' in z['legend'],'legend')
   require([x[0] for x in z['rows']]==['price','rm','clean','coal','co2','outages'],'metric schema')
   for key,sel,home,diff in z['rows']:
    vals=[x[key] for x in z['raw']]
    if key in ('coal','clean'):vals=[math.floor(v/max(1e-9,x['total'])*100+.5) for v,x in zip(vals,z['raw'])]
    digits=0 if key in ('coal','clean','outages') else 1
    tol=0.5*10**(-digits)+1e-9
    require(all(abs(float(x)-v)<=tol for x,v in zip([sel,home,diff],vals+[vals[0]-vals[1]])),'numeric mismatch')
    counts['calculations']+=3
  projects=[j for j in a['projects']['data'] if j['st'] in ('permit','build')]
  display=a['projects']['display']
  require(not projects or display,'missing project display')
  for j in projects:
   q=j['tp'] if j['st']=='permit' else j['tb'];label='1 quarter' if q==1 else f'{q} quarters'
   require(j['nm'] in display and label+' left' in display,'project duration')
   counts['projects']+=1
 return counts
if __name__=='__main__':
 r=json.loads(Path(sys.argv[1]).read_text());shots=Path(sys.argv[2]);counts=check(r,shots);neg=[]
 for name,mut in [('missing context',lambda x:x['rows'].pop()),('state mutation',lambda x:x['rows'][2].update(after='0'*64)),('false delta',lambda x:x['rows'][2]['results'][0]['rows'][0].__setitem__(3,'999')),('lost focus',lambda x:x['rows'][2]['results'][0].update(active='BODY')),('overflow',lambda x:x['rows'][2]['results'][0].update(tableOverflow=99)),('missing state',lambda x:x['rows'][2]['results'][0].update(options=49)),('wrong shot',lambda x:x['rows'][2]['shots'].update(home='0'*64)),('wrong duration',lambda x:x['rows'][2]['projects'].update(display='wrong')),('browser error',lambda x:x['errors'].append('error'))]:
  t=copy.deepcopy(r);mut(t)
  try:check(t,shots);passed=False
  except (ValueError,KeyError,FileNotFoundError):passed=True
  neg.append({'name':name,'rejected':passed})
 require(all(x['rejected'] for x in neg),'negative control accepted')
 print(json.dumps({'counts':counts,'negative_controls':neg},indent=2))
