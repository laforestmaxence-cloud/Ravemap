from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    try:
        page=browser.new_page(); external=[]
        def route(r):
            if r.request.url=='https://fixture.invalid/preferences.mjs':
                r.fulfill(content_type='application/javascript',body=(root/'design-system/desire-preferences-v647.mjs').read_text(),headers={'Access-Control-Allow-Origin':'*'})
            else: external.append(r.request.url);r.abort()
        page.route('**/*',route);page.set_content('<main></main><output></output>')
        for name in ['c04','c05','c06','c09']:page.add_script_tag(path=str(root/f'desire-{name}.js'))
        page.evaluate('''async()=>{
            const {mountPreferences}=await import('https://fixture.invalid/preferences.mjs');
            const rows=[{id:'a',category_id:'art'},{id:'b',category_id:'music'}];
            mountPreferences(document.querySelector('main'),{},p=>{
                const intent=TodayC04.parse("J'ai envie de sortir demain au plus 12 euros");
                if(intent.issues.length||intent.budget!==12)throw Error('intent lost');
                document.querySelector('output').textContent=TodayC09.surprise(rows,0,p).event.id;
            });
        }''')
        assert page.locator('output').inner_text()=='a'
        music=page.get_by_role('checkbox',name='Musique');assert music.is_disabled()
        page.get_by_role('checkbox',name='Personnaliser les suggestions').check();music.check()
        assert page.locator('output').inner_text()=='b'
        page.get_by_role('checkbox',name='Personnaliser les suggestions').uncheck()
        assert page.locator('output').inner_text()=='a' and music.is_disabled()
        page.get_by_role('button',name='Réinitialiser mes préférences').click();assert not music.is_checked()
        assert external==[]
        print('PASS Chromium preference controls, C09 ranking, opt-out and reset')
    finally:browser.close()
