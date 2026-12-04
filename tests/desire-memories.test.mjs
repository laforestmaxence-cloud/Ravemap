import {test} from 'node:test';import assert from 'node:assert/strict';import '../desire-memories.js';
const now=Date.parse('2026-12-02T10:00:00Z'),a={owner:'a',eventId:'e',status:'declared',cancelled:false,endedAt:now-1000};const run=rows=>TodayMemories.recap(rows,'a',2026,now);
test('private recap distinguishes declaration from verification and deduplicates',()=>assert.deepEqual(run([a,{...a,status:'verified'}]),{year:2026,total:1,verified:1,declared:0,challenge:{target:30,completed:1},visibility:'private'}));
test('no other account future cancelled or wrong year',()=>assert.equal(run([{...a,owner:'b'},{...a,endedAt:now+1},{...a,cancelled:true},{...a,endedAt:0}]).total,0));
test('challenge capped at thirty while annual count remains accurate',()=>{const r=run(Array.from({length:35},(_,i)=>({...a,eventId:String(i)})));assert.equal(r.total,35);assert.equal(r.challenge.completed,30);assert.equal(r.verified,0)});

const clock = Date.parse('2026-12-03T00:00:00Z');
const event = {id:'event-1', title:'Sortie <privée>', publication_status:'published', visibility:'public',
  event_status:'scheduled', start_at:'2026-11-30T16:00:00+01:00', end_at:'2026-11-30T18:00:00+01:00',
  venues:{name:'Salle',city:'Ville déclarée',country_code:'FR',latitude:'48.2',longitude:2}};
function row(id, changes = {}) {
  return {user_id:'a', event_id:id, created_at:'2026-12-01T10:00:00.001052Z', status:'verified',
    events:{...event, id, ...changes}};
}
const notebook = rows => TodayMemories.notebook(rows, 'a', clock);
test('la jointure privée ne transforme ni le statut fourni ni la modération en preuve de présence', () => {
  const view = notebook([row('a', {verification:'verified'}), row('a'), row('b'),
    {...row('c'),user_id:'other'}, row('d',{id:'mismatch'}), row('f',{event_status:'cancelled'}),
    row('g',{visibility:'private'}), row('h',{publication_status:'review'})]);
  assert.deepEqual(view.records.map(record => [record.eventId, record.status]), [['a','declared'],['b','declared']]);
  assert.deepEqual(view.places,[{name:'Salle',city:'Ville déclarée',country:'FR',latitude:48.2,longitude:2,visits:2}]);
});
test('défi fondé sur la fin datée avant déclaration et année de la sortie en UTC', () => {
  const view = notebook([row('ok',{start_at:'2025-12-31T23:00:00+01:00',end_at:'2026-01-01T00:15:00+01:00'}),row('no-end',{end_at:null}),
    {...row('early'),created_at:event.start_at},row('invalid',{start_at:'2026-02-30T12:00:00Z'}),row('timezone',{start_at:'2026-10-25T02:25:00'}),
    {...row('future'),created_at:'2026-12-09T10:00:00Z'}]);
  assert.equal(view.uncertain,5);
  assert.equal(TodayMemories.recap(view.records,'a',2025,clock).declared,1);
  assert.equal(TodayMemories.recap(view.records,'a',2026,clock).declared,0);
});
test('la carte exclut activité en ligne, coordonnées ambiguës, lieux incomplets et origines nulles', () => {
  const invalid = [row('online',{online_mode:'online'}),row('online2',{category_id:'online'}), ...[
    {latitude:' '}, {longitude:200}, {name:''}, {country_code:''}, {latitude:0,longitude:0}
  ].map((patch,i) => row(String(i), {venues:{...event.venues,...patch}}))];
  const view = notebook(invalid);
  assert.equal(view.records.length, invalid.length);
  assert.deepEqual(view.places,[]);
});
test('une jointure absente rend le bilan partiel sans masquer les sorties datées', () => {
  const missing = {...row('unknown'), events:null};
  const view = notebook([missing, missing, {...missing,user_id:'other',event_id:'private'},
    row('unmapped',{venues:null}), row('dated')]);
  assert.equal(view.uncertain,1);
  assert.deepEqual(view.records.map(record=>record.eventId),['dated','unmapped']);
  assert.equal(view.places.length,1);
  assert.equal(TodayMemories.recap(view.records,'a',2026,clock).verified,0);
  assert.equal(notebook([missing,row('unknown')]).uncertain,0);
});
