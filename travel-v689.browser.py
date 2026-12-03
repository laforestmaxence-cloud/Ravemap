import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},offline=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(Path(sys.argv[1]).read_text())
 page.get_by_role('button',name='Choisir Commune fictive 1').click();page.get_by_role('button',name='Valider le corridor').click()
 for i,d in enumerate(['2027-03-28','2027-03-28']):page.locator('#stage-dates input').nth(i).fill(d)
 page.locator('#routine-date').fill('2027-03-28');page.locator('#routine-edit').click();page.get_by_label('Pause entre activités (min)',exact=True).fill('90');page.get_by_label('Pause entre activités (min)',exact=True).dispatch_event('change');page.get_by_role('button',name='Enregistrer les horaires').click();page.get_by_role('button',name='Ajouter un repos').click();assert page.locator('#routine-fields fieldset').count()==2
 page.get_by_role('button',name='Supprimer cette pause').last.click();assert page.locator('#routine-fields fieldset').count()==1
 assert page.locator('#extra-breaks').get_attribute('type')=='hidden';assert '90' in page.locator('#day-routines').input_value()
 page.locator('#meal-start').fill('18:00');page.locator('#meal-end').fill('19:00');page.locator('#total').fill('5');page.locator('#calendar-mode').select_option('manual');page.locator('#recommend').click();r=page.locator('#calendar-result');assert 'Comparaison' in r.inner_text(),r.inner_text()
 page.locator('#reset-demo').click();assert r.inner_text()=='';assert page.locator('#routine-fields').inner_text()=='';assert not errors,errors;print('PASS visual daily routine and reset');b.close()
