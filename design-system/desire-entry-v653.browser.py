from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import run, check_output
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with TemporaryDirectory() as tmp:
    html=Path(tmp)/'preview.html'
    run(['node',str(root/'design-system/build-discovery-preview-v653.mjs'),str(html)],cwd=root,check=True)
    fixture=check_output(['node','--input-type=module','-e',"""import {generateV2} from './seo-f03-v2.mjs';
const e={id:'a',title:'Concert fictif',city:'Lyon',geoId:'69123',country:'FR',category:'music',categoryLabel:'Musique',public:true,published:true,cancelled:false,deleted:false,start:200,end:300};
const r=generateV2([e,{...e,id:'b'}],{base:'https://fixture.invalid/',now:100,cityCategoryDesires:true,discoveryUrl:'https://fixture.invalid/discover.html'});
console.log(r.pages.get('/envies-villes/fr-69123-categorie-music.html').html);"""],cwd=root,text=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
        try:
            page=browser.new_page(viewport={'width':390,'height':844},offline=True);errors=[];external=[]
            page.on('pageerror',lambda e: errors.append(str(e)))
            def route(r):
                external.append(r.request.url);r.abort()
            page.route('**/*',route)
            # Inspect both documents offline; no top-level navigation is attempted.
            page.set_content(fixture)
            link=page.get_by_role('link',name='Personnaliser ma découverte').get_attribute('href')
            assert link=='https://fixture.invalid/discover.html#city=fr-69123&category=music'
            page.set_content(html.read_text())
            page.evaluate('(link)=>panel.setContext(readEntry(new URL(link).hash))',link)
            assert 'Lyon' in page.get_by_role('region',name='Zone de découverte').inner_text()
            q=page.get_by_role('textbox',name='Mon envie');find=page.get_by_role('button',name='Trouver des sorties')
            q.fill('demain au plus 12 euros');find.click();assert page.locator('article h3').all_text_contents()==['Concert musique acoustique']
            q.fill('concert gratuit');find.click();page.get_by_role('button',name='Préparer une demande RaveWish').click();page.get_by_role('button',name='Confirmer le brouillon').click();assert page.evaluate('panel.getDraft().context')=={'city':'fr-69123','category':'music'}
            page.get_by_role('button',name='Élargir la recherche').click();q.fill('demain au plus 12 euros');find.click();assert page.locator('article').count()==5
            assert 'Lyon' in page.get_by_role('region',name='Mon brouillon RaveWish').inner_text();page.get_by_role('button',name='Supprimer mon brouillon').click();assert page.evaluate('panel.getDraft()') is None
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');assert not errors,errors;assert not external,external
            print('PASS synthetic SEO link and offline Ember Noir content, context, private draft, widening and deletion')
        finally:browser.close()
