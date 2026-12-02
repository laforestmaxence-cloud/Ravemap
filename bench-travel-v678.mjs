import {performance} from 'node:perf_hooks';
import {validatedIndex as oldIndex} from './travel-topology-v675.mjs';
import {validatedIndex as newIndex} from './travel-topology-v677.mjs';
const features=[];for(let x=0;x<20;x++)for(let y=0;y<20;y++){const a=x*.5,b=y*.5;features.push({type:'Feature',geometry:{type:'Polygon',coordinates:[[[a,b],[a+.5,b],[a+.5,b+.5],[a,b+.5],[a,b]]]},properties:{tzid:'Europe/Paris'}});}
const points=Array.from({length:35000},(_,i)=>{const j=i%400,k=Math.floor(i/400);return [Math.floor(j/20)*.5+.05+k*.004,(j%20)*.5+.25];});
function measure(fn){const start=performance.now(),index=fn(features),built=performance.now();for(const p of points){const r=index.locate(p);if(r.length!==1||r[0].relation!=='interior')throw Error('Incorrect join');}return {buildMs:built-start,queryMs:performance.now()-built};}
const results={old:[],new:[]};for(let i=0;i<5;i++){for(const key of i%2?['new','old']:['old','new'])results[key].push(measure(key==='old'?oldIndex:newIndex));}console.log(JSON.stringify({points:points.length,polygons:features.length,results}));
