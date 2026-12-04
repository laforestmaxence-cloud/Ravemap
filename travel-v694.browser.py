from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
html=Path(sys.argv[1]).read_text()
with sync_playwright() as p:
 for engine in ('chromium','webkit'):
  try:
   b=getattr(p,engine).launch(**({'executable_path':'/usr/bin/chromium','args':['--no-sandbox']} if engine=='chromium' else {}))
  except Exception as e:
   print('UNAVAILABLE',engine,str(e).splitlines()[0]);continue
  page=b.new_page(viewport={'width':390,'height':844},offline=True,timezone_id='America/Los_Angeles');errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
  run=page.get_by_role('button',name='Construire mon calendrier');result=page.locator('.calendar693 [role=status]')
  run.click();assert 'Musée fictif' in result.inner_text() and 'Marché fictif' not in result.inner_text(),result.inner_text()
  page.get_by_label('Date locale à personnaliser').fill('2027-03-28');page.get_by_label('Réveil',exact=True).fill('11:00');page.get_by_label('Repos du soir').fill('17:00');page.get_by_label('Début du repas').fill('14:00');page.get_by_label('Fin du repas').fill('15:00');page.get_by_role('button',name='Enregistrer cette journée').click();run.click();assert 'Marché fictif' in result.inner_text() and 'Musée fictif' not in result.inner_text(),result.inner_text()
  page.get_by_role('button',name='Revenir au profil pour cette date').click();page.get_by_role('button',name='Ajouter une étape').click();fields=page.locator('fieldset').nth(1).locator('input');
  for i,v in enumerate(['40','-74','America/New_York','2027-03-28T11:00','2027-03-28T19:00']):fields.nth(i).fill(v)
  run.click();assert 'Balade fictive' in result.inner_text() and 'America/New_York' in result.inner_text(),result.inner_text()
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  page.get_by_text('Contrôles de démonstration').click();page.locator('#filters').click();assert result.text_content()=='';run.click();assert '0 activité(s)' in result.inner_text();page.locator('#filters').click();run.click();assert 'Musée fictif' in result.inner_text();page.locator('#catalog').click();assert result.text_content()=='';run.click();assert 'Musée fictif' not in result.inner_text();page.locator('#identity').click();assert result.text_content()=='' and page.locator('#host details').count()==1;assert not errors,errors
  print('PASS',engine,'daily override, two zones, filters/catalog/account, mobile width');b.close()
