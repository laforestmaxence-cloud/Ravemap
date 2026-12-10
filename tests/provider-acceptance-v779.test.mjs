import test from 'node:test';
import assert from 'node:assert/strict';
import {generateProviderDemo771} from '../catalog-provider-demo-v771.mjs';
import {generateProviderDemo772} from '../catalog-provider-demo-v772.mjs';
import {generateProviderDemo774} from '../catalog-provider-demo-v774.mjs';
import geo from '../ravemap-v773-provider-geo.js';
import series from '../ravemap-v774-provider-series.js';
import transitions from '../ravemap-v775-provider-transitions.js';
import alerts from '../ravemap-v776-provider-alerts.js';
import presentation from '../ravemap-v777-history.js';
import trial from '../ravemap-v778-user-trial.js';
import catalogue from '../ravemap-v760-catalog.js';
import grouping from '../ravemap-v745-group.js';
const before=generateProviderDemo774(),raw=before.events,after=transitions.apply(raw).map(geo.enrich);
test('V779 synthetic catalogue lineage preserves exact original identity and admission boundaries',()=>{
 for(const old of [generateProviderDemo771(),generateProviderDemo772(),before]){
  assert.equal(old.providerAdmission,false);assert.equal(old.publicationAllowed,false);assert.equal(old.photoRights,false);
  for(const e of old.events){const current=after.find(x=>x.id===e.id);assert.ok(current);assert.deepEqual(current.sourceIdentity,e.sourceIdentity);assert.equal(current.venues.latitude,e.venues.latitude);assert.equal(current.venues.longitude,e.venues.longitude);}
 }
 assert.equal(after.length,18);assert.equal(new Set(after.map(e=>e.id)).size,18);
 assert.ok(after.every(e=>e.synthetic===true&&e.admission==='review-only'&&e.publicationAllowed===false&&e.photoRights===false&&e.title.startsWith('[FICTIF]')&&!e.ticket_url));
 assert.equal(before.reviewCount,2);assert.equal(before.conflictingIdentities,1);assert.equal(before.replayedIdentities,1);
});
test('V779 discovery after updates preserves series and accurate map and geography counts',()=>{
 const visible=after.filter(e=>!transitions.inactive(e));
 assert.equal(visible.length,16);assert.equal(visible.filter(catalogue.coordinates).length,12);
 assert.equal(grouping.group(visible,e=>series.key(e)||e.id).length,12);
 const search=q=>visible.filter(e=>geo.matchesWords(e,q.split(' '),e.title));
 assert.equal(search('peinture 59').length,1);assert.equal(search('75000').length,0);
 assert.equal(search('59113').length,5);
 assert.equal(visible.filter(e=>series.key(e)===series.key(raw[0])).length,2);
});
test('V779 transition history, unread filters and trial report keep separate state',()=>{
 const history=alerts.entries(after,transitions),favorites=new Set(history.map(e=>e.id)),read=alerts.create();
 assert.equal(history.length,4);assert.equal(read.unread('guest',history,favorites).length,4);
 const cancelled=presentation.select(history,{favorites,unread:new Set(history.map(e=>e.revision)),onlyUnread:true,kind:'cancelled'});
 assert.equal(cancelled.length,1);read.acknowledge('guest',cancelled,favorites);
 assert.equal(read.unread('guest',history,favorites).length,3);assert.equal(read.unread('account:fixture',history,favorites).length,4);
 assert.equal(favorites.size,4);assert.equal(history.length,4);
 assert.equal(trial.summarize({}).attempted,0);assert.equal(trial.summarize({changes:'Réussi'}).attempted,1);
 assert.match(trial.report({changes:'Réussi'}),/Résultats déclarés par le testeur/);
});
