import test from 'node:test';import assert from 'node:assert/strict';import {lifecycle,partitionEvents} from './event-lifecycle-v523.mjs';
const e={id:'festival',start_at:'2026-07-01T18:00:00+02:00',end_at:'2026-07-04T06:00:00+02:00',memories:['photo'],participations:['user']};
test('multi-day festival remains visible until actual end',()=>{assert.equal(lifecycle(e,Date.parse('2026-07-03T22:00:00+02:00')),'ongoing');assert.equal(lifecycle(e,Date.parse(e.end_at)),'archived')});
test('overnight event remains ongoing after midnight',()=>assert.equal(lifecycle({start_at:'2026-07-01T23:00:00+02:00',end_at:'2026-07-02T06:00:00+02:00'},Date.parse('2026-07-02T03:00:00+02:00')),'ongoing'));
test('missing or inconsistent end requires review',()=>{assert.equal(lifecycle({...e,end_at:null}),'review');assert.equal(lifecycle({...e,end_at:'2020-01-01'}),'review')});
test('archiving preserves original event and references',()=>{const r=partitionEvents([e],Date.parse(e.end_at));assert.equal(r.discovery.length,0);assert.equal(r.history[0],e);assert.deepEqual(r.history[0].memories,['photo']);assert.deepEqual(r.history[0].participations,['user'])});
test('future and cancelled remain distinct',()=>{assert.equal(lifecycle(e,Date.parse('2026-06-30')),'upcoming');assert.equal(lifecycle({...e,event_status:'cancelled'}),'cancelled')});
