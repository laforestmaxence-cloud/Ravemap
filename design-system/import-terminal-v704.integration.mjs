import {execFile} from 'node:child_process';import {promisify} from 'node:util';import assert from 'node:assert/strict';import {test} from 'node:test';
import {verifyTerminal704} from './import-terminal-v704.mjs';import {fixture704,now} from './import-terminal-v704.fixture.mjs';import {readRegistry} from '../catalog-export-v702.mjs';
const exec=promisify(execFile),name=process.env.B05_DISPOSABLE_NAME;
if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name||''))throw Error('Disposable only');
if((await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name])).stdout.trim()!=='none')throw Error('Isolated only');
const sql=async q=>(await exec('docker',['exec',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres','-c',q],{timeout:20000,maxBuffer:8*1024*1024})).stdout.trim();
const f=fixture704();
const {disposableImport704}=await import('./import-terminal-v704.adapter.mjs');const ingest=await disposableImport704(name,f.options);
test('B01 B02 V704 signed terminal lot to SQL; replay, report, cancellation, absence, rollback and roles',async()=>{
 const a=f.event(),neighbor=f.event({occurrence:'neighbor',title:'Atelier voisin'}),initial=f.batch('first',[[a],[neighbor]]);assert.equal(await ingest(initial),'t');assert.equal(await ingest(initial),'f');
 const report=f.event({status:'postponed',signal:'postponed',predecessor:f.proof(a),updated:'2026-12-02T10:00:00.000Z',start:'2031-03-01T10:00:00.000Z',end:'2031-03-01T12:00:00.000Z'});assert.equal(await ingest(f.batch('report',[[report]])),'t');
 const cancelled={...report,status:'cancelled',signal:'cancelled',predecessor:f.proof(report),updated:'2026-12-03T10:00:00.000Z'};assert.equal(await ingest(f.batch('cancel',[[cancelled]])),'t');assert.equal(await ingest(f.batch('empty',[[]])),'t');
 const invalid=f.event({occurrence:'wrong',status:'cancelled',signal:'cancelled',predecessor:f.proof(a),updated:'2026-12-04T10:00:00.000Z'});await assert.rejects(ingest(f.batch('rollback',[[f.event({occurrence:'would-rollback'}),invalid]])));assert.equal(await sql("SELECT count(*) FROM b05_stage.import704 WHERE batch='rollback'"),'0');assert.equal(await sql("SELECT count(*) FROM b05_stage.history WHERE occurrence='would-rollback'"),'0');
 await assert.rejects(ingest(f.batch('first',[[neighbor]])));await assert.rejects(ingest(f.batch('implicit',[[f.event({updated:'2026-12-04T10:00:00.000Z'})]])));
 await assert.rejects(sql("SET ROLE b05_import_verifier704; INSERT INTO b05_stage.observations VALUES ('unverified')"));
 await assert.rejects(sql("SET ROLE b05_review_reader702; SELECT b05_stage.ingest704('{}'::jsonb)"));
 const exp=await sql("SELECT line FROM b05_stage.export702 WHERE line->'row'->>'source'='v704synthetic' OR line->>'source'='v704synthetic' ORDER BY kind,sort_key COLLATE \"C\"");const {audit,provenance}=readRegistry(exp,{now});assert.equal(audit.records.length,2);assert.equal(audit.records.find(r=>r.current?.occurrence==='stable-a').state,'cancelled');assert.equal(audit.records.find(r=>r.current?.occurrence==='neighbor').state,'scheduled');assert.equal(provenance.flatMap(p=>p.proofIds).length,4);
 const concurrent=f.batch('race704',[[neighbor]]);assert.deepEqual((await Promise.all([ingest(concurrent),ingest(concurrent)])).sort(),['f','t']);assert.equal(await sql("SELECT count(*) FROM b05_stage.history WHERE source='v704synthetic'"),'4');
});
