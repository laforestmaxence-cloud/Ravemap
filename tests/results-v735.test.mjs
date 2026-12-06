import {test} from 'node:test';
import assert from 'node:assert/strict';
import ui from '../ravemap-v735-results.js';
test('V735 distinct grouped outings and occurrence totals, singular and plural',()=>{
 assert.deepEqual(ui.describe({groups:1,occurrences:1}),{title:'1 sortie correspondante',note:'Selon la zone et les filtres actuels.',canJump:true});
 assert.equal(ui.describe({groups:2,occurrences:5}).note,'5 créneaux au total');
 assert.equal(ui.describe({groups:2,occurrences:5}).title,'2 sorties correspondantes');
});
test('V735 loading, errors, empty results and capped catalog remain distinct',()=>{
 assert.equal(ui.describe({loading:true}).title,'Recherche des sorties…');
 assert.equal(ui.describe({error:true}).title,'Catalogue indisponible');
 assert.equal(ui.describe({}).canJump,false);
 assert.match(ui.describe({capped:true}).note,/Limite du catalogue atteinte/);
 assert.match(ui.describe({groups:2,occurrences:2,error:true,capped:true}).note,/actualisation interrompue.*Limite du catalogue atteinte/);
 assert.match(ui.describe({groups:2,occurrences:2,loading:true}).note,/Actualisation en cours/);
});
test('V735 invalid counts fail closed',()=>{
 for(const state of [{groups:3,occurrences:2},{groups:-1},{groups:1.5},{groups:NaN},{occurrences:Infinity}])assert.equal(ui.describe(state).canJump,false);
});
test('V735 updates existing text and button state without replacing controls',()=>{
 const title={textContent:''},note={textContent:''},jump={disabled:true};const nodes={'[data-rm-result-title735]':title,'[data-rm-result-note735]':note,'[data-rm-result-jump735]':jump};const panel={querySelector:s=>nodes[s]};
 assert.equal(ui.update(panel,{groups:3,occurrences:4}),true);assert.equal(title.textContent,'3 sorties correspondantes');assert.equal(note.textContent,'4 créneaux au total');assert.equal(jump.disabled,false);ui.update(panel,{});assert.equal(jump.disabled,true);assert.equal(ui.update(null,{}),false);
});
