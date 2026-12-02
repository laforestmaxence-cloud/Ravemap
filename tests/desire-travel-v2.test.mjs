import {test} from 'node:test';import assert from 'node:assert/strict';
import '../desire-c04.js';import '../desire-c04-catalog.js';import '../desire-c05.js';import '../desire-group-travel.js';import '../desire-travel-v2.js';
const e={id:'x',title:'Atelier',price_min:0,price_max:0,start_at:'2026-12-03T19:00:00Z',venues:{timezone:'Europe/Paris'}};
const opt={now:new Date('2026-12-02T10:00:00Z'),coordinates:()=>[1,2],categories:()=>['workshop'],text:e=>e.title,unknownTime:()=>false,allowed:()=>true,distanceKm:()=>12};
const stage={origin:[1,1],query:'gratuit demain moins de 30 km',from:Date.parse('2026-12-03T00:00:00Z'),to:Date.parse('2026-12-04T00:00:00Z')};
test('overlapping stages rejected',()=>assert.equal(TodayTravelV2.plan([e],[stage,stage],opt).reason,'overlapping_stages'));
test('touching stages allowed',()=>assert.equal(TodayTravelV2.plan([e],[stage,{...stage,from:stage.to,to:stage.to+86400000}],opt).reason,null));
test('revalidation rejects removed or newly disallowed events',()=>{assert.ok(TodayTravelV2.revalidate(e,[e],stage,opt));assert.equal(TodayTravelV2.revalidate(e,[],stage,opt),false);assert.equal(TodayTravelV2.revalidate(e,[e],stage,{...opt,allowed:()=>false}),false)});
test('mystery never invents an event',()=>{assert.equal(TodayTravelV2.mystery([e],[stage],opt).stages[0].choice.event,e);assert.equal(TodayTravelV2.mystery([],[stage],opt).stages[0].choice,null)});
