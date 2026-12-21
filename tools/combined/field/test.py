"""Exercise the Elections drive through the desktop launcher and a fresh Chromium profile."""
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
    p.wait_for_function('SB.ready')
    ev=p.evaluate
    ev("newGame({st:'OH',sd:1219,pt:'D',nm:'Test',start:'citizen'});G.intro=0;grOpenDrive()")
    if width==1280:ev("stSet('sc',150,true);stSet('ts',140,true);grOpenDrive()")
    p.wait_for_timeout(350)
    def action(k):p.locator('[data-drive="'+k+'"]').click()
    def state():return ev('[petHave("seat"),G.cash,G.cap,oo().org,legal("seat").ok]')
    assert state()==[0,1,4,0,False]
    assert 'not yet' in p.locator('.rk-open').first.inner_text().lower()
    assert '6 short' in p.locator('.fd-plan').inner_text()
    assert ev("""[...document.querySelectorAll('#petition,#petition *')].every(e=>e.scrollWidth<=e.clientWidth+2||!e.clientWidth)""")
    if not flag:p.screenshot(path=f'field-{width}.png')
    ev('window.initial=saveText()')
    assert ev('grPetitionH();grPetitionH();saveText()===initial')
    assert ev('G.n.q=4;filingLeft()===0 && grPetitionH().includes("Last quarter")')
    assert ev('loadText(initial)')
    ev('grOpenDrive()')
    for _ in range(4):action('walk')
    assert state()[:3]==[94,1,0],state()
    assert not ev('legal("seat").ok')
    ev('grPetition("rally")')
    assert state()[:3]==[94,1,0]
    assert ev('loadText(initial)')
    ev('grOpenDrive()')
    action('rally')
    assert state()==[30,0,3,1,False],state()
    ev('grPetition("rally")')
    assert state()==[30,0,3,1,False]
    assert ev('loadText(saveText())')
    ev('grOpenDrive()')
    for _ in range(3):action('walk')
    assert state()[:3]==[102,0,0] and state()[-1],state()
    assert 'open' in p.locator('.rk-open').first.inner_text().lower()
    p.locator('button[onclick="cdAsk(\'seat\')"]').click()
    p.locator('button[onclick="cdFile(\'seat\')"]').click()
    assert ev('G.run==="seat" && G.camp.fl && G.camp.how==="petition" && inRace(G.camp)'),ev('[G.run,G.camp?.fl,G.camp?.how,msg]')
    assert ev('loadText(saveText()) && G.camp.how==="petition" && inRace(G.camp)')
    assert ev('loadText(initial)')
    ev('G.cash=6;oo().org=5;grOpenDrive()')
    action('vol')
    assert state()[:3]==[16,6,3]
    action('firm')
    assert state()[:3]==[76,0,3]
    ev("newGame({st:'FL',pt:'D',start:'citizen',sd:13});G.intro=0;grOpenDrive()")
    assert not p.locator('#petition').count()
    assert ev('(()=>{const old=saveText();grPetition("rally");return old===saveText()})()')
    assert not errors,errors
    print(flag,width,'PASS',flush=True)
    p.close()
  finally:
   server.terminate()
   server.wait()
 browser.close()
