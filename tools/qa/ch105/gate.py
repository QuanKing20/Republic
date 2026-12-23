"""Fail closed on incomplete press interactions or wrong state/screenshots.
Checks the actual report list against independently filtered raw news for the frozen panel."""
import json,hashlib,re,sys
from pathlib import Path
from PIL import Image
def req(x,msg):
 if not x:raise ValueError(msg)
def gate(r,shots):
 rows=r['rows'];req(not r['errors'],'errors')
 expected={(w,h,k) for w,h in [(1280,720),(1440,900),(1920,1080),(2560,1600)] for k in ('old','off','on')}
 req(len(rows)==12 and {(x['w'],x['h'],x['kind']) for x in rows}==expected,'panel shape')
 results=[]
 def shot(z,n,d):
  f=Path(shots)/f'{z["w"]}-{z["kind"]}-{n}.png'
  req(hashlib.sha256(f.read_bytes()).hexdigest()==d,'screenshot hash')
  with Image.open(f) as i:req(i.size==(z['w'],z['h']),'screenshot size');i.verify()
 for w,h,_ in sorted(expected):
  if _!='on':continue
  a,b,c=[next(x for x in rows if x['w']==w and x['kind']==k) for k in ('old','off','on')]
  req(a['start']==a['end']==b['start']==b['end']==c['start']==c['end'],'state drift')
  req(a['initial']==b['initial'] and a['front']==b['front'],'disabled parity')
  for z in (a,b,c):shot(z,'front',z['front'])
  s=c['steps'];raw=c['initial']['news'];unique=list({(x['q'],x['h'],x['b']):x for x in reversed(raw)}.values())[::-1]
  # Preserve first occurrences in original newest-first order, independent of candidate logic.
  seen=set();unique=[]
  for x in raw:
   k=(x['q'],x['h'],x['b'])
   if k not in seen:unique.append(x);seen.add(k)
  def same(key,items,n=7):
   z=s[key];req(z['news']==raw,'news changed')
   req(z['count'].split()[0]==str(len(items)),key+' count')
   req([(a['t'],a['q']) for a in z['rows']]==[(a['h'],a['q']) for a in items[:n]],key+' order')
   req(z['overflow']==z['formOverflow']==0,key+' overflow')
   req(z['numberCount']==0,key+' redundant numbering')
  same('all',unique);same('more',unique,17);same('old',unique[::-1])
  enacted=[x for x in unique if re.match(r'^Gov\. .+ signs the .+\d+[–-]\d+',x['b'])]
  req(len(enacted)==20,'frozen enacted fixture changed')
  same('law',enacted[::-1]);req(all(x['cat']=='Legislation' for x in s['law']['rows']),'law tag')
  req(sum(x['k']=='law' for x in c['initial']['live'])==0,'legacy classifier baseline changed')
  same('date',[x for x in unique if x['q']==s['dateValue']])
  same('query',[x for x in unique if 'law' in (x['h']+' '+x['b']).lower()])
  same('empty',[]);same('clear',unique)
  target=unique[2];labs=['The Capitol Ledger','Commonwealth Herald','The Free Dispatch']
  for k in ('selected','her','dis','led','broadcast'):
   z=s[k];req(z['original']==target['h'] and z['body']==target['b'] and z['comparison']==labs,k+' same report')
   req(z['overflow']==z['formOverflow']==0,k+' overflow')
  req(s['her']['headline']!=s['dis']['headline'],'editorial contrast absent')
  req('type="submit"' in s['query']['focus'] and 'data-value="7"' in s['more']['focus'],'search/show more focus')
  req(s['poll']['poll'] and not s['poll'].get('count'),'poll watch navigation')
  for name,key in [('compare','comparison'),('broadcast','broadcastShot'),('poll','pollShot')]:shot(c,name,s[key])
  results.append({'width':w,'distinct':len(unique),'law_reports':len(enacted),'old_law_reports':0,'filter_checks':8,'outlet_checks':5,'state_parity':True,'legacy_parity':True,'poll_navigation':True})
 return {'pass':True,'cases':results,'verified_screenshots':24,'filter_checks':32,'same_report_checks':20}
if __name__=='__main__':
 try:print(json.dumps(gate(json.load(open(sys.argv[1])),sys.argv[2]),indent=2))
 except Exception as e:print(json.dumps({'pass':False,'error':str(e)}));sys.exit(1)
