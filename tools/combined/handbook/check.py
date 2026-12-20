"""Run with Python Playwright, Chromium and an extracted build. Uses a disposable profile."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,sys,os
root=Path(sys.argv[1]).resolve()
queries=['vote','veto','campaign','filing','budget','ballot access','polls','term limits','filing deadline','approval','save','amendment','election night']
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'))
 for flag in [[],['--rollback']]:
  server=subprocess.Popen(['node','tools/runtime-profile/desktop.cjs','--no-open',*flag],cwd=root,stdout=subprocess.PIPE,text=True)
  try:
   assert server.stdout.readline()
   for width,height in [(1280,720),(1440,900),(1920,1080)]:
    p=browser.new_page(viewport=dict(width=width,height=height))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(3500)
    p.goto('http://127.0.0.1:47725/')
    p.wait_for_function('SB.ready')
    p.evaluate("newGame({st:'OH',sd:1219,pt:'D',nm:'Test'})")
    if width<=1440:p.evaluate("stSet('sc',150,true);stSet('ts',140,true)")
    p.evaluate("G.intro=0;render()")
    p.keyboard.press('h')
    box=p.locator('#gq')
    box.wait_for()
    before=p.evaluate('saveText()')
    mismatch=[]
    for q in queries:
     box.fill(q)
     first=p.locator('#gl .gi').first.get_attribute('data-id')
     box.press('Enter')
     if first!=p.evaluate('GCUR'):mismatch.append(q)
     assert p.evaluate('document.activeElement.id')=='gq'
    print(flag,width,'mismatches',mismatch,flush=True)
    if 'baseline' not in sys.argv:
     assert not mismatch
     assert p.locator(".drawer.gdw").evaluate("e=>e.getBoundingClientRect().left>=-1 && e.getBoundingClientRect().right<=innerWidth+1")
     assert p.locator("#gl").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
     if width==1440 and not flag:p.screenshot(path="check.png")
     for q,target in [('save','faq'),('vote','proc-count'),('filing   deadline','cit-ballot'),('ballot-access','cit-ballot'),('election night','campaign')]:
      box.fill(q)
      box.press('Enter')
      assert p.evaluate('GCUR')==target
      if q=='save':assert p.locator('#gb details[open]').filter(has_text='How do I save?').count()==1
     box.fill('a')
     p.locator('#gl').evaluate('e=>e.scrollTop=800')
     box.fill('budget')
     assert p.locator('#gl').evaluate('e=>e.scrollTop')==0
     p.locator('#gl .gi').nth(1).click()
     assert p.locator('#gl .gi.on').get_attribute('data-id')==p.evaluate('GCUR')
     box.fill('<img src=x onerror=alert(1)>')
     assert not p.locator('#gl img').count()
     assert p.locator('#gl [role=status]').is_visible()
     box.fill('')
     assert p.locator('#gl .gcd').count()==p.evaluate('GCAT.length')
     assert before==p.evaluate('saveText()')
     assert not errors,errors
    p.close()
  finally:
   server.terminate()
   server.wait()
 browser.close()
