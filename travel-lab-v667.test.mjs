import test from 'node:test';import assert from 'node:assert/strict';
import {labRun,labFixtures} from './travel-lab-v667.mjs';import {localPeriod} from './travel-local-v663.mjs';
const points=labFixtures().positions.slice(0,2).map(p=>[p.latitude,p.longitude]);const selection={points,timezone:'Europe/Paris',...localPeriod('2027-03-28','2027-03-29','Europe/Paris')};
const stages=points.map((origin,i)=>({origin,query:'maximum 50 km',...localPeriod('2027-03-'+(28+i),'2027-03-'+(28+i),'Europe/Paris')}));
test('real D01 excludes distant event, dates and price',()=>{assert.equal(labRun(selection,50,null,[]).matches.length,2);assert.deepEqual(labRun(selection,50,0,['music']).matches.map(x=>x.event.title),['Concert fictif']);});
test('existing D02 and D03 use verified matches only',()=>{const r=labRun(selection,50,null,[],stages);assert.deepEqual(r.plan.stages.map(s=>s.choice.event.title),['Concert fictif','Atelier fictif']);const m=labRun(selection,50,0,[],stages,true);assert.equal(m.plan.stages[0].number,1);assert.equal(m.plan.stages[1].choice,null);});
test('existing planner rejects overlapping stages',()=>{assert.equal(labRun(selection,50,null,[],[stages[0],{...stages[1],from:stages[0].from}]).plan.reason,'overlapping_stages');});
