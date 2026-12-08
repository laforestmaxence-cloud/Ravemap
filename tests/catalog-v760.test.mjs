import {test} from 'node:test';import assert from 'node:assert/strict';import {diagnoseCatalog} from '../catalog-v760.mjs';
const now='2026-12-08T00:00:00Z';const row={source:'fixture',region:'36',occurrenceId:'a',provenanceRef:'fixture:p',licenseRef:'fixture:l',lat:46,lon:1,updatedAt:now,startAt:now,status:'active'};
test('valid fixture remains review only',()=>{const r=diagnoseCatalog([row],{now});assert.equal(r.eligibleForReview,1);assert.equal(r.publicationAllowed,false);assert.equal(r.regions['36'],1)});
test('missing provenance and coordinates',()=>{const r=diagnoseCatalog([{...row,licenseRef:null,lat:91}],{now});assert.equal(r.issues.missingProvenance,1);assert.equal(r.issues.invalidCoordinates,1);assert.equal(r.eligibleForReview,0)});
test('stale and future updates distinguished',()=>{const r=diagnoseCatalog([{...row,updatedAt:'2026-01-01'},{...row,occurrenceId:'b',updatedAt:'2027-01-01'}],{now});assert.equal(r.issues.stale,1);assert.equal(r.issues.unknownFreshness,1)});
test('duplicates scoped to source',()=>{const r=diagnoseCatalog([row,row,{...row,source:'other'}],{now});assert.equal(r.issues.duplicate,1);assert.equal(r.eligibleForReview,2)});
test('cancelled and incomplete rows',()=>{const r=diagnoseCatalog([{...row,status:'cancelled'},null],{now});assert.equal(r.issues.notActive,2);assert.equal(r.issues.missingDate,1)});
test('invalid clock rejected',()=>assert.throws(()=>diagnoseCatalog([],{now:'bad'})));
