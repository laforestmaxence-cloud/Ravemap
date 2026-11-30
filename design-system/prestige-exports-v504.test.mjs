import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {prestigeSVG} from './prestige-v503-assets.mjs';import {ranks} from './prestige-v502.mjs';
for(let i=0;i<ranks.length;i++)test('export '+ranks[i],()=>assert.equal(readFileSync(new URL('./prestige/'+String(i+1).padStart(2,'0')+'.svg',import.meta.url),'utf8').trim(),prestigeSVG(i)));
