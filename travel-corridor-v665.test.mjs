import test from 'node:test';import assert from 'node:assert/strict';import {corridorGeometry} from './travel-corridor-v665.mjs';
test('radius is represented at the same scale as route',()=>{for(const r of [0,5,50,500]){const g=corridorGeometry([[45,4],[46,5]],r);assert.equal(g.radiusPx,r*g.scale);assert.ok(g.points.every(([x,y])=>x>=0&&x<=320&&y>=0&&y<=220));}});
test('single point and antimeridian',()=>{assert.deepEqual(corridorGeometry([[45,4]],10).points,[[160,110]]);const g=corridorGeometry([[45,179],[45,-179]],50);assert.ok(g.scale>0.5);});
test('invalid inputs fail closed',()=>{for(const [p,r] of [[[],10],[[[91,0]],10],[[[0,0]],-1],[[[0,0]],501],[[[90,0]],10]])assert.throws(()=>corridorGeometry(p,r));});
