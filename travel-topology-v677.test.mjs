import test from 'node:test';import assert from 'node:assert/strict';
import {validatedIndex,importValidatedCommunes} from './travel-topology-v677.mjs';import {createHash} from 'node:crypto';
const box=(x,y,w=2)=>[[x,y],[x+w,y],[x+w,y+w],[x,y+w],[x,y]];
const f=(coordinates,type='Polygon')=>({type:'Feature',properties:{tzid:'Europe/Paris'},geometry:{type,coordinates}});
test('self-intersection and zero-area rings rejected',()=>{assert.throws(()=>validatedIndex([f([[[0,0],[2,2],[0,2],[2,0],[0,0]]])]),/Topology/);assert.throws(()=>validatedIndex([f([[[0,0],[1,0],[2,0],[0,0]]])]),/Topology/);});
test('outside holes and overlapping multipolygon rejected',()=>{assert.throws(()=>validatedIndex([f([box(0,0),box(3,3)])]),/Topology/);assert.throws(()=>validatedIndex([f([[box(0,0)],[box(1,1)]],'MultiPolygon')]),/Topology/);});
test('shared edge allowed, overlapping or contained zones refused',()=>{const i=validatedIndex([f([box(0,0)]),f([box(2,0)])]);assert.equal(i.locate([2,1]).length,2);assert.throws(()=>validatedIndex([f([box(0,0)]),f([box(1,1)])]),/overlap/);assert.throws(()=>validatedIndex([f([box(0,0,4)]),f([box(1,1)])]),/overlap/);});
test('topology checked even with no eligible positions',()=>{const zones=Buffer.from(JSON.stringify({type:'FeatureCollection',features:[f([box(0,0),box(3,3)])]}));assert.throws(()=>importValidatedCommunes({zones},{zones:{sha256:createHash('sha256').update(zones).digest('hex')}}),/Topology/);});
