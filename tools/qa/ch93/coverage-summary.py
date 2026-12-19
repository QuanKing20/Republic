"""Join AST function inventory to V8 precise function ranges by exact UTF-16 offsets.
Entry coverage only: not statement/branch coverage, no claim of correctness."""
import json,sys
from pathlib import Path
from urllib.parse import urlparse,unquote
from collections import defaultdict,Counter
source=json.load(open(sys.argv[1]));cov=json.load(open(sys.argv[2]));matches=defaultdict(int)
for x in cov:
 name=Path(unquote(urlparse(x['url']).path)).name
 for f in x['functions']:
  if not f['ranges']:continue
  a=f['ranges'][0];k=(name,a['startOffset'],a['endOffset']);matches[k]=max(matches.get(k,0),a['count'])
files=defaultdict(Counter);unobserved=[];matched=0
for f in source['functions']:
 k=(f['file'],f['start'],f['end']);c=matches.get(k)
 status='entered' if c is not None and c>0 else 'matched_zero' if c is not None else 'unmatched'
 files[f['file']][status]+=1
 if status!='entered':unobserved.append({**f,'status':status})
 if c is not None:matched+=1
total=Counter()
for a in files.values():total.update(a)
r={'functionCounts':dict(total),'totalFunctions':len(source['functions']),'exactRangeMatches':matched,'files':dict(files),'unobserved':sorted(unobserved,key=lambda x:-x['branches'])}
Path(sys.argv[3]).write_text(json.dumps(r,separators=(',',':')))
print(json.dumps({k:v for k,v in r.items() if k not in ('files','unobserved')},indent=2))
print('most not entered by file',sorted([(k,v.get('matched_zero',0)+v.get('unmatched',0),v.get('entered',0)) for k,v in files.items()],key=lambda x:-x[1])[:15])
