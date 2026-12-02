from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    try:
        page=browser.new_page(); external=[]
        def route(r):
            name=r.request.url.removeprefix('https://fixture.invalid/')
            if name in ['desire-group-ui-v639.mjs','desire-group-v636.mjs']:
                r.fulfill(content_type='application/javascript',body=(root/'design-system'/name).read_text(),headers={'Access-Control-Allow-Origin':'*'})
            else:
                external.append(r.request.url);r.abort()
        page.route('**/*',route);page.set_content('<main></main>')
        for name in ['c04','c04-catalog','c05','c08']:
            page.add_script_tag(path=str(root/f'desire-{name}.js'))
        page.evaluate('''async()=>{
          const {mountGroup}=await import('https://fixture.invalid/desire-group-ui-v639.mjs');
          const start='2026-12-03T19:00:00Z',end='2026-12-03T21:00:00Z';
          const a={id:'a',title:'Atelier',category_id:'art',price_min:0,price_max:0,start_at:start,end_at:end,venues:{timezone:'Europe/Paris'}};
          const events=[a,{...a,id:'b',title:'Concert',category_id:'music',price_max:10,currency_code:'EUR'},{...a,id:'c',title:'Date invalide',start_at:'2026-12-03T24:00:00Z',end_at:'2026-12-04T02:00:00Z'}];
          const members=['p','q'].map(id=>({id,query:'demain',budgetEUR:15,start,end}));
          mountGroup(document.querySelector('main'),events,members,{now:new Date('2026-12-02T10:00:00Z'),origin:null,coordinates:()=>null,categories:e=>[e.category_id],text:e=>e.title,unknownTime:()=>false,allowed:()=>true,distanceKm:()=>0});
        }''')
        calc=page.get_by_role('button',name='Calculer les sorties');calc.click()
        assert page.get_by_role('status').inner_text()=='2 sortie(s) compatible(s).'
        p=page.get_by_label('Vote p');q=page.get_by_label('Vote q');p.select_option('a');q.select_option('a')
        assert page.get_by_text('Atelier : 2 vote(s)',exact=True).is_visible()
        p.select_option('b');assert page.get_by_text('Concert : 1 vote(s)',exact=True).is_visible()
        q.select_option('');assert page.get_by_text('Atelier : 0 vote(s)',exact=True).is_visible()
        page.get_by_label('Budget maximal EUR').nth(1).fill('0');assert page.locator('select').count()==0
        calc.click();assert page.get_by_role('status').inner_text()=='1 sortie(s) compatible(s).'
        assert page.get_by_text('Atelier : 0 vote(s)',exact=True).is_visible()
        page.get_by_label('Fin avec décalage UTC').nth(1).fill('2026-12-03T20:00:00Z');calc.click()
        assert page.get_by_role('status').inner_text()=='0 sortie(s) compatible(s).'
        page.get_by_label('Fin avec décalage UTC').nth(1).fill('2026-02-29T21:00:00Z');calc.click()
        assert page.get_by_role('status').inner_text()=='Budget ou disponibilité invalide.'
        assert page.locator('select').count()==0 and external==[]
        page.get_by_role('button',name='Retirer q',exact=True).click();calc.click()
        assert page.get_by_role('status').inner_text()=='2 sortie(s) compatible(s).'
        page.get_by_role('button',name='Ajouter un participant').click()
        assert page.locator('fieldset').count()==2
        page.get_by_label('Début avec décalage UTC').nth(1).fill('2026-12-03T20:00:00+01:00')
        page.get_by_label('Fin avec décalage UTC').nth(1).fill('2026-12-03T22:00:00+01:00')
        page.get_by_role('button',name='Ajouter un créneau').nth(1).click()
        page.get_by_label('Début avec décalage UTC').nth(2).fill('2026-12-04T20:00:00+01:00')
        page.get_by_label('Fin avec décalage UTC').nth(2).fill('2026-12-04T22:00:00+01:00')
        calc.click();assert page.get_by_role('status').inner_text()=='1 sortie(s) compatible(s).'
        assert external==[]
        print('PASS Chromium group voting, withdrawal, budget/time recalculation, invalid UTC, no external traffic')
    finally: browser.close()
