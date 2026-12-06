import {test} from 'node:test';
import assert from 'node:assert/strict';
import ui from '../ravemap-v733-detail.js';
test('V733 origin labels follow the existing view without inventing a destination',()=>{
 assert.equal(ui.originLabel('map'),'Carte');assert.equal(ui.originLabel('agenda'),'Découvrir');assert.equal(ui.originLabel('favorites'),'Favoris');assert.equal(ui.originLabel('unknown'),'Sorties');
});
test('V733 absent or incomplete detail is left untouched',()=>{
 assert.equal(ui.enhance(null,null,'map'),false);
 assert.equal(ui.enhance({contains:()=>false},{},'map'),false);
 assert.equal(ui.enhance({contains:()=>true},{querySelector:()=>null},'map'),false);
});
