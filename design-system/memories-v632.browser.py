"""Isolated Chromium: annual sharing and account change during a delayed read."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    try:
        page = browser.new_page()
        page.route('**/*', lambda route: route.abort())
        page.set_content('<main></main>')
        for name in ['desire-memories.js', 'desire-memories-ui.js']:
            page.add_script_tag(path=str(root / name))
        page.evaluate('''() => {
          window.owner='a'; window.shared=[];
          window.now=Date.parse('2026-12-02T12:00:00Z');
          window.active=()=>owner==='a';
          window.share=async text=>{shared.push(text);};
          window.records=[2025,2026,2026].map((year,i)=>({owner:'a',eventId:String(i),title:'Private title '+i,status:'declared',cancelled:false,endedAt:Date.UTC(year,1,1)}));
          TodayMemoriesUI.mount(document,document.querySelector('main'),{entries:[],visits:0},active,share,now,{records,owner:'a',places:[],ranks:[],uncertain:0});
        }''')
        button = page.get_by_role('button', name='Partager uniquement le nombre de sorties de cette année')
        button.click()
        page.locator('select').select_option('2025')
        button.click()
        assert page.evaluate('shared') == [
            'Mon année avec Today · 2026 (UTC) · 2 sortie(s) déclarée(s) avec une date de fin documentée.',
            'Mon année avec Today · 2025 (UTC) · 1 sortie(s) déclarée(s) avec une date de fin documentée.']
        page.evaluate("owner='b'")
        button.click()
        assert page.evaluate('shared.length') == 2
        page.evaluate('''() => {
          owner='a'; document.querySelector('main').replaceChildren();
          let resolve; const pending=new Promise(r=>resolve=r);
          const query={select(){return this},eq(field,value){if(field!=='user_id'||value!=='a')throw Error('wrong owner');return this},order(){return this},limit(){return this},then(a,b){return pending.then(a,b)}};
          window.finishRead=resolve;
          window.loading=TodayMemoriesUI.show(document,document.querySelector('main'),{entries:[],visits:0},active,share,{from(){return query}},'a',now);
        }''')
        assert page.get_by_text('Chargement des souvenirs…').is_visible()
        page.evaluate('''async () => {owner='b';finishRead({data:[{user_id:'a',event_id:'secret',created_at:'2026-11-30T12:00:00Z'}]});await loading;}''')
        assert page.locator('main button').count() == 0
        assert 'secret' not in page.locator('main').inner_text()
        assert page.evaluate('shared.length') == 2
        print('PASS D09 Chromium: annual aggregate, year change, stale share refusal, account switch during delayed read')
    finally:
        browser.close()
