import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {guardedGroup} from '../design-system/group-guard-v644.mjs';
import {groupStore} from '../design-system/group-store-v641.mjs';
import {groupCheckpoint} from '../design-system/group-backup-v642.mjs';
import {recoverCommittedGroup} from '../design-system/group-recovery-v646.mjs';
const config={owner:'a',choices:['x']};
function fixture(t){const d=mkdtempSync(join(tmpdir(),'recover646-'));t.after(()=>rmSync(d,{recursive:true,force:true}));return [join(d,'live'),join(d,'w')];}
function pending(w){const db=new DatabaseSync(w);db.exec('UPDATE guard SET pending=1 WHERE id=1');db.close();}
test('offline recovery requires independent matching next revision; revoked token remains invalid',t=>{
 const [live,w]=fixture(t);let g=guardedGroup(live,w,config);const {token}=g.mutate('a','issue',{version:0,recipient:'b'});g.close();const old=groupCheckpoint(live);pending(w);
 // Simulate crash after the live commit but before the guard commit.
 const s=groupStore(live,config);assert.equal(s.mutate('a','revoke',{version:1,token}).ok,true);s.close();
 // Test harness supplies evidence as a fixture; production trust source is not implemented.
 const evidence=groupCheckpoint(live);
 assert.throws(()=>recoverCommittedGroup(live,w,old),/single committed/);
 assert.throws(()=>recoverCommittedGroup(live,w,{...evidence,digest:'a'.repeat(64)}),/differs/);
 g=guardedGroup(live,w,config);assert.throws(()=>g.snapshot('a'),/pending/);g.close();
 assert.deepEqual(recoverCommittedGroup(live,w,evidence),evidence);
 g=guardedGroup(live,w,config);assert.equal(g.snapshot('a').version,2);assert.equal(g.mutate('b','accept',{token}).status,403);g.close();
});
test('unchanged live revision and missing evidence never clear pending',t=>{
 const [live,w]=fixture(t);const g=guardedGroup(live,w,config);g.close();pending(w);
 assert.throws(()=>recoverCommittedGroup(live,w,null),/checkpoint/);
 assert.throws(()=>recoverCommittedGroup(live,w,{version:1,digest:'a'.repeat(64)}),/differs/);
 const h=guardedGroup(live,w,config);assert.throws(()=>h.snapshot('a'),/pending/);h.close();
});
