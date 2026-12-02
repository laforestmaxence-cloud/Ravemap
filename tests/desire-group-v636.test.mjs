import test from 'node:test';
import assert from 'node:assert/strict';
import '../desire-c04.js';import '../desire-c04-catalog.js';import '../desire-c05.js';import '../desire-c08.js';
import {groupPoll} from '../design-system/desire-group-v636.mjs';
const now=new Date('2026-12-02T10:00:00Z'),start='2026-12-03T19:00:00Z',end='2026-12-03T21:00:00Z';
const a={id:'a',title:'Atelier',category_id:'art',price_min:0,price_max:0,start_at:start,end_at:end,venues:{timezone:'Europe/Paris'}};
const b={...a,id:'b'},c={...a,id:'c',price_max:20,currency_code:'EUR'},d={...a,id:'d',end_at:'2026-12-04T00:00:00Z'},e={...a,id:'e',end_at:null};
const options={now,origin:null,coordinates:()=>null,categories:e=>[e.category_id],text:e=>e.title,unknownTime:()=>false,allowed:()=>true,distanceKm:()=>0};
const windows=[[Date.parse(start),Date.parse(end)]];
const members=[{id:'p',query:'demain',budgetEUR:15,windows},{id:'q',query:'activité créative',budgetEUR:0,windows}];
test('budget and full duration within every availability are mandatory',()=>assert.deepEqual(groupPoll([a,b,c,d,e],members,options).choices(),['a','b']));
test('one replaceable vote per member, no outsider or incompatible choice',()=>{
 const p=groupPoll([a,b,c],members,options);assert.equal(p.vote('x','a'),false);assert.equal(p.vote('p','c'),false);
 assert.equal(p.vote('p','a'),true);p.vote('p','b');p.vote('q','b');assert.deepEqual(p.tally(),[{eventId:'a',count:0},{eventId:'b',count:2}]);p.withdraw('q');assert.equal(p.tally()[1].count,1);
});
test('invalid member and unsupported constraints never yield a poll with choices',()=>{
 assert.throws(()=>groupPoll([a],[members[0],members[0]],options));
 const p=groupPoll([a],[{...members[0],query:'sans alcool'}],options);assert.equal(p.reason,'unsupported');assert.deepEqual(p.choices(),[]);
});
