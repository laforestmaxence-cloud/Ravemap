import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},offline=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(Path(sys.argv[1]).read_text())
 page.get_by_role('button',name='Choisir Commune fictive 1').click();page.get_by_role('button',name='Valider le corridor').click()
 for i,d in enumerate(['2027-03-28','2027-03-28']):page.locator('#stage-dates input').nth(i).fill(d)
 page.locator('#total').fill('5');page.locator('#recommend').click();r=page.locator('#calendar-result');assert 'Visite fictive' in r.inner_text() and 'Concert fictif' in r.inner_text();assert page.locator('#plan').inner_text()==''
 page.get_by_role('button',name='Verrouiller Visite fictive',exact=True).click();page.locator('#calendar-pause').fill('90');page.locator('#recommend').click();assert 'Visite fictive' in r.inner_text() and 'Concert fictif' not in r.inner_text();assert page.get_by_role('button',name='Remplacer Visite fictive').is_disabled();page.locator('#calendar-unlock').click();page.get_by_role('button',name='Remplacer Visite fictive').click();assert 'Visite fictive' not in r.inner_text();assert r.locator('details').count()>0
 page.locator('#reset-demo').click();assert r.inner_text()=='';assert not errors,errors;assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');print('PASS unified calendar, budget, pause, lock, replacement, gaps and reset');b.close()
