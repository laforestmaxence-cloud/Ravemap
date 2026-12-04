from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
html=Path(sys.argv[1]).read_text()
needle="const book=TodayTravelBook698.store(indexedDB,()=>({ready:true,id:demoId,epoch:demoEpoch}),{name:'today-travel-demo-v698'});"
assert html.count(needle)==1
html=html.replace(needle,"""let suspended=false;const book={fence:()=>suspended?null:0,suspend(){suspended=true;},async resume(){suspended=false;return [];},async list(){if(suspended)throw Error('suspended');return [];},onRevoke(){},invalidate(){}};""")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},offline=True,timezone_id='UTC');errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
 cap=page.get_by_label('Budget total activités (€), hors transport');day=page.get_by_label('Date locale à personnaliser');wake=page.get_by_label('Réveil');query=page.get_by_label('Envies et distance');recover=page.locator('#recover');page.locator('details').last.locator('summary').click()
 cap.fill('37');page.get_by_label('Nom du voyage').fill('Voyage à préparer');query.fill('concert');day.fill('2027-03-28');wake.fill('09:15');page.locator('#sleep').click();assert cap.input_value()=='';assert recover.is_hidden();page.locator('#wake').click();recover.wait_for(state='visible');assert cap.input_value()=='';recover.click();cap.wait_for(state='visible');assert cap.input_value()=='37';assert page.get_by_label('Nom du voyage').input_value()=='Voyage à préparer';assert query.input_value()=='concert';assert wake.input_value()=='09:15';assert recover.is_hidden()
 page.locator('#sleep').click();page.locator('#identity').click();page.locator('#wake').click();assert recover.is_hidden();assert cap.input_value()==''
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');assert not errors,errors;print('PASS Chromium V698 explicit incomplete-form recovery and account isolation (storage fixture)');b.close()
