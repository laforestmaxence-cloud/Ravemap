"""Chromium integration of the existing C04/C08/C09 engines; synthetic catalogue."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    try:
        page = browser.new_page()
        external = []
        def route(r):
            if r.request.url == 'https://fixture.invalid/discovery.mjs':
                r.fulfill(content_type='application/javascript', body=(root/'design-system/desire-discovery-v635.mjs').read_text(),headers={'Access-Control-Allow-Origin':'*'})
            elif r.request.url == 'https://fixture.invalid/desire-surprise-cycle-v636.mjs':
                r.fulfill(content_type='application/javascript', body=(root/'design-system/desire-surprise-cycle-v636.mjs').read_text(),headers={'Access-Control-Allow-Origin':'*'})
            else:
                external.append(r.request.url);r.abort()
        page.route('**/*',route)
        page.set_content('<main></main>')
        for name in ['c04','c04-catalog','c05','c06','c08','c09']:
            page.add_script_tag(path=str(root/f'desire-{name}.js'))
        page.evaluate('''async()=>{
          const {mountDiscovery}=await import('https://fixture.invalid/discovery.mjs');
          const a={id:'a',title:'Atelier peinture',category_id:'art',price_min:0,price_max:0,start_at:'2026-12-03T19:00:00Z',venues:{timezone:'Europe/Paris'}};
          const rows=[a,{...a,id:'b',title:'Concert',category_id:'music'},{...a,id:'c',title:'Atelier payant',price_max:20,currency_code:'EUR'},{...a,id:'d',title:'Sortie interdite'}];
          const options={now:new Date('2026-12-02T10:00:00Z'),origin:null,coordinates:()=>null,categories:e=>[e.category_id],text:e=>e.title,unknownTime:()=>false,allowed:e=>e.id!=='d',distanceKm:()=>0};
          mountDiscovery(document.querySelector('main'),rows,options,{enabled:true,categories:['art']});
        }''')
        query=page.get_by_role('textbox',name='Mon envie');group=page.get_by_role('textbox',name='Envies des autres personnes')
        find=page.get_by_role('button',name='Trouver des sorties');surprise=page.get_by_role('button',name='Surprends-moi')
        query.fill('gratuit demain');find.click()
        assert page.locator('article h3').all_text_contents()==['Atelier peinture','Concert']
        group.fill('activité créative');assert page.locator('article').count()==0
        find.click();assert page.locator('article h3').all_text_contents()==['Atelier peinture']
        for level in ['0','1','2']:
            page.locator('select').select_option(level);surprise.click()
            assert page.locator('article h3').all_text_contents()==['Atelier peinture']
        group.fill('');page.locator('select').select_option('1');surprise.click()
        assert page.locator('article h3').all_text_contents()==['Concert']
        surprise.click();assert page.locator('article h3').all_text_contents()==['Atelier peinture']
        surprise.click();assert page.locator('article h3').all_text_contents()==['Concert']
        group.fill('sans alcool');surprise.click();assert page.locator('article').count()==0
        assert 'contraintes non reconnues' in page.get_by_role('status').inner_text()
        group.fill('');query.fill('moins de 10 km');find.click()
        assert 'point de départ' in page.get_by_role('status').inner_text()
        query.fill('gratuit demain');group.fill('atelier payant');surprise.click()
        assert page.locator('article').count()==0 and 'Aucune sortie compatible' in page.get_by_role('status').inner_text()
        assert external==[],external
        print('PASS Chromium C04/C08/C09: natural query, group intersection, three intensities, unsupported constraint, missing origin and empty intersection')
    finally:
        browser.close()
