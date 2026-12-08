import test from 'node:test';
import assert from 'node:assert/strict';
import api from '../ravemap-v760-catalog.js';
const a={id:'a',title:'Concert',start_at:'2027-01-01T20:00:00Z',venues:{city:'Lille',name:'Salle',address:'12 rue du Port',postal_code:'59000',country_code:'FR'}};
test('address and postal code searchable',()=>assert.deepEqual(api.searchFields(a),['Lille','Salle','12 rue du Port','59000','FR']));
test('missing coordinates explicitly identified',()=>assert.deepEqual(api.missing(a),['coordonnées']));
test('online does not require venue',()=>assert.deepEqual(api.missing({...a,venues:{},attribute_provenance:{online_v407:{mode:'online'}}}),[]));
test('incomplete candidates retain distinct identities',()=>{const b={...a,id:'b'};assert.deepEqual(api.reviewIncomplete([a,b]).candidates,[['a','b']]);assert.equal(api.review([a,b]).rows.length,2)});
test('different address never grouped',()=>assert.deepEqual(api.reviewIncomplete([a,{...a,id:'b',venues:{...a.venues,address:'Other'}}]).candidates,[]));
