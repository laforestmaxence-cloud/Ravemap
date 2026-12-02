"""Exercise queued IntersectionObserver callbacks across detach/re-attach in Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64

SCRIPT = Path(__file__).resolve().parents[1] / 'ravemap-v443.js'
PIXEL = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    try:
        page = browser.new_page()
        requests = []
        def route(r):
            if r.request.url.startswith('https://photos.example/'):
                requests.append(r.request.url)
            if r.request.url.startswith(('https://photos.example/', 'https://offline.invalid/assets/')):
                r.fulfill(content_type='image/png', body=PIXEL)
            else:
                r.abort()
        page.route('**/*', route)
        page.set_content('<base href="https://offline.invalid/"><main></main>')
        page.evaluate('''() => {
          window.observers=[];
          window.IntersectionObserver=class {
            constructor(callback){this.callback=callback;observers.push(this);}
            observe(){} disconnect(){}
            deliver(){this.callback([{isIntersecting:true}]);}
          };
        }''')
        page.add_script_tag(path=str(SCRIPT))
        page.evaluate('''() => {
          const url='https://photos.example/first.jpg', now=Date.now();
          const proof={status:'verified', image_url:url, commercial_reuse:true, license:'CC-BY-4.0', credit:'Auteur', evidence_url:'https://photos.example/rights', verified_at:new Date(now-60000).toISOString(), valid_until:new Date(now+60000).toISOString()};
          const event={image_url:url,attribute_provenance:{image_rights_v586:proof}};
          const card=RaveMap443.eventMedia(event,'music');card.id='card';document.querySelector('main').append(card);
          card.remove();document.querySelector('main').append(card);
          event.image_url='https://photos.example/replaced.jpg';
          event.attribute_provenance.image_rights_v586={...proof,image_url:event.image_url};
          window.fixture={card,event};
          observers[0].deliver();
        }''')
        page.wait_for_timeout(100)
        assert page.locator('#card').get_attribute('data-image-kind') == 'illustration', 'stale observer unlocked current lazy card'
        assert requests == [], requests
        page.evaluate('observers[1].deliver()')
        page.wait_for_function("document.querySelector('#card').dataset.imageKind === 'source'")
        page.wait_for_timeout(100)
        assert requests == ['https://photos.example/replaced.jpg'], requests
        page.evaluate('''() => {fixture.card.remove();observers[1].deliver();window.dispatchEvent(new Event('pageshow'));}''')
        page.wait_for_timeout(100)
        assert requests == ['https://photos.example/replaced.jpg'], requests
        assert page.evaluate('fixture.card.dataset.imageKind') == 'illustration'
        print('PASS B01 Chromium: stale observer cannot unlock replacement or detached photo; current observer loads only authorized URL')
    finally:
        browser.close()
