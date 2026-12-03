import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},offline=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(Path(sys.argv[1]).read_text())
 assert page.locator('#historical > details').count()==1
 page.get_by_role('button',name='Choisir Commune fictive 1').click();page.get_by_role('button',name='Valider le corridor').click()
 for i,d in enumerate(['2027-03-28','2027-03-28']):page.locator('#stage-dates input').nth(i).fill(d)
 page.locator('.routine-quick summary').click();page.locator('#meal-start').fill('18:00');page.locator('#meal-end').fill('19:00');page.locator('#total').fill('5');page.locator('#recommend').click();assert 'Visite fictive' in page.locator('#calendar-result').inner_text()
 page.evaluate("window.dispatchEvent(new Event('today-c06-erased'))");assert page.locator('#calendar-result').text_content()=='';assert page.locator('#historical > details').count()==1;assert not errors,errors;print('PASS existing Travel UI mount and identity erasure');b.close()
