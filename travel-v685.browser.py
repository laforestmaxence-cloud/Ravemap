import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},offline=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(Path(sys.argv[1]).read_text())
 page.get_by_role('button',name='Choisir Commune fictive 1').click();page.get_by_role('button',name='Valider le corridor').click()
 for i,d in enumerate(['2027-03-28','2027-03-28']):page.locator('#stage-dates input').nth(i).fill(d)
 page.locator('#total').fill('5');page.locator('#calendar-build').click();r=page.locator('#calendar-result');print(r.inner_text());assert 'Concert fictif' in r.inner_text() and 'Visite fictive' in r.inner_text();assert 'Marché fictif' not in r.inner_text();assert 'restant : 2.00' in r.inner_text()
 page.get_by_role('button',name='Verrouiller Visite fictive',exact=True).click();assert 'Verrouillé' in r.inner_text();page.locator('#total').fill('1');page.locator('#calendar-build').click();assert 'locked_conflict_or_budget' in r.inner_text();page.locator('#calendar-unlock').click();assert 'Concert fictif' in r.inner_text() and 'Visite fictive' not in r.inner_text();page.locator('#reset-demo').click();assert r.inner_text()=='';assert not errors,errors;assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');print('PASS calendar multi-activity, conflict, lock, budget, reset');b.close()
