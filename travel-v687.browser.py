import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},offline=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(Path(sys.argv[1]).read_text())
 page.get_by_role('button',name='Choisir Commune fictive 1').click();page.get_by_role('button',name='Valider le corridor').click()
 for i,d in enumerate(['2027-03-28','2027-03-28']):page.locator('#stage-dates input').nth(i).fill(d)
 page.locator('#meal-start').fill('18:00');page.locator('#meal-end').fill('19:00');page.locator('#total').fill('5');page.locator('#calendar-mode').select_option('manual');page.locator('#recommend').click();r=page.locator('#calendar-result');assert 'Comparaison' in r.inner_text();assert r.locator('article').count()==0
 for d in r.locator('details').all():d.locator('summary').click()
 r.get_by_role('button',name='Visite fictive',exact=True).click();assert r.locator('article').count()==1
 r.get_by_role('button',name='Verrouiller Visite fictive').click();page.locator('#rest').fill('14:00');page.locator('#meal-start').fill('09:00');page.locator('#meal-end').fill('10:00');page.locator('#recommend').click();assert 'locked_conflict_or_budget' in r.inner_text();page.locator('#reset-demo').click();assert r.inner_text()=='';assert not errors,errors;assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');print('PASS manual selection, comparison, rest conflict and reset');b.close()
