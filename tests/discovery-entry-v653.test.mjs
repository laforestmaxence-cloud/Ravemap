import test from 'node:test';
import assert from 'node:assert/strict';
import {readEntry,entryLink,entryPool} from '../discovery-entry-v653.mjs';
test('public context round trip and strict locality',()=>{
 const url=entryLink('https://example.test/discover.html',{city:'fr-69123',category:'creatif'});
 const context=readEntry(new URL(url).hash);
 assert.deepEqual(context,{city:'fr-69123',category:'creatif'});
 const rows=[{cityKey:'fr-69123',category_id:'art'},{cityKey:'fr-69123',category_id:'music'},{cityKey:'fr-75056',category_id:'art'}];
 assert.deepEqual(entryPool(rows,context),[rows[0]]);assert.equal(entryPool(rows,null).length,3);
});
test('invalid or ambiguous context refused',()=>{
 for(const h of ['#city=fr-1&city=fr-2','#city=fr-1&category=other','#city=fr-1&query=secret','#city=../x'])assert.equal(readEntry(h),null);
 assert.throws(()=>entryLink('javascript:alert(1)',{city:'fr-1'}));
});
import {generateV2} from '../seo-f03-v2.mjs';
test('SEO opt-in adds same-origin context only to retained local pages',()=>{
 const e={id:'a',title:'Fixture',city:'Lyon',geoId:'69123',country:'FR',category:'art',categoryLabel:'Art',creative:true,public:true,published:true,cancelled:false,deleted:false,start:200,end:300};
 const opts={base:'https://example.test/',now:100,cityDesires:true,discoveryUrl:'https://example.test/discover.html'};
 const r=generateV2([e,{...e,id:'b'}],opts);
 assert.ok(r.pages.get('/villes/fr-69123.html').html.includes('discover.html#city=fr-69123'));
 assert.ok(r.pages.get('/envies-villes/fr-69123-creatif.html').html.includes('city=fr-69123&amp;category=creatif'));
 assert.ok(!r.pages.get('/envies/creatif.html').html.includes('discover.html'));
 assert.throws(()=>generateV2([e],{...opts,discoveryUrl:'https://else.test/discover.html'}));
 assert.ok(!generateV2([e],{...opts,discoveryUrl:null}).pages.get('/villes/fr-69123.html').html.includes('discover.html'));
});
