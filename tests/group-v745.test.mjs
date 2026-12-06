import {test} from 'node:test';
import assert from 'node:assert/strict';
import ui from '../ravemap-v745-group.js';
function old(pool,key){const groups=new Map();for(const e of [...pool].sort((a,b)=>Date.parse(a.start_at)-Date.parse(b.start_at)||String(a.id).localeCompare(String(b.id)))){const k=key(e);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(e);}return [...groups.values()];}
for(const n of [1000,5000,25000])test('exact grouping '+n,()=>{const rows=Array.from({length:n},(_,i)=>({id:String(i),start_at:new Date(1900000000000+(i*7919%10000)*60000).toISOString(),key:i%113}));const copy=rows.slice();assert.deepEqual(ui.group(rows,e=>e.key),old(rows,e=>e.key));assert.deepEqual(rows,copy);});
test('ties, invalid dates, empty input and identity',()=>{const rows=[{id:'b',start_at:'invalid'},{id:'a',start_at:'invalid'},{id:'a',start_at:'2030-01-01'}];assert.deepEqual(ui.group(rows,()=>0),old(rows,()=>0));assert.equal(ui.group(rows,()=>0)[0][0],rows[1]);assert.deepEqual(ui.group([],()=>0),[]);});
