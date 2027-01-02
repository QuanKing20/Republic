import json,os,sys,hashlib
sys.path.insert(0,'/home/user/Federalis/tools/portrait-qc')
from common import *
from PIL import Image
CH='/tmp/qc/ch129/desktop-preview'; PF=CH+'/src/pface.js'; chron=chronology_map(PF)
F548='/tmp/qc/src/pr548/tools/combined/portrait-factory/art/studio'
rev=json.load(open('/tmp/qc/ch129/candidate-qa/portrait-ch129-reverted.json'))['reverted']
rows=[]
def add(fam,src,ident,letter,path,v,note=""):
    order=stage_order(ident,chron); band=BANDS[order.index(letter)]
    w,h=Image.open(path).size
    rows.append(dict(family=fam,identity=ident,stage=letter,band=band,sha256=sha256(path),w=w,h=h,verdict=v,note=note,source=src))
# ---- 58 replacements (#546 -> #549)
H={ # stage-specific notes for c102 (a/b/c)
"c102_08b":"Deepened wrinkles and sculpted cheek; lead hold","c102_08c":"Deepened wrinkles; lead hold",
"c102_13a":"Reads 50+, older than the unchanged 45-54 stage (age regression)","c102_13c":"Deepened forehead and cheek lines; lead hold",
"c102_17a":"Reads about 50, older than unchanged 45-54 stage; lead hold",
"c102_18c":"Neck cords and wrinkles deepened; lead hold",
"c102_26a":"Gaunt cheeks and neck cords; reads 50+ at 35-44","c102_26c":"Neck cords deepened; lead hold",
"c102_28a":"Heavier lines, reads about 48 at 35-44","c102_28c":"Expression changed to a smile; lines deepened",
"c102_33a":"Face rounder and heavier than the original, reads older","c102_33c":"New forehead mole and blemish",
"c102_34a":"Over-sculpted cheek and jaw; lead hold","c102_34b":"Hair splits into two tones along a hard vertical line (artifact)","c102_34c":"Deepened lines; lead hold",
"c102_36a":"Reads 55 at 35-44; older than unchanged stages after it (regression)","c102_36b":"Hair grayer and face older than the unchanged 55-64 stage (regression)","c102_36c":"Neck cords deepened; lead hold"}
ADV={"c102_08a":"Passes on my review; sibling stages held by lead","c102_13b":"Passes on my review; identity held by lead","c102_17b":"Passes on my review; identity held by lead","c102_17c":"Passes on my review; identity held by lead","c102_18a":"Passes on my review; identity held by lead","c102_18b":"Passes on my review; identity held by lead","c102_26b":"Passes on my review; identity held by lead","c102_28b":"Passes on my review; identity held by lead","c102_09c":"Skin tone more orange than the original (palette)","c102_10c":"Contrast higher than the original (palette)"}
app=json.load(open('/tmp/qc/ch129/candidate-qa/portrait-ch122-applied.json'))
import re
for a in app:
    f=a['file']; ident=f[:-6]; l=f[-6]
    k=ident+l
    if f in rev: v="hold-reverted"; note=H.get(k,"Passes on my review; restored to honor the lead hold on this identity")
    elif ident=='cast220': 
        v="pass"; note={'f':"Reads mid-20s at 18-24 (advisory)",'a':"Reads about 32 at 25-34 (advisory)",'g':"Close to c in apparent age; more gray and lines recommended (advisory)"}.get(l,"")
        if note: v="pass-advisory"
    else:
        v="pass-advisory" if k in ADV else "pass"; note=ADV.get(k,"")
    add("PR546/549 replacement","#549",ident,l,f"{CH}/assets/portraits/{f}",v,note)
# ---- #548
N={('studio0015','a'):("pass-advisory","Reads about 26; drop earrings differ from later pearls"),('studio0015','d'):("reject","Three-quarter pose and lower crop break the frontal series; reads no older than c"),('studio0015','g'):("pass-advisory","Overshoots to about 90, gaunt; clothing changes"),
('studio0016','a'):("pass-advisory","Reads 28-30; head scale larger than later stages"),('studio0017','a'):("pass-advisory","Reads about 30"),('studio0017','g'):("pass-advisory","Clothing and pose change"),
('studio0018','f'):("reject","Style break: white backdrop, sketch rendering, different palette"),('studio0018','e'):("pass-advisory","Head scale larger than neighbours"),('studio0018','d'):("pass-advisory","Darker palette than neighbours"),
('studio0019','e'):("reject","Hairstyle changes from afro to a side sweep, jewelry changes, hair reads younger than d"),
('studio0020','d'):("reject","Figure about 35% smaller than neighbours and darker palette"),
('studio0021','a'):("pass-advisory","Glasses frames reddish; later stages black"),
('studio0022','a'):("reject","Gray in temples and beard at 18-24; reads 35+, older than b (regression)"),
('studio0023','d'):("reject","Seated three-quarter pose with chair visible, small dark figure"),('studio0023','g'):("pass-advisory","Tight crop breaks scale"),
('studio0024','d'):("reject","Age regression: dark hair and goatee, reads younger than c which has gray streaks"),('studio0024','c'):("pass-advisory","Gray appears earlier than d; fix with d or tone c down")}
for n in range(15,25):
    i=f"studio{n:04d}"
    for l in "abcdefg":
        v,note=N.get((i,l),("pass",""))
        add("PR548 batch 1","#548 895f30c",i,l,f"{F548}/{i}{l}.webp",v,note)
# ---- studio2035-2039
M={('studio2035','a'):("pass-advisory","Reads about 28"),('studio2035','g'):("hold","Regression: reads about 65 and no older than f; 75+ not met"),
('studio2036','g'):("hold","Not visibly older than f; 75+ not met"),('studio2037','d'):("pass-advisory","Abrupt red-to-gray hair step from c"),
('studio2037','e'):("hold","Regression: hair browner and fuller than d, reads younger"),('studio2037','g'):("hold","Nearly identical to f; 75+ not met"),
('studio2038','g'):("hold","Regression: reads about 65, hair less gray than f"),('studio2039','g'):("hold","Regression: face older but hair darker than f")}
for n in range(2035,2040):
    i=f"studio{n}"
    for l in "abcdefg":
        v,note=M.get((i,l),("pass",""))
        add("studio2035-2039","#549",i,l,f"{CH}/assets/portraits/{i}{l}.webp",v,note)
P549='/tmp/qc/p549/desktop-preview/assets/portraits/'
for r in rows:
    if r["verdict"]=="hold-reverted":
        f=r["identity"]+r["stage"]+".webp"; r["restored_original_sha256"]=r["sha256"]; r["sha256"]=sha256(P549+f); r["w"],r["h"]=Image.open(P549+f).size
json.dump(rows,open('/tmp/qc/out/stage-verdicts.json','w'),indent=1)
import collections
print(len(rows),collections.Counter(r['verdict'] for r in rows))
for fam in dict.fromkeys(r['family'] for r in rows): print(fam,collections.Counter(r['verdict'] for r in rows if r['family']==fam))
