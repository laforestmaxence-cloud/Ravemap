from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844}); external=[]
    def route(r):
        name=r.request.url.rsplit('/',1)[-1]
        if r.request.url.startswith('https://fixture.invalid/') and name in ['desire-discovery-v648.mjs','desire-preferences-v647.mjs','desire-surprise-cycle-v636.mjs','wish-discovery-v655.mjs','discovery-entry-v653.mjs']:
            r.fulfill(content_type='application/javascript',body=(root/name if name=='discovery-entry-v653.mjs' else root/'design-system'/name).read_text(),headers={'Access-Control-Allow-Origin':'*'})
        else: external.append(r.request.url);r.abort()
    page.route('**/*',route);page.set_content('<main></main>')
    for name in ['c04','c04-catalog','c05','c06','c08','c09']:page.add_script_tag(path=str(root/f'desire-{name}.js'))
    page.evaluate('''async()=>{const {mountDiscovery}=await import('https://fixture.invalid/desire-discovery-v648.mjs');const events=[{id:'a',title:'Art',category_id:'art'},{id:'b',title:'Musique',category_id:'music'},{id:'c',title:'Cher',category_id:'music'}].map(e=>({...e,start_at:'2026-12-03T19:00:00Z',price_min:0,price_max:e.id==='c'?30:5,currency_code:'EUR',venues:{timezone:'Europe/Paris'}}));window.panel=mountDiscovery(document.querySelector('main'),events,{now:new Date('2026-12-02T12:00:00Z'),allowed:()=>true,text:e=>e.title,categories:e=>[e.category_id],unknownTime:()=>false});}''')
    q=page.get_by_role('textbox',name='Mon envie');find=page.get_by_role('button',name='Trouver des sorties');q.fill('J’ai envie de sortir demain au plus 12 euros');find.click();assert page.locator('article').count()==2
    page.get_by_role('checkbox',name='Personnaliser les suggestions').check();page.get_by_role('checkbox',name='Musique').check();find.click();assert page.locator('article h3').first.inner_text()=='Musique'
    page.get_by_role('button',name='Surprends-moi').click();assert page.locator('article h3').inner_text()=='Musique'
    page.get_by_role('button',name='Surprends-moi').click();assert page.locator('article h3').inner_text()=='Art'
    group=page.get_by_role('textbox',name='Envies des autres personnes');group.fill('Art');find.click();assert page.locator('article h3').inner_text()=='Art';group.fill('concert gratuit');find.click();assert page.get_by_role('button',name='Préparer une demande RaveWish').count()==0;group.fill('')
    q.fill('concert sans alcool');find.click();assert page.get_by_role('button',name='Préparer une demande RaveWish').count()==0
    q.fill('concert gratuit');find.click();page.get_by_role('button',name='Préparer une demande RaveWish').click();assert page.evaluate('panel.getDraft()') is None
    page.get_by_role('button',name='Annuler').click();assert page.evaluate('panel.getDraft()') is None
    find.click();page.get_by_role('button',name='Préparer une demande RaveWish').click();page.get_by_role('button',name='Confirmer le brouillon').click();assert page.evaluate('panel.getDraft()')=={'query':'concert gratuit','state':'draft'}
    q.fill('Art');find.click();assert page.get_by_role('region',name='Mon brouillon RaveWish').inner_text().find('concert gratuit')>=0
    page.get_by_role('button',name='Supprimer mon brouillon').click();assert page.evaluate('panel.getDraft()') is None
    assert external==[];browser.close();print('PASS discovery preferences, hard budget, unsupported constraints, explicit private draft')
