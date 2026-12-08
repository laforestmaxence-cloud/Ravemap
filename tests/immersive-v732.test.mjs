import {test} from 'node:test';
import assert from 'node:assert/strict';
import ui from '../ravemap-v732-immersive.js';
test('V732 compact layout applies only on map and leaves other views expanded',()=>{
 assert.deepEqual(ui.layout('map',true),{toggleVisible:true,collapsed:true});
 assert.deepEqual(ui.layout('map',false),{toggleVisible:true,collapsed:false});
 for(const v of ['agenda','favorites'])assert.deepEqual(ui.layout(v,true),{toggleVisible:false,collapsed:false});
});
test('V732 resize restores exact view when invalidation shifts the map',()=>{
 const calls=[];let center={lat:48.8,lng:2.3},zoom=13;
 const map={getCenter:()=>center,getZoom:()=>zoom,invalidateSize:o=>{calls.push(o);center={lat:48.81,lng:2.31};},setView:(p,z,o)=>{calls.push([p,z,o]);center={lat:p[0],lng:p[1]};zoom=z;}};
 const prior=ui.snapshot(map);ui.resize(map,prior,()=>calls.push('refresh'));
 assert.deepEqual(calls,[{pan:true,animate:false,debounceMoveend:false},[[48.8,2.3],13,{animate:false,reset:true}],'refresh']);assert.deepEqual(ui.snapshot(map),prior);
});
test('V732 resize avoids redundant map navigation if view did not move',()=>{
 const calls=[];const map={getCenter:()=>({lat:0,lng:0}),getZoom:()=>6,invalidateSize:()=>calls.push('resize'),setView:()=>calls.push('unwanted')};
 ui.resize(map,ui.snapshot(map),()=>calls.push('refresh'));assert.deepEqual(calls,['resize','refresh']);
});
test('V732 sheet inset follows actual navigation height and ignores hidden geometry',()=>{
 let height=56,value='',writes=0;const nav={getBoundingClientRect:()=>({height})};const preview={style:{getPropertyValue:()=>value,setProperty:(k,v)=>{assert.equal(k,'--rm-nav-height490');value=v;writes++;}}};
 assert.equal(ui.sheetInset(nav,preview),true);assert.equal(value,'56px');ui.sheetInset(nav,preview);assert.equal(writes,1);height=72;ui.sheetInset(nav,preview);assert.equal(value,'72px');height=0;assert.equal(ui.sheetInset(nav,preview),false);assert.equal(value,'72px');
});

test('V751 compensated resize preserves exact center and zoom without redundant navigation',()=>{
 const prior={lat:48.832,lng:2.315,zoom:13};let refreshed=0;
 const map={getCenter:()=>({lat:prior.lat,lng:prior.lng}),getZoom:()=>prior.zoom,invalidateSize:o=>assert.deepEqual(o,{pan:true,animate:false,debounceMoveend:false}),setView:()=>assert.fail('unexpected navigation')};
 ui.resize(map,prior,()=>refreshed++);assert.deepEqual(ui.snapshot(map),prior);assert.equal(refreshed,1);
});

for(const zoom of [5,6,10,13,19])test('V751 forced reset bypasses rounded pixel pan at zoom '+zoom,()=>{
 const prior={lat:46.604167162931844,lng:2.39501953125,zoom};let center={lat:prior.lat,lng:prior.lng};let resets=0;
 const map={getCenter:()=>center,getZoom:()=>zoom,invalidateSize:()=>{center={lat:prior.lat-0.015098079839994*2**(5-zoom),lng:prior.lng};},setView:(p,z,o)=>{assert.equal(z,zoom);assert.equal(o.reset,true);center={lat:p[0],lng:p[1]};resets++;}};
 ui.resize(map,prior,()=>{});assert.deepEqual(ui.snapshot(map),prior);assert.equal(resets,1);
});
