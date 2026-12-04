import {test} from 'node:test';import assert from 'node:assert/strict';import '../desire-d06.js';
const a={id:'a',consent:true,expires:1000,interests:['music'],availability:[{from:100,to:500}],eventIds:['e']};const b={...a,id:'b',email:'private',position:[1,2]};const e={id:'e',public:true,start:200,end:300};const run=(p=b,event=e,viewer=a)=>TodayD06.match(viewer,[p],[event],100);
test('mutual consent and minimal output',()=>assert.deepEqual(run(),[{participantId:'b',eventIds:['e'],commonInterests:['music']}]));
test('revoked or expired consent excluded',()=>{for(const p of [{...b,consent:false},{...b,revoked:true},{...b,expires:100}])assert.deepEqual(run(p),[]);assert.deepEqual(run(b,e,{...a,consent:false}),[])});
test('private cancelled or past events excluded',()=>{for(const event of [{...e,public:false},{...e,cancelled:true},{...e,start:99}])assert.deepEqual(run(b,event),[])});
test('both availability windows must cover event',()=>assert.deepEqual(run({...b,availability:[{from:201,to:500}]}),[]));
test('shared interests and explicit event selection required',()=>{assert.deepEqual(run({...b,interests:['art']}),[]);assert.deepEqual(run({...b,eventIds:[]}),[])});
test('self and duplicate matches excluded',()=>assert.equal(TodayD06.match(a,[a,b,b],[e,e],100).length,1));
