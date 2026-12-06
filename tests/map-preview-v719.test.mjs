import {test} from 'node:test';
import assert from 'node:assert/strict';
import api from '../ravemap-v719-preview.js';
const event={id:'fixture-1'},item={event,coords:[2,3],lng:3},cache=new Map([[event.id,item]]),inside={contains:([lat,lng])=>lat===2&&lng===3};
test('V719 selection exists only in current filtered marker cache and visible viewport',()=>{assert.equal(api.current(cache,inside,event.id),event);assert.equal(api.current(new Map(),inside,event.id),null);assert.equal(api.current(cache,{contains:()=>false},event.id),null);assert.equal(api.current(cache,inside,null),null);});
test('V719 selection refuses inconsistent cached identity',()=>{assert.equal(api.current(new Map([['fixture-2',item]]),inside,'fixture-2'),null);});
test('V719 no unnecessary rerender on reorder; new object invalidates old snapshot',()=>{const b={id:'fixture-2'};assert.equal(api.sameMembers([event,b],[b,event]),true);assert.equal(api.sameMembers([event,b],[{...event},b]),false);assert.equal(api.sameMembers([event,b],[event]),false);});
test('V719 horizontal swipe preserves direction and vertical scrolling',()=>{const start={id:1,x:100,y:100};assert.equal(api.swipeStep(start,{id:1,x:20,y:105}),1);assert.equal(api.swipeStep(start,{id:1,x:180,y:105}),-1);assert.equal(api.swipeStep(start,{id:1,x:20,y:180}),0);assert.equal(api.swipeStep(start,{id:1,x:52,y:100}),0);});
test('V719 cancelled, multi-touch and invalid gestures do not navigate',()=>{const start={id:1,x:100,y:100};assert.equal(api.swipeStep(null,{id:1,x:20,y:100}),0);assert.equal(api.swipeStep(start,{id:2,x:20,y:100}),0);assert.equal(api.swipeStep(start,{id:1,x:NaN,y:100}),0);});
