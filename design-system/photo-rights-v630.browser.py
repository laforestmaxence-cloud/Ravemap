"""B01 isolated Chromium regression, no external traffic."""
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
            url = r.request.url
            if url.startswith('https://photos.example/'):
                requests.append(url)
            if url.startswith(('https://photos.example/', 'https://offline.invalid/assets/')):
                r.fulfill(content_type='image/png', body=PIXEL)
            else:
                r.abort()
        page.route('**/*', route)
        page.set_content('<base href="https://offline.invalid/"><main></main>')
        page.add_script_tag(path=str(SCRIPT))
        page.clock.install(time=__import__('datetime').datetime(2026, 12, 1, 10, tzinfo=__import__('datetime').timezone.utc))
        page.evaluate('''() => {
          const url='https://photos.example/new.jpg';
          const proof={status:'verified', image_url:url, commercial_reuse:true, license:'CC-BY-4.0', credit:'Auteur test', evidence_url:'https://photos.example/rights', verified_at:'2026-12-01T09:00:00Z', valid_until:'2026-12-01T10:00:10Z'};
          const event={image_url:url,attribute_provenance:{}};
          const card=RaveMap443.eventMedia(event,'music',{detail:true});
          card.id='card'; document.querySelector('main').append(card);
          window.fixture={event,proof,card};
        }''')
        page.wait_for_timeout(100)
        assert requests == [], requests
        assert page.locator('#card').get_attribute('data-image-kind') == 'illustration'
        page.evaluate('''() => {fixture.event.attribute_provenance.image_rights_v586=fixture.proof; window.dispatchEvent(new Event('pageshow'));}''')
        assert page.locator('#card').get_attribute('data-image-kind') == 'source', 'newly reviewed card did not update'
        page.wait_for_function("document.querySelector('#card img').naturalWidth > 0")
        assert page.locator('#card .rmMediaNote443').text_content() == 'Auteur test · CC-BY-4.0'
        page.evaluate('''() => {fixture.event.image_url='https://photos.example/denied.jpg'; document.dispatchEvent(new Event('visibilitychange'));}''')
        assert page.locator('#card img').get_attribute('src') == 'assets/categories/music.webp'
        page.evaluate('''() => {fixture.event.image_url='https://photos.example/second.jpg'; fixture.event.attribute_provenance.image_rights_v586={...fixture.proof,image_url:fixture.event.image_url,credit:'Second auteur'}; window.dispatchEvent(new Event('pageshow'));}''')
        assert page.locator('#card .rmMediaNote443').text_content() == 'Second auteur · CC-BY-4.0'
        page.wait_for_timeout(100)
        page.clock.fast_forward(11000)
        assert page.locator('#card').get_attribute('data-image-kind') == 'illustration'
        assert page.locator('#card .rmMediaNote443').text_content() == ''
        page.evaluate('''() => {fixture.card.remove(); document.querySelector('main').append(fixture.card); window.dispatchEvent(new Event('pageshow'));}''')
        page.wait_for_timeout(100)
        assert page.locator('#card img').get_attribute('src') == 'assets/categories/music.webp'
        assert sorted(requests) == ['https://photos.example/new.jpg','https://photos.example/second.jpg'], requests
        print('PASS B01 Chromium: initial denial, proof arrival, replacement, mismatch, expiry, reattachment and exact intercepted requests')
    finally:
        browser.close()
