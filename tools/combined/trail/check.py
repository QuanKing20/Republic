"""Active campaign controls, layout, ad spending and save checks."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,sys,os
root=Path(sys.argv[1]).resolve()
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
    ev("""newGame({st:'OH',sd:1219,pt:'D',nm:'Test',start:'citizen'});G.intro=0;tab='Elections';grPetition('rally');for(let i=0;i<3;i++)grPetition('walk');setRun('seat');G.cap=4;G.cash=120;render();window.filed=saveText()""")
    if width==1280:ev("stSet('sc',150,true);stSet('ts',140,true)")
    for layout in [1,2,3]:
     assert ev('loadText(filed)')
     ev(f"tab='Elections';stSet('elx',{layout});render()")
     box=p.locator('.trail-map')
     box.wait_for()
     box.evaluate('e=>e.scrollIntoView({block:"center"})')
     p.wait_for_timeout(160)
     if not flag:p.screenshot(path=f'stop-{width}-{layout}.png')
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
     assert box.locator('button:disabled').count()==6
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
    assert not errors,errors
    p.close()
  finally:
   server.terminate()
   server.wait()
 browser.close()
