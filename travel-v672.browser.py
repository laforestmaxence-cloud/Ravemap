import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},offline=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(Path(sys.argv[1]).read_text())
 page.get_by_role('button',name='Choisir Commune fictive 1').click();page.get_by_role('button',name='Valider le corridor').click();page.locator('#stage-dates input').nth(0).fill('2027-03-28');page.locator('#stage-dates input').nth(1).fill('2027-03-28');page.locator('#mystery').click()
 page.get_by_role('button',name='Révéler l’étape 1').evaluate('(b)=>{window.oldReveal=b.onclick;window.oldButton=b;}');page.evaluate("window.dispatchEvent(new Event('today-c06-identity'))");page.locator('summary').click();assert page.locator('#plan').inner_text()=='';assert page.evaluate('oldReveal() === undefined && !oldButton.isConnected');assert page.locator('#stage-dates input').count()==0
 page.get_by_role('button',name='Choisir Commune fictive 1').click();page.get_by_role('button',name='Valider le corridor').click();page.locator('#stage-dates input').nth(0).fill('2027-03-28');page.locator('#stage-dates input').nth(1).fill('2027-03-28');page.locator('#mystery').click();page.get_by_role('button',name='Révéler l’étape 1').click();assert 'Concert fictif' in page.locator('#plan').inner_text();assert not errors,errors;print('PASS Chromium revoked reveal and fresh session');b.close()
