"""Isolated qualification of a studio art batch and saved portrait mappings."""
import json,os,subprocess,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()
server=subprocess.Popen(['node','tools/runtime-profile/desktop.cjs','--no-open'],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
def assert_(x,msg):
 if not x:raise AssertionError(msg)
try:
 print(server.stdout.readline().strip(),flush=True)
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
  page=br.new_page(viewport={'width':1440,'height':900});errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto('http://127.0.0.1:47725/')
  page.wait_for_function('SB.ready')
  ev=page.evaluate
  ev("newGame({st:'OH',sd:1219,pt:'D',nm:'Jordan Reed',start:'citizen'});G.intro=0;tab='Elections';grPetition('rally');for(let i=0;i<3;i++)grPetition('walk');setRun('seat');G.cap=4;G.cash=120;render()")
  print('allocation',ev('({error:P75.err,stats:pid75Stats()})'),flush=True)
  assert_(ev('P75.err===null && pid75Stats().gaps===0'),'active roster gap')
  row=page.locator('.rk-fieldp .rk-who').filter(has_text='Marcus Dietrich')
  hero=page.locator('.pc-away').filter(has_text='Marcus Dietrich')
  def decoded(loc):
   im=loc.locator('img.pt.pf');im.scroll_into_view_if_needed();return im.evaluate('async i=>{await i.decode();return [i.getAttribute("src"),i.naturalWidth,i.naturalHeight]}')
  a=decoded(row);b=decoded(hero);assert_(a==b,'matchup portrait differs')
  row.get_by_role('button',name='Marcus Dietrich').click()
  assert_(decoded(page.locator('.profile-identity'))==a,'profile mismatch')
  ev('closeDw();window.prsave=saveText()')
  ev("loadText(prsave);tab='Elections';render()");assert_(decoded(row)==a,'reload portrait mismatch')
  print('Marcus',a,flush=True)
  stage_rows=ev("""async names=>Promise.all(names.map(async name=>{let i=new Image();i.src='assets/portraits/'+name;await i.decode();return [name,i.naturalWidth,i.naturalHeight]}))""",sorted(p.name for p in (Path(__file__).parent/'art').glob('*.webp')))
  assert_(all(x[1]>=640 and x[2]>=800 for x in stage_rows),'decode/dimension failure')
  print('art stages',stage_rows,flush=True)
  # Explicit player selection and ages: no synthetic substitutions.
  ev("newGame({st:'NH',sd:1219,pt:'D',nm:'Studio Candidate',start:'citizen',app:{pid:'studio0001',g:0,sk:6},age:34});G.intro=0;tab='Office';render()")
  assert_(ev('pfPick(G.me).i==="studio0001"'),'selection not stable')
  print('NH',ev('({err:P75.err,stats:pid75Stats()})'),flush=True)
  assert_(ev('P75.err===null && pid75Stats().gaps===0'),'NH gaps')
  assert_(ev('["studio0001a","studio0001b","studio0001c"].every((f,i)=>pfPick(G.me).i+"abcde"[pfBand([34,52,69][i],pfPick(G.me))]===f)'),'age band mismatch')
  assert_(ev('loadText(saveText()) && pfPick(G.me).i==="studio0001"'),'player reload mismatch')
  assert_(not errors,errors)
  print('PASS browser decode, exact field/profile/reload, NH coverage, new identity age selection',flush=True)
  br.close()
finally:
 server.terminate();server.wait(timeout=15)
