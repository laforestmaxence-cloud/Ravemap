import test from 'node:test';
import assert from 'node:assert/strict';
import {generateV2} from '../seo-f03-v2.mjs';
import {exportPreview} from '../seo-export-pipeline.mjs';
import {readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
const base='https://example.test/';
const e={id:'a',title:'Fixture',city:'Lyon',geoId:'69123',country:'FR',category:'music',categoryLabel:'Musique',public:true,published:true,cancelled:false,deleted:false,start:200,end:300};
const path='/envies-villes/fr-69123-categorie-music.html';
const run=(rows,opts={})=>generateV2(rows,{base,now:100,cityCategoryDesires:true,...opts});
test('known exact categories and reciprocal city links only for retained pages',()=>{
 const r=run([e,{...e,id:'b'},{...e,id:'c',category:'Music'},{...e,id:'d',category:'Music'},{...e,id:'f',category:'other'},{...e,id:'g',category:'other'}]);
 assert.ok(r.pages.has(path));assert.equal([...r.pages.keys()].filter(p=>p.startsWith('/envies-villes/')).length,1);
 assert.ok(r.pages.get('/villes/fr-69123.html').html.includes(path));assert.ok(r.pages.get(path).html.includes('/villes/fr-69123.html'));assert.ok(r.pages.get(path).html.includes('/categories/music.html'));assert.ok(!r.pages.get(path).html.includes('/evenements/c.html'));
 assert.ok(!run([e,{...e,id:'b'}],{cityCategoryDesires:false}).pages.has(path));
});
test('conflicting labels fail closed; partial snapshots cannot retire',()=>{
 const r=run([e,{...e,id:'b',categoryLabel:'Autre libellé'}],{complete:true,previous:[path]});assert.equal(r.manifest.complete,false);assert.deepEqual(r.manifest.remove,[]);assert.ok(!r.pages.has(path));assert.ok(!r.pages.get('/villes/fr-69123.html').html.includes(path));
 assert.deepEqual(run([e],{complete:true,previous:[path]}).manifest.remove,[path]);
});
test('complete JSON Lines to physical category pages then safe retirement',async()=>{
 const v='00000000-0000-0000-0000-000000000001';const geo={venue_id:v,commune_code:'69123',result:'matched',latitude:45,longitude:4};
 const events=['1','2'].map(n=>({id:'10000000-0000-0000-0000-00000000000'+n,venue_id:v,title:'Fixture '+n,category_id:'music',category_label:'Musique',publication_status:'published',visibility:'public',event_status:'scheduled',start_at:'2027-01-01T00:00:00Z',end_at:'2027-01-02T00:00:00Z',venues:{id:v,city:'Lyon',country_code:'FR',latitude:45,longitude:4}}));
 const encode=(kind,data)=>JSON.stringify({kind,data});const text=[...events.map(e=>encode('event',e)),encode('geo',geo),encode('complete',{version:1,events:2,geography:1})].join('\n');
 const options={base,now:0,complete:true,cityCategoryDesires:true};const root=await exportPreview(text,options);let old;
 try{old=JSON.parse(await readFile(join(root,'manifest.json'),'utf8')).active;assert.ok(old.includes(path));assert.match(await readFile(join(root,path.slice(1)),'utf8'),/Fixture 2/);assert.ok((await readFile(join(root,'sitemap.xml'),'utf8')).includes(path));}finally{await rm(root,{recursive:true,force:true});}
 const next=await exportPreview(text,{...options,now:Date.UTC(2028,0,1),previous:old});try{assert.deepEqual(JSON.parse(await readFile(join(next,'manifest.json'),'utf8')),{active:[],remove:old,complete:true});}finally{await rm(next,{recursive:true,force:true});}
});
