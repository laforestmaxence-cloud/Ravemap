import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {checkpointWitness} from '../design-system/group-checkpoint-v643.mjs';
import {groupStore} from '../design-system/group-store-v641.mjs';
import {backupGroup,groupCheckpoint} from '../design-system/group-backup-v642.mjs';
function fixture(t){const d=mkdtempSync(join(tmpdir(),'witness-'));t.after(()=>rmSync(d,{recursive:true,force:true}));return n=>join(d,n);}
test('independent witness rejects rollback and same revision fork across reopen',t=>{const p=fixture(t);let w=checkpointWitness(p('w'),'a');const c={version:2,digest:'a'.repeat(64)};w.record(c);w.close();w=checkpointWitness(p('w'),'a');assert.deepEqual(w.current(),c);assert.throws(()=>w.record({...c,version:1}),/regression/);assert.throws(()=>w.record({...c,digest:'b'.repeat(64)}),/fork/);assert.deepEqual(w.current(),c);w.close();});
test('separate connections observe latest checkpoint; groups isolated',t=>{const p=fixture(t);const a=checkpointWitness(p('w'),'a'),b=checkpointWitness(p('w'),'a'),c=checkpointWitness(p('w'),'b');a.record({version:1,digest:'a'.repeat(64)});b.record({version:2,digest:'b'.repeat(64)});assert.equal(a.current().version,2);assert.equal(c.current(),null);assert.throws(()=>a.record({version:1,digest:'a'.repeat(64)}));a.close();b.close();c.close();});
test('revoked invitation backup cannot restore against independent witness',async t=>{const p=fixture(t);const s=groupStore(p('live'),{owner:'a',choices:['x']});const w=checkpointWitness(p('w'),'g');const {token}=s.mutate('a','issue',{recipient:'b',version:0});w.record(groupCheckpoint(p('live')));await backupGroup(p('live'),p('old'));s.mutate('a','revoke',{token,version:1});w.record(groupCheckpoint(p('live')));assert.equal(w.verify(p('old')),false);await assert.rejects(w.restore(p('old'),p('restored')),/differs/);await backupGroup(p('live'),p('new'));await w.restore(p('new'),p('restored'));const r=groupStore(p('restored'),{owner:'a',choices:['x']});assert.equal(r.mutate('b','accept',{token}).status,403);r.close();w.close();s.close();});
