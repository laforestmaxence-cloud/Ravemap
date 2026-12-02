from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(offline=True,viewport={'width':390,'height':844});page.set_content('<main></main>')
    page.add_script_tag(content=(root/'design-system/wish-discovery-v655.mjs').read_text().replace('export function','function'))
    page.evaluate('''()=>{let rows=[];window.calls=[];window.panel=mountWishRequests(document.querySelector('main'),{open:()=>({list:async()=>({ok:true,rows}),propose:async(g,c,consent,a)=>{calls.push(['propose',g,c,consent,a]);rows=[{geoId:g,category:c,activity:a}];return {ok:true}},withdraw:async(g,c,a)=>{calls.push(['withdraw',g,c,a]);rows=[];return {ok:true}},close(){calls.push(['close'])}})},[{id:'FR-69123',label:'Lyon'}],[{id:'art',label:'Art'}],()=>({query:'private search text',context:{city:'fr-69123',category:'art'}}));}''')
    page.get_by_role('button',name='Reprendre le contexte du brouillon').click();page.get_by_role('textbox',name='Nom de l’activité').fill('Atelier bois')
    save=page.get_by_role('button',name='Enregistrer ma demande');save.click();assert page.evaluate('calls.length')==0
    page.get_by_role('checkbox').check();save.click();page.get_by_text('Demande privée enregistrée.').wait_for();assert page.evaluate('calls')==[['propose','FR-69123','art',True,'Atelier bois']]
    page.get_by_role('button',name='Retirer cette demande').click();assert page.evaluate('calls.length')==1
    page.get_by_role('button',name='Confirmer le retrait').click();page.get_by_text('Demande retirée.').wait_for();assert page.evaluate('calls[1]')==['withdraw','FR-69123','art','Atelier bois']
    page.evaluate('panel.dispose()');assert page.evaluate('calls[2]')==['close'];browser.close()
    print('PASS optional wish panel with simulated service, explicit consent and withdrawal')
