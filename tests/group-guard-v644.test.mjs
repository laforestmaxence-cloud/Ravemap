import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {guardedGroup} from '../design-system/group-guard-v644.mjs';
import {backupGroup} from '../design-system/group-backup-v642.mjs';
const config={owner:'a',choices:['x']};
function fixture(t){const d=mkdtempSync(join(tmpdir(),'guard-'));t.after(()=>rmSync(d,{recursive:true,force:true}));return n=>join(d,n);}
test('guard records success and denial; stale restore refuses and remains closed',async t=>{const p=fixture(t),g=guardedGroup(p('live'),p('w'),config);const {token}=g.mutate('a','issue',{version:0,recipient:'b'});await backupGroup(p('live'),p('old'));assert.equal(g.mutate('a','revoke',{version:1,token}).ok,true);assert.equal(g.mutate('b','accept',{token}).ok,false);assert.equal(g.snapshot('a').version,2);await assert.rejects(g.restore(p('old'),p('dest')),/differs/);assert.throws(()=>g.snapshot('a'),/pending/);g.close();});
for(const phase of ['before','after'])test('process killed '+phase+' live commit leaves witness closed',async t=>{const p=fixture(t),g=guardedGroup(p('live'),p('w'),config);const {token}=g.mutate('a','issue',{version:0,recipient:'b'});await backupGroup(p('live'),p('old'));g.close();const code=`import {DatabaseSync} from 'node:sqlite';import {guardedGroup} from ${JSON.stringify(new URL('../design-system/group-guard-v644.mjs',import.meta.url).href)};const g=guardedGroup(process.argv[1],process.argv[2],{owner:'a',choices:['x']});const orig=DatabaseSync.prototype.exec;let n=0;DatabaseSync.prototype.exec=function(sql){if(sql==='COMMIT'&&++n===2&&process.argv[4]==='before')process.kill(process.pid,'SIGKILL');const r=orig.call(this,sql);if(sql==='COMMIT'&&n===2&&process.argv[4]==='after')process.kill(process.pid,'SIGKILL');return r;};g.mutate('a','revoke',{version:1,token:process.argv[3]});`;const r=spawnSync(process.execPath,['--input-type=module','-e',code,p('live'),p('w'),token,phase],{timeout:10000});assert.equal(r.signal,'SIGKILL');const w=new DatabaseSync(p('w'));assert.equal(w.prepare('SELECT pending FROM guard').get().pending,1);w.close();const h=guardedGroup(p('live'),p('w'),config);assert.throws(()=>h.snapshot('a'),/pending/);await assert.rejects(h.restore(p('old'),p('dest')),/pending/);h.close();});
