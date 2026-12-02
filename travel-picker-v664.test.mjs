import test from 'node:test';import assert from 'node:assert/strict';import {travelSelection} from './travel-picker-v664.mjs';
const choices=[{code:'00001',point:[1,2],timezone:'Europe/Paris'},{code:'00002',point:[3,4],timezone:'Europe/Paris'},{code:'00003',point:[3,4],timezone:'America/Martinique'}];
test('local day and ordered route',()=>{const r=travelSelection(choices,['00002','00001'],'route','2027-03-28','2027-03-28');assert.deepEqual(r.points,[[3,4],[1,2]]);assert.equal(r.to-r.from,23*3600000);});
test('reject missing, mixed zone and invalid mode',()=>{for(const [codes,mode] of [[['bad'],'destination'],[['00001','00003'],'route'],[['00001'],'route'],[['00001'],'bad']])assert.throws(()=>travelSelection(choices,codes,mode,'2027-01-01','2027-01-01'));});
