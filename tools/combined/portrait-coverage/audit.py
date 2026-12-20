"""Read-only source gate. No game, browser, build or launcher execution."""
import hashlib,json,re,sys,subprocess
from PIL import Image
from pathlib import Path

def require(ok,message):
    if not ok: raise ValueError(message)

def audit(root,overlay=None):
    src=root/'src'
    files={p.relative_to(src).as_posix():p.read_text() for p in src.rglob('*') if p.suffix in ('.js','.css')}
    if overlay:
        for p in (overlay/'src').iterdir():
            require(p.name in files,'Unexpected overlay '+p.name)
            files[p.name]=p.read_text()
    for k,s in files.items():
        require(not re.search(r'\b(?:lkPaint|lkSvg(?:Flat)?|lkHairParts|precinctPortrait|r80-drawn|pc-seal|portraitSeal)\b',s),k+': legacy portrait route')
        if k.endswith('.js') and k!='pface.js':
            require('assets/portraits/' not in re.sub(r'(?m)^\s*//.*','',s),k+': direct portrait file')
    paths={
      'art.js':['return portraitSvg(m,sz,cls)'],
      'look.js':['return pi||portraitUnavailable({nm:m&&m.nm,sz,cls})'],
      'pface.js':['img.outerHTML=portraitUnavailable(', 'tried.add(match[2])','const next=order.find(b=>!tried.has(b))','img.removeAttribute("onerror")','onerror="pfRecover(this)"','function pfCoverage','x.local-y.local||x.n-y.n'],
      'pid75.js':['for(const m of p75Campaign())add(m,4)', 'for(const id of field)put(id,-1)', 'const unavailable=field.has(id)?taken:reserved','reserved.add(e.i)','S.r[id]=e.i','p75Valid(S.r[id])','pend.sort((a,b)=>(rank.get(a[0])??9)-(rank.get(b[0])??9))','!taken.has(e.i)&&pfCompatible(a,e)','C.nom?.D,C.nom?.R,C.ind,...(C.hop?.D||[]),...(C.hop?.R||[]),C.seat'],
      'career.js':['ensureCamp(1)}\n if(G.camp&&typeof p75Safe==="function")p75Safe("filing");\n render()'],
      'raceview.js':['return c?portrait(c,sz):""','class="rk-who">${rkFace(c,34)}','c?rkFace(c,82)','rkFace(c,44)','rkFace(c,30)','rkFace(c,56)'],
      'screens.js':['class="profile-portrait">${portrait(m,104)}'],
      'menu.js':['return portrait({id:0,P:1,app:m.app'],
      'ch80.js':['${portrait(m, sz)}'],
    }
    for k,expected in paths.items():
        for token in expected: require(token in files[k],k+': missing '+token)
    require(files['pface.js'].count('onerror="pfRecover(this)"')==2,'missing image recovery')
    require('initials(r.nm)' not in files['exdesk.js'],'cabinet initials route remains')
    require('data-ch57-face="initials"' not in files['chamber-ch57-people.js'] and 'art.innerHTML = `<span class="ch57-mono' not in files['chamber-ch57-people.js'],'initials route remains')
    require(files['pface.js'].count('assets/portraits/${f}.webp')==2,'image source changed')
    require('dashed' not in ''.join(l for l in files['pid75.css'].splitlines() if 'pid-gap' in l),'debug frame')
    for k in [*paths,'paint.js']:
        subprocess.run(['node','--check'],input=files[k],text=True,check=True)
    base=root/'assets/portraits'
    parse=lambda s:json.JSONDecoder().raw_decode(s.split('=',1)[1].lstrip())[0]
    core=parse((base/'index.js').read_text())
    extra=parse(files['chamber-ch57-catalog.js'])['added']
    art=parse(files['ch102-art-catalog.js'])
    lib=core+extra+art
    require(len({e['i'] for e in lib})==len(lib)>=148,'catalog collision or shrinkage')
    inventory=json.loads((root/'tools/runtime-profile/inventory.json').read_bytes())
    stages=set(); hashes=set(); low=0; dimensions={}
    for e in lib:
        for band in e['b']:
            p=base/(e['i']+'abcde'[band]+'.webp')
            require(p not in stages and p.is_file(),'missing or repeated '+p.name)
            stages.add(p)
            sha=hashlib.sha256(p.read_bytes()).hexdigest()
            require(sha not in hashes,'repeated image bytes '+p.name); hashes.add(sha)
            with Image.open(p) as im:
                im.load()
                require(im.format=='WEBP' and im.mode=='RGB' and im.width>=250 and im.height>=300,'invalid image '+p.name)
                dimensions[im.size]=dimensions.get(im.size,0)+1
                low+=im.width<320
            require(hashlib.sha256(p.read_bytes()).hexdigest()==inventory[p.relative_to(root).as_posix()],'changed '+p.name)
    require(len(stages)>=668,'missing age stages')
    reserve=set(re.findall(r'c102_\d+',files['pid75.js'].split('const campaignArt=new Set(',1)[1].split(');',1)[0]))
    available=[e for e in art if e['i'] in reserve]
    require(len(available)==len(reserve)==10,'campaign reserve changed')
    for g in (0,2):
        for sk in range(8):
            require(any(e['g']==g and min(abs(sk-t) for t in e['sk'])<=1 for e in available),'uncovered presentation/tone')
    print('Image dimensions:',dimensions,'low-resolution:',low)
    print(f'PASS static only: {len(files)} source files, {len(lib)} identities, {len(stages)} stage hashes, 16/16 compatibility cases in unused reserve')

if __name__=='__main__':
    audit(*map(Path,sys.argv[1:]))
