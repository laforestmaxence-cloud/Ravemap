import {test} from 'node:test';import assert from 'node:assert/strict';import '../desire-memories.js';
const now=Date.parse('2026-12-02T10:00:00Z'),a={owner:'a',eventId:'e',status:'declared',cancelled:false,endedAt:now-1000};const run=rows=>TodayMemories.recap(rows,'a',2026,now);
test('private recap distinguishes declaration from verification and deduplicates',()=>assert.deepEqual(run([a,{...a,status:'verified'}]),{year:2026,total:1,verified:1,declared:0,challenge:{target:30,completed:1},visibility:'private'}));
test('no other account future cancelled or wrong year',()=>assert.equal(run([{...a,owner:'b'},{...a,endedAt:now+1},{...a,cancelled:true},{...a,endedAt:0}]).total,0));
test('challenge capped at thirty while annual count remains accurate',()=>{const r=run(Array.from({length:35},(_,i)=>({...a,eventId:String(i)})));assert.equal(r.total,35);assert.equal(r.challenge.completed,30);assert.equal(r.verified,0)});
