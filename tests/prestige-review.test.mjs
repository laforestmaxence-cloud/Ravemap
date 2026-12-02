import {test} from 'node:test';import assert from 'node:assert/strict';import {progression,ranks,thresholds} from '../design-system/prestige-v502.mjs';
const now=864000000;const record=(eventId,extra={})=>({eventId,status:'verified',cancelled:false,endedAt:now-1,...extra});
test('original ranks and provisional thresholds preserved',()=>{assert.equal(ranks.length,18);assert.deepEqual(thresholds,[0,20,50,90,140,200,280,380,500,650,850,1100,1400,1800,2300,3000,4000,5500]);});
test('declared cancelled and future experiences award no points',()=>assert.equal(progression([record('a',{status:'declared'}),record('b',{cancelled:true}),record('c',{endedAt:now+1})],{now}).points,0));
test('deduplication and daily cap preserved',()=>assert.deepEqual(progression(['a','a','b','c','d'].map(x=>record(x)),{now}),{points:30,accepted:3,rank:'Bronze II',next:50}));
