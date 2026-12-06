import {test} from 'node:test';
import assert from 'node:assert/strict';
import sheet from '../ravemap-v724-sheet.js';
const p=(x,y,id=1)=>({x,y,id});
test('V724 vertical grip gesture opens and closes at threshold',()=>{
 assert.equal(sheet.dragIntent(p(10,100),p(10,64)),true);
 assert.equal(sheet.dragIntent(p(10,100),p(10,136)),false);
 assert.equal(sheet.dragIntent(p(10,100),p(10,65)),null);
});
test('V724 ignores horizontal, diagonal and unrelated pointers',()=>{
 assert.equal(sheet.dragIntent(p(10,100),p(100,50)),null);
 assert.equal(sheet.dragIntent(p(10,100),p(50,40)),null);
 assert.equal(sheet.dragIntent(p(10,100),p(10,10,2)),null);
});
test('V724 rejects malformed and cancelled gesture data',()=>{
 assert.equal(sheet.dragIntent(null,p(10,10)),null);
 assert.equal(sheet.dragIntent(p(10,100),null),null);
 assert.equal(sheet.dragIntent(p(NaN,100),p(10,0)),null);
 assert.equal(sheet.dragIntent(p(10,100),p(10,Infinity)),null);
});
