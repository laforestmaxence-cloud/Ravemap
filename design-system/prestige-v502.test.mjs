import test from 'node:test';import assert from 'node:assert/strict';import {progression,thresholds} from './prestige-v502.mjs';
const now=Date.UTC(2026,10,30),r=(id,extra={})=>({eventId:id,endedAt:now-1000,status:'verified',cancelled:false,...extra});
test('all categories equal',()=>assert.equal(progression([r('a',{category:'music'}),r('b',{category:'nature'})],{now}).rank,'Bronze II'));
test('duplicate canonical event',()=>assert.equal(progression([r('a'),r('a',{category:'art'})],{now}).points,10));
test('pending cancelled future and invalid rejected',()=>assert.equal(progression([r('a',{status:'pending'}),r('b',{cancelled:true}),r('c',{endedAt:now+1}),r('')],{now}).points,0));
test('daily cap',()=>assert.equal(progression(['a','b','c','d'].map(x=>r(x)),{now}).points,30));
test('different days',()=>assert.equal(progression([r('a'),r('b',{endedAt:now-86400001})],{now}).points,20));
test('configurable thresholds',()=>assert.equal(progression([r('a')],{now,limits:thresholds.map((_,i)=>i*10)}).rank,'Bronze II'));
test('invalid configuration rejected',()=>assert.throws(()=>progression([],{now,limits:[0]})));
