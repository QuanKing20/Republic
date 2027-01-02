#!/usr/bin/env python3
"""Fast scene-style rejection. Flat-neighbor score is NOT an aesthetic certification.
Uses legacy scene generators only as negative fixtures; never modifies any artwork.
"""
import argparse, hashlib, io, json, subprocess, sys
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter
import cairosvg

KEYS = ('citizen-office','legislative-office','governor-office','president-office')
LEGACY = ('people','office','ceremony','chamber','press','court','hq','career','draft','laws','crisis','justice','nation','econ','grid')
LIMIT = .78  # provisional threshold chosen from observed original artwork and old scene renderings
SIZE = (256,144)

def metrics(image):
    image = image.convert('RGB').resize(SIZE, Image.Resampling.BILINEAR)
    w,h = SIZE
    p = list(image.getdata())
    flat = total = 0
    for y in range(h):
        for x in range(w):
            i=y*w+x; a=p[i]
            for j in ((i+1,) if x+1<w else ()) + ((i+w,) if y+1<h else ()):
                b=p[j]; total+=1
                if max(abs(a[k]-b[k]) for k in range(3))<=2: flat+=1
    ratio=flat/total
    return {'flatNeighborFraction':round(ratio,6),'flatStyleFlag':ratio>=LIMIT}

# Run the real legacy generators in an isolated VM. No game state or user files.
FIXTURES = r'''const fs=require('node:fs'),vm=require('node:vm');const ctx=vm.createContext({});
vm.runInContext('const hs=(id,k)=>{const x=Math.sin((id+1)*12.9898+k*78.233)*43758.5453;return x-Math.floor(x)};'+fs.readFileSync(process.argv[1],'utf8'),ctx,{timeout:3000});
const out=[];for(const k of JSON.parse(process.argv[2]))for(const seed of [17,3,42]){const svg=vm.runInContext('sceneArt('+JSON.stringify(k)+','+seed+')',ctx,{timeout:3000});out.push({k,seed,svg:svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')})}console.log(JSON.stringify(out));'''

def run(root, strict):
    report={'mode':'pixel-screening-not-semantic-certification','threshold':LIMIT,'normalizedSize':list(SIZE),'negative':[],'painted':[],'status':'blocked','limitations':['Threshold is provisional and specific to Federalis decorative environments.','Smooth but suitable artwork can be flagged; noise can fool a flatness metric.','Original artwork and legacy seed 17 informed the threshold. Seeds 3 and 42 are additional variants, not independent art styles.','Passing this screen does not certify the semantic style or visual quality.']}
    out=root/'qa-report'/'visual-style';out.mkdir(parents=True,exist_ok=True)
    try:
        fixtures=json.loads(subprocess.check_output(['node','-e',FIXTURES,str(root/'src'/'scenes.js'),json.dumps(LEGACY)],timeout=30,text=True))
        for f in fixtures:
            image=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=f['svg'].encode(),output_width=768,output_height=144)))
            report['negative'].append({'kind':f['k'],'seed':f['seed'],**metrics(image)})
        files=[root/'assets'/'scenes'/(k+'.webp') for k in KEYS]
        for path in files:
            if not path.is_file():continue
            raw=path.read_bytes();im=Image.open(io.BytesIO(raw)).convert('RGB')
            for variant, image in [('original',im),('darkened',ImageEnhance.Brightness(im).enhance(.55)),('slightly-blurred',im.filter(ImageFilter.GaussianBlur(2)))]:
                report['painted'].append({'key':path.stem,'variant':variant,'sha256':hashlib.sha256(raw).hexdigest(),**metrics(image)})
        report['summary']={'legacyFlagged':sum(r['flatStyleFlag'] for r in report['negative']),'legacyTotal':len(report['negative']),'paintedFlagged':sum(r['flatStyleFlag'] for r in report['painted']),'paintedTotal':len(report['painted']),'originalsPresent':sum(p.is_file() for p in files)}
        if not all(r['flatStyleFlag'] for r in report['negative']):raise RuntimeError('Known rejected scene escaped flatness screening')
        if any(r['flatStyleFlag'] for r in report['painted']):raise RuntimeError('Painted candidate flagged: require semantic re-examination, not auto-promotion')
        if strict and report['summary']['originalsPresent']!=len(KEYS):raise RuntimeError('Required painted assets absent')
        report['status']='pixel-screening-pass' if report['summary']['originalsPresent']==len(KEYS) else 'legacy-negative-pass-paintings-incomplete'
    except Exception as e:
        report['error']=str(e)
    finally:
        (out/'pixel-screening.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
        print('PIXEL STYLE:',json.dumps({'status':report['status'],'summary':report.get('summary'),'error':report.get('error')}))
    return 1 if report['status']=='blocked' else 0

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[2]);p.add_argument('--strict-painted',action='store_true');a=p.parse_args();sys.exit(run(a.root.resolve(),a.strict_painted))
