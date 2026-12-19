"""Fail-closed integration evidence gate. Does not waive independent or hosted acceptance."""
import collections,copy,hashlib,json,sys,zipfile
from pathlib import Path
PIN='133a4073e587193b0e0c8afd416ab1400671ce70792f4be029e8b04de3e115a5'
def req(b,msg):
 if not b:raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def evidence(r,shots):
 g,s,c,l,a=r
 req(g['pass'] and not g['errors'] and len(g['results'])==4,'gameplay count/errors')
 req([x['cfg']['st'] for x in g['results']]==['OH','TX','NE','CA'],'fixtures')
 for x in g['results']:
  req(len(x['rows'])==6 and set(x['interactions'])=={'legacy','sync','worker'},'missing pairs')
  for row in x['rows']:
   req(set(row)=={'legacy','sync','worker'} and len({v['hash'] for v in row.values()})==1 and len({v['q'] for v in row.values()})==1,'state mismatch')
  for arm,y in x['interactions'].items():
   req(y['browsingExact'] and y['continueExact'] and y['options']==50 and y['rows']==6 and y['overflow']<=1,'interaction failed')
   req(sha((shots/f'{x["cfg"]["st"]}-{arm}-energy.png').read_bytes())==y['shot'],'wrong shot')
 req(s['pass'] and not s['errors'] and len(s['rows'])==18 and all(x['pass'] for x in s['rows']),'safety')
 req(collections.Counter(x['type'] for x in s['rows'])=={'manual-race':4,'confirmation-race':4,'abort-recovery':2,'corrupt-record':2,'disabled-parity':2,'quarter-autosave':2,'worker-backlog-recovery':1,'unsupported-origin':1},'safety inventory')
 req(c['pass'] and c['actualProcessSIGKILL'] and c['heldPrecommitWorkerReply'] and c['priorAcknowledgedHash']==c['restartHash'] and c['pendingHash']==c['retryHash'] and c['pendingHash']!=c['priorAcknowledgedHash'],'crash parity')
 req(l['checks']=={'root':302,'game':200,'head':200,'outside':404,'unknown':404,'externalHost':403,'externalOrigin':403,'post':405} and all(l[k] for k in ['fixedPortConflictRejected','tamperedManifestRejected','tamperedAssetRejected','serverRestart','browserProcessRestart','continueExact','legacySentinelPreserved']),'launcher')
 req(a['complete_machine_evidence'] and a['machine_visual_clear'] and not a['release_accepted'] and not a['findings'] and not a['errors'],'atlas')
 return True
if __name__=='__main__':
 d=Path(sys.argv[1]);archive=Path(sys.argv[2]);req(sha(archive.read_bytes())==PIN,'wrong exact archive')
 with zipfile.ZipFile(archive) as z:
  names=z.namelist();root=names[0].split('/')[0]+'/';m=json.loads(z.read(root+'CH108-MANIFEST.json'));req(set(names)=={root+k for k in m['files']}|{root+'CH108-MANIFEST.json'},'archive inventory');req(all(sha(z.read(root+k))==h for k,h in m['files'].items()),'archive hash')
 r=[json.loads((d/p).read_text()) for p in ['gameplay.json','safety.json','crash.json','launcher.json','quality/verdict.json']]
 req(evidence(r,d),'baseline')
 controls=[]
 for name,change in [('missing career',lambda x:x[0]['results'].pop()),('changed state',lambda x:x[0]['results'][0]['rows'][0]['worker'].update(hash='bad')),('false Continue',lambda x:x[0]['results'][0]['interactions']['sync'].update(continueExact=False)),('missing photo',lambda x:x[0]['results'][0]['interactions']['sync'].update(shot='bad')),('missing safety',lambda x:x[1]['rows'].pop()),('crash mismatch',lambda x:x[2].update(restartHash='bad')),('external host allowed',lambda x:x[3]['checks'].update(externalHost=200)),('atlas failure',lambda x:x[4].update(machine_visual_clear=False))]:
  t=copy.deepcopy(r);change(t)
  try:evidence(t,d);rejected=False
  except (ValueError,KeyError,FileNotFoundError):rejected=True
  controls.append({'name':name,'rejected':rejected})
 req(all(x['rejected'] for x in controls),'negative control accepted')
 print(json.dumps({'pass':True,'release_accepted':False,'negative_controls':controls,'verified_archive':PIN},indent=2))
