"""Validate actual browser receipts against retained data, exact screenshots, and recorded actions."""
import hashlib,json,sys
from pathlib import Path
from PIL import Image
def req(ok,msg):
 if not ok:raise ValueError(msg)
def gate(receipt,shots,longfile):
 r=json.loads(Path(receipt).read_text());rows=r['rows'];req(not r['errors'],'runtime error')
 expected={(w,h,k) for w,h in [(1280,720),(1440,900),(1920,1080),(2560,1600)] for k in ['old','off','on']}
 req(len(rows)==12 and {(x['w'],x['h'],x['kind']) for x in rows}==expected,'panel shape')
 def checkshot(w,h,kind,name,digest):
  f=Path(shots)/f'{w}-{kind}-{name}.png'
  req(hashlib.sha256(f.read_bytes()).hexdigest()==digest,'screenshot digest')
  with Image.open(f) as im:req(im.size==(w,h),'screenshot size');im.verify()
 results=[]
 for w,h in [(1280,720),(1440,900),(1920,1080),(2560,1600)]:
  a,b,c=[next(x for x in rows if x['w']==w and x['kind']==k) for k in ['old','off','on']]
  req(a['start']==a['end']==b['start']==b['end']==c['start']==c['end'],f'{w}: G/R drift')
  req(a['initial']==b['initial'] and a['personal']==b['personal']==c['personal'] and a['world']==b['world'],f'{w}: legacy parity')
  for z in [a,b,c]:
   for name in ['world','personal']:checkshot(w,h,z['kind'],name,z[name])
  checkshot(w,h,'on','personal-return',c['steps']['personal'])
  s=c['initial'];steps=c['steps'];all=s['live']+[dict(i=x[0],q=x[1],k=x[2],t=x[3],w=3,st=x[4],ids=[int(i) for i in x[5].split(',')] if x[5] else []) for x in s['arc']]
  desc=sorted(all,key=lambda x:(x['q'],x['i']),reverse=True);ids=lambda e:[x['i'] for x in e]
  req(len(set(ids(all)))==len(all),'duplicate historical id')
  req(s['stats']==[len(all),sum(e['w']>=2 for e in all),sum(0 in e['ids'] for e in all),len({e['st'] for e in all if e['st']})],f'{w}: incorrect totals')
  req(len(a['initial']['options'])==50 and 'OH' not in a['initial']['options'] and len(s['options'])==51 and 'OH' in s['options'],f'{w}: home option missing')
  def match(key,expected,offset=0):
   x=s if key=='initial' else steps[key]
   req(x['rendered']==ids(expected[offset:offset+24]),f'{w}: {key} incorrect result')
   req(x['total'].split()[0]==str(len(expected)),f'{w}: {key} incorrect count')
   req(x['overflow']==x['archiveOverflow']==0,f'{w}: {key} overflow')
   req(x['world']=='world',f'{w}: {key} wrong route')
  match('initial',[e for e in desc if e['w']>=2]);match('all',desc);match('next',desc,24);match('prev',desc);match('old',list(reversed(desc)))
  match('law',[e for e in reversed(desc) if e['k']=='law']);match('state',[e for e in reversed(desc) if e['k']=='state']);match('year',[e for e in reversed(desc) if e['k']=='state' and 2027+e['q']//4==2027])
  match('home',[e for e in desc if e['st']=='OH']);match('ca',[e for e in desc if e['st']=='CA']);match('player',[e for e in desc if 0 in e['ids']])
  match('search',[e for e in desc if 'california' in e['t'].lower() or e['st']=='CA']);match('empty',[])
  match('return',desc);req(steps['next']['active']=='c104-results' and steps['prev']['active']=='c104-results',f'{w}: page focus')
  req(steps['search']['active']=='al-q' and steps['empty']['active']=='al-q',f'{w}: search focus')
  home=steps['home'];req(home['homeActual']==[home['homeGov']+' ('+home['homeParty']+')'],f'{w}: governor mismatch')
  req(home['renderedSeats']==[[ch,f'D {d} · R {r}'] for ch,d,r in home['homeSeats']],f'{w}: chamber mismatch')
  req(steps['dossier']['profile'] and not steps['closed']['profile'],f'{w}: dossier interaction')
  req(sum(steps['breakdown'])==len(all),f'{w}: category counts')
  results.append({'width':w,'matched_filters':14,'home_governor':home['homeGov'],'home_chambers':len(home['homeSeats']),'state_parity':True,'disabled_parity':True,'focus':True,'dossier':True})
 l=json.loads(Path(longfile).read_text());req(l['pass'] and l['errors']==[] and l['start']==l['end'],'long career parity')
 req(len(l['expected'])>120 and l['expected']==l['seen'] and len(set(l['seen']))==len(l['seen']),'long pagination missing or duplicated')
 req([i for page in l['pages'] for i in page['ids']]==l['expected'],'long page order')
 qa=[x['q'] for x in l['actions'] if isinstance(x,dict)];req(qa==list(range(1,len(qa)+1)),'incorrect quarter actions')
 return {'pass':True,'cases':results,'screenshots_verified':28,'filter_checks':56,'long_quarters':len(qa),'long_entries':len(l['expected']),'long_pages':len(l['pages'])}
if __name__=='__main__':
 try:print(json.dumps(gate(*sys.argv[1:4]),indent=2))
 except Exception as e:print(json.dumps({'pass':False,'error':str(e)}));sys.exit(1)
