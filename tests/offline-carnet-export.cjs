'use strict';

const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFile, realpath } = require('node:fs/promises');
const { resolve, extname, sep } = require('node:path');
const { chromium, webkit } = require('playwright');

const mime = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.png': 'image/png', '.webp': 'image/webp'
};

async function main(directory, engine = 'chromium') {
  assert.ok(['chromium', 'webkit'].includes(engine), 'Moteur attendu : chromium ou webkit');
  if (!directory) throw Error('Indiquer le dossier extrait de l’archive.');
  const root = await realpath(directory);
  const server = createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = await realpath(resolve(root, '.' + pathname));
      if (!file.startsWith(root + sep)) throw Error('Hors du dossier');
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    const page = await browser.newPage({
      viewport: { width: 393, height: 851 }, isMobile: true, hasTouch: true, serviceWorkers: 'block'
    });
    const external = [], errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
    });
    await page.route(url => /^https?:$/.test(url.protocol) && url.origin !== origin, route => {
      external.push(route.request().url());
      return route.abort();
    });
    await page.goto(origin + '/apercu-hors-ligne.html');
    await page.getByRole('link', { name: 'Ouvrir la démonstration hors ligne' }).click();
    await page.locator('#rmWelcomeSkip471').click();
    await page.getByRole('button', { name: 'Compte fictif', exact: true }).click();
    await page.waitForFunction(() => accountReady && accountUser?.id === 'demo-user');
    if (await page.locator('#rmWelcome471').isVisible()) await page.locator('#rmWelcomeSkip471').click();
    await page.locator('#navAgenda').click();
    await page.getByRole('button', { name: 'Ouvrir mon carnet', exact: true }).click();
    const journal = page.locator('#exploreBody');
    const select = journal.getByLabel('Année du carnet (UTC)');
    // At the UTC year boundary the fixture's walk belongs to the preceding year.
    await select.waitFor();
    const year = Number((await select.locator('option').allTextContents()).at(-1));
    await select.selectOption(String(year));
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      journal.getByRole('button', { name: 'Exporter mes souvenirs de cette année' }).click()
    ]);
    assert.equal(download.suggestedFilename(), 'today-souvenirs-' + year + '.json');
    const data = JSON.parse(await readFile(await download.path(), 'utf8'));
    assert.equal(data.souvenirs.length, 1);
    const end = data.souvenirs[0].dateFinUTC;
    assert.equal(new Date(end).getUTCFullYear(), year);
    assert.deepEqual(data, { anneeUTC: year, partiel: false, souvenirs: [
      { dateFinUTC: end, titre: '[TEST] Balade passée', participation: 'déclarée' }
    ] });
    assert.deepEqual(external, []);
    assert.deepEqual(errors, []);
    console.log(engine, 'PASS export JSON du carnet depuis l’archive hors ligne, zéro requête externe.');
  } finally {
    try { await browser?.close(); }
    finally { server.closeAllConnections(); await new Promise(ok => server.close(ok)); }
  }
}

main(process.argv[2], process.argv[3]).catch(error => { console.error(error); process.exitCode = 1; });
