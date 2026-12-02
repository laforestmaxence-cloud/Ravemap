import test from 'node:test';
import assert from 'node:assert/strict';
import '../desire-c04.js';
const api=globalThis.TodayC04;
test('recognized French equivalents retain precise hard constraints',()=>{
 const p=api.parse('une activité sans frais ce week end dans un rayon de 10 km');
 assert.equal(p.budget,0);assert.equal(p.day,'weekend');assert.equal(p.distance,10);assert.deepEqual(p.issues,[]);
 assert.equal(api.parse('au plus 12 euros').budget,12);assert.equal(api.parse('au plus 5 km').distance,5);
});
test('unsupported negation remains fail closed even with recognized synonyms',()=>{
 for(const q of ['sans frais sans alcool','au plus 12 euros sauf samedi','sans frais ou payant'])assert.ok(api.parse(q).issues.length);
});
