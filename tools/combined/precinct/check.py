"""Active campaign controls, layout, ad spending and save checks."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,sys,os
root=Path(sys.argv[1]).resolve()
import runpy
portraits=Path(__file__).resolve().parents[1]/'portrait-integrity'
runpy.run_path(str(portraits/'audit.py'))['audit'](root)
verify_field=runpy.run_path(str(portraits/'field.py'))['verify_field']
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
 for flag in [[],["--rollback"]]:
  server=subprocess.Popen(['node','tools/runtime-profile/desktop.cjs','--no-open',*flag],cwd=root,stdout=subprocess.PIPE,text=True)
  try:
   assert server.stdout.readline()
   for width,height in [(1440,900),(1280,720),(1920,1080)]:
    p=browser.new_page(viewport=dict(width=width,height=height))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(3500)
    p.goto('http://127.0.0.1:47725/')
    for attempt in range(100):
     if p.evaluate('SB.ready'):break
     p.wait_for_timeout(40)
    else:raise RuntimeError('Storage startup failed')
    ev=p.evaluate
    ev("""newGame({st:'OH',sd:1219,pt:'D',nm:'Jordan Reed',start:'citizen'});G.intro=0;tab='Elections';grPetition('rally');for(let i=0;i<3;i++)grPetition('walk');setRun('seat');G.cap=4;G.cash=120;render();window.filed=saveText()""")
    if not flag:
     ev("stSet('elx',1);render()")
     first_portrait=verify_field(p)
    if width==1280:ev("stSet('sc',150,true);stSet('ts',140,true)")
    for layout in [1,2,3]:
     assert ev('loadText(filed)')
     ev(f"tab='Elections';stSet('elx',{layout});render()")
     box=p.locator('.trail-map')
     box.wait_for()
     box.evaluate('e=>e.scrollIntoView({block:"center"})')
     p.wait_for_timeout(160)
     if not flag and layout==1:
      verify_field(p,first_portrait)
      p.locator('.pc-match').scroll_into_view_if_needed()
      p.screenshot(path=f'Board-{width}.png')
     assert ev('document.querySelectorAll(".pc-arc circle").length===100') if layout==1 else True
     if layout==1:assert ev('[...document.querySelectorAll(".pc-match,.pc-match *")].every(e=>!e.clientWidth||e.scrollWidth<=e.clientWidth+2)')
     team=box.locator('.pc-team').first
     team.click()
     assert ev('G.cash===114 && G.cap===3 && cs(G.camp,G.me).pr.u===.25 && cs(G.camp,G.me).sp===6')
     ev("precinctTeam('u')")
     assert ev('G.cash===114 && G.cap===3')
     assert ev('loadText(saveText()) && cs(G.camp,G.me).precinctUntil.u===2')
     assert ev('loadText(filed)')
     ev('render()')
     assert box.evaluate('e=>[e,...e.querySelectorAll("*")].every(x=>!x.clientWidth||x.scrollWidth<=x.clientWidth+2)'),(width,layout)
     def snap():return ev('(()=>{const s=cs(G.camp,G.me);return [s.gnd,s.pr.u,s.pr.s,s.pr.r,G.cap,G.cash,s.nid]})()')
     old=snap()
     box.locator('button[onclick^="trailShift"]').first.click()
     a=snap()
     assert abs(a[0]-old[0]-6)<.001 and abs(a[1]-.3)<.001 and a[2:]==[.1,.1,3,120,old[6]],a
     assert ev("loadText(saveText())") and snap()==a
     ev('render()')
     box.locator('button[onclick^="appear"]').nth(1).click()
     assert snap()[2]==.5 and snap()[4]==2
     ev("G.cap=0;render()")
     assert box.locator('button:disabled').count()==9
     prev=snap()
     ev("trailShift('r');trailShift('bad')")
     assert prev==snap()
     print(flag,width,layout,'pass',flush=True)
    ev("G.camp.hop.D=[G.me];render()")
    assert ev('!mainOpp(G.camp)')
    before=ev('saveText()')
    ev("adBuy('att',0)")
    assert ev('saveText()')==before
    assert ev('loadText(filed)')
    ev("adBuy('att',0)")
    assert ev('G.cash===109 && cs(G.camp,G.me).sp===11')
    assert ev('loadText(filed)')
    ev("G.cash=0;precinctTeam('u')")
    assert ev('G.cash===0 && G.cap===4')
    ev("G.cash=120;G.camp.debated=1;prepDebate()")
    assert ev('G.cap===4 && cs(G.camp,G.me).prep===0')
    if not flag:
     ev("stSet('elx',1);render()")
     first_portrait=verify_field(p)
    if width==1280:
     assert ev("loadText(filed)")
     ev("stSet('elx',1);render()")
     assert ev('document.querySelector(".pc-arc svg").getBoundingClientRect().bottom<=document.querySelector(".pc-arc small").getBoundingClientRect().top')
    if width==1440:
     assert ev("loadText(filed)")
     ev("G.n.q=7;precinctTeam('r')")
     assert ev("G.cash===120 && G.cap===4")
     assert ev("loadText(filed)")
     ev("""newGame({st:'OH',sd:1219,pt:'D',aff:'I',nm:'Alex Hall',start:'citizen'});G.intro=0;tab='Elections';grPetition('rally');for(let i=0;i<3;i++)grPetition('walk');setRun('seat');G.cap=4;G.cash=120;render();prepDebate()""")
     assert ev("G.camp.ind===G.me")
     assert ev("G.cap===4 && cs(G.camp,G.me).prep===0")
     before_ind=ev("shareOf(G.camp,{poll:1}).V.I")
     ev("precinctTeam('s')")
     assert ev("shareOf(G.camp,{poll:1}).V.I")>before_ind
     assert ev('loadText(filed)')
     ev("precinctTeam('u');tick(1)")
     assert ev('Math.abs(cs(G.camp,G.me).pr.u-.2125)<.00001')
     assert ev('loadText(saveText())')
     ev("tick(1)")
     assert ev('Math.abs(cs(G.camp,G.me).pr.u-.180625)<.00001 && !cs(G.camp,G.me).precinctUntil')
     ev("tick(1)")
     assert ev('Math.abs(cs(G.camp,G.me).pr.u-.108375)<.00001')
    assert not errors,errors
    p.close()
  finally:
   server.terminate()
   server.wait()
 browser.close()
