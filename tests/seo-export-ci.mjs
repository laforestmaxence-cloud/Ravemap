import {readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {decodeExport,exportPreview} from '../seo-export-pipeline.mjs';
const text=await readFile(process.argv[2],'utf8');
const {events,geography}=decodeExport(text);
assert.equal(events.length,2);assert.equal(geography.length,1);
assert.deepEqual(events.map(e=>e.title).sort(),['PUBLIC_OK','STALE_OK']);
assert.equal(geography[0].commune_code,'69123');
const root=await exportPreview(text,{base:'https://example.test/',now:0});
try{const manifest=JSON.parse(await readFile(join(root,'manifest.json'),'utf8'));assert.equal(manifest.active.length,3);assert.deepEqual(manifest.remove,[]);const sitemap=await readFile(join(root,'sitemap.xml'),'utf8');assert.match(sitemap,/fr-69123/);assert.ok(!sitemap.includes('10000000-0000-0000-0000-000000000002'));}finally{await rm(root,{recursive:true,force:true});}
