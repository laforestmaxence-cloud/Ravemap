import test from 'node:test';import assert from 'node:assert/strict';import {overlayProjection,franceRing} from './travel-overlay-v666.mjs';
test('closed source ring and consistent projection',()=>{assert.deepEqual(franceRing[0],franceRing.at(-1));const g=overlayProjection([[45,4],[46,5]],100);assert.equal(g.radiusPx,100*g.scale);for(const p of franceRing){const [x,y]=g.project([p[1],p[0]]);assert.ok(x>=0&&x<=320&&y>=0&&y<=220);}});
test('unsupported locations and invalid radii refused',()=>{for(const [p,r] of [[[[0,0]],10],[[[45,4]],501],[[],10]])assert.throws(()=>overlayProjection(p,r));});
