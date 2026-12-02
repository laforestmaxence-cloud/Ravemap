// Isolated recovery drill. Only databases carrying the same synthetic fixture marker are accepted.
import {createHash, generateKeyPairSync, randomUUID} from 'node:crypto';
import {chmodSync, linkSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {accountFence, wishLedger} from '../desire-wish-ledger.mjs';
import {wishService} from '../desire-wish-service.mjs';
import {wishExchange} from '../desire-wish-identity.mjs';

const marker = db => db.prepare('SELECT lineage FROM synthetic_restore_fixture').get()?.lineage;
const fences = db => db.prepare('SELECT fence FROM wish_retired ORDER BY fence').all().map(row=>row.fence);
const checksum = values => createHash('sha256').update(JSON.stringify(values)).digest('hex');

// Retain this checkpoint independently of the files selected for restoration.
export function deletionCheckpoint(authority) {
  const lineage=marker(authority), list=fences(authority);
  if (!lineage || !list.length || list.some(value=>! /^[a-f0-9]{64}$/.test(value)))
    throw Error('Missing fixture lineage or account deletion evidence');
  return {lineage, count:list.length, checksum:checksum(list)};
}

function initialize(db, now) {
  const ledger=wishLedger(db,{territories:['FR-69123'],categories:['art'],now});
  const service=wishService(ledger,db,{now});
  wishExchange(service,generateKeyPairSync('ed25519').publicKey,now);
  return {ledger,service};
}

export function restoreSnapshot({snapshot,authority,destination,checkpoint,now=Date.now()}) {
  if (!checkpoint || !Number.isSafeInteger(now)) throw Error('Missing restore checkpoint or time');
  const stage=mkdtempSync(join(dirname(destination),'.wish-restore-'));
  const stagedFile=join(stage,'restored.sqlite');
  let target,backup,live;
  try {
    backup=new DatabaseSync(snapshot,{readOnly:true});
    const liveUri=pathToFileURL(authority);
    liveUri.searchParams.set('mode','rw'); // Require an existing database; never create the authority.
    live=new DatabaseSync(liveUri.href,{timeout:0});
    // Hold the writer reservation across checkpoint verification and publication, also in WAL.
    // No contents of the authority are changed.
    live.exec('BEGIN IMMEDIATE');backup.exec('BEGIN');
    const actual=deletionCheckpoint(live);
    if (marker(backup)!==checkpoint.lineage || actual.lineage!==checkpoint.lineage ||
        actual.count!==checkpoint.count || actual.checksum!==checkpoint.checksum)
      throw Error('Unconfirmed deletion checkpoint');
    const retired=new Set(fences(live));
    if (fences(backup).some(fence=>!retired.has(fence))) throw Error('Deletion evidence regressed');
    target=new DatabaseSync(stagedFile);
    chmodSync(stagedFile,0o600);
    initialize(target,()=>now);
    target.exec('BEGIN');
    target.exec('CREATE TABLE synthetic_restore_fixture(lineage TEXT PRIMARY KEY)');
    target.prepare('INSERT INTO synthetic_restore_fixture VALUES (?)').run(actual.lineage);
    const addFence=target.prepare('INSERT INTO wish_retired VALUES (?)');
    for (const fence of retired) addFence.run(fence);
    // A grant consumed in either input must not become reusable after recovery.
    const addGrant=target.prepare(`INSERT INTO wish_used_grant VALUES (?,?)
      ON CONFLICT(id) DO UPDATE SET expires=max(expires,excluded.expires)`);
    for (const source of [backup,live])
      for (const grant of source.prepare('SELECT id,expires FROM wish_used_grant WHERE expires>?').iterate(now))
        addGrant.run(grant.id,grant.expires);
    const rows=backup.prepare(`SELECT p.*, m.owner,m.label,m.stage FROM wish_proposal p
      JOIN wish_member m ON p.id=m.proposal WHERE p.deadline>?`);
    const match=live.prepare(`SELECT p.minimum,p.deadline,m.label,m.stage FROM wish_member m
      JOIN wish_proposal p ON m.proposal=p.id
      WHERE p.id=? AND p.geo=? AND p.category=? AND p.topic=? AND p.deadline>? AND m.owner=?`);
    const proposal=target.prepare(`INSERT INTO wish_proposal(id,geo,category,topic,deadline,minimum)
      VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`);
    const member=target.prepare('INSERT INTO wish_member VALUES (?,?,?,?)');
    let members=0;
    for (const row of rows.iterate(now)) {
      const current=match.get(row.id,row.geo,row.category,row.topic,now,row.owner);
      if (!current) continue; // Also respect withdrawals made after the snapshot.
      const fence=accountFence(row.owner);
      if (retired.has(fence)) throw Error('Retired account still present in authority');
      proposal.run(row.id,row.geo,row.category,row.topic,current.deadline,current.minimum);
      member.run(row.id,row.owner,current.label,current.stage);
      members++;
    }
    // A previously issued operator identifier must never name a different proposal after recovery.
    const sequence = "SELECT seq FROM sqlite_sequence WHERE name='wish_proposal'";
    const watermark = Math.max(backup.prepare(sequence).get()?.seq ?? 0, live.prepare(sequence).get()?.seq ?? 0);
    target.exec("DELETE FROM sqlite_sequence WHERE name='wish_proposal'");
    target.prepare("INSERT INTO sqlite_sequence(name,seq) VALUES ('wish_proposal',?)").run(watermark);
    target.exec('COMMIT');
    target.close();target=null;
    // Hard link publishes a complete private file and never replaces an existing destination.
    linkSync(stagedFile,destination);
    return {members,retired:retired.size};
  } finally {
    try {target?.close();} finally {
      try {backup?.close();} finally {
        try {live?.close();} finally {rmSync(stage,{recursive:true,force:true});}
      }
    }
  }
}

export function syntheticDrill(directory) {
  const authority=join(directory,'authority.sqlite'),snapshot=join(directory,'before.sqlite');
  // Caller supplies a fresh temporary directory. Exclusively reserve the synthetic live file.
  const sourceTemp=mkdtempSync(join(directory,'.create-'));
  let live;
  try {
    const source=join(sourceTemp,'fixture.sqlite');
    live=new DatabaseSync(source);
    chmodSync(source,0o600);
    live.exec('CREATE TABLE synthetic_restore_fixture(lineage TEXT PRIMARY KEY)');
    live.prepare('INSERT INTO synthetic_restore_fixture VALUES (?)').run(randomUUID());
    const clock=Date.now();
    const {ledger,service}=initialize(live,()=>clock);
    const removed=randomUUID(),neighbor=randomUUID();
    const as=id=>ledger.open(()=>({known:true,id,epoch:1}));
    for (const id of [removed,neighbor])
      if (!as(id).vote('FR-69123','art',true,'Gravure').ok) throw Error('Fixture vote failed');
    const token=service.issue(neighbor,clock+60000);
    const before=join(sourceTemp,'before.sqlite');
    live.prepare('VACUUM INTO ?').run(before);
    chmodSync(before,0o600);
    linkSync(before,snapshot);
    if (!as(removed).erase().ok) throw Error('Fixture erasure failed');
    const checkpoint=deletionCheckpoint(live);
    live.close();live=null;
    linkSync(source,authority);
    return {authority,snapshot,checkpoint,removed,neighbor,token,clock};
  } finally {live?.close();rmSync(sourceTemp,{recursive:true,force:true});}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const dir=mkdtempSync(join(tmpdir(),'today-wish-restore-'));
  try {
    const fixture=syntheticDrill(dir);
    const result=restoreSnapshot({...fixture,destination:join(dir,'after.sqlite'),now:fixture.clock});
    if(result.members!==1 || result.retired!==1)throw Error('Recovery count mismatch');
    console.log('PASS isolated RaveWish restore: one surviving vote and one account deletion retained');
  } finally {rmSync(dir,{recursive:true,force:true});}
}
