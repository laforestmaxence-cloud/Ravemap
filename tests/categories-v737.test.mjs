import {test} from 'node:test';
import assert from 'node:assert/strict';
import ui from '../ravemap-v737-categories.js';
test('V737 catalogue location count is scoped and pluralized',()=>{
 assert.equal(ui.catalogueCount({type:'catalogue-city',count:1}),'1 sortie localisée dans le catalogue chargé');
 assert.equal(ui.catalogueCount({type:'catalogue-city',count:5}),'5 sorties localisées dans le catalogue chargé');
});
test('V737 refuses unknown counts and does not infer directory coverage',()=>{
 for(const count of [0,-1,1.5,'3',NaN,Infinity,undefined])assert.equal(ui.catalogueCount({type:'catalogue-city',count}),null);
 assert.equal(ui.catalogueCount({type:'directory-city',count:3}),null);assert.equal(ui.catalogueCount(null),null);
});
test('V737 accepts only hex category colors',()=>{assert.equal(ui.safeColor('#aB1234'),'#aB1234');for(const c of ['red','#fff','url(https://example.test)',null])assert.equal(ui.safeColor(c),null);});
test('V737 missing DOM controls are harmless',()=>{assert.equal(ui.decorateGrid(null,{},{}),false);assert.equal(ui.decoratePlace(null,{}),false);});
