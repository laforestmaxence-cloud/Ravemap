import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../desire-c05.js';import '../desire-c06.js';import '../desire-c06-store.js';
const a='00000000-0000-0000-0000-000000000001',b='00000000-0000-0000-0000-000000000002';
function setup(){const data=new Map();const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};return {data,storage,s:TodayC06Store.store(storage)};}
test('unknown identity cannot write',()=>{const {s,data}=setup();assert.equal(s.update(s.activate(false,a).generation,{enabled:true}),false);assert.equal(data.size,0)});
test('guest and accounts isolated including reload',()=>{const {s,storage}=setup();s.update(s.activate(true,a).generation,{enabled:true,categories:['art']});assert.equal(s.activate(true,b).prefs.enabled,false);assert.equal(s.activate(true,null).prefs.enabled,false);assert.deepEqual(TodayC06Store.store(storage).activate(true,a).prefs.categories,['art'])});
test('stale interactions rejected during switch',()=>{const {s}=setup();const old=s.activate(true,a).generation;s.activate(false,null);s.activate(true,b);assert.equal(s.update(old,{enabled:true}),false);assert.equal(s.reset(old),false);assert.equal(s.snapshot().prefs.enabled,false)});
test('reset only current account',()=>{const {s,data}=setup();s.update(s.activate(true,a).generation,{enabled:true});s.update(s.activate(true,b).generation,{enabled:true});s.reset(s.snapshot().generation);assert.equal(data.size,1);assert.equal(s.activate(true,a).prefs.enabled,true)});
test('storage denial uses memory without leaking',()=>{const s=TodayC06Store.store({getItem(){throw Error()},setItem(){throw Error()},removeItem(){throw Error()}});s.update(s.activate(true,a).generation,{enabled:true});assert.equal(s.snapshot().prefs.enabled,true);assert.equal(s.snapshot().persistent,false);assert.equal(s.activate(true,b).prefs.enabled,false)});
test('ranking retains exactly the eligible input',()=>{const rows=[{id:1,category_id:'art'},{id:2,category_id:'music'}];assert.deepEqual(TodayC06.rank(rows,{enabled:true,categories:['music'],diversity:true}).map(x=>x.event.id).sort(),[1,2])});
