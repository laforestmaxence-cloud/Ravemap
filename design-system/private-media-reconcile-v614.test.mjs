import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileDecision} from './private-media-reconcile-v614.mjs';
const receipt={state:'uploading',generation:2,digest:'fixture',bytes:100};
const present={generation:2,authoritative:true,kind:'present',digest:'fixture',bytes:100};
const absent={generation:2,authoritative:true,kind:'absent',writersFenced:true};
for(const [name,state,proof,expected] of [
 ['completed upload','uploading',present,'mark_stored'],
 ['interrupted delete','deleting',present,'retry_delete'],
 ['confirmed deletion','deleting',absent,'release'],
 ['interrupted upload','uploading',absent,'retry_upload'],
 ['unexpected disappearance','stored',absent,'review'],
 ['unfenced deletion','deleting',{...absent,writersFenced:false},'review'],
 ['stale observation','deleting',{...absent,generation:1},'review'],
 ['wrong content','uploading',{...present,digest:'other'},'review'],
 ['unknown storage result','deleting',null,'review'],
 ['released receipt','released',present,'noop']
]){
 test(name,()=>assert.equal(reconcileDecision({...receipt,state},proof),expected));
}
