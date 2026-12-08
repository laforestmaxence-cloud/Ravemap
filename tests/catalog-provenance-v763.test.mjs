import test from 'node:test';
import assert from 'node:assert/strict';
import api from '../ravemap-v760-catalog.js';
test('reversed dates flagged',()=>assert.match(api.dateStatus({start_at:'2027-01-02T10:00:00Z',end_at:'2027-01-01T10:00:00Z'}),/incohérente/));
test('floating time flagged',()=>assert.match(api.dateStatus({start_at:'2027-01-02T10:00:00'}),/confirmer/));
test('invalid calendar day flagged',()=>assert.match(api.dateStatus({period_start:'2027-02-30',period_end:'2027-03-03'}),/incohérente/));
test('period not presented as exact hours',()=>assert.match(api.dateStatus({period_start:'2027-02-01',period_end:'2027-03-03'}),/horaires à confirmer/));
test('external link is not certified provenance',()=>assert.match(api.sourceSummary({ticket_url:'https://example.org/a'}),/non certifiée/));
test('unsafe links rejected',()=>assert.match(api.sourceSummary({ticket_url:'javascript:alert(1)'}),/non exploitable/));
