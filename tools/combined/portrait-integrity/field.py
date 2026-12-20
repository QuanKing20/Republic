"""Post-clearance only. Run inside the existing isolated precinct fixture."""
def verify_field(p,prior=None):
    def require(ok,reason):
        if not ok:raise AssertionError(reason)
    def image(box):
        face=box.locator('img.pt.pf')
        face.scroll_into_view_if_needed()
        face.evaluate('async img=>{await img.decode()}')
        require(face.is_visible() and face.evaluate('i=>i.naturalWidth>0'),"portrait did not decode")
        return face.get_attribute('src')
    name='Marcus Dietrich'
    row=p.locator('.rk-fieldp .rk-who').filter(has_text=name)
    hero=p.locator('.pc-away').filter(has_text=name)
    src=image(row)
    require(src and image(hero)==src and prior in (None,src),'matchup/row/reload mismatch')
    require(p.evaluate('P75.err===null && pid75Stats().sharedGroups===0'),'allocation failure or duplicate owner')
    row.get_by_role('button',name=name).click()
    require(image(p.locator('.profile-identity').filter(has_text=name))==src,'profile mismatch')
    p.evaluate('closeDw()')
    before=p.evaluate('saveText()')
    row.locator('img.pt').evaluate('i=>i.dispatchEvent(new Event("error"))')
    seal=row.locator('svg.pt.pf-fallback[data-portrait-kind=monogram]')
    require(seal.is_visible() and seal.text_content().strip()=='MD','broken file did not produce initials')
    require(p.evaluate('saveText()')==before,'image failure wrote to save')
    p.evaluate('render()')
    require(image(row)==src,'error changed the saved identity')
    require(p.evaluate("""()=>{
      const box=document.createElement('div');
      box.innerHTML=portrait({id:-1,nm:'Marcus Dietrich'},34);
      return box.childElementCount===1 && box.firstElementChild.matches('svg.pt[data-portrait-kind=monogram]') &&
       box.textContent.trim()==='MD' && !box.querySelector('image,script,foreignObject')
    }"""),'unassigned person regression')
    return src
