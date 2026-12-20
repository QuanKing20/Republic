"""Run with Python Playwright, Chromium and an extracted build. Uses a disposable profile."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,sys,os
root=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
 for flag in [[]]:
  server=subprocess.Popen(['node','tools/runtime-profile/desktop.cjs','--no-open',*flag],cwd=root,stdout=subprocess.PIPE,text=True)
  try:
   assert server.stdout.readline()
   for width,height in [(1440,900)]:
    p=browser.new_page(viewport=dict(width=width,height=height))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(3500)
    p.goto('http://127.0.0.1:47725/')
    ev=p.evaluate
    for i in range(100):
     if ev("SB.ready"):break
     p.wait_for_timeout(30)
    def capture(name,js):
     ev(js)
     p.wait_for_timeout(600)
     p.screenshot(path=name+'.png')
    ev("newGame({st:'OH',sd:1219,pt:'D',nm:'Jordan Reed',start:'citizen'});G.intro=0;tab='Elections';grPetition('rally')")
    ev("for(let i=0;i<3;i++)grPetition('walk');setRun('seat');G.cap=4;G.cash=120;render();trailShift('u');appear('r')")
    # Controlled unopposed nomination, then the real quarter and debate simulation.
    ev("""G.camp.hop.D=[G.me];G.n.q=4;tick(1);render()""")
    assert ev('G.camp.ph==="gen" && inRace(G.camp)')
    assert 'General election poll' in p.locator('.pc-match').inner_text() or 'GENERAL ELECTION POLL' in p.locator('.pc-match').inner_text()
    ev("prepDebate();precinctTeam('s')")
    assert ev("cs(G.camp,G.me).prep===1 && cs(G.camp,G.me).precinctUntil.s===7")
    ev("tick(1);render()")
    assert ev("!!G.camp.debated")
    cap=ev("G.cap")
    ev("prepDebate()")
    assert ev("G.cap")==cap
    assert ev("loadText(saveText()) && G.camp.debated && cs(G.camp,G.me).precinctUntil.s===7")
    ev("render()")
    p.wait_for_timeout(3200)
    capture('Campaign-General',"document.querySelector('.pc-match').scrollIntoView({block:'start'})")
    assert not errors,errors
    print('Nomination, debate, save and slot guards passed')
  finally:
   server.terminate()
   server.wait()
 browser.close()
