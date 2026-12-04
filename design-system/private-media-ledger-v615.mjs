// A07 local durable receipt adapter. Not a production Storage adapter.
import {DatabaseSync} from 'node:sqlite';
import {reconcileDecision} from './private-media-reconcile-v614.mjs';
export function openLedger(path) {
 const db=new DatabaseSync(path);
 db.exec("PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY NOT NULL, quota INTEGER NOT NULL CHECK(quota>=0)); CREATE TABLE IF NOT EXISTS receipts(account TEXT NOT NULL REFERENCES accounts(id), id TEXT NOT NULL, bytes INTEGER NOT NULL CHECK(bytes>0), digest TEXT NOT NULL, generation INTEGER NOT NULL, state TEXT NOT NULL CHECK(state IN ('reserved','uploading','stored','deleting','released')), PRIMARY KEY(account,id));");
 const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}};
 const get=(account,id)=>db.prepare('SELECT * FROM receipts WHERE account=? AND id=?').get(account,id);
 const usage=account=>db.prepare("SELECT coalesce(sum(bytes),0) AS used FROM receipts WHERE account=? AND state<>'released'").get(account).used;
 return {
  close:()=>db.close(), get, usage,
  account:(id,quota)=>{
   if(!Number.isSafeInteger(quota)||quota<0)throw Error('invalid quota');
   return db.prepare('INSERT INTO accounts VALUES (?,?)').run(id,quota);
  },
  reserve:(account,id,bytes,digest)=>tx(()=>{
   if(!Number.isSafeInteger(bytes)||bytes<=0||typeof digest!=='string'||!/^[a-f0-9]{64}$/.test(digest))throw Error('invalid receipt');
   const old=get(account,id);
   if(old)return old.state==='released'?'released':old.bytes===bytes&&old.digest===digest?'already_reserved':'conflict';
   const a=db.prepare('SELECT quota FROM accounts WHERE id=?').get(account);
   if(!a)return 'account_missing';
   if(!Number.isSafeInteger(a.quota)||a.quota<0)throw Error('invalid quota');
   if(bytes>a.quota-usage(account))return 'quota_exceeded';
   db.prepare("INSERT INTO receipts VALUES (?,?,?,?,1,'reserved')").run(account,id,bytes,digest);
   return 'reserved';
  }),
  begin:(account,id,generation,operation)=>tx(()=>{
   const r=get(account,id);
   if(!r||r.generation!==generation)return 'stale';
   const next=operation==='upload'&&['reserved','uploading'].includes(r.state)?'uploading':operation==='delete'&&['stored','deleting'].includes(r.state)?'deleting':null;
   if(!next)return 'invalid_transition';
   db.prepare('UPDATE receipts SET state=?,generation=generation+1 WHERE account=? AND id=?').run(next,account,id);
   return get(account,id);
  }),
  reconcile:(account,id,proof)=>tx(()=>{
   const r=get(account,id);
   if(!r)return 'missing';
   // Generations are per receipt. Two unrelated objects can share every other
   // proof field, especially after deletion when there is no content digest.
   if(r.state!=='released' && (proof?.account!==account || proof?.id!==id))return 'review';
   const decision=reconcileDecision(r,proof);
   if(decision==='release'||decision==='mark_stored'){
    // Advance the generation on a state change, invalidating replayed proofs.
    const next=decision==='release'?'released':'stored';
    if(r.state!==next)db.prepare('UPDATE receipts SET state=?,generation=generation+1 WHERE account=? AND id=?').run(next,account,id);
   }
   return decision;
  })
 };
}
