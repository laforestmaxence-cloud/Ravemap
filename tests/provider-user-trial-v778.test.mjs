import test from 'node:test';
import assert from 'node:assert/strict';
import trial from '../ravemap-v778-user-trial.js';
const flags=['catalog-demo','catalog-provider','catalog-provider-enriched','catalog-provider-series','catalog-provider-changes','catalog-provider-alerts','catalog-provider-mobile','user-test'];
const url=keys=>'?'+keys.map(k=>k+'=1').join('&');
test('V778 trial is gated by every explicit prerequisite',()=>{assert.equal(trial.enabled(url(flags)),true);for(const flag of flags)assert.equal(trial.enabled(url(flags.filter(k=>k!==flag))),false);assert.equal(trial.enabled('?user-test=1'),false);});
test('V778 seven unique tasks and progress from explicit self reports',()=>{assert.equal(new Set(trial.tasks.map(t=>t.id)).size,7);assert.equal(trial.summarize({}).attempted,0);const s=trial.summarize({map:'Réussi',geo:'Difficile',sessions:'Bloqué'});assert.equal(s.attempted,3);assert.equal(s.total,7);assert.deepEqual(s.counts,{'Non essayé':4,'Réussi':1,'Difficile':1,'Bloqué':1});});
test('V778 generated report is deterministic, no inferred success or user identifiers',()=>{const r=trial.report({history:'Réussi',geo:'Bloqué'});assert.equal(r,trial.report({geo:'Bloqué',history:'Réussi'}));assert.match(r,/2 \/ 7 parcours essayés/);assert.match(r,/Résultats déclarés/);assert.match(r,/Bloqué : 1/);assert.match(r,/Non essayé : 5/);assert.doesNotMatch(r,/email|userId|cookie/);});
test('V778 rejects unknown task keys, arbitrary text and invalid statuses',()=>{assert.throws(()=>trial.report({name:'Jean'}));assert.throws(()=>trial.report({map:'mon adresse'}));assert.throws(()=>trial.report({map:null}));assert.throws(()=>trial.report([]));assert.equal(trial.summarize({map:'Non essayé'}).attempted,0);});
