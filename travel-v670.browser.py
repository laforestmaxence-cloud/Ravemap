import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},offline=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(Path(sys.argv[1]).read_text())
 page.get_by_label('Envies pour une destination').fill('concert');page.get_by_role('button',name='Trouver des destinations').click();assert 'Commune fictive 1' in page.locator('details').inner_text()
 page.get_by_label('Latitude',exact=True).fill('45.2');page.get_by_label('Longitude',exact=True).fill('4.3');page.get_by_label('Début (heure appareil)').fill('2027-03-28T00:00');page.get_by_label('Fin (heure appareil)').fill('2027-03-29T00:00');page.get_by_label('Envies et distance').fill('gratuit maximum 5 km');page.get_by_role('button',name='Calculer le voyage').click();page.get_by_role('button',name='Ouvrir',exact=True).click();assert page.locator('#opened').inner_text()=='Concert fictif'
 page.evaluate("window.dispatchEvent(new Event('today-c06-erased'))");assert page.locator('#opened').inner_text()=='';page.locator('summary').click();assert page.get_by_label('Latitude',exact=True).input_value()=='';assert page.get_by_role('button',name='Ouvrir',exact=True).count()==0;assert not errors,errors;print('PASS Chromium historical commands and erasure');b.close()
