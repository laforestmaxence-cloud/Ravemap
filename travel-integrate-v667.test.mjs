import test from 'node:test';
import assert from 'node:assert/strict';
import {integrateTravel} from './travel-integrate-v667.mjs';
const a={id:'a'},b={id:'b'},selection={points:[[45,4],[46,5]],from:10,to:30},stages=[{origin:[45,4],from:10,to:20},{origin:[46,5],from:20,to:30}];
const input={events:[a,b],geography:[],selection,radiusKm:30,budget:0,wants:['music'],stages,now:0,options:{allowed:()=>true},filter:(e,g,o)=>{assert.deepEqual(o,{points:selection.points,from:10,to:30,radiusKm:30,budget:0,wants:['music'],now:0});return [{event:a,distanceKm:1}];},planner:{plan:(rows,s,o)=>{assert.deepEqual(rows,[a]);assert.equal(o.allowed(b),false);return {reason:null,stages:[]};},mystery:()=>({reason:null,mystery:true})}};
test('passes exact D01 constraints and only eligible rows to D02',()=>assert.equal(integrateTravel(input).plan.reason,null));
test('calls existing mystery mode and rejects mismatched stages',()=>{assert.equal(integrateTravel({...input,mystery:true}).plan.mystery,true);assert.throws(()=>integrateTravel({...input,stages:[{...stages[0],origin:[0,0]}]}));assert.throws(()=>integrateTravel({...input,stages:[{...stages[0],to:31}]}));});
