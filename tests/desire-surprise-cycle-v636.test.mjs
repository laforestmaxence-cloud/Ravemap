import test from 'node:test';
import assert from 'node:assert/strict';
import '../desire-c05.js';import '../desire-c06.js';import '../desire-c09.js';
import {surpriseCycle} from '../design-system/desire-surprise-cycle-v636.mjs';
const rows=['a','b','c'].map((id,i)=>({id,category_id:i?'music':'art'}));
test('cycle visits each compatible identity once even across intensity changes',()=>{
 const c=surpriseCycle();const ids=[0,1,2].map(i=>c.next(rows,'query',i).event.id);
 assert.equal(new Set(ids).size,3);assert.notEqual(c.next(rows,'query',0).event.id,ids.at(-1));
});
test('changed eligibility resets cycle and never returns removed event',()=>{
 const c=surpriseCycle();c.next(rows,'query',0);assert.equal(c.next([rows[2]],'query',2).event.id,'c');assert.equal(c.next([],'query',0),null);
});
test('duplicate ids and missing ids cannot prolong cycle',()=>{
 const c=surpriseCycle(),pool=[rows[0],rows[0],rows[1],{}];
 assert.notEqual(c.next(pool,'query',0).event.id,c.next(pool,'query',0).event.id);
});
