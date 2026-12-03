import sys, threading
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]).read_text()
class Handler(BaseHTTPRequestHandler):
 def do_GET(self):
  self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.end_headers();self.wfile.write(html.encode())
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)+'/'
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':390,'height':844});ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
  a=ctx.new_page();other=ctx.new_page();a.goto(url,timeout=10000);other.goto(url,timeout=10000)
  for pg in [a,other]:
   pg.get_by_text('Carnet disponible',exact=True).wait_for(timeout=10000)
   pg.get_by_label('Mode de voyage').select_option('route');pg.get_by_role('button',name='Choisir Commune fictive 1').click();pg.get_by_role('button',name='Choisir Commune fictive 2').click();pg.get_by_role('button',name='Valider le corridor').click()
   for i,d in enumerate(['2027-03-28','2027-03-28','2027-03-29','2027-03-30']):pg.locator('#stage-dates input').nth(i).fill(d)
   pg.locator('#total').fill('10');pg.locator('#recommend').click()
  a.locator('#save-trip').click();a.get_by_text('Programme enregistré',exact=True).wait_for(timeout=5000)
  a.once('dialog',lambda d:d.accept());a.locator('#erase-account').click();a.get_by_text('Voyages du compte effacés · reconnectez-vous',exact=True).wait_for(timeout=5000)
  other.get_by_text('Voyages effacés dans un autre onglet · reconnectez-vous',exact=True).wait_for(timeout=5000);assert other.locator('#plan').inner_text()==''
  print('PASS native IndexedDB and BroadcastChannel cross-tab erasure');b.close()
finally:server.shutdown()
