import test from 'node:test';
import assert from 'node:assert/strict';
import '../desire-c05.js';import '../desire-c06.js';import '../desire-c09.js';
test('preferences toggle, reset and never add ineligible events',()=>{
 const p=TodayC06.preferences({enabled:true});p.toggleCategory('music');assert.deepEqual(p.get().categories,['music']);
 const rows=[{id:'a',category_id:'art'},{id:'b',category_id:'music'}];assert.equal(TodayC09.surprise(rows,0,p.get()).event.id,'b');
 assert.equal(TodayC09.surprise(rows.slice(0,1),0,p.get()).event.id,'a');
 assert.throws(()=>p.toggleCategory('unknown'),RangeError);p.toggleCategory('music');assert.deepEqual(p.get().categories,[]);p.reset();assert.equal(p.get().enabled,false);
});
