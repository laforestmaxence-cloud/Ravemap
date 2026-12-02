import test from 'node:test';import assert from 'node:assert/strict';
import {labRun,labFixtures} from './travel-lab-v679.mjs';import {mixedSelection,itineraryStages} from './travel-period-v669.mjs';
const {positions}=labFixtures();const selection={...mixedSelection(positions.map(p=>({code:p.code,point:[p.latitude,p.longitude],timezone:p.timezone})),positions.slice(0,2).map(p=>p.code),'route','2027-03-28','2027-03-30'),first:'2027-03-28',last:'2027-03-30'};
const stages=itineraryStages(selection,[['2027-03-28','2027-03-28'],['2027-03-29','2027-03-30']],50);
const run=(total,previous=null,excluded=[],wants=[])=>labRun(selection,50,null,wants,stages,false,total,previous,excluded).plan;
const titles=r=>r.stages.map(s=>s.choice?.event.title??null);
test('removal replaces paid activity while preserving other stage and restoring budget',()=>{const p=run(10);assert.deepEqual(titles(p),['Concert fictif','Atelier fictif']);const r=run(10,p.stages,[p.stages[1].choice.event.id]);assert.deepEqual(titles(r),['Concert fictif','Balade fictive']);assert.equal(r.remaining,10);});
test('no compatible replacement remains empty, exclusion and preferences honored',()=>{const p=run(10);const r=run(10,p.stages,[p.stages[0].choice.event.id],['music']);assert.deepEqual(titles(r),[null,null]);assert.equal(r.remaining,10);});
test('replanning rejects invalid budget and revalidates previous choices under lower cap',()=>{const p=run(10);assert.equal(run(-1,p.stages).reason,'invalid_budget');const r=run(0,p.stages);assert.deepEqual(titles(r),['Concert fictif','Balade fictive']);assert.equal(r.activityCost,0);});
