import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},offline=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(Path(sys.argv[1]).read_text())
 page.get_by_role('button',name='Choisir Commune fictive 1').click();page.get_by_role('button',name='Valider le corridor').click()
 for i,d in enumerate(['2027-03-28','2027-03-28']):page.locator('#stage-dates input').nth(i).fill(d)
 page.locator('.routine-quick summary').click();page.locator('#meal-start').fill('18:00');page.locator('#meal-end').fill('19:00');page.locator('#total').fill('5');page.locator('#recommend').click();r=page.locator('#calendar-result');r.get_by_role('button',name='Verrouiller Visite fictive',exact=True).click()
 page.get_by_role('button',name='Choisir Commune fictive 2').click();page.get_by_role('button',name='Valider le corridor').click();page.locator('#radius').fill('0');page.get_by_role('button',name='Valider le corridor').click()
 for i,d in enumerate(['2027-03-28','2027-03-28']):page.locator('#stage-dates input').nth(i).fill(d)
 page.locator('#recommend').click();assert 'locked_unavailable' in r.inner_text(),r.inner_text();assert not errors,errors;print('PASS lock survives destination change');b.close()
