"""Chromium isolated administration panel; no live provider or database."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    try:
        page = browser.new_page()
        external = []
        def route(r):
            name = r.request.url.removeprefix('https://fixture.invalid/')
            if name in ['datatourisme-review-ui-v634.mjs','datatourisme-review-client-v633.mjs']:
                r.fulfill(content_type='application/javascript',body=(root/name).read_text(),headers={'Access-Control-Allow-Origin':'*'})
            else:
                external.append(r.request.url);r.abort()
        page.route('**/*',route)
        page.set_content('<main></main>')
        page.evaluate('''async()=>{
          const {mountReview}=await import('https://fixture.invalid/datatourisme-review-ui-v634.mjs');
          window.calls=[];window.mode='normal';window.uri='https://data.datatourisme.fr/1/abcd-1234';
          const row=(end,start='2027-05-01')=>({source_uri:uri,period_start:start,period_end:end,observation_id:'123',source_updated:'2026-08-02',reason:'period_location_differs_from_observation'});
          window.panel=mountReview(document.querySelector('main'),async(name,args)=>{
            calls.push(args);const rev='a'.repeat(64);
            if(!args.p_offset)return {data:{revision:rev,rows:[row('2027-05-01'),row('2027-05-02')],next:2}};
            if(mode==='conflict')return {error:{code:'PT409',message:'private detail'}};
            if(mode==='pending')await new Promise(r=>window.finish=r);
            return {data:{revision:rev,rows:[row('2027-05-03','2027-05-03')],next:null}};
          },{limit:2});
        }''')
        field=page.get_by_role('textbox',name='URI du lieu');button=page.get_by_role('button',name='Consulter')
        assert button.is_disabled()
        page.evaluate("panel.setContext({account:'a',admin:true})")
        field.fill('https://evil.invalid/x');button.click()
        assert page.evaluate('calls.length')==0
        field.fill('https://data.datatourisme.fr/1/abcd-1234');button.click()
        page.wait_for_function("document.querySelectorAll('tbody tr').length===3")
        assert page.evaluate('calls.map(c=>c.p_offset)')==[0,2]
        page.evaluate("mode='conflict'");button.click()
        page.get_by_text('Les preuves ont changé. Relancez la consultation.').wait_for()
        assert page.locator('tbody tr').count()==0
        assert 'private detail' not in page.locator('main').inner_text()
        page.evaluate("mode='pending'");button.click();page.wait_for_function('typeof finish==="function"')
        assert page.locator('tbody tr').count()==0
        page.evaluate("panel.setContext({account:'b',admin:false});finish()")
        page.get_by_text('Accès administrateur requis.').wait_for()
        assert button.is_disabled() and page.locator('tbody tr').count()==0
        assert external==[],external
        print('PASS B02 Chromium: paginated administration, invalid URI, conflict, revocation during delayed page, no external traffic')
    finally:
        browser.close()
