"""Fail-closed checks for the Nation interaction panel. Does not claim independent authenticity."""
import hashlib,json,sys
from pathlib import Path
from PIL import Image
def require(x,msg):
 if not x:raise ValueError(msg)
def gate(receipt,shots):
 r=json.loads(Path(receipt).read_text());rows=r['rows'];require(r['errors']==[],'runtime errors')
 expected={(w,h,k) for w,h in [(1280,720),(1440,900),(1920,1080),(2560,1600)] for k in ['base','disabled','enabled']}
 require(len(rows)==12 and {(x['w'],x['h'],x['kind']) for x in rows}==expected,'panel identity')
 out=[]
 for w,h in [(1280,720),(1440,900),(1920,1080),(2560,1600)]:
  a,b,c=[next(x for x in rows if x['w']==w and x['kind']==k) for k in ['base','disabled','enabled']]
  require(a['start']==a['end']==b['start']==b['end']==c['start']==c['end'],f'{w}: G/R state changed')
  for x in [a,b,c]:
   for name in ['home','tx']:
    f=Path(shots)/f'{w}-{x["kind"]}-{name}.png'
    require(hashlib.sha256(f.read_bytes()).hexdigest()==x['shots'][name],f'{w}: screenshot digest mismatch')
    with Image.open(f) as im:require(im.size==(w,h),f'{w}: screenshot dimensions');im.verify()
   require(x['home']['sid']=='OH' and x['tx']['sid']=='TX' and x['metric']['metric']=='h',f'{w}: interaction not executed')
  require(all(a[k]==b[k] for k in ['home','tx','metric','shots']),f'{w}: disabled changed')
  require(a['tx']['active']=='BODY' and c['tx']['active']=='TX',f'{w}: focus result not reproduced')
  require(c['home']['selected']==['OH'] and c['home']['pick']=='OH' and c['home']['pickCount']==50,f'{w}: home selection')
  for key,id,name in [('tx','TX','Texas'),('chosen','RI','Rhode Island'),('back','OH','Ohio'),('mouse','CA','California')]:
   x=c[key];require(x['sid']==id and x['pick']==id and x['selected']==[id] and x['heading']==name and name+' inspected' in x['hero'],f'{w}: {key} out of sync')
   require(x['mainOverflow']==x['tableOverflow']==0,f'{w}: overflow {key}')
   require(len(x['table'])==7 and all(len(y)==(2 if id=='OH' else 4) for y in x['table']),f'{w}: missing table data {key}')
   require('ohio budget per person' in x['budget'].lower(),f'{w}: budget scope')
  require('× income' in c['metric']['tip'] and '× income' in c['metric']['legend'],f'{w}: housing unit')
  require([x['metric'] for x in c['metrics']]==['lean','u','pov','h','hd','mig','mood'],f'{w}: metrics missing')
  for x in c['metrics']:
   require(x['sid']=='RI' and x['pick']=='RI' and x['selected']==['RI'] and x['mainOverflow']==x['tableOverflow']==0,f'{w}: metric selection changed')
  # Independent numerical comparison: parse rendered deltas and compare to raw recorded G values within half a last displayed unit.
  for k in ['tx','chosen','mouse']:
   x=c[k];s,t=x['values']
   for row,(field,decimals) in zip(x['table'][1:],[('u',1),('w',1),('pov',1),('h',2),('pop',2),('lean',0)]):
    v=float(row[-1].replace('−','-').replace('$','').replace(' pp','').replace('k','').replace('×','').replace('M','').replace(' pts',''))
    require(abs(v-(s[field]-t[field]))<=0.5*10**(-decimals)+1e-9,f'{w}: incorrect {field} delta')
  out.append({'width':w,'state_parity':True,'disabled_parity':True,'keyboard_focus_fixed':True,'state_sync':True,'all_7_metrics':True,'18_delta_values_correct':True,'overflow':0})
 return {'pass':True,'cases':out,'screenshots':24,'delta_checks':72,'metric_checks':28}
if __name__=='__main__':
 try:
  v=gate(sys.argv[1],sys.argv[2]);print(json.dumps(v,indent=2))
 except Exception as e:print(json.dumps({'pass':False,'error':str(e)}));sys.exit(1)
