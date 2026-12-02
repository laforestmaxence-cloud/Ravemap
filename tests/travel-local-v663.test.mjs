import test from 'node:test';
import assert from 'node:assert/strict';
import {localPeriod,communeChoices} from '../travel-local-v663.mjs';
test('Paris civil days respect spring and autumn transitions',()=>{
 const s=localPeriod('2027-03-28','2027-03-28','Europe/Paris');assert.equal(s.from,Date.parse('2027-03-27T23:00:00Z'));assert.equal(s.to-s.from,23*3600000);
 const a=localPeriod('2027-10-31','2027-10-31','Europe/Paris');assert.equal(a.to-a.from,25*3600000);
});
test('reject invalid, reversed, skipped civil days and missing zones',()=>{for(const args of [['2027-02-30','2027-03-01','Europe/Paris'],['2027-02-02','2027-02-01','Europe/Paris'],['2027-01-01','2027-01-01',''],['2011-12-30','2011-12-30','Pacific/Apia']])assert.throws(()=>localPeriod(...args));});
test('commune join excludes ambiguous, undocumented and invalid positions',()=>{
 const ref=[{country:'FR',code:'69123',label:'Lyon'},{country:'FR',code:'2B050',label:'Calvi'}];const p={code:'69123',latitude:45.75,longitude:4.85,timezone:'Europe/Paris',source:'fixture'};
 assert.deepEqual(communeChoices(ref,[p]),[{code:'69123',label:'Lyon',point:[45.75,4.85],timezone:'Europe/Paris',source:'fixture'}]);
 for(const positions of [[p,p],[{...p,source:''}],[{...p,latitude:100}],[{...p,timezone:'unknown'}],[{...p,code:'99999'}]])assert.deepEqual(communeChoices(ref,positions),[]);
 assert.deepEqual(communeChoices([...ref,ref[0]],[p]),[]);
});
