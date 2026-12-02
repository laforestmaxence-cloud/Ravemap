import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},offline=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(Path(sys.argv[1]).read_text());page.get_by_label('Mode de voyage').select_option('route');page.get_by_role('button',name='Choisir Commune fictive 1').click();page.get_by_role('button',name='Choisir Commune fictive 2').click();page.get_by_text('Valider les étapes').click();assert page.locator('[data-layer=natural-earth]').count()==1;page.locator('#radius').fill('100');assert page.locator('[data-layer=corridor]').count()==1;page.locator('#radius').fill('0');assert page.locator('[data-layer=corridor]').count()==0;assert not errors,errors;assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');print('PASS Chromium');b.close()
