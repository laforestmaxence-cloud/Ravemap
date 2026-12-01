import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptyState,validate,claim,finish,overview} from './queue.mjs';
const tasks=[{id:'a',kind:'check',check:'frontend',priority:1,maxAttempts:2,deps:[]},{id:'b',kind:'check',check:'geo',priority:2,maxAttempts:2,deps:['a']},{id:'c',kind:'agent',priority:0,maxAttempts:1,deps:[]},{id:'d',kind:'approval',priority:0,maxAttempts:1,deps:[]}];
const c=(s=emptyState(),owner='r1',now=0)=>claim(tasks,s,{owner,now,leaseMs:1000});
const f=(s,ok=true,now=1,owner='r1',id='a')=>finish(tasks,s,{owner,id,ok,now});
test('priority, agent and approval isolation',()=>assert.equal(c().task.id,'a'));
test('does not mutate input',()=>{const s=emptyState();c(s);assert.deepEqual(s,emptyState());});
test('active lease blocks other owners',()=>assert.equal(c(c().state,'r2',1).status,'busy'));
test('same owner idempotent',()=>assert.equal(c(c().state,'r1',1).state.entries.a.attempts,1));
test('success unlocks dependent',()=>assert.equal(c(f(c().state),'r2',2).task.id,'b'));
test('foreign completion rejected',()=>assert.throws(()=>f(c().state,true,1,'r2')));
test('expired completion rejected',()=>assert.throws(()=>f(c().state,true,1000)));
test('expired lease recovered',()=>{const x=c(c().state,'r2',1000);assert.equal(x.recovered,'a');assert.equal(x.state.entries.a.attempts,2);});
test('expired final attempt blocked',()=>{const x=c(c(c().state,'r2',1000).state,'r3',2000);assert.equal(x.state.entries.a.status,'failed');assert.equal(x.status,'idle');});
test('backoff and retry',()=>{const s=f(c().state,false);assert.equal(c(s,'r2',2).status,'idle');assert.equal(c(s,'r2',300001).task.id,'a');});
test('second failure terminal',()=>{const s=c(f(c().state,false),'r2',300001).state;assert.equal(f(s,false,300002,'r2').entries.a.status,'failed');});
test('cycle rejected',()=>assert.throws(()=>validate([{...tasks[0],deps:['b']},tasks[1]],emptyState()),/cycle/));
test('unknown dependency rejected',()=>assert.throws(()=>validate([{...tasks[0],deps:['z']}],emptyState()),/unknown/));
test('arbitrary command rejected',()=>assert.throws(()=>validate([{...tasks[0],check:'curl'}],emptyState())));
test('invalid state rejected',()=>assert.throws(()=>validate(tasks,{version:1,entries:{a:{status:'running',attempts:1,notBefore:0}},lease:null})));
test('reports waiting reasons',()=>assert.deepEqual(overview(tasks,emptyState(),0).map(e=>e.reason),['ready','awaiting_dependency','awaiting_agent','awaiting_approval']));
test('reports direct and indirect terminal dependencies without blocking unrelated work', () => {
 const graph=[
  ...tasks,
  {id:'indirect',kind:'agent',priority:3,maxAttempts:1,deps:['b']},
  {id:'independent',kind:'check',check:'media',priority:4,maxAttempts:1,deps:[]}
 ];
 const backingOff=f(c().state,false);
 assert.equal(overview(graph,backingOff,2).find(e=>e.id==='b').reason,'awaiting_dependency');
 const finalAttempt=c(backingOff,'r2',300001).state;
 const failed=f(finalAttempt,false,300002,'r2');
 const reasons=Object.fromEntries(overview(graph,failed,300003).map(e=>[e.id,e.reason]));
 assert.equal(reasons.b,'failed_dependency');
 assert.equal(reasons.indirect,'failed_dependency');
 assert.equal(reasons.independent,'ready');
 assert.equal(claim(graph,failed,{owner:'r3',now:300003}).task.id,'independent');
});

test('reports when the coordinator lease prevents otherwise eligible work', () => {
 const graph=[
  ...tasks,
  {id:'independent',kind:'check',check:'media',priority:4,maxAttempts:1,deps:[]}
 ];
 const claimed=claim(graph,emptyState(),{owner:'r1',now:0,leaseMs:1000}).state;
 const reasons=now=>Object.fromEntries(overview(graph,claimed,now).map(e=>[e.id,e.reason]));
 assert.equal(reasons(999).independent,'awaiting_lease');
 assert.equal(reasons(999).b,'awaiting_dependency');
 assert.equal(reasons(999).a,'running');
 assert.equal(reasons(1000).a,'lease_expired');
 assert.equal(reasons(1000).independent,'ready');
 assert.equal(claim(graph,claimed,{owner:'r2',now:1000}).recovered,'a');
});

test('manual pause stops new claims while allowing a leased run to finish', () => {
 const paused={...emptyState(),paused:true};
 assert.equal(c(paused).status,'paused');
 assert.equal(overview(tasks,paused,0)[0].reason,'paused');
 assert.throws(()=>validate(tasks,{...paused,paused:'true'}),/invalid pause/);

 const active={...c().state,paused:true};
 assert.equal(c(active,'r2',1).status,'busy');
 const finished=f(active);
 assert.equal(finished.entries.a.status,'done');
 assert.equal(c(finished,'r2',2).status,'paused');
 assert.equal(c({...finished,paused:false},'r2',2).task.id,'b');

 const expired=c(active,'r2',1000);
 assert.equal(expired.status,'paused');
 assert.equal(expired.recovered,'a');
 assert.equal(expired.state.entries.a.status,'pending');
 assert.equal(expired.state.entries.a.attempts,1);
});
