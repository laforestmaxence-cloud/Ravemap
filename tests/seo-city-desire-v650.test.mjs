import test from 'node:test';
import assert from 'node:assert/strict';
import {generateV2} from '../seo-f03-v2.mjs';
const event={id:'a',title:'Atelier fictif',city:'Lyon',geoId:'69123',country:'FR',category:'art',creative:true,public:true,published:true,cancelled:false,deleted:false,start:200,end:300};
const path='/envies-villes/fr-69123-creatif.html';
const run=(rows,options={})=>generateV2(rows,{base:'https://example.test/',now:100,cityDesires:true,...options});
test('combined page requires two distinct eligible events, canonical and reciprocal links',()=>{const r=run([event,{...event,id:'b'},{...event,id:'private',public:false},{...event,id:'expired',start:1,end:50}]);assert.ok(r.pages.has(path));assert.ok(r.sitemap.includes(path));const html=r.pages.get(path).html;assert.ok(html.includes('rel="canonical" href="https://example.test'+path));assert.ok(html.includes('/evenements/b.html'));assert.ok(!html.includes('/evenements/private.html'));assert.ok(r.pages.get('/evenements/a.html').html.includes(path));});
test('thin combined pages do not appear in links or sitemap; retirement requires completeness',()=>{const r=run([event],{previous:[path],complete:true});assert.ok(!r.pages.has(path));assert.ok(!r.sitemap.includes(path));assert.ok(!r.pages.get('/evenements/a.html').html.includes(path));assert.deepEqual(r.manifest.remove,[path]);assert.deepEqual(run([event],{previous:[path]}).manifest.remove,[]);assert.ok(!run([event,{...event,id:'b'}],{cityDesires:false}).pages.has(path));});
