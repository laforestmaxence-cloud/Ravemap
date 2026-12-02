import {readFile, rm} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {decodeExport, exportPreview} from '../seo-export-pipeline.mjs';

const text = await readFile(process.argv[2], 'utf8');
const {events, geography, complete} = decodeExport(text);
assert.equal(complete, true);
assert.equal(geography.length, 1);
assert.deepEqual(events.map(event => event.title).sort(), ['PUBLIC_OK', 'STALE_OK']);
assert.equal(geography[0].commune_code, '2B096');
assert.equal(geography[0].region_name, 'Corse');
assert.ok(!text.includes('SECRET'));

const options = {base: 'https://example.test/', now: Date.UTC(2026, 11, 1), complete: true};
const root = await exportPreview(text, {...options, previous: ['/evenements/missing.html']});
let previous;
try {
  const manifest = JSON.parse(await readFile(join(root, 'manifest.json'), 'utf8'));
  previous = manifest.active;
  assert.equal(manifest.complete, false);
  assert.deepEqual(manifest.remove, []);
  assert.equal(previous.length, 5);
  const event = previous.find(path => path.startsWith('/evenements/'));
  const sitemap = await readFile(join(root, 'sitemap.xml'), 'utf8');
  for (const path of [event, '/villes/fr-2b096.html', '/regions/fr-94.html', '/categories/art.html', '/envies/creatif.html']) {
    assert.ok(previous.includes(path));
    const html = await readFile(join(root, path.slice(1)), 'utf8');
    assert.ok(html.includes('PUBLIC_OK'));
    assert.ok(!html.includes('SECRET') && !html.includes('STALE_OK'));
    assert.ok(html.includes('rel="canonical"') && html.includes('name="description"'));
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
    assert.equal(schema['@type'], path === event ? 'Event' : 'ItemList');
    assert.ok(sitemap.includes(options.base + path.slice(1)));
  }
  assert.ok(!sitemap.includes('10000000-0000-0000-0000-000000000002'));
} finally {
  await rm(root, {recursive: true, force: true});
}
console.log('PASS PostgreSQL → JSON Lines → 5 HTML pages, canonical, Schema.org and sitemap; incomplete geography retains previous pages.');

if (process.argv[3]) {
  const after = await readFile(process.argv[3], 'utf8');
  const expired = await exportPreview(after, {...options, previous, now: Date.UTC(2028, 0, 1)});
  try {
    const manifest = JSON.parse(await readFile(join(expired, 'manifest.json'), 'utf8'));
    assert.deepEqual(manifest, {active: [], remove: previous, complete: true});
    assert.ok(!(await readFile(join(expired, 'sitemap.xml'), 'utf8')).includes('<loc>'));
  } finally {
    await rm(expired, {recursive: true, force: true});
  }
  console.log('PASS Complete new snapshot after withdrawal and expiration retires all five old paths.');
}
