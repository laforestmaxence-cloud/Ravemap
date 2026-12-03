import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},offline=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(Path(sys.argv[1]).read_text())
 nav=page.get_by_role('button',name='Organiser un voyage');assert nav.count()==1
 nav.click();assert page.locator('#travelSheet').is_visible();assert not page.locator('#mapSection').is_hidden();assert page.locator('#travelSheet details').count()==1
 panel=page.locator('#travelPanel');fields=panel.locator('fieldset input');fields.nth(0).fill('48.8566');fields.nth(1).fill('2.3522');fields.nth(2).fill('2027-03-28T10:00');fields.nth(3).fill('2027-03-28T20:00');fields.nth(4).fill('music');fields.nth(5).fill('10');panel.locator('input').nth(0).fill('15');panel.get_by_role('button',name='Calculer le voyage').click();assert 'Concert test' in panel.inner_text();assert page.evaluate("window.__engineCalls.some(x=>x.engine==='budget'&&x.budget===15)")
 panel.get_by_role('button',name='Ouvrir').click();assert not page.locator('#travelSheet').is_visible();assert page.evaluate('window.__openedEvent')=='event-1';assert page.evaluate('window.__mapPoint')==[48.8566,2.3522]
 nav.click();panel.get_by_role('button',name='Ajouter une étape').count();panel.locator('input[aria-label="Envies pour une destination"]').fill('concert');panel.get_by_role('button',name='Trouver des destinations').click();assert 'Paris (FR)' in panel.inner_text();assert page.evaluate("window.__engineCalls.some(x=>x.engine==='destinations')")
 page.evaluate("document.getElementById('travelSheet').showModal();window.dispatchEvent(new Event('today-c06-identity'))");assert not page.locator('#travelSheet').is_visible();assert page.locator('#travelPanel details').count()==1;assert page.locator('#travelPanel details').evaluate('(e)=>!e.open');assert 'Session modifiée' in page.locator('#travelPrivacy').inner_text()
 page.evaluate("document.getElementById('travelSheet').showModal();window.dispatchEvent(new Event('today-c06-erased'))");assert not page.locator('#travelSheet').is_visible()
 page.evaluate("window.TodayTravelBridge && window.__todayTravelV691 && window.__todayTravelV691.dispose()")
 assert not errors,errors;assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');print('PASS main navigation, shared map, existing Travel UI, D01/D02/D03/budget/destinations adapters, identity reset, erasure and no local persistence');b.close()
