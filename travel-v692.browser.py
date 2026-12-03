from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},offline=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(Path(sys.argv[1]).read_text())
 nav=page.locator('#navTravel');nav.click();assert page.locator('#travelSheet').is_visible();page.locator('#travelClose').click();assert not page.locator('#travelSheet').is_visible();nav.click();page.evaluate("window.dispatchEvent(new Event('today-c06-identity'))");assert not page.locator('#travelSheet').is_visible();assert page.locator('#travelPanel details').count()==1;assert not errors,errors;print('PASS navigation, identity reset, single panel');b.close()
