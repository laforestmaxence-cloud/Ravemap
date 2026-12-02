from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import Popen, PIPE
import json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with TemporaryDirectory() as tmp, sync_playwright() as pw:
    db=str(Path(tmp)/'wish.sqlite'); process=None; lost=False
    def restart():
        global process
        if process:
            process.stdin.close(); assert process.wait(timeout=10)==0
        process=Popen(['node',str(root/'design-system/wish-fixture-v657.mjs'),db],stdin=PIPE,stdout=PIPE,text=True)
    def request(account,body):
        global lost
        process.stdin.write(json.dumps({'account':account,'body':body})+'\n');process.stdin.flush()
        result=json.loads(process.stdout.readline())
        if lost and body['action']=='propose':
            lost=False; raise RuntimeError('simulated lost response after commit')
        return result
    restart();browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    try:
        page=browser.new_page(offline=True,viewport={'width':390,'height':844});page.expose_function('fixtureRequest',request);page.set_content('<main></main>')
        page.add_script_tag(content=(root/'design-system/wish-discovery-v655.mjs').read_text().replace('export function','function'))
        page.evaluate('''()=>{window.mount=account=>{window.panel?.dispose();const send=(action,fields={})=>fixtureRequest(account,{action,...fields});window.panel=mountWishRequests(document.querySelector('main'),{open:()=>({list:()=>send('list'),propose:(geoId,category,consent,activity)=>send('propose',{geoId,category,consent,activity}),replace:(geoId,category,consent,activity,replacement)=>send('replace',{geoId,category,consent,activity,replacement}),withdraw:(geoId,category,activity)=>send('withdraw',{geoId,category,activity}),close(){}})},[{id:'FR-69123',label:'Lyon'}],[{id:'art',label:'Art'}],()=>({context:{city:'fr-69123',category:'art'}}));};mount(0);}''')
        def ready(): page.get_by_role('button',name='Actualiser mes demandes').wait_for();page.wait_for_function("!document.querySelector('button[type=submit]').disabled")
        def propose(name):
            ready();page.get_by_role('button',name='Reprendre le contexte du brouillon').click();page.get_by_role('textbox',name='Nom de l’activité').fill(name);page.get_by_role('checkbox').check();page.get_by_role('button',name='Enregistrer ma demande').click()
        lost=True;propose('Atelier bois');page.get_by_text('Service indisponible. Actualisez avant de réessayer.').wait_for()
        restart();page.get_by_role('button',name='Actualiser mes demandes').click();page.get_by_text('Atelier bois',exact=True).wait_for();assert page.locator('article').count()==1
        page.evaluate('mount(1)');ready();assert page.locator('article').count()==0
        propose('Atelier poterie');page.get_by_text('Demande privée enregistrée.').wait_for()
        page.evaluate('mount(0)');page.get_by_text('Atelier bois',exact=True).wait_for();assert page.locator('article').count()==1
        page.get_by_role('button',name='Modifier cette demande').click();page.get_by_role('textbox',name='Nom de l’activité').fill('Atelier dessin');page.get_by_role('button',name='Annuler la modification').click();assert page.get_by_text('Atelier bois',exact=True).count()==1
        page.get_by_role('button',name='Modifier cette demande').click();page.get_by_role('textbox',name='Nom de l’activité').fill('Atelier dessin');page.get_by_role('button',name='Confirmer la modification').click();assert page.get_by_text('Atelier bois',exact=True).count()==1
        page.get_by_role('checkbox').check();page.get_by_role('button',name='Confirmer la modification').click();page.get_by_text('Demande modifiée.').wait_for();assert page.get_by_text('Atelier dessin',exact=True).count()==1
        page.get_by_role('button',name='Retirer cette demande').click();page.get_by_role('button',name='Confirmer le retrait').click();page.get_by_text('Demande retirée.').wait_for()
        restart();page.evaluate('mount(1)');page.get_by_text('Atelier poterie',exact=True).wait_for();assert page.locator('article').count()==1
        page.evaluate('mount(0)');ready();assert page.locator('article').count()==0
        print('PASS Chromium + real SQLite subprocess, restart, lost reply, account isolation and withdrawal')
    finally:
        browser.close();process.stdin.close();assert process.wait(timeout=10)==0
