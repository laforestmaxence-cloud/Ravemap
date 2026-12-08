import test from 'node:test';
import assert from 'node:assert/strict';
import api from '../ravemap-v760-catalog.js';
test('country name searchable in French',()=>assert.ok(api.locationSearchFields({venues:{country_code:'ES'}}).includes('Espagne')));
test('unknown country never invented',()=>assert.deepEqual(api.locationSearchFields({venues:{country_code:'invalid'}}),['invalid']));
test('quality summary does not claim verification',()=>assert.match(api.qualitySummary({}),/À confirmer/));
