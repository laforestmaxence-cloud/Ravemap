import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,existsSync,writeFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {createInterface} from 'node:readline';
import {groupStore} from '../design-system/group-store-v641.mjs';
import {backupGroup,restoreGroup,groupCheckpoint} from '../design-system/group-backup-v642.mjs';
const config={owner:'a',choices:['x','y']};
function fixture(t){const dir=mkdtempSync(join(tmpdir(),'today-crash-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return {dir,path:join(dir,'group.db')};}
const worker=`import {DatabaseSync} from 'node:sqlite';
import {writeSync} from 'node:fs';
import {groupStore} from ${JSON.stringify(new URL('../design-system/group-store-v641.mjs',import.meta.url).href)};
const [path,actor,op,body,phase]=process.argv.slice(1);
const s=groupStore(path,{owner:'a',choices:['x','y']});
const original=DatabaseSync.prototype.exec;
DatabaseSync.prototype.exec=function(sql){
 if(sql==='COMMIT'&&phase==='before'){writeSync(1,'held\\n');Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0);}
 const result=original.call(this,sql);
 if(sql==='COMMIT'&&phase==='after'){writeSync(1,'held\\n');Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0);}
 return result;
};
writeSync(1,'ready\\n');process.stdin.once('data',()=>{const result=s.mutate(actor,op,JSON.parse(body));writeSync(1,JSON.stringify(result)+'\\n');s.close();process.exit(0);});`;
function child(t,path,actor,op,body,phase='normal'){
 const p=spawn(process.execPath,['--input-type=module','-e',worker,path,actor,op,JSON.stringify(body),phase],{stdio:['pipe','pipe','pipe']});
 const lines=[],waiters=[];let error='';p.stderr.on('data',x=>error+=x);
 const rl=createInterface({input:p.stdout});rl.on('line',line=>{if(waiters.length)waiters.shift().resolve(line);else lines.push(line);});
 const done=new Promise(resolve=>p.once('close',(code,signal)=>{for(const w of waiters.splice(0))w.reject(Error('Child exited '+code+' '+signal+' '+error));resolve({code,signal});}));
 t.after(async()=>{if(p.exitCode===null&&p.signalCode===null)p.kill('SIGKILL');await done;});
 return {next:()=>lines.length?Promise.resolve(lines.shift()):new Promise((resolve,reject)=>waiters.push({resolve,reject})),go(){p.stdin.write('go\n');},kill(){p.kill('SIGKILL');return done;},done};
}
test('two OS processes compete for one invitation, one succeeds', {timeout:10000},async t=>{
 const {path}=fixture(t);const s=groupStore(path,config);const {token}=s.mutate('a','issue',{recipient:'b',version:0});s.close();
 const a=child(t,path,'b','accept',{token}),b=child(t,path,'b','accept',{token});
 assert.deepEqual(await Promise.all([a.next(),b.next()]),['ready','ready']);a.go();b.go();
 const results=await Promise.all([a.next(),b.next()]);assert.deepEqual(results.map(x=>JSON.parse(x).status).sort(),[200,403]);
 await Promise.all([a.done,b.done]);const end=groupStore(path,config);assert.equal(end.snapshot('a').version,2);end.close();
});
test('SIGKILL before commit rolls back acceptance and revision', {timeout:10000},async t=>{
 const {path}=fixture(t);let s=groupStore(path,config);const {token}=s.mutate('a','issue',{recipient:'b',version:0});s.close();
 const w=child(t,path,'b','accept',{token},'before');assert.equal(await w.next(),'ready');w.go();assert.equal(await w.next(),'held');assert.equal((await w.kill()).signal,'SIGKILL');
 s=groupStore(path,config);assert.equal(s.snapshot('b').status,403);assert.equal(s.snapshot('a').version,1);assert.equal(s.mutate('b','accept',{token}).status,200);s.close();
});
test('SIGKILL after commit but before response preserves consumed token', {timeout:10000},async t=>{
 const {path}=fixture(t);let s=groupStore(path,config);const {token}=s.mutate('a','issue',{recipient:'b',version:0});s.close();
 const w=child(t,path,'b','accept',{token},'after');assert.equal(await w.next(),'ready');w.go();assert.equal(await w.next(),'held');assert.equal((await w.kill()).signal,'SIGKILL');
 s=groupStore(path,config);assert.equal(s.snapshot('b').status,200);assert.equal(s.snapshot('a').version,2);assert.equal(s.mutate('b','accept',{token}).status,403);s.close();
});
test('restore rejects stale snapshot and preserves revoked and consumed tokens',async t=>{
 const {path,dir}=fixture(t);const old=join(dir,'old.db'),fresh=join(dir,'fresh.db'),dest=join(dir,'restored.db');let s=groupStore(path,config);
 const x=s.mutate('a','issue',{recipient:'b',version:0}).token,y=s.mutate('a','issue',{recipient:'c',version:1}).token;
 await backupGroup(path,old);s.mutate('a','revoke',{token:x,version:2});s.mutate('c','accept',{token:y});s.mutate('a','remove',{recipient:'c',version:4});
 const current=groupCheckpoint(path);assert.throws(()=>restoreGroup(old,dest,null),/checkpoint/);await assert.rejects(restoreGroup(old,dest,current),/differs/);assert.equal(existsSync(dest),false);
 assert.deepEqual(await backupGroup(path,fresh),current);s.close();assert.deepEqual(await restoreGroup(fresh,dest,current),current);
 s=groupStore(dest,config);assert.equal(s.mutate('b','accept',{token:x}).status,403);assert.equal(s.mutate('c','accept',{token:y}).status,403);assert.equal(s.snapshot('c').status,403);assert.equal(s.snapshot('a').version,5);s.close();
 await assert.rejects(restoreGroup(fresh,dest,current),/EEXIST/);
});

test('concurrent votes in separate processes cannot overwrite the same revision', {timeout:10000},async t=>{
 const {path}=fixture(t);const s=groupStore(path,config);const {token}=s.mutate('a','issue',{recipient:'b',version:0});s.mutate('b','accept',{token});s.close();
 const a=child(t,path,'a','vote',{version:2,eventId:'x'}),b=child(t,path,'b','vote',{version:2,eventId:'y'});
 assert.deepEqual(await Promise.all([a.next(),b.next()]),['ready','ready']);a.go();b.go();
 const result=(await Promise.all([a.next(),b.next()])).map(JSON.parse);assert.deepEqual(result.map(x=>x.status).sort(),[200,409]);await Promise.all([a.done,b.done]);
 const end=groupStore(path,config),loser=result[0].status===409?'a':'b';assert.equal(end.snapshot('a').version,3);assert.equal(end.mutate(loser,'vote',{version:3,eventId:loser==='a'?'x':'y'}).status,200);assert.deepEqual(end.snapshot('a').tally,[{eventId:'x',count:1},{eventId:'y',count:1}]);end.close();
});
test('same revision with altered content rejected, stale journal refused, restored schema clean',async t=>{
 const {path,dir}=fixture(t);const s=groupStore(path,config);s.mutate('a','issue',{recipient:'b',version:0});const checkpoint=groupCheckpoint(path);const good=join(dir,'good.db'),bad=join(dir,'bad.db'),dest=join(dir,'restored.db');await backupGroup(path,good);await backupGroup(path,bad);s.close();
 const db=new DatabaseSync(bad);const state=JSON.parse(db.prepare('SELECT body FROM state').get().body);state.members.push('unexpected');db.prepare('UPDATE state SET body=?').run(JSON.stringify(state));db.close();
 await assert.rejects(restoreGroup(bad,dest,checkpoint),/differs/);assert.equal(existsSync(dest),false);
 writeFileSync(dest+'-wal','stale');await assert.rejects(restoreGroup(good,dest,checkpoint),/sidecar/);assert.equal(existsSync(dest),false);rmSync(dest+'-wal');
 const src=new DatabaseSync(good);src.exec("CREATE TABLE extra(value TEXT); CREATE TRIGGER extra_write AFTER UPDATE ON state BEGIN INSERT INTO extra VALUES('untrusted schema'); END;");src.close();
 await restoreGroup(good,dest,checkpoint);assert.equal(statSync(dest).mode&0o777,0o600);const restored=new DatabaseSync(dest);assert.deepEqual(restored.prepare("SELECT name FROM sqlite_schema WHERE type IN ('table','trigger') ORDER BY name").all().map(r=>r.name),['state']);restored.close();
});
