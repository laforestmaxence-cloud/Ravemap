import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 for engine in ['chromium','webkit']:
  try:
   b=getattr(p,engine).launch(**({'executable_path':'/usr/bin/chromium','args':['--no-sandbox']} if engine=='chromium' else {}))
  except Exception as e:
   if engine=='chromium': raise
   print('WebKit unavailable:',str(e).splitlines()[0]);continue
  page=b.new_page(viewport={'width':390,'height':844},offline=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(Path(sys.argv[1]).read_text());assert page.locator('input[name=wants]').count()==14
  page.get_by_label('Mode de voyage').select_option('route');page.get_by_role('button',name='Choisir Commune fictive 1').click();page.get_by_role('button',name='Choisir Commune fictive 2').click();page.locator('#to').fill('2027-03-29');page.get_by_role('button',name='Valider le corridor').click();page.locator('#stage-dates input').nth(0).fill('2027-03-28');page.locator('#stage-dates input').nth(1).fill('2027-03-29');page.locator('#total').fill('0');page.locator('#recommend').click();assert 'Concert fictif' in page.locator('#plan').inner_text();assert 'Atelier fictif' not in page.locator('#plan').inner_text();assert 'restant : 0' in page.locator('#plan').inner_text();page.locator('#total').fill('10');assert page.locator('#plan').inner_text()=='';page.locator('#recommend').click();assert 'Atelier fictif' in page.locator('#plan').inner_text();assert not errors,errors;assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');print('PASS '+engine);b.close()
