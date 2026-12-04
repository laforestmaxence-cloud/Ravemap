from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
html=Path(sys.argv[1]).read_text()
needle="const book=TodayTravelBook699.store(indexedDB,()=>({ready:true,id:demoId,epoch:demoEpoch}),{name:'today-travel-demo-v699'});"
assert html.count(needle)==1
html=html.replace(needle,"""let suspended=false;const saved=new Map();const book={fence:()=>suspended?null:0,suspend(){suspended=true;},async resume(){suspended=false;return [];},async list(){if(suspended)throw Error('suspended');return [];},async saveCheckpoint(d){saved.set(demoId,structuredClone(d));},async loadCheckpoint(){return saved.get(demoId)||null;},async deleteCheckpoint(){saved.delete(demoId);},onRevoke(){},invalidate(){}};""")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},offline=True,timezone_id='UTC');errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
 cap=page.get_by_label('Budget total activités (€), hors transport');cap.fill('37');page.get_by_label('Nom du voyage').fill('Voyage privé');page.locator('#savedSave').click();page.wait_for_function("document.querySelector('#savedStatus').textContent.includes('enregistré')");cap.fill('89');page.locator('#savedLoad').click();page.wait_for_function("document.querySelector('#savedStatus').textContent.includes('restauré')");assert cap.input_value()=='37';page.locator('#savedDelete').click();page.wait_for_function("document.querySelector('#savedStatus').textContent.includes('supprimé')");page.locator('#savedLoad').click();page.wait_for_function("document.querySelector('#savedStatus').textContent.includes('Aucun brouillon')");assert not errors,errors;assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');print('PASS Chromium V699 explicit save/restore/delete with synthetic identity and storage fixture');b.close()
