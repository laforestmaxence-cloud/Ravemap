import {DatabaseSync} from 'node:sqlite';
import {groupCheckpoint,restoreGroup} from './group-backup-v642.mjs';
import {groupStore} from './group-store-v641.mjs';
// All writers must use this wrapper; pending is durable BEFORE touching live state.
// A pending operation deliberately has no automatic recovery from a backup.
export function guardedGroup(live,witness,config){
 const db=new DatabaseSync(witness);db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS guard(id INTEGER PRIMARY KEY CHECK(id=1),version INTEGER NOT NULL,digest TEXT NOT NULL,pending INTEGER NOT NULL CHECK(pending IN(0,1)))');
 const store=groupStore(live,config),read=db.prepare('SELECT version,digest,pending FROM guard WHERE id=1');
 const same=(a,b)=>a.version===b.version&&a.digest===b.digest;
 const initial=groupCheckpoint(live);
 // Provision only a fresh group; never silently trust a recovered old database.
 if(!read.get()&&initial.version===0)db.prepare('INSERT OR IGNORE INTO guard VALUES(1,?,?,0)').run(initial.version,initial.digest);
 function tx(fn){db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}
 function clean(){const c=read.get();if(!c||c.pending)throw Error('Witness missing or pending; offline recovery required');return c;}
 function checked(){const c=clean();if(!same(c,groupCheckpoint(live)))throw Error('Live state differs from witness');return c;}
 return Object.freeze({close(){store.close();db.close();},snapshot(actor){return tx(()=>{checked();return store.snapshot(actor);});},mutate(actor,op,body){
  const previous=tx(()=>{const c=checked();db.prepare('UPDATE guard SET pending=1 WHERE id=1').run();return c;});
  const result=store.mutate(actor,op,body); // exception leaves pending, intentionally
  const next=groupCheckpoint(live);
  if(result.ok?next.version!==previous.version+1:!same(previous,next))throw Error('Unexpected mutation result');
  tx(()=>{const c=read.get();if(!c.pending||!same(c,previous))throw Error('Witness changed');db.prepare('UPDATE guard SET version=?,digest=?,pending=0 WHERE id=1').run(next.version,next.digest);});
  return result;
 },async restore(source,destination){
  // Offline only. Reserve witness before asynchronous restore; failure stays closed.
  const c=tx(()=>{const c=clean();db.prepare('UPDATE guard SET pending=1 WHERE id=1').run();return c;});
  const result=await restoreGroup(source,destination,c);
  tx(()=>{const old=read.get();if(!old.pending||!same(old,c))throw Error('Witness changed');db.prepare('UPDATE guard SET pending=0 WHERE id=1').run();});return result;
 }});
}
