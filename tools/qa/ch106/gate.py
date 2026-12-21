import json,hashlib,sys
from pathlib import Path
from PIL import Image
def req(ok,msg):
 if not ok:raise ValueError(msg)
def total(x):return sum(c[2] for c in x['f'])+x['und']
def gate(r,shots,u,e):
 req(r['errors']==[],'runtime errors');req(len(r['rows'])==4,'panel length')
 req({(x['cfg']['st'],x['cfg']['pt'],x['cfg']['sd'],x['cfg']['start']) for x in r['rows']}=={('OH','D',7,'office'),('TX','R',19,'office'),('NE','R',43,'citizen'),('CA','D',17,'organizer')},'panel identity')
 req(u['sourceSha256']=='231cfd26ec1c4487f4b28d325696c8470790eb8d0e71e75c26fecce3a04ba5ab' and u['pass'] is True and u['cases']==52270 and sum(u['classes'][k] for k in ('empty','solePlayer','soleOther','multiplePlayer','multipleNoPlayer'))==u['cases'] and u['maxError']<1,'unit invariant receipts')
 req(e['pass'] is True and e['synthetic'] is True and e['errors']==[] and {x['fixture']['name'] for x in e['rows']}=={'empty','no player','sole player','legacy sole incomplete','two candidates'} and all(x['pass'] is True for x in e['rows']),'edge UI receipts')
 for row in e['rows']:
  f=row['fixture'];z=row['snap'];req(len(z['field'])==len(f['f'])+1 and z['values']==[str(c[2])+'%' for c in f['f']]+[str(f['und'])+'%'],'edge field mismatch')
  req(z['rating']==(f['name']=='two candidates') and (str(total(f))+'%') in z['balance'],'edge presentation mismatch')
 cases=[];oldBad=newBad=oldPhantom=newPhantom=0;oldAbsent=newAbsent=0
 def checkshot(cfg,kind,name,expected):
  f=Path(shots)/f'{cfg["st"]}-{kind}-{name}.png';req(hashlib.sha256(f.read_bytes()).hexdigest()==expected,'screenshot digest')
  with Image.open(f) as im:req(im.size==(cfg['w'],cfg['h']),'screenshot size');im.verify()
 for item in r['rows']:
  cfg=item['cfg'];d=item['data'];a,b,c=[d[k] for k in ('old','off','on')]
  req(a==b,'disabled parity '+cfg['st'])
  for k,z in d.items():
   req(len(z['obs'])==10 and [v['q'] for v in z['obs']]==list(range(10)),'quarters missing')
   req(z['stateBefore']==z['stateAfter'] and z['pollsBefore']==z['pollsAfter'],'read-only browsing')
   for n,field in [('overview','front'),('broadcast','bs')]:checkshot(cfg,k,n,z[field])
  old=a['obs'][-1]['polls'];new=c['obs'][-1]['polls']
  req(len(old)==len(new)==10,'poll count')
  for i,(x,y) in enumerate(zip(a['obs'],c['obs'])):
   req(x['state']==y['state'] and x['office']==y['office'] and x['ballot']==y['ballot'],'nonpoll gameplay changed')
   req(len(y['polls'])==i+1 and y['polls']==new[:i+1],'poll records mutated')
  for x,y in zip(old,new):
   req({k:v for k,v in x.items() if k not in ('f','you','opp','und')}=={k:v for k,v in y.items() if k not in ('f','you','opp','und','accounting')},'non-ballot poll fields drift')
   req(y['accounting']==1 and total(y)==100,'invalid sample accounting')
   req([(z[0],z[1],len(z)>3 and bool(z[3])) for z in x['f']]==[(z[0],z[1],len(z)>3 and bool(z[3])) for z in y['f']],'candidate identity changed')
   req(all(type(v[2]) is int and 0<=v[2]<=100 for v in y['f']) and type(y['und']) is int and 0<=y['und']<=100,'invalid shares')
   mine=[z[2] for z in y['f'] if len(z)>3 and z[3]];opp=[z[2] for z in y['f'] if len(z)==3 or not z[3]]
   req(y['you']==(mine[0] if mine else 0) and y['opp'] in (opp or [0]),'phantom share')
   oldBad+=total(x)!=100;newBad+=total(y)!=100
   oldPhantom+=not opp and x['opp']!=0;newPhantom+=not opp and y['opp']!=0
   oldAbsent+=not mine and x['you']!=0;newAbsent+=not mine and y['you']!=0
  for n in ('overview','broadcast'):
   z=c[n];req(z['balance'] and '100%' in z['balance'] and z['overflow']==0,'rendered balance')
   last=new[-1];req([v['share'] for v in z['field']]==[str(v[2])+'%' for v in last['f']]+[str(last['und'])+'%'],'rendered shares')
   req(all(v['width']==v['share'] for v in z['field']),'bar width')
  reload=item['reload'];req(len(reload)==2 and {v['type'] for v in reload}=={'legacy','new'} and all(v['ok'] and v['pollSame'] and v['stateSame'] for v in reload),'save poll compatibility')
  legacy=next(v for v in reload if v['type']=='legacy');req('Legacy record' in legacy['legacyDisplay']['balance'],'legacy disclosure')
  checkshot(cfg,'legacy','loaded',legacy['shot'])
  cases.append({'state':cfg['st'],'quarters':9,'polls':len(new),'nonpoll_parity':True,'reload':reload})
 return {'pass':True,'cases':cases,'natural_samples_each':40,'old_unbalanced':oldBad,'new_unbalanced':newBad,'old_phantom_opponent':oldPhantom,'new_phantom_opponent':newPhantom,'old_phantom_player':oldAbsent,'new_phantom_player':newAbsent,'full_screenshots':28}
if __name__=='__main__':
 try:print(json.dumps(gate(json.load(open(sys.argv[1])),sys.argv[2],json.load(open(sys.argv[3])),json.load(open(sys.argv[4]))),indent=2))
 except Exception as e:print(json.dumps({'pass':False,'error':str(e)}));sys.exit(1)
