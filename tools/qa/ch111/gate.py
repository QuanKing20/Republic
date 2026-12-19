"""Fail-closed coverage gate for actual multi-state People roster observations; not visual an age/identity certification."""
import json,sys,copy,hashlib,zipfile
from pathlib import Path
EXPECTED={(st,pt,sd,q) for st,pt,sd in [('OH','D',7),('OH','R',19),('TX','R',43),('TX','D',55),('CA','D',17),('CA','R',71),('NE','R',43),('AL','D',95)] for q in [0,1]}
def gate(r,archive=None):
 findings=[];errors=[];seen=set();tot=0;paint=0
 try:
  if archive is not None:
   if hashlib.sha256(Path(archive).read_bytes()).hexdigest()!=r.get('archiveSha256'):raise ValueError('archive SHA mismatch')
   with zipfile.ZipFile(archive) as z:
    names=[n for n in z.namelist() if n.endswith('/CH110-GAME.json')]
    if len(names)!=1 or hashlib.sha256(z.read(names[0])).hexdigest()!=r.get('manifestSha256'):raise ValueError('game manifest mismatch')
  if type(r['errors']) is not list or r['errors']:raise ValueError('browser errors')
  if type(r['rows']) is not list:raise ValueError('invalid inventory')
  for row in r['rows']:
   key=tuple(row[k] for k in ('st','pt','sd','q'))
   if key not in EXPECTED or key in seen:raise ValueError('unexpected or duplicate case')
   seen.add(key)
   for k in ('rows','painted','decoded','duplicateFiles','sharedPeople','assigned','fallback'):
    if type(row[k]) is not int or row[k]<0:raise ValueError('invalid count '+k)
   if not 0<=row['decoded']<=row['painted']<=row['rows'] or row['rows']<=0:raise ValueError('invalid cardinality')
   if type(row['metadataIncompatible']) is not list:raise ValueError('invalid metadata receipt')
   tot+=row['rows'];paint+=row['painted']
   if row['painted']!=row['rows'] or row['decoded']!=row['painted'] or row['duplicateFiles'] or row['sharedPeople'] or row['metadataIncompatible']:
    findings.append({'fixture':key,'rows':row['rows'],'painted':row['painted'],'decoded':row['decoded'],'fallback':row['rows']-row['painted'],'duplicateFiles':row['duplicateFiles'],'sharedPeople':row['sharedPeople'],'metadataIncompatible':row['metadataIncompatible']})
  if seen!=EXPECTED:raise ValueError('missing case')
 except (ValueError,KeyError,TypeError) as e:errors.append(str(e))
 return {'complete':not errors,'coverageClear':not errors and not findings,'rows':tot,'painted':paint,'cases':len(seen),'findings':findings,'errors':errors,'humanVisualReviewRequired':True,'releaseAccepted':False}
def controls(r):
 good=copy.deepcopy(r)
 # Synthetic positive control only (not observed art or actual gameplay).
 for x in good['rows']:x['painted']=x['decoded']=x['rows'];x['duplicateFiles']=x['sharedPeople']=0;x['metadataIncompatible']=[]
 assert gate(good)['coverageClear']
 tests=[]
 for label,mut in [('missing case',lambda x:x['rows'].pop()),('duplicate case',lambda x:x['rows'].append(x['rows'][0])),('missing paint',lambda x:x['rows'][0].update(painted=97,decoded=97)),('failed decode',lambda x:x['rows'][0].update(decoded=97)),('duplicate file',lambda x:x['rows'][0].update(duplicateFiles=1)),('shared identity',lambda x:x['rows'][0].update(sharedPeople=1)),('metadata mismatch',lambda x:x['rows'][0].update(metadataIncompatible=[{'id':1}])),('invalid counts',lambda x:x['rows'][0].update(rows=True)),('browser error',lambda x:x['errors'].append('bad'))]:
  t=copy.deepcopy(good);mut(t);assert not gate(t)['coverageClear'],label;tests.append(label)
 return tests
if __name__=='__main__':
 r=json.load(open(sys.argv[1]));v=gate(r,sys.argv[2]);v['negativeControls']=controls(r);print(json.dumps(v,indent=2));sys.exit(0 if v['coverageClear'] else 1)
