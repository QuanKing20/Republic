"""Assemble from reviewed Git blobs in a disposable output. Run from the repo root."""
from pathlib import Path
import subprocess as sp, shutil, json
here=Path(__file__).parent
pins={
 '264':'145e968aa46f916a3ae4a51c2b2bff29cf031a03',
 '266':'9c2b61e0a7c558863b8dfaa62545a84e3a303156',
 '267':'bb75ba218fd497dfd9bb4330200fe9c8b09316b9',
 '268':'fb858015070153dd48ec737e30707c445f654cdf',
 '269':'fe9540c76d124f816c214890d344476cb5b57707',
 '270':'b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa'}
def blob(pr,name):
 return sp.check_output(['git','show',pins[str(pr)]+':'+name]).decode()
def patch(s,a,b):
 if s.count(a)!=1: raise ValueError(a)
 return s.replace(a,b)
def write(file,s): file.write_bytes(s.encode())
root=Path('dist/Comparison')
game=root/'Game'
src=game/'src'
if root.exists(): raise ValueError('Move the previous comparison aside first')
sp.run(['node','tools/package.js'],check=True)
shutil.copytree('dist/Republic',game)
for f in ['office.js','career.js']:
 if (src/f).read_text()!=blob(267,'src/'+f): raise ValueError(f)
write(root/'SOURCES.json',json.dumps(pins,indent=2))
for pr,folder,names in [(266,'tools/qa/opening/',['opening.css','opening.js']),(268,'src/',['proto.css']),(269,'tools/qa/press-preview/',['media.css','media.js']),(270,'src/',['elections.js','elections.css'])]:
 for name in names: write(src/name,blob(pr,folder+name))
def read(name): return (src/name).read_text(encoding='utf8')
# Separate save slots and settings, including packed values. Keep experimental IDB out.
for name in ['sim.js','menu.js']:
 write(src/name,read(name).replace('localStorage','comparisonStorage'))
write(src/'save-browser.js',patch(read('save-browser.js'),'typeof location!=="undefined"&&new URLSearchParams(location.search).get("storage")==="idb"','false'))
# Install once. Dispatch original wizard functions when the player selects the baseline.
s=read('opening.js')
s=patch(s,'typeof location==="undefined"?null:new URLSearchParams(location.search).get("opening")','Preview.opening')
s=patch(s,'if(active()){','{')
s=patch(s,'mode=k;','mode=k;Preview.opening=k;')
s=patch(s,'return {active,screen','return {select:k=>{mode=k},active,screen')
s=patch(s,'</nav>`;','<button onclick="Preview.open()">Designs</button></nav>`;')
s=patch(s,'const button=e.target.closest("button");','if(!active())return;const button=e.target.closest("button");')
write(src/'opening.js',s)
s=read('media.js')
s=patch(s,'new URLSearchParams(location.search).get("press")','Preview.press')
s=patch(s,'if (!["A","B"].includes(mode)) return;','')
s=patch(s,'if(mode==="original")return original();','mode=Preview.press;if(mode==="original")return original();')
s=patch(s,'case "view":mode=v;', 'case "view":Preview.press=mode=v;')
write(src/'media.js',s)
# Preserve the actual #264 banner for baseline. Only redirect the custom Election body.
s=read('ui.js')
s=patch(s,'${tab==="Legislature"','${tab==="Elections"&&electionsPreviewActive()?electionsView():tab==="Legislature"')
s=patch(s,'class="nb" aria-hidden="true">${ni}</span>', 'class="nb" aria-hidden="true" data-count="${ni}"></span>')
s=patch(s,'<div class="foot">','<div class="foot"><button class="nv looks" onclick="Preview.open()" aria-label="Designs" title="Designs (Alt+G)">◈ Designs</button>')
write(src/'ui.js',s)
for name in ['preview.js','preview.css','install.js']: shutil.copyfile(here/name,src/name)
html=blob(264,'index.html')
html=patch(html,'</head>',''.join('<link rel="stylesheet" href="src/'+n+'.css">\n' for n in ['proto','opening','elections','media','preview'])+'<script src="src/preview.js"></script></head>')
html=patch(html,'<script src="src/main.js">',''.join('<script src="src/'+n+'.js"></script>\n' for n in ['opening','elections','media','install'])+'<script src="src/main.js">')
html=patch(html,'<script src="src/opening.js">','<script src="src/capture.js"></script><script src="src/opening.js">')
write(src/"capture.js","Preview.base={menuScreen,stepH,pvH,navH,pfGridH};")
write(game/'index.html',html)
shutil.copyfile(here/'start.html',root/'START HERE.html')
