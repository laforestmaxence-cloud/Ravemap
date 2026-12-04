from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
html=Path(sys.argv[1]).read_text()
needle="const book=TodayTravelBook697.store(indexedDB,()=>({ready:true,id:demoId,epoch:demoEpoch}),{name:'today-travel-demo-v697'});"
assert html.count(needle)==1
html=html.replace(needle,"""const books=new Map();let seq=0;const operate=(kind,args)=>{const r=TodayTravelBook697.change(books.get(demoId)||TodayTravelBook697.decode(),kind,args);if(r.book)books.set(demoId,r.book);return r.value;};const book={onRevoke(){},invalidate(){},async list(){return operate('list',[]);},async load(id){return operate('load',[id]);},async history(id){return operate('history',[id]);},async create(name,d){return operate('create',['id'+(++seq),name,d]);},async update(id,name,d,rev){return operate('update',[id,name,d,rev]);},async remove(id,rev){return operate('remove',[id,null,null,rev]);},async duplicate(id,name,rev){return operate('duplicate',[id,'id'+(++seq),name,rev]);},async restore(id,v,rev){return operate('restore',[id,v,null,rev]);}};""")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844},offline=True,timezone_id='UTC');errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept());page.set_content(html)
 name=page.get_by_label('Nom du voyage');cap=page.get_by_label('Budget total activités (€), hors transport');status=page.locator('.travel-book-status');choice=page.get_by_label('Voyages enregistrés')
 cap.fill('20');name.fill('Paris');page.get_by_role('button',name='Enregistrer un nouveau voyage').click();assert 'Voyage enregistré' in status.inner_text()
 cap.fill('40');page.get_by_role('button',name='Mettre à jour le voyage choisi').click();assert 'Voyage mis à jour' in status.inner_text()
 page.get_by_role('button',name='Dupliquer le voyage choisi').click();assert 'Voyage dupliqué' in status.inner_text();assert choice.locator('option').count()==3
 choice.select_option(label='Paris');page.get_by_role('button',name='Afficher les anciennes versions').click();assert '1 ancienne' in status.inner_text();page.get_by_label('Anciennes versions').select_option('1');page.get_by_role('button',name='Restaurer cette version').click();assert 'Version restaurée' in status.inner_text();assert cap.input_value()=='20'
 page.get_by_role('button',name='Construire mon calendrier').click();assert 'Musée fictif' in page.locator('.calendar693 [role=status]').inner_text()
 choice.select_option(label='Paris (copie)');page.get_by_role('button',name='Restaurer le voyage choisi').click();assert cap.input_value()=='40';page.get_by_role('button',name='Supprimer le voyage choisi').click();assert choice.locator('option').count()==2
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');assert not errors,errors;print('PASS Chromium V697 UI duplication/history/restore/calculation/delete (storage fixture)');b.close()
