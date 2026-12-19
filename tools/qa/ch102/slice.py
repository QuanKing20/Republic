"""Deterministic sprite extraction; source images remain untouched. ImageMagick WebP encoding."""
import subprocess,json,hashlib,pathlib,sys
P=pathlib.Path
out=P(__file__).parent/'art'
# Appearance group tags are manually estimated from the generated art, not inferred ethnicity.
groups=[
[(2,[2,3],0,0,0),(2,[3,4],0,0,0),(2,[2,3],0,0,1),(0,[3,4],0,0,0),(0,[1,2,3],1,0,1),(0,[4,5],0,0,0)],
[(2,[0,1],2,0,0),(2,[1,2,3],0,1,0),(2,[3,4],0,1,1),(2,[5,6],0,0,0),(0,[0,1],3,0,0),(0,[3,4],0,0,0)],
[(2,[6,7],0,1,0),(0,[6,7],0,0,0),(2,[0,1,2],1,0,1),(2,[2,3],0,0,0),(0,[2,3],0,0,0),(0,[5,6],0,0,1)],
[(2,[0,1],2,1,0),(2,[0,1],3,0,0),(2,[1,2,3],0,0,0),(2,[3,4],0,1,0),(0,[6,7],0,0,0),(0,[2,3],0,0,0)],
[(0,[0,1],2,0,1),(0,[2,3],0,0,0),(0,[4,5],0,0,0),(0,[6,7],0,0,1),(2,[6,7],0,1,0),(2,[3,4],0,0,0)],
[(2,[3,4],0,0,0),(2,[2,3],0,1,0),(2,[4,5],0,0,1),(2,[2,3],0,0,0),(0,[3,4],0,0,0),(0,[5,6],0,0,1)]]
entries=[];srcs=[];files={}
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
for si,src in enumerate(map(P,sys.argv[1:])):
 size=subprocess.check_output(['magick','identify','-format','%w %h',str(src)],text=True).split();w,h=map(int,size);assert (w,h)==(1536,1024)
 srcs.append({'name':src.name,'sha256':sha(src),'width':w,'height':h})
 for col,(g,sk,hc,fh,gl) in enumerate(groups[si]):
  i=f'c102_{si*6+col+1:02d}';entries.append(dict(i=i,g=g,sk=sk,hc=hc,fh=fh,gl=gl,b=[0,1,2],n=3))
  for row,stage in enumerate('abc'):
   # exact equal tiles, trim one pixel from each edge to avoid grid seams.
   x0=col*w//6+1;x1=(col+1)*w//6-1;y0=row*h//3+1;y1=(row+1)*h//3-1
   f=out/(i+stage+'.webp');subprocess.run(['magick',str(src),'-crop',f'{x1-x0}x{y1-y0}+{x0}+{y0}','+repage','-quality','90',str(f)],check=True)
   wh=subprocess.check_output(['magick','identify','-format','%w %h',str(f)],text=True).split();assert list(map(int,wh))==[x1-x0,y1-y0]
   files[f.name]={'sha256':sha(f),'width':int(wh[0]),'height':int(wh[1]),'source':si,'tile':[col,row]}
assert len({x['sha256'] for x in files.values()})==len(files)==108
(out/'catalog.js').write_text('const CH102_ART='+json.dumps(entries,separators=(',',':'))+';\n')
(out/'art-manifest.json').write_text(json.dumps({'sources':srcs,'entries':entries,'files':files,'status':'candidate artwork; manually reviewed sheet, no independent identity-model or owner approval; 3 age bands, no resampling'},indent=2)+'\n')
