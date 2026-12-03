import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]).read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},offline=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
 page.get_by_label('Mode de voyage').select_option('route');page.get_by_role('button',name='Choisir Commune fictive 1').click();page.get_by_role('button',name='Choisir Commune fictive 2').click();page.get_by_role('button',name='Valider le corridor').click()
 for i,d in enumerate(['2027-03-28','2027-03-28','2027-03-29','2027-03-30']):page.locator('#stage-dates input').nth(i).fill(d)
 page.locator('#total').fill('10');page.locator('#recommend').click();assert 'Atelier fictif' in page.locator('#plan').inner_text();assert 'Jour · 2027-03-29' in page.locator('#plan').inner_text();page.locator('#picker li').nth(1).get_by_role('button',name='↑').click();assert page.locator('#stage-dates input').nth(0).input_value()=='2027-03-28';assert 'Commune fictive 2' in page.locator('#picker li').first.inner_text();assert 'overlapping_stages' in page.locator('#plan').inner_text();page.locator('#stage-dates input').nth(2).fill('2027-03-30');page.locator('#recommend').click();assert 'Activités :' in page.locator('#plan').inner_text();page.evaluate("window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))");page.wait_for_function("document.querySelector('#plan').textContent===''");page.locator('#reset-demo').click();assert page.locator('#plan').inner_text()=='';assert not errors,errors;print('PASS Chromium daily itinerary, reorder and fail-closed resume');b.close()
