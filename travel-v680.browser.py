import sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]).read_text()
class Handler(BaseHTTPRequestHandler):
 def do_GET(self):
  self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(html.encode())
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)+'/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':390,'height':844});errors=[]
 ctx.route('**/*',lambda route:route.continue_() if route.request.url.startswith(url) else route.abort())
 def page():
  pg=ctx.new_page();pg.on('pageerror',lambda e:errors.append(str(e)));pg.goto(url);pg.wait_for_function("document.querySelector('#save-status').textContent.includes('programme')");return pg
 def prepare(pg):
  pg.get_by_label('Mode de voyage').select_option('route');pg.get_by_role('button',name='Choisir Commune fictive 1').click();pg.get_by_role('button',name='Choisir Commune fictive 2').click();pg.get_by_role('button',name='Valider le corridor').click()
  for i,d in enumerate(['2027-03-28','2027-03-28','2027-03-29','2027-03-30']):pg.locator('#stage-dates input').nth(i).fill(d)
  pg.locator('#total').fill('10');pg.locator('#recommend').click()
 def status(pg,text):pg.wait_for_function('(s)=>document.querySelector("#save-status").textContent===s',arg=text)
 a=page();other=page();prepare(a);prepare(other)
 a.get_by_role('button',name='Retirer de mon programme — étape 2').click();assert 'Balade fictive' in a.locator('#plan').inner_text();a.locator('#restore-choice').click();assert 'Atelier fictif' in a.locator('#plan').inner_text()
 a.locator('#save-trip').click();status(a,'Programme enregistré');other.locator('#save-trip').click();status(other,'Conflit de révision')
 a.locator('#catalog-update').click();assert 'Atelier fictif' not in a.locator('#plan').inner_text();assert 'Balade fictive' in a.locator('#plan').inner_text();assert 'Atelier fictif' not in a.locator('#result').inner_text()
 a.locator('#switch-demo').click();status(a,'Aucun programme enregistré');assert a.locator('#plan').inner_text()=='';a.locator('#load-trip').click();status(a,'Aucun programme enregistré')
 a.locator('#switch-demo').click();status(a,'Programme enregistré disponible');a.locator('#load-trip').click();status(a,'Programme restauré et revérifié');assert 'Balade fictive' in a.locator('#plan').inner_text();assert 'Atelier fictif' not in a.locator('#plan').inner_text()
 a.locator('#erase-trip').click();status(a,'Programme effacé');other.locator('#load-trip').click();status(other,'Aucun programme enregistré');assert not errors,errors;assert a.evaluate('document.documentElement.scrollWidth <= innerWidth');print('PASS Chromium: organizer cancellation, restore, IndexedDB conflict, A/B isolation and erase');b.close()
