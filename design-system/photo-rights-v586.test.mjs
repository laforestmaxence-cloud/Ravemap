import test from 'node:test';
import assert from 'node:assert/strict';
import '../ravemap-v443.js';
const api=globalThis.RaveMap443, now=Date.parse('2026-12-01T00:00:00Z');
const url='https://photos.example/a.jpg';
const proof={status:'verified',image_url:url,commercial_reuse:true,license:'CC-BY-4.0',credit:'Photographe test',evidence_url:'https://photos.example/rights',verified_at:'2026-11-01T00:00:00Z',valid_until:'2027-01-01T00:00:00Z'};
const event=p=>({image_url:url,attribute_provenance:{image_rights_v586:p}});
test('B01 image-specific reviewed rights accepted',()=>assert.deepEqual(api.photoRights(event(proof),now),{url,credit:proof.credit,license:proof.license}));
test('B01 missing, mismatched, expired or unreviewed rights rejected',()=>{for(const p of [undefined,{...proof,status:'pending'},{...proof,image_url:url+'x'},{...proof,credit:''},{...proof,license:'unknown'},{...proof,commercial_reuse:false},{...proof,evidence_url:'javascript:alert(1)'},{...proof,valid_until:'2026-12-01T00:00:00Z'},{...proof,verified_at:'2027-01-01T00:00:00Z'},{...proof,valid_from:'2027-01-01T00:00:00Z'}])assert.equal(api.photoRights(event(p),now),null);assert.equal(api.photoRights({image_url:url,attribute_provenance:{transverse_v402:{license:'etalab-2.0'}}},now),null);});

test('B01 rejects normalized calendar dates in every proof timestamp', () => {
  for (const [field, value] of [
    ['verified_at', '2026-02-29T00:00:00Z'],
    ['valid_until', '2027-02-29T00:00:00Z'],
    ['valid_from', '2026-09-31T00:00:00Z'],
    ['verified_at', '2026-10-10T24:00:00Z'],
  ]) {
    assert.equal(api.photoRights(event({ ...proof, [field]: value }), now), null, field);
  }
  assert.ok(api.photoRights(event({ ...proof, verified_at: '2024-02-29T00:00:00.123Z' }), now));
});
