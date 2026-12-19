import json,hashlib,math,sys,copy
from pathlib import Path
def req(ok,msg):
 if not ok:raise ValueError(msg)
def num(s):return float(s.replace(',','').replace(' pp',''))
def check(r,root):
 req(not r['errors'],'browser errors')
 rows=r['rows'];req(len(rows)==12,'context count')
 c=dict(contexts=0,quarter_pairs=0,off_identical=0,calculations=0,rank_values=0,rank_orders=0,focus=0,activity_values=0,screenshots=0)
 for st,w in {'OH':1280,'TX':1440,'NE':1920,'CA':2560}.items():
  g={x['kind']:x for x in rows if x['cfg']['st']==st};req(set(g)=={'base','off','on'},'fixture group');b,o,a=[g[k] for k in ('base','off','on')]
  for x in (b,o,a):
   req(x['cfg']['w']==w and len(x['q'])==6 and x['q']==b['q'] and x['before']==b['before']==x['after'],'state parity')
   req(x["restored"]==x["before"],"Continue mismatch");c['contexts']+=1
   for name,sha in x['shots'].items():
    req(hashlib.sha256((root/f'{st}-{x["kind"]}-{name}.png').read_bytes()).hexdigest()==sha,'screenshot digest');c['screenshots']+=1
  c['quarter_pairs']+=12
  for k in b['shots']:req(b['shots'][k]==o['shots'][k],'disabled screenshot changed');c['off_identical']+=1
  req(len(a['activity']['vals'])==6 and 'not a single group' in a['activity']['text'],'activity disclosure')
  for v,n in zip(a['activity']['vals'],a['activity']['raw']):req(abs(num(v)-n)<=.500001,'wrong actual total');c['activity_values']+=1
  res=a['results'];req(len(res)==12,'interaction count')
  req([x['sort'] for x in res[:6]]==['dv','im','oc','rr','po','v'],'sort interactions')
  req([x['sel'] for x in res[6:]]==['RI','AK','HI','CA',st,'NY'],'state interactions')
  for i,x in enumerate(res):
   req(x['active']==('j109-sort' if i<6 else 'j109-state' if i<11 else 'j109-NY'),'focus');c['focus']+=1
   req(x['options']==50 and x['selected']=='j109-'+x['sel'] and x['overflow']<=1 and x['tableOverflow']<=1,'geometry or selection')
   raw={z['id']:z for z in x['raw']};req(len(raw)==50,'raw state count')
   req([z[0] for z in x['rows']]==['v','dv','im','oc','rr','po'],'table keys')
   digits={'v':0,'dv':1,'im':0,'oc':1,'rr':1,'po':2}
   for k,s,h,d in x['rows']:
    sv,hv=raw[x['sel']][k],raw[x['home']][k];tol=.5*10**-digits[k]+1e-8
    req(all(abs(num(a)-b)<=tol for a,b in zip((s,h,d),(sv,hv,sv-hv))),'comparison values')
    req(d.endswith(' pp')==(k in ('dv','oc','rr')),'delta units');c['calculations']+=3
   rank=x['rank'];k=x['sort'];req(len(rank)==50 and set(z[0] for z in rank)==set(raw),'rank coverage')
   vals=[raw[z[0]][k] for z in rank];req(all(a>=b for a,b in zip(vals,vals[1:])),'rank ordering');c['rank_orders']+=1
   for (_,v),n in zip(rank,vals):req(abs(num(v)-n)<=.5*10**-digits[k]+1e-8,'rank value');c['rank_values']+=1
 return c
if __name__=='__main__':
 r=json.load(open(sys.argv[1]));root=Path(sys.argv[2]);c=check(r,root);neg=[]
 for name,mut in [('restore mismatch',lambda x:x['rows'][2].update(restored='bad')),('state mutation',lambda x:x['rows'][2].update(after='bad')),('missing fixture',lambda x:x['rows'].pop()),('wrong total',lambda x:x['rows'][2]['activity']['vals'].__setitem__(0,'0')),('wrong delta',lambda x:x['rows'][2]['results'][0]['rows'][0].__setitem__(3,'9999')),('focus lost',lambda x:x['rows'][2]['results'][0].update(active='BODY')),('rank reversed',lambda x:x['rows'][2]['results'][0]['rank'].reverse()),('overflow',lambda x:x['rows'][2]['results'][0].update(overflow=99)),('wrong shot',lambda x:x['rows'][2]['shots'].update(home='bad'))]:
  t=copy.deepcopy(r);mut(t)
  try:check(t,root)
  except ValueError:neg.append(name)
  else:raise ValueError('negative control passed '+name)
 print(json.dumps({'passed':True,'counts':c,'negative_controls':neg,'release_accepted':False},indent=2))
