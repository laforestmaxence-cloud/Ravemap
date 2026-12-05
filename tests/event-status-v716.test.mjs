import {test} from 'node:test';
import assert from 'node:assert/strict';
import {eventStatus716} from '../design-system/event-status-v716.mjs';
test('C02 V716 cancellation and withdrawal labels remain distinct',()=>{assert.equal(eventStatus716('cancelled').label,'Événement annulé');assert.equal(eventStatus716('withdrawn').label,'Retiré du catalogue');assert.match(eventStatus716('withdrawn').detail,/ne signifie pas/);});
test('C02 V716 unknown status fails closed and never implies rights',()=>{for(const x of [undefined,null,'__proto__','missing'])assert.equal(eventStatus716(x).kind,'unknown');for(const x of ['observed','rescheduled','cancelled','withdrawn','unknown'])assert.equal(eventStatus716(x).photoRights||eventStatus716(x).publication,false);});
