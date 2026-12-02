import test from 'node:test';
import assert from 'node:assert/strict';
import '../desire-c04.js';
const parse=TodayC04.parse;
test('natural French introductions preserve hard constraints',()=>{
 for(const prefix of ["J’ai envie de", "Je cherche", "J'aimerais découvrir", 'Nous aimerions trouver']){
 const p=parse(prefix+' une activité créative demain au plus 12 euros');
 assert.deepEqual(p.terms,['creative']);assert.equal(p.budget,12);assert.equal(p.day,'tomorrow');assert.deepEqual(p.issues,[]);
 }
 assert.deepEqual(parse("J’ai envie d’art").terms,['art']);
});
test('unknown constraints remain refused',()=>{
 for(const q of ["J’ai envie de sortir sans alcool",'Je cherche un concert sauf samedi',"J'aimerais une sortie demain ou dimanche"]){assert.ok(parse(q).issues.length);}
});
