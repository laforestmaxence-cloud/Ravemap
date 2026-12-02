from pathlib import Path
from playwright.sync_api import sync_playwright
from subprocess import run
from tempfile import TemporaryDirectory
root=Path(__file__).resolve().parents[1]
with TemporaryDirectory() as tmp, sync_playwright() as pw:
    html=Path(tmp)/'preview.html'
    run(['node',str(root/'design-system/build-travel-v662.mjs'),str(html)],check=True)
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);p=b.new_page(viewport={'width':390,'height':844},offline=True);errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(html.read_text())
    p.get_by_role('button',name='Trouver les activités').click();assert p.get_by_text('Atelier bois',exact=True).count()==1
    p.get_by_label('Budget maximal par activité (€)').fill('0');p.get_by_role('button',name='Trouver les activités').click();assert p.get_by_text('Atelier bois',exact=True).count()==0
    p.get_by_label('Mode de voyage').select_option('route');p.get_by_label('Coordonnées latitude, longitude').fill('45.75,4.85\n46.1,5.4');p.get_by_label('Rayon (km)').fill('5');p.get_by_role('button',name='Trouver les activités').click();assert p.get_by_text('Balade nature',exact=True).count()==1
    p.get_by_label('Art',exact=True).check();p.get_by_role('button',name='Trouver les activités').click();assert p.locator('article').count()==0
    p.get_by_label('Nature',exact=True).check();p.get_by_role('button',name='Trouver les activités').click();assert p.get_by_text('Balade nature',exact=True).count()==1
    p.get_by_label('Début UTC').fill('2027-01-02');p.get_by_role('button',name='Trouver les activités').click();assert p.locator('article').count()==0
    assert not errors,errors;assert p.evaluate('document.documentElement.scrollWidth <= innerWidth');
    p.add_script_tag(path=str(root/'desire-travel-ui.js'))
    p.evaluate('''()=>{const host=document.createElement('div');document.body.append(host);window.legacy=TodayTravelUI.mount(document,host,{mountSpatial:(doc,parent)=>mountSpatial(doc,parent,()=>[]),plan:()=>({stages:[],reason:null}),destinations:()=>({destinations:[],reason:null})});host.querySelector('details').open=true;}''')
    assert p.get_by_role('button',name='Voyage mystère').count()==1
    assert p.get_by_role('button',name='Calculer le voyage').count()==1
    p.get_by_label('Rayon (km)').last.fill('10');p.evaluate('legacy.reset()');assert p.get_by_label('Rayon (km)').last.input_value()=='50'
    assert not errors,errors;b.close();print('PASS travel mobile offline and legacy extension/reset')
