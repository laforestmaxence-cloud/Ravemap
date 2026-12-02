import sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]).read_bytes()
class Handler(BaseHTTPRequestHandler):
 def do_GET(self):
  self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(html)
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)+'/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':390,'height':844});ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 page=ctx.new_page();page.goto(url);page.get_by_text('Carnet disponible',exact=True).wait_for()
 page.get_by_label('Mode de voyage').select_option('route');page.get_by_role('button',name='Choisir Commune fictive 1').click();page.get_by_role('button',name='Choisir Commune fictive 2').click();page.get_by_role('button',name='Valider le corridor').click()
 for i,d in enumerate(['2027-03-28','2027-03-28','2027-03-29','2027-03-30']):page.locator('#stage-dates input').nth(i).fill(d)
 page.locator('#total').fill('10');page.locator('#recommend').click();page.locator('#library-name').fill('Premier voyage');page.locator('#library-save').click();page.get_by_text('Carnet actualisé',exact=True).wait_for();assert page.locator('#library-list option').count()==1
 page.locator('#library-name').fill('Copie');page.locator('#library-copy').click();page.wait_for_function("document.querySelector('#library-list').options.length===2")
 page.locator('#switch-demo').click();page.get_by_text('Carnet disponible',exact=True).wait_for();assert page.locator('#library-list option').count()==0
 page.locator('#switch-demo').click();page.get_by_text('Carnet disponible',exact=True).wait_for();assert page.locator('#library-list option').count()==2
 page.locator('#library-list').select_option(label='Copie');page.once('dialog',lambda d:d.accept());page.locator('#library-delete').click();page.wait_for_function("document.querySelector('#library-list').options.length===1");print('PASS multi-trip persistence and account separation');b.close()
