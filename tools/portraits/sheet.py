import sys,os
from PIL import Image, ImageDraw
d=sys.argv[1]; out=sys.argv[2]; names=sys.argv[3:] or sorted(f[:-4] for f in os.listdir(d) if f.endswith('.png'))
cols=min(len(names),int(os.environ.get('COLS',4))); first=Image.open(os.path.join(d,names[0]+'.png')); w,h=first.size; s=float(os.environ.get('SC',1)); w=int(w*s);h=int(h*s)
rows=(len(names)+cols-1)//cols; W=Image.new('RGBA',(cols*w,rows*h),(70,76,86,255)); dr=ImageDraw.Draw(W)
for i,n in enumerate(names):
    im=Image.open(os.path.join(d,n+'.png')).convert('RGBA'); im=im.resize((w,h),Image.LANCZOS); W.alpha_composite(im,((i%cols)*w,(i//cols)*h)); dr.text(((i%cols)*w+4,(i//cols)*h+4),n,fill=(255,255,255,255))
W.convert('RGB').save(out)
