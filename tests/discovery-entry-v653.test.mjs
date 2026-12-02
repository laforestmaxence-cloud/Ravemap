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
