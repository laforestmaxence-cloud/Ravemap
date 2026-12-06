import {test} from 'node:test';
import assert from 'node:assert/strict';
import ui from '../ravemap-v729-coverage.js';
test('V729 differentiates availability and ignores other result types',()=>{assert.equal(ui.describe({type:'directory-city',anchor:{}}).state,'ready');assert.equal(ui.describe({type:'directory-city',postal:['01000']}).state,'postal');assert.equal(ui.describe({type:'directory-city'}).state,'identity');assert.equal(ui.describe({type:'catalogue-city'}),null);});
