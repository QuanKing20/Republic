#!/usr/bin/env python3
"""Fail when a screenshot contains a decoded-but-unpainted portrait frame.
This checks actual raster evidence and never modifies the portrait catalogue.
"""
import json, sys
from pathlib import Path
from PIL import Image, ImageStat

def texture(im):
    return max(ImageStat.Stat(im.convert('RGB')).stddev)
def main(root):
    out=root/'qa-report/gameplay-art'
    cases=json.loads((out/'portrait-raster-proof.json').read_text())
    report=[]
    for case in cases:
        im=Image.open(out/case['screenshot']).convert('RGB')
        for p in case['portraits']:
            x,y,w,h=(p[k] for k in ('x','y','w','h'))
            # Exclude frame, antialiased edge and possible letterbox.
            rect=(round(x+w*.2),round(y+h*.2),round(x+w*.8),round(y+h*.8))
            if not (0<=rect[0]<rect[2]<=im.width and 0<=rect[1]<rect[3]<=im.height):
                raise RuntimeError('Portrait proof crop outside screenshot')
            actual=texture(im.crop(rect))
            src=(root/p['src']).resolve()
            if not src.is_relative_to((root/'assets/portraits').resolve()):raise RuntimeError('Invalid portrait path')
            original=Image.open(src).convert('RGB');sw,sh=original.size
            source=texture(original.crop((int(sw*.2),int(sh*.2),int(sw*.8),int(sh*.8))))
            threshold=min(7.0,source*.30)
            report.append({'screenshot':case['screenshot'],'src':p['src'],'rasterTexture':round(actual,3),'sourceTexture':round(source,3),'threshold':round(threshold,3),'pass':actual>=threshold and actual>1.0})
    (out/'portrait-raster-report.json').write_text(json.dumps(report,indent=2)+'\n')
    print('PORTRAIT RASTER:',json.dumps({'passed':sum(p['pass'] for p in report),'total':len(report),'failed':[p for p in report if not p['pass']]}))
    return 0 if report and all(p['pass'] for p in report) else 1
if __name__=='__main__':sys.exit(main(Path(__file__).resolve().parents[2]))
